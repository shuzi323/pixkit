/* ============================================================
   随机密码生成器

   唯一的硬要求：随机数必须来自 crypto.getRandomValues。
   Math.random 是伪随机，观察若干输出就能推出内部状态，
   用它生成密码等于没有密码。
   ============================================================ */

import { toast, copyText } from './common.js';
import { t } from './i18n.js';

const $ = id => document.getElementById(id);

const lenInput = $('len');
const lenVal = $('lenVal');
const countSel = $('count');
const listEl = $('list');
const barFill = $('barFill');
const strengthText = $('strengthText');

const CHARS = {
  lower: 'abcdefghijklmnopqrstuvwxyz',
  upper: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
  digit: '0123456789',
  symbol: '!@#$%^&*()-_=+[]{};:,.?/',
};

// 0 与 O、1 与 l/I、| —— 抄写和口述时最容易错的一组
const AMBIGUOUS = new Set('0O1lI|');

const boxes = {
  lower: $('lower'),
  upper: $('upper'),
  digit: $('digit'),
  symbol: $('symbol'),
};

let current = [];

/* ---------------- 生成 ---------------- */

function pool() {
  let chars = '';
  for (const key of Object.keys(CHARS)) {
    if (boxes[key].checked) chars += CHARS[key];
  }
  if ($('noAmbiguous').checked) {
    chars = [...chars].filter(c => !AMBIGUOUS.has(c)).join('');
  }
  return chars;
}

/**
 * 拒绝采样：直接 % chars.length 会让靠前的字符概率略高。
 * 差异很小，但目标是密码，就不该有可测量的偏差。
 */
function randomChars(chars, n) {
  const size = chars.length;
  const limit = Math.floor(0x100000000 / size) * size;   // 能被 size 整除的上界
  const out = [];
  const buf = new Uint32Array(Math.max(n * 2, 16));

  while (out.length < n) {
    crypto.getRandomValues(buf);
    for (const v of buf) {
      if (v >= limit) continue;                          // 落在尾部区间，丢弃重来
      out.push(chars[v % size]);
      if (out.length === n) break;
    }
  }
  return out.join('');
}

function entropy(len, size) {
  return size > 1 ? len * Math.log2(size) : 0;
}

/** 按每秒 100 亿次离线爆破估算平均时间，返回 [数值, 单位] */
function crackTime(bits) {
  const seconds = Math.pow(2, bits - 1) / 1e10;
  if (seconds < 1) return ['<1', 's'];
  if (seconds < 60) return [Math.round(seconds), 's'];
  if (seconds < 3600) return [Math.round(seconds / 60), 'min'];
  if (seconds < 86400) return [Math.round(seconds / 3600), 'h'];
  const days = seconds / 86400;
  if (days < 365) return [Math.round(days), 'd'];
  const years = days / 365;
  if (years > 1e4) return null;                          // 数值已经没有意义了
  return [Math.round(years), 'y'];
}

/* ---------------- 渲染 ---------------- */

function render() {
  const chars = pool();

  if (!chars) {
    listEl.innerHTML = `<div class="pw-empty">${t('至少要选择一类字符')}</div>`;
    barFill.style.width = '0%';
    strengthText.textContent = '';
    return;
  }

  const len = +lenInput.value;
  const n = +countSel.value;
  current = Array.from({ length: n }, () => randomChars(chars, len));

  listEl.innerHTML = current.map((pw, i) => `
    <div class="pw-row">
      <span class="pw-row__idx">${i + 1}</span>
      <code class="pw-row__text">${pw.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')}</code>
      <button class="mini-btn" data-copy="${i}" type="button">${t('复制')}</button>
    </div>
  `).join('');

  const bits = entropy(len, chars.length);
  const level = bits < 45 ? 'weak' : bits < 65 ? 'mid' : bits < 90 ? 'strong' : 'best';
  const label = { weak: t('弱'), mid: t('一般'), strong: t('强'), best: t('很强') }[level];

  barFill.className = `is-${level}`;
  barFill.style.width = `${Math.min(100, (bits / 110) * 100).toFixed(1)}%`;

  const crack = crackTime(bits);
  const crackLine = crack
    ? t('暴力破解约需 {time}', { time: `${crack[0]} ${crack[1]}` })
    : t('按这个速度，实际无法破解');

  strengthText.innerHTML =
    `<strong class="pw-level is-${level}">${label}</strong>` +
    `<span>${t('熵 {bits} 比特 · 字符集 {size} 个', { bits: bits.toFixed(1), size: chars.length })}</span>` +
    `<span>${crackLine}</span>`;
}

/* ---------------- 事件 ---------------- */

lenInput.addEventListener('input', () => {
  lenVal.textContent = lenInput.value;
  render();
});

[countSel, $('noAmbiguous'), ...Object.values(boxes)].forEach(el =>
  el.addEventListener('change', render)
);

listEl.addEventListener('click', async e => {
  const btn = e.target.closest('button[data-copy]');
  if (!btn) return;
  const pw = current[+btn.dataset.copy];
  if (!pw) return;
  const ok = await copyText(pw);
  toast(ok ? t('已复制') : t('剪贴板被拒绝，请手动选择复制'));
});

$('regenBtn').addEventListener('click', render);

$('copyAllBtn').addEventListener('click', async () => {
  if (!current.length) return;
  const ok = await copyText(current.join('\n'));
  toast(ok ? t('已复制 {n} 个密码', { n: current.length }) : t('剪贴板被拒绝，请手动选择复制'));
});

render();
