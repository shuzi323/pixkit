/**
 * 文本编解码端到端测试
 *
 * 这类工具的失败方式是「静默给出错误结果」：Base64 少一个补位、URL 该转义的没转义，
 * 页面都不会报错，只是结果不能用。所以断言全部比具体字符串，不看页面能否打开。
 */

import puppeteer from 'puppeteer-core';
import { BASE, LAUNCH, log, ok } from './env.mjs';

let pass = 0;
let fail = 0;
const check = (cond, msg) => { cond ? pass++ : fail++; ok(cond, msg); };

const sleep = ms => new Promise(r => setTimeout(r, ms));

const browser = await puppeteer.launch(LAUNCH);

try {
  const page = await browser.newPage();
  await page.evaluateOnNewDocument(() => { try { localStorage.setItem('pixkit.lang', 'zh'); } catch {} });
  await page.setViewport({ width: 1280, height: 1000 });

  const errors = [];
  page.on('pageerror', e => errors.push('PAGEERROR: ' + e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push('CONSOLE: ' + m.text()); });

  // 记录所有网络请求，用来证明「空 token 时统计脚本不发请求」
  const reqs = [];
  page.on('request', r => reqs.push(r.url()));

  await page.goto(`${BASE}/tools/encode/`, { waitUntil: 'networkidle0' });

  const setText = async v => {
    await page.$eval('#input', (el, val) => {
      el.value = val;
      el.dispatchEvent(new Event('input', { bubbles: true }));
    }, v);
    await sleep(220); // 页面里有 120ms 防抖
  };
  const out = () => page.$eval('#output', el => el.textContent);
  const errText = () => page.$eval('#err', el => (el.classList.contains('hidden') ? '' : el.textContent.trim()));
  const pick = async (sel, attr, val) => {
    await page.click(`${sel} .fmt-tab[data-${attr}="${val}"]`);
    await sleep(120);
  };

  log('\n[1] Base64 编码 / 解码');

  await setText('你好');
  check(await out() === '5L2g5aW9', `「你好」→ 5L2g5aW9（实测 ${await out()}）`);

  await setText('a');
  check(await out() === 'YQ==', '单字符带补位等号');

  await pick('#dirTabs', 'dir', 'dec');
  await setText('5L2g5aW9');
  check(await out() === '你好', '5L2g5aW9 → 你好（UTF-8 还原）');

  // 补位可以省略：解码端要自己补回来
  await setText('5L2g5aW9');
  await setText('YQ');
  check(await out() === 'a', '省略补位等号也能解码');

  await setText('5L2g\n5aW9');
  check(await out() === '你好', '中间有换行也能解码（邮件里常见的折行）');

  log('\n[2] URL 安全变体');

  await pick('#dirTabs', 'dir', 'enc');
  await page.click('#urlSafe');
  await sleep(150);
  await setText('???');
  const safe = await out();
  check(safe === 'Pz8_', `??? → Pz8_（实测 ${safe}）`);
  check(!/[/+=]/.test(safe), 'URL 安全变体里没有 + / =');

  await page.click('#urlSafe'); // 关掉
  await sleep(150);
  await setText('???');
  check(/[/=]/.test(await out()), '关掉后恢复标准 Base64（含 / 或 =）');

  log('\n[3] 失败要说清原因，不能吐乱码');

  await pick('#dirTabs', 'dir', 'dec');
  await setText('这不是base64');
  const e1 = await errText();
  check(e1.length > 0 && (await out()) === '', '非法字符 → 有错误提示且输出为空');
  check(/Base64/.test(e1), `错误提示点明是 Base64 的问题：${e1.slice(0, 30)}`);

  await setText('//8=');
  const e2 = await errText();
  check(/不是|UTF-8/.test(e2), `解出非 UTF-8 字节时说明原因：${e2.slice(0, 30)}`);
  check(!/�/.test(await out()), '没有把乱码字符塞给用户');

  await setText('5L2g5aW9');
  check((await errText()) === '', '改回合法输入后错误提示消失');

  log('\n[4] URL 编码的三种范围');

  await pick('#modeTabs', 'mode', 'url');
  await pick('#dirTabs', 'dir', 'enc');

  await setText('a b&c=d');
  check(await out() === 'a%20b%26c%3Dd', `参数值：& = 也转义（实测 ${await out()}）`);

  await page.select('#urlScope', 'full');
  await sleep(150);
  await setText('https://x.test/a b?c=d&e=f');
  const full = await out();
  check(full === 'https://x.test/a%20b?c=d&e=f', `整条链接：保留 ? & =（实测 ${full}）`);

  await page.select('#urlScope', 'form');
  await sleep(150);
  await setText('a b');
  check(await out() === 'a+b', '表单格式：空格转 +');

  await pick('#dirTabs', 'dir', 'dec');
  await setText('a+b');
  check(await out() === 'a b', '表单解码：+ 还原成空格');

  await page.select('#urlScope', 'component');
  await sleep(150);
  await setText('%E4%BD%A0%E5%A5%BD');
  check(await out() === '你好', 'URL 解码中文');

  await setText('%ZZ');
  check((await errText()).length > 0, '非法百分号编码有提示');

  await setText('100%');
  check((await errText()).length > 0, '孤立的 % 也被拦下来');

  log('\n[5] HTML 实体');

  await pick('#modeTabs', 'mode', 'html');
  await pick('#dirTabs', 'dir', 'enc');

  await setText('<b>&"\'');
  const html = await out();
  check(html === '&lt;b&gt;&amp;&quot;&#39;', `五个特殊字符都转义（实测 ${html}）`);

  // 默认会把非 ASCII 转成数字实体
  await setText('你好');
  check(await out() === '&#20320;&#22909;', `默认把中文转成数字实体（实测 ${await out()}）`);

  await page.click('#asciiOnly');
  await sleep(150);
  await setText('你好');
  check(await out() === '你好', '勾选后中文原样保留');

  await setText('😀');
  const emoji = await out();
  check(emoji === '😀', '勾选时 emoji 也原样保留');

  await page.click('#asciiOnly');
  await sleep(150);
  await setText('😀');
  check(await out() === '&#128512;', `emoji 按完整码位转成一个实体（实测 ${await out()}）`);

  await pick('#dirTabs', 'dir', 'dec');
  await setText('&lt;b&gt;&amp;&quot;&#39;');
  check(await out() === '<b>&"\'', '实体反转义');

  await setText('&#x4f60;&#22909;');
  check(await out() === '你好', '十六进制与十进制实体都认');

  await setText('&nbsp;');
  check((await out()).charCodeAt(0) === 160, '&nbsp; 解成 U+00A0 而不是普通空格');

  await setText('&foo; &');
  check(await out() === '&foo; &', '不认识的实体原样保留，不吞字符');

  log('\n[6] 其他交互');

  await pick('#modeTabs', 'mode', 'base64');
  await pick('#dirTabs', 'dir', 'enc');
  await page.click('#sampleBtn');
  await sleep(200);
  const sampleOut = await out();
  check(sampleOut.length > 0, '示例按钮能填入并出结果');

  // 用作输入：结果回到输入框，方向翻转，再转一次应还原
  await page.click('#swapBtn');
  await sleep(250);
  check(await page.$eval('#input', el => el.value) === sampleOut, '结果被放回输入框');
  check(await page.$eval('#dirTabs .is-active', el => el.dataset.dir) === 'dec', '方向自动翻成解码');
  check((await out()).startsWith('你好'), '再解一次回到原文（往返无损）');

  const stats = await page.$eval('#stats', el => el.textContent);
  check(/字符/.test(stats) && /字节/.test(stats), '统计条显示字符数与字节数');

  await page.click('#clearBtn');
  await sleep(150);
  check((await out()) === '' && (await page.$eval('#input', el => el.value)) === '', '清空');

  // 复制
  const ctx = page.browserContext();
  await ctx.overridePermissions(BASE, ['clipboard-read', 'clipboard-write']);
  await page.click('#sampleBtn');
  await sleep(200);
  await page.click('#copyBtn');
  await sleep(200);
  const clip = await page.evaluate(() => navigator.clipboard.readText());
  check(clip === (await out()), '复制到剪贴板的内容与结果一致');

  log('\n[7] 统计脚本与隐私');

  check(!reqs.some(u => u.includes('cloudflareinsights')), 'token 为空时统计脚本不发任何请求');
  const anScript = await page.evaluate(() =>
    [...document.querySelectorAll('script')].some(s => (s.getAttribute('src') || '').includes('analytics.js')));
  check(anScript, '统计脚本入口标签存在（填了 token 就生效）');

  await page.goto(`${BASE}/privacy/`, { waitUntil: 'networkidle0' });
  const priv = await page.evaluate(() => ({
    h1: document.querySelector('h1')?.textContent.trim(),
    hasAnalytics: document.body.innerText.includes('Cloudflare Web Analytics'),
    hasContact: /mailto:|github\.com/i.test(document.body.innerText)
      || !!document.querySelector('a[href^="mailto:"]'),
    favicon: !!document.querySelector('link[rel="canonical"]'),
  }));
  check(priv.h1 === '隐私政策', '隐私页标题正确');
  check(priv.hasAnalytics, '隐私页写明了统计服务与范围');
  check(!priv.hasContact, '隐私页不含邮箱或仓库链接（不暴露个人信息）');
  check(priv.favicon, '隐私页有 canonical，可被单独收录');

  log('\n[8] 控制台');

  check(errors.length === 0, errors.length ? `有报错：${errors.slice(0, 3).join(' | ')}` : '无 JS 报错');
} finally {
  await browser.close();
}

log(`\n通过 ${pass} 项，失败 ${fail} 项`);
process.exit(fail ? 1 : 0);
