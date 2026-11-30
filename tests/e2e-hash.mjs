/**
 * 文件与文本哈希端到端测试
 *
 * 手写哈希最容易错的地方是「差一个字节也不会报错，只是结果全错」——
 * 所以这里的断言全部是具体值：公开向量 + 和浏览器原生 crypto.subtle 对账 +
 * 和 Node 的 createHash 对账（文件走的是分块流式路径，和文本的一次性路径不同）。
 */

import puppeteer from 'puppeteer-core';
import { createHash } from 'crypto';
import { writeFileSync, mkdirSync } from 'fs';
import path from 'path';
import { BASE, LAUNCH, CACHE, log, ok } from './env.mjs';

let pass = 0;
let fail = 0;
const check = (cond, msg) => { cond ? pass++ : fail++; ok(cond, msg); };
const sleep = ms => new Promise(r => setTimeout(r, ms));

/* 造两个测试文件：一个小、一个大到跨多个 1MB 分块 */
mkdirSync(CACHE, { recursive: true });
const small = path.join(CACHE, 'hash-small.bin');
const big = path.join(CACHE, 'hash-big.bin');

const smallBuf = Buffer.from('hello pixkit 你好\n');
const bigBuf = Buffer.alloc(2.5 * 1024 * 1024);
for (let i = 0; i < bigBuf.length; i++) bigBuf[i] = (i * 7 + 13) & 0xff;

writeFileSync(small, smallBuf);
writeFileSync(big, bigBuf);

const hashOf = (algorithm, buf) => createHash(algorithm).update(buf).digest('hex');

const browser = await puppeteer.launch(LAUNCH);

