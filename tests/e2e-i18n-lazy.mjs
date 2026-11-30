/**
 * 英文词典按需加载的端到端测试
 *
 * 这条优化如果只改代码不验证，很容易"看起来生效了、其实没省"：
 * 比如词典仍被 Service Worker 预缓存，或者某个页面自己又静态 import 了一次。
 * 所以这里直接看网络请求 —— 中文模式下一个字节都不该下。
 */

import puppeteer from 'puppeteer-core';
import { BASE, LAUNCH, log, ok } from './env.mjs';

let pass = 0;
let fail = 0;
const check = (cond, msg) => { cond ? pass++ : fail++; ok(cond, msg); };

const DICT = /\/assets\/js\/i18n\.(en|tools|text|presets|dev|pages)\.js/;
const sleep = ms => new Promise(r => setTimeout(r, ms));

const browser = await puppeteer.launch(LAUNCH);

try {
  const errors = [];
  const track = page => {
    const reqs = [];
    page.on('request', r => reqs.push(r.url()));
    page.on('pageerror', e => errors.push('PAGEERROR: ' + e.message));
    return reqs;
  };

  /* ---------- 1. 中文首屏：一个词典请求都不该有 ---------- */
  log('\n[1] 中文模式');
  {
    const page = await browser.newPage();
    await page.evaluateOnNewDocument(() => localStorage.setItem('pixkit.lang', 'zh'));
    await page.setViewport({ width: 1280, height: 900 });
    const reqs = track(page);
    await page.goto(`${BASE}/`, { waitUntil: 'networkidle0' });

    const dictReqs = reqs.filter(u => DICT.test(u));
    check(dictReqs.length === 0, `首页中文模式没有请求英文词典（实际 ${dictReqs.length} 个）`);

    const zh = await page.evaluate(() => ({
      title: document.title,
      lang: document.documentElement.lang,
      hasCards: document.querySelectorAll('.grid .card').length,
    }));
    check(/PixKit/.test(zh.title), `标题正常：${zh.title.slice(0, 24)}`);
    check(zh.lang === 'zh-CN', 'documentElement.lang 是 zh-CN');
    check(zh.hasCards >= 14, `工具卡片渲染正常（${zh.hasCards} 张）`);

    /* 工具页同样不该拉词典，而且功能要能用 */
    reqs.length = 0;
    await page.goto(`${BASE}/tools/json/`, { waitUntil: 'networkidle0' });
    check(reqs.filter(u => DICT.test(u)).length === 0, '工具页中文模式也没有请求词典');

    const worked = await page.evaluate(async () => {
      const ta = document.getElementById('input');
      ta.value = '{"b":1,"a":2}';
      ta.dispatchEvent(new Event('input', { bubbles: true }));
      await new Promise(r => setTimeout(r, 300));
      return document.getElementById('output').textContent;
    });
    check(/"b":\s*1/.test(worked), '中文模式下工具本身照常工作');

    /* ---------- 2. 点 EN：这时才拉词典，并且真的变英文 ---------- */
    log('\n[2] 切到英文（按需加载）');
    reqs.length = 0;
    await page.click('.langswitch button[data-lang="en"]');
    await page.waitForFunction(() => document.documentElement.lang === 'en', { timeout: 5000 });
    await sleep(400);

    const afterSwitch = reqs.filter(u => DICT.test(u));
    check(afterSwitch.length >= 1, `切换时才请求词典（${afterSwitch.length} 个文件）`);
    // 版本号由构建期注入，这里跑的是源码，断言放在 tests/build.mjs 里

    const en = await page.evaluate(() => ({
      title: document.title,
      outLabel: document.getElementById('outLabel').textContent,
      cjk: (() => {
        const out = [];
        const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        while (w.nextNode()) {
          const n = w.currentNode;
          if (!n.parentElement || ['SCRIPT', 'STYLE'].includes(n.parentElement.tagName)) continue;
          if (n.parentElement.closest('.langswitch')) continue;
          if (/[\u4e00-\u9fa5]/.test(n.nodeValue)) out.push(n.nodeValue.trim().slice(0, 30));
        }
        return out;
      })(),
    }));
    check(/JSON/.test(en.title) && !/[\u4e00-\u9fa5]/.test(en.title), `标题变英文：${en.title.slice(0, 40)}`);
    check(en.cjk.length === 0, en.cjk.length ? `切换后仍有中文：${en.cjk.slice(0, 3).join(' | ')}` : '切换后页面无残留中文');
    check(/Format|Output|Result/i.test(en.outLabel) || !/[\u4e00-\u9fa5]/.test(en.outLabel),
      `t() 生成的结果标签也翻了：${en.outLabel}`);

    /* ---------- 3. 切回中文：不该再请求一次 ---------- */
    log('\n[3] 切回中文');
    reqs.length = 0;
    await page.click('.langswitch button[data-lang="zh"]');
    await page.waitForFunction(() => document.documentElement.lang === 'zh-CN', { timeout: 5000 });
    await sleep(300);
    check(reqs.filter(u => DICT.test(u)).length === 0, '切回中文不重复下载词典');
    const backTitle = await page.evaluate(() => document.title);
    check(/格式化/.test(backTitle), `切回中文后标题还原：${backTitle.slice(0, 30)}`);

    await page.close();
  }

  /* ---------- 4. 英文首屏：词典必须在首屏就绪 ---------- */
  log('\n[4] 英文首屏（顶层 await）');
  {
    const page = await browser.newPage();
    await page.evaluateOnNewDocument(() => localStorage.setItem('pixkit.lang', 'en'));
    await page.setViewport({ width: 1280, height: 900 });
    const reqs = track(page);
    await page.goto(`${BASE}/tools/compress/`, { waitUntil: 'networkidle0' });

    check(reqs.filter(u => DICT.test(u)).length >= 1, '英文首屏会加载词典');

    const state = await page.evaluate(() => {
      const cjk = [];
      const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      while (w.nextNode()) {
        const n = w.currentNode;
        if (!n.parentElement || ['SCRIPT', 'STYLE'].includes(n.parentElement.tagName)) continue;
        if (n.parentElement.closest('.langswitch')) continue;
        if (/[\u4e00-\u9fa5]/.test(n.nodeValue)) cjk.push(n.nodeValue.trim().slice(0, 20));
      }
      return { title: document.title, lang: document.documentElement.lang, cjk };
    });
    check(state.lang === 'en', 'documentElement.lang 是 en');
    check(!/[\u4e00-\u9fa5]/.test(state.title), `英文标题：${state.title.slice(0, 40)}`);
    check(state.cjk.length === 0, state.cjk.length ? `英文首屏仍有中文：${state.cjk.slice(0, 3).join(' | ')}` : '英文首屏无中文残留');

    await page.close();
  }

  log('\n[5] 控制台');
  check(errors.length === 0, errors.length ? `有报错：${errors.slice(0, 3).join(' | ')}` : '无 JS 报错');
} finally {
  await browser.close();
}

log(`\n通过 ${pass} 项，失败 ${fail} 项`);
process.exit(fail ? 1 : 0);
