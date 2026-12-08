/**
 * 密码生成器 + 文本对比 的端到端测试
 *
 * 这两个工具的共同点：算错了不会报错，只会静默给出错误结果 ——
 * 一个弱密码看起来和强密码一样正常，一份错的 diff 也不会报错。
 * 所以断言都落在具体数值上，不看"页面能不能打开"。
 */

import puppeteer from 'puppeteer-core';
import { BASE, LAUNCH, log, ok } from './env.mjs';

let pass = 0;
let fail = 0;
const check = (cond, msg) => { cond ? pass++ : fail++; ok(cond, msg); };

const browser = await puppeteer.launch(LAUNCH);

try {
  const page = await browser.newPage();
  await page.evaluateOnNewDocument(() => { try { localStorage.setItem('pixkit.lang', 'zh'); } catch {} });
  await page.setViewport({ width: 1280, height: 1000 });

  const errors = [];
  page.on('pageerror', e => errors.push('PAGEERROR: ' + e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push('CONSOLE: ' + m.text()); });

  /* ================= 密码生成器 ================= */

  log('\n[密码] 默认与长度');
  await page.goto(`${BASE}/tools/password/`, { waitUntil: 'networkidle0' });

  const readPw = () => page.$$eval('.pw-row__text', els => els.map(e => e.textContent));

  let pws = await readPw();
  check(pws.length === 3, `默认生成 3 个（实际 ${pws.length}）`);
  check(pws.every(p => p.length === 20), `默认长度 20（实际 ${pws[0]?.length}）`);
  check(new Set(pws).size === 3, '三个密码互不相同');

  // 默认不带符号：不少老旧系统的表单会过滤特殊字符，注册时直接失败
  const defaults = await page.evaluate(() => ({
    lower: document.getElementById('lower').checked,
    symbol: document.getElementById('symbol').checked,
  }));
  check(defaults.lower && !defaults.symbol, '默认勾选字母数字、不勾符号');
  check(pws.every(p => /^[A-Za-z0-9]+$/.test(p)), '默认生成的密码只含字母和数字');

  log('\n[密码] 改长度');
  await page.$eval('#len', el => {
    el.value = '32';
    el.dispatchEvent(new Event('input', { bubbles: true }));
  });
  pws = await readPw();
  check(pws.every(p => p.length === 32), `长度 32 生效（实际 ${pws[0]?.length}）`);

  log('\n[密码] 字符集开关');
  await page.evaluate(() => {
    for (const id of ['lower', 'upper', 'symbol']) {
      const el = document.getElementById(id);
      el.checked = false;
      el.dispatchEvent(new Event('change', { bubbles: true }));
    }
  });
  pws = await readPw();
  check(pws.every(p => /^[0-9]+$/.test(p)), '只留数字时结果全为数字');

  await page.evaluate(() => {
    const el = document.getElementById('lower');
    el.checked = true;
    el.dispatchEvent(new Event('change', { bubbles: true }));
  });
  pws = await readPw();
  check(pws.every(p => /^[0-9a-z]+$/.test(p)), '切回小写 + 数字后只含这两类');

  log('\n[密码] 排除易混字符');
  await page.evaluate(() => {
    const amb = document.getElementById('noAmbiguous');
    amb.checked = true;
    amb.dispatchEvent(new Event('change', { bubbles: true }));
    // 数字和小写里才有 0/1/l，正是要排除的对象
  });
  await page.$eval('#len', el => {
    el.value = '64';
    el.dispatchEvent(new Event('input', { bubbles: true }));
  });
  await page.select('#count', '10');
  await page.evaluate(() => document.getElementById('count').dispatchEvent(new Event('change', { bubbles: true })));
  pws = await readPw();
  const ambiguous = '0O1lI|';
  check(pws.length === 10, `生成数量切到 10（实际 ${pws.length}）`);
  check(pws.every(p => ![...p].some(c => ambiguous.includes(c))), '64 位 ×10 个，没有任何易混字符');

  log('\n[密码] 空字符集');
  await page.evaluate(() => {
    for (const id of ['lower', 'upper', 'digit', 'symbol']) {
      const el = document.getElementById(id);
      el.checked = false;
      el.dispatchEvent(new Event('change', { bubbles: true }));
    }
  });
  const emptyMsg = await page.$eval('.pw-empty', el => el.textContent.trim()).catch(() => '');
  check(/至少要选择一类字符/.test(emptyMsg), `全部取消后有提示：${emptyMsg}`);
  check((await readPw()).length === 0, '没有输出无效密码');

  log('\n[密码] 熵与强度');
  const setup = async (len, sets) => {
    await page.evaluate(({ len, sets }) => {
      for (const id of ['lower', 'upper', 'digit', 'symbol']) {
        const el = document.getElementById(id);
        el.checked = sets.includes(id);
        el.dispatchEvent(new Event('change', { bubbles: true }));
      }
      const amb = document.getElementById('noAmbiguous');
      amb.checked = false;
      const L = document.getElementById('len');
      L.value = String(len);
      L.dispatchEvent(new Event('input', { bubbles: true }));
    }, { len, sets });
    return page.$eval('#strengthText', el => el.textContent.replace(/\s+/g, ' ').trim());
  };

  const weak = await setup(6, ['digit']);
  const strong = await setup(24, ['lower', 'upper', 'digit', 'symbol']);
  const bitsOf = s => parseFloat(s.match(/([\d.]+) 比特/)?.[1] || '0');
  check(bitsOf(weak) > 0 && bitsOf(strong) > bitsOf(weak) * 2, `熵随长度/字符集上升（${bitsOf(weak)} → ${bitsOf(strong)}）`);
  check(/弱/.test(weak), `6 位纯数字判为弱：${weak.slice(0, 24)}…`);
  check(/很强|强/.test(strong), `24 位四类字符判为强：${strong.slice(0, 24)}…`);

  log('\n[密码] 随机性来源');
  // 把 Math.random 换成计数器：任何调用都记下来，但不影响运行
  await page.evaluate(() => {
    window.__randCalls = 0;
    const orig = Math.random;
    Math.random = function (...a) { window.__randCalls++; return orig.apply(Math, a); };
  });
  await page.evaluate(() => document.getElementById('regenBtn').click());
  const randCalls = await page.evaluate(() => window.__randCalls);
  check(randCalls === 0, `生成过程没碰 Math.random（调用 ${randCalls} 次）`);

  log('\n[密码] 复制');
  const ctx = page.browserContext();
  await ctx.overridePermissions(BASE, ['clipboard-read', 'clipboard-write']);
  await page.click('.pw-row button[data-copy="0"]');
  await new Promise(r => setTimeout(r, 300));
  const clip = await page.evaluate(() => navigator.clipboard.readText());
  const firstPw = (await readPw())[0];
  check(clip === firstPw, '点击复制后剪贴板内容与显示一致');

  /* ================= 文本对比 ================= */

  log('\n[对比] 相同内容');
  await page.goto(`${BASE}/tools/diff/`, { waitUntil: 'networkidle0' });

  const fill = async (l, r) => {
    await page.evaluate(({ l, r }) => {
      const a = document.getElementById('left');
      const b = document.getElementById('right');
      a.value = l;
      b.value = r;
      a.dispatchEvent(new Event('input', { bubbles: true }));
      b.dispatchEvent(new Event('input', { bubbles: true }));
    }, { l, r });
    await new Promise(res => setTimeout(res, 450));
    return page.evaluate(() => ({
      del: document.querySelectorAll('.diff-row.is-del').length,
      ins: document.querySelectorAll('.diff-row.is-ins').length,
      eq: document.querySelectorAll('.diff-row.is-eq').length,
      marks: document.querySelectorAll('.diff-code mark').length,
      stats: document.getElementById('stats').textContent.replace(/\s+/g, ' ').trim(),
    }));
  };

  let r = await fill('a\nb\nc', 'a\nb\nc');
  check(r.del === 0 && r.ins === 0 && r.eq === 3, `完全相同时无差异（${r.eq} 行相同）`);
  check(/一致/.test(r.stats), `统计显示一致：${r.stats}`);

  log('\n[对比] 单行修改');
  r = await fill('第一行\n会议时间 14:00\n第三行', '第一行\n会议时间 15:30\n第三行');
  check(r.del === 1 && r.ins === 1, `一行改一行：-${r.del} +${r.ins}`);
  check(r.eq === 2, `未变行 ${r.eq}`);
  check(r.marks >= 2, `改动处字符级高亮（${r.marks} 段）`);

  const markText = await page.$$eval('.diff-code mark', els => els.map(e => e.textContent).join(''));
  const delLine = await page.$eval('.diff-row.is-del .diff-code', el => el.textContent);
  check(delLine.includes('14:00'), `删除行原文完整保留：${delLine}`);
  // 只有真正不同的字符被标出来，':' 和 '0' 这种相同的字符不该染色
  check(markText.length > 0 && markText.length < delLine.length, `只高亮改动部分（${markText.length} < ${delLine.length} 字符）`);
  check(/^[0-9:]+$/.test(markText), `高亮内容就是被改掉的数字：${markText}`);

  log('\n[对比] 纯新增与纯删除');
  r = await fill('a\nb', 'a\nb\nc');
  check(r.del === 0 && r.ins === 1, `末尾新增一行（-${r.del} +${r.ins}）`);
  r = await fill('a\nb\nc', 'a\nc');
  check(r.del === 1 && r.ins === 0, `中间删掉一行（-${r.del} +${r.ins}）`);

  const ln = await page.evaluate(() => {
    const row = document.querySelector('.diff-row.is-del');
    return [...row.querySelectorAll('.diff-ln')].map(td => td.textContent.trim());
  });
  check(ln[0] === '2' && ln[1] === '', `删除行只显示原行号（${JSON.stringify(ln)}）`);

  log('\n[对比] 忽略选项');
  r = await fill('Hello World', 'hello world');
  check(r.del === 1 && r.ins === 1, `大小写不同算差异（-${r.del} +${r.ins}）`);
  await page.click('#ignoreCase');
  await new Promise(res => setTimeout(res, 350));
  r = await page.evaluate(() => ({
    del: document.querySelectorAll('.diff-row.is-del').length,
    ins: document.querySelectorAll('.diff-row.is-ins').length,
  }));
  check(r.del === 0 && r.ins === 0, '勾选忽略大小写后视为相同');
  await page.click('#ignoreCase');

  r = await fill('a\n   b', 'a\nb');
  check(r.del === 1, `缩进不同算差异（-${r.del}）`);
  await page.click('#ignoreSpace');
  await new Promise(res => setTimeout(res, 350));
  r = await page.evaluate(() => ({
    del: document.querySelectorAll('.diff-row.is-del').length,
    ins: document.querySelectorAll('.diff-row.is-ins').length,
  }));
  check(r.del === 0 && r.ins === 0, '勾选忽略空白后视为相同');
  await page.click('#ignoreSpace');

  log('\n[对比] 交换与示例');
  await fill('左', '右');
  await page.click('#swapBtn');
  await new Promise(res => setTimeout(res, 350));
  const sides = await page.evaluate(() => ({
    l: document.getElementById('left').value,
    r: document.getElementById('right').value,
  }));
  check(sides.l === '右' && sides.r === '左', `交换两侧生效（${sides.l} / ${sides.r}）`);

  await page.click('#sampleBtn');
  await new Promise(res => setTimeout(res, 400));
  const sampleStat = await page.$eval('#stats', el => el.textContent.replace(/\s+/g, ' ').trim());
  check(/\+\d/.test(sampleStat) && /−\d/.test(sampleStat), `示例能算出差异：${sampleStat}`);

  log('\n[对比] 大文本保护');
  const big = Array.from({ length: 9000 }, (_, i) => `line ${i}`).join('\n');
  await page.evaluate(text => {
    document.getElementById('left').value = text;
    document.getElementById('right').value = text + '\nend';
    document.getElementById('left').dispatchEvent(new Event('input', { bubbles: true }));
  }, big);
  await new Promise(res => setTimeout(res, 400));
  const warn = await page.$eval('.diff-empty', el => el.textContent).catch(() => '');
  check(/8000|超出/.test(warn), `超长文本有提示而不是卡死：${warn.slice(0, 30)}`);

  check(errors.length === 0, errors.length ? `控制台错误：${errors.slice(0, 3).join(' | ')}` : '控制台无错误');
} finally {
  await browser.close();
}

log(`\n${fail === 0 ? '✓ 密码与对比全部通过' : '✗ 有失败项'}：${pass} 项通过，${fail} 项失败\n`);
process.exit(fail === 0 ? 0 : 1);