try {
  const page = await browser.newPage();
  await page.evaluateOnNewDocument(() => { try { localStorage.setItem('pixkit.lang', 'zh'); } catch {} });
  await page.setViewport({ width: 1280, height: 1000 });

  const errors = [];
  page.on('pageerror', e => errors.push('PAGEERROR: ' + e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push('CONSOLE: ' + m.text()); });

  // 记录请求体大小，用来证明文件内容没被发出去
  const uploads = [];
  page.on('request', r => {
    if (r.method() !== 'GET') uploads.push(r.method() + ' ' + r.url());
  });

  await page.goto(`${BASE}/tools/hash/`, { waitUntil: 'networkidle0' });

  const rowValue = (alg) => page.$eval(`.hash-row[data-alg="${alg}"] .hash-row__val`, el => el.textContent.trim());
  const setText = async v => {
    await page.$eval('#text', (el, val) => {
      el.value = val;
      el.dispatchEvent(new Event('input', { bubbles: true }));
    }, v);
    await sleep(320);  // 防抖 160ms + SHA-512 异步
  };

  /* ---------- 1. 文本：公开向量 ---------- */
  log('\n[1] 文本哈希');

  check(await rowValue('MD5') === 'd41d8cd98f00b204e9800998ecf8427e', `空文本 MD5 = d41d8cd9…（实测 ${(await rowValue('MD5')).slice(0, 8)}）`);
  check(await rowValue('SHA-256') === 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855', '空文本 SHA-256 = e3b0c442…');

  await setText('abc');
  check(await rowValue('MD5') === '900150983cd24fb0d6963f7d28e17f72', 'MD5("abc") 与 RFC 1321 一致');
  check(await rowValue('SHA-1') === 'a9993e364706816aba3e25717850c26c9cd0d89d', 'SHA-1("abc") 与 FIPS 180 一致');
  check(await rowValue('SHA-256') === 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad', 'SHA-256("abc") 与 FIPS 180 一致');

  // SHA-512 走原生实现，直接和它自己对账（同时验证异步结果确实填进去了）
  const sha512 = await rowValue('SHA-512');
  const ref512 = await page.evaluate(async () => {
    const buf = await crypto.subtle.digest('SHA-512', new TextEncoder().encode('abc'));
    return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
  });
  check(sha512 === ref512, `SHA-512 与 crypto.subtle 一致（${sha512.slice(0, 12)}…）`);

  /* 中文：确认走的是 UTF-8 字节而不是 UTF-16 */
  await setText('你好，PixKit');
  const zh = await page.evaluate(async () => {
    const bytes = new TextEncoder().encode('你好，PixKit');
    const d = async a => [...new Uint8Array(await crypto.subtle.digest(a, bytes))]
      .map(b => b.toString(16).padStart(2, '0')).join('');
    return { s256: await d('SHA-256'), s1: await d('SHA-1') };
  });
  check(await rowValue('SHA-256') === zh.s256, '中文文本按 UTF-8 计算（SHA-256 与原生一致）');
  check(await rowValue('SHA-1') === zh.s1, '中文文本 SHA-1 与原生一致');

  /* ---------- 2. 复制 ---------- */
  log('\n[2] 复制');
  const ctx = page.browserContext();
  await ctx.overridePermissions(BASE, ['clipboard-read', 'clipboard-write']);

  await setText('abc');
  await page.click('.hash-row[data-alg="MD5"] [data-copy]');
  await sleep(150);
  check(await page.evaluate(() => navigator.clipboard.readText()) === '900150983cd24fb0d6963f7d28e17f72', '单条复制内容正确');

  await page.click('#copyAllBtn');
  await sleep(200);
  const all = await page.evaluate(() => navigator.clipboard.readText());
  check(/^MD5: 90015098/m.test(all) && /SHA-512: /.test(all) && all.split('\n').length === 4, '复制全部给出 4 行带算法名');

  /* ---------- 3. 文件：流式路径 ---------- */
  log('\n[3] 文件哈希（分块流式）');
  await page.click('#modeTabs .fmt-tab[data-mode="file"]');
  await sleep(150);

  await (await page.$('#fileInput')).uploadFile(small, big);
  await page.waitForFunction(
    () => document.querySelectorAll('.file-hash').length === 2
      && !document.querySelector('.file-hash .hash-row.is-busy'),
    { timeout: 30000 },
  );
  await sleep(200);

  const cards = await page.evaluate(() => [...document.querySelectorAll('.file-hash')].map(card => {
    const rows = [...card.querySelectorAll('.hash-row')];
    const val = alg => rows.find(r => r.dataset.alg === alg)?.querySelector('.hash-row__val').textContent.trim();
    return { name: card.querySelector('.file-hash__name').textContent, md5: val('MD5'), sha256: val('SHA-256') };
  }));

  const smallCard = cards.find(c => c.name === 'hash-small.bin');
  const bigCard = cards.find(c => c.name === 'hash-big.bin');
  check(!!smallCard && !!bigCard, '两个文件都出现在列表里');
  check(smallCard.md5 === hashOf('md5', smallBuf), '小文件 MD5 与 Node 一致');
  check(smallCard.sha256 === hashOf('sha256', smallBuf), '小文件 SHA-256 与 Node 一致（跨 UTF-8 文件名与内容）');
  check(bigCard.md5 === hashOf('md5', bigBuf), '2.5MB 文件 MD5 一致（跨 3 个分块）');
  check(bigCard.sha256 === hashOf('sha256', bigBuf), '2.5MB 文件 SHA-256 一致');

  /* SHA-1 开关：勾上之后要补算出来 */
  await page.click('#withSha1');
  await page.waitForFunction(
    () => [...document.querySelectorAll('.file-hash')].every(c => c.querySelectorAll('.hash-row').length === 3)
      && !document.querySelector('.hash-row.is-busy'),
    { timeout: 30000 },
  );
  const sha1Now = await page.$eval('.file-hash .hash-row[data-alg="SHA-1"] .hash-row__val', el => el.textContent.trim());
  check(sha1Now === hashOf('sha1', smallBuf), '勾选后补算出 SHA-1，值与 Node 一致');

  /* ---------- 4. 校验值比对 ---------- */
  log('\n[4] 校验值比对');

  await page.$eval('#expect', (el, v) => {
    el.value = v;
    el.dispatchEvent(new Event('input', { bubbles: true }));
  }, hashOf('sha256', smallBuf));
  await sleep(200);
  const hitState = await page.evaluate(() => ({
    cls: document.getElementById('verifyOut').className,
    text: document.getElementById('verifyOut').textContent,
    hits: document.querySelectorAll('.hash-row.is-hit').length,
  }));
  check(/is-ok/.test(hitState.cls), `匹配时给出绿色结论：${hitState.text.slice(0, 30)}`);
  check(hitState.hits === 1, `命中的那一行被标出来（${hitState.hits} 行）`);

  // 整行格式：`hash  file.bin`，应该也能识别
  await page.$eval('#expect', (el, v) => {
    el.value = v;
    el.dispatchEvent(new Event('input', { bubbles: true }));
  }, `${hashOf('sha256', smallBuf)}  hash-small.bin`);
  await sleep(200);
  check(/is-ok/.test(await page.$eval('#verifyOut', el => el.className)), '整行粘贴（含文件名）也能识别');

  // 大小写不敏感
  await page.$eval('#expect', (el, v) => {
    el.value = v;
    el.dispatchEvent(new Event('input', { bubbles: true }));
  }, hashOf('md5', bigBuf).toUpperCase());
  await sleep(200);
  check(/is-ok/.test(await page.$eval('#verifyOut', el => el.className)), '大写校验值也能匹配');

  // 不匹配
  await page.$eval('#expect', (el, v) => {
    el.value = v;
    el.dispatchEvent(new Event('input', { bubbles: true }));
  }, 'f'.repeat(64));
  await sleep(200);
  const bad = await page.evaluate(() => ({
    cls: document.getElementById('verifyOut').className,
    text: document.getElementById('verifyOut').textContent,
  }));
  check(/is-bad/.test(bad.cls), `不匹配时给出红色结论：${bad.text.slice(0, 26)}`);

  /* ---------- 5. 删除与隐私 ---------- */
  log('\n[5] 删除与隐私');

  await page.click('.file-hash [data-remove]');
  await sleep(150);
  check((await page.$$('.file-hash')).length === 1, '删除一个文件后列表只剩 1 个');

  check(uploads.length === 0, `没有任何非 GET 请求（文件内容没被发出去）共 ${uploads.length} 个`);

  const sentBytes = await page.evaluate(() => performance.getEntriesByType('resource')
    .filter(r => r.initiatorType && r.transferSize > 0)
    .reduce((n, r) => n + r.transferSize, 0));
  check(sentBytes < 2 * 1024 * 1024, `页面自身加载约 ${(sentBytes / 1024).toFixed(0)}KB，没有随文件大小增长`);

  log('\n[6] 控制台');
  check(errors.length === 0, errors.length ? `有报错：${errors.slice(0, 3).join(' | ')}` : '无 JS 报错');
} finally {
  await browser.close();
}

log(`\n通过 ${pass} 项，失败 ${fail} 项`);
process.exit(fail ? 1 : 0);
