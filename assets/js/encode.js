/* ============================================================
   文本编解码：Base64 / URL / HTML 实体

   三条原则：
   1. 一律走 UTF-8 字节，不用 encodeURIComponent 绕 btoa —— 后者对
      emoji 和生僻字会出错（代理对被拆成两半）。
   2. 解码失败要说清楚失败在哪一步，而不是吐一堆 �。
   3. 空输入不报错，只是没有结果 —— 用户刚打开页面时不该看到红框。
   ============================================================ */

import { toast, copyText, esc } from './common.js';
import { t } from './i18n.js';

const $ = id => document.getElementById(id);

const input = $('input');
const output = $('output');
const inLabel = $('inLabel');
const outLabel = $('outLabel');
const errBox = $('err');
const stats = $('stats');
const modeTabs = $('modeTabs');
const dirTabs = $('dirTabs');
const optBase64 = $('optBase64');
const optUrl = $('optUrl');
const optHtml = $('optHtml');
const urlSafe = $('urlSafe');
const urlScope = $('urlScope');
const asciiOnly = $('asciiOnly');

const state = { mode: 'base64', dir: 'enc' };

const MODE_NAME = { base64: 'Base64', url: 'URL', html: 'HTML 实体' };

const SAMPLE = {
  'base64:enc': '你好，PixKit 👋',
  'base64:dec': '5L2g5aW977yMUGl4S2l0IPCfkYs=',
  'url:enc': 'https://pixkit.1573834694.workers.dev/?q=你好 世界&page=1',
  'url:dec': 'q=%E4%BD%A0%E5%A5%BD&page=1',
  'html:enc': '<a href="?q=1&lang=zh">链接</a> & 说明',
  'html:dec': '&lt;a href=&quot;?q=1&amp;lang=zh&quot;&gt;链接&lt;/a&gt;',
};

/** 带错误码的异常：UI 层据此给出可读的说明 */
class ConvError extends Error {
  constructor(code) {
    super(code);
    this.code = code;
  }
}

const MSG = {
  BAD_CHARS: '这段内容里有不属于 Base64 的字符，只允许 A–Z a–z 0–9 + / - _ =',
  BAD_PAD: '不是合法的 Base64：长度对不上，补位等号可能被改动过',
  BAD_B64: 'Base64 解析失败，检查中间有没有被插入换行以外的字符',
  NOT_TEXT: '解出来的字节不是 UTF-8 文本，可能是图片、压缩包或加密后的密文',
  BAD_PERCENT: '百分号编码不合法：出现了单独的 % 或 %ZZ 这种写法',
  BAD_ENTITY: '实体写法无法解析：形如 &#123; &#x4f60; 或 &amp;',
};

/* ---------------- Base64 ---------------- */

function b64Encode(str, safe) {
  const bytes = new TextEncoder().encode(str);
  let bin = '';
  // 一次性展开几十万个参数会爆栈，分块拼
  const CHUNK = 0x8000;
  for (let i = 0; i < bytes.length; i += CHUNK) {
    bin += String.fromCharCode(...bytes.subarray(i, i + CHUNK));
  }
  let out = btoa(bin);
  if (safe) out = out.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  return out;
}

function b64Decode(raw) {
  // 换行、空格是排版用的，不属于数据；解码时一并容忍
  const s = raw.replace(/[\s]+/g, '');
  if (s === '') return '';

  if (/[^A-Za-z0-9+/=_-]/.test(s)) throw new ConvError('BAD_CHARS');

  const norm = s.replace(/-/g, '+').replace(/_/g, '/');

  // 等号只能在末尾，且长度不能出现 4n+1
  const body = norm.replace(/=+$/, '');
  if (norm.length - body.length > 2 || body.length % 4 === 1) throw new ConvError('BAD_PAD');

  const padded = body + '='.repeat((4 - (body.length % 4)) % 4);

  let bin;
  try {
    bin = atob(padded);
  } catch {
    throw new ConvError('BAD_B64');
  }

  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);

  try {
    // fatal 是关键：默认模式会把非法字节静默换成 U+FFFD，用户看到的是一堆 �
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    throw new ConvError('NOT_TEXT');
  }
}

/* ---------------- URL ---------------- */

function urlEncode(str, scope) {
  if (scope === 'full') return encodeURI(str);
  const base = encodeURIComponent(str);
  return scope === 'form' ? base.replace(/%20/g, '+') : base;
}

function urlDecode(str, scope) {
  // 先挡掉明显的坏输入，好给出比 URIError 更有用的提示
  if (/%(?![0-9A-Fa-f]{2})/.test(str)) throw new ConvError('BAD_PERCENT');
  try {
    if (scope === 'form') return decodeURIComponent(str.replace(/\+/g, ' '));
    return scope === 'full' ? decodeURI(str) : decodeURIComponent(str);
  } catch {
    throw new ConvError('BAD_PERCENT');
  }
}

/* ---------------- HTML 实体 ---------------- */

const HTML_MAP = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

const NAMED = {
  amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: '\u00a0',
  copy: '©', reg: '®', trade: '™', hellip: '…', mdash: '—', ndash: '–',
  laquo: '«', raquo: '»', ldquo: '“', rdquo: '”', lsquo: '‘', rsquo: '’',
  times: '×', divide: '÷', plusmn: '±', deg: '°', micro: 'µ', middot: '·',
  bull: '•', dagger: '†', permil: '‰', euro: '€', pound: '£', yen: '¥',
  cent: '¢', sect: '§', para: '¶', frac12: '½', frac14: '¼', frac34: '¾',
  sup2: '²', sup3: '³', larr: '←', rarr: '→', uarr: '↑', darr: '↓', harr: '↔',
  check: '✓', star: '★', hearts: '♥', infin: '∞', ne: '≠', le: '≤', ge: '≥',
  sum: '∑', radic: '√',
};

function htmlEncode(str, ascii) {
  const out = str.replace(/[&<>"']/g, c => HTML_MAP[c]);
  if (ascii) return out;
  // u 标志下匹配的是完整码位，emoji 不会被拆成两个代理对
  return out.replace(/[^\x00-\x7F]/gu, c => `&#${c.codePointAt(0)};`);
}

function htmlDecode(str) {
  return str.replace(/&(#[xX][0-9a-fA-F]+|#\d+|[a-zA-Z][a-zA-Z0-9]*);/g, (m, body) => {
    if (body[0] === '#') {
      const hex = body[1] === 'x' || body[1] === 'X';
      const cp = hex ? parseInt(body.slice(2), 16) : parseInt(body.slice(1), 10);
      if (!Number.isFinite(cp) || cp < 0 || cp > 0x10ffff) return m;
      try { return String.fromCodePoint(cp); } catch { return m; }
    }
    const v = NAMED[body.toLowerCase()];
    return v === undefined ? m : v;
  });
}

/* ---------------- 渲染 ---------------- */

const bytesOf = s => new TextEncoder().encode(s).length;

function convert(str) {
  const { mode, dir } = state;
  if (mode === 'base64') {
    return dir === 'enc' ? b64Encode(str, urlSafe.checked) : b64Decode(str);
  }
  if (mode === 'url') {
    return dir === 'enc' ? urlEncode(str, urlScope.value) : urlDecode(str, urlScope.value);
  }
  return dir === 'enc' ? htmlEncode(str, asciiOnly.checked) : htmlDecode(str);
}

function hideErr() {
  errBox.classList.add('hidden');
  errBox.textContent = '';
}

function render() {
  const raw = input.value;

  inLabel.textContent = state.dir === 'enc' ? t('原文') : t('待解码内容');
  outLabel.textContent = t(state.dir === 'enc' ? '{name} 编码结果' : '{name} 解码结果', {
    // 名字本身也要翻，否则英文界面会拼出「HTML 实体 encoded」这种半中半英
    name: t(MODE_NAME[state.mode]),
  });

  // 模式相关的选项只显示当前用得上的，避免一堆无关勾选框
  optBase64.hidden = state.mode !== 'base64';
  optUrl.hidden = state.mode !== 'url';
  optHtml.hidden = state.mode !== 'html';

  if (raw === '') {
    output.textContent = '';
    stats.innerHTML = '';
    hideErr();
    return;
  }

  let result;
  try {
    result = convert(raw);
  } catch (e) {
    output.textContent = '';
    stats.innerHTML = '';
    errBox.textContent = t(MSG[e.code] || '转换失败，检查一下输入内容');
    errBox.classList.remove('hidden');
    return;
  }

  hideErr();
  output.textContent = result;

  const inChars = [...raw].length;
  const outChars = [...result].length;
  const cells = [
    [t('原文'), `${inChars} ${t('字符')} · ${bytesOf(raw)} ${t('字节')}`],
    [t('结果'), `${outChars} ${t('字符')} · ${bytesOf(result)} ${t('字节')}`],
  ];
  stats.innerHTML = cells
    .map(([k, v]) => `<div class="stat">${esc(k)} <strong>${esc(v)}</strong></div>`)
    .join('');
}

/* ---------------- 事件 ---------------- */

let timer = null;
input.addEventListener('input', () => {
  clearTimeout(timer);
  timer = setTimeout(render, 120);
});

function selectTab(container, attr, value) {
  for (const b of container.querySelectorAll('.fmt-tab')) {
    b.classList.toggle('is-active', b.dataset[attr] === value);
  }
}

modeTabs.addEventListener('click', e => {
  const btn = e.target.closest('.fmt-tab');
  if (!btn) return;
  state.mode = btn.dataset.mode;
  selectTab(modeTabs, 'mode', state.mode);
  render();
});

dirTabs.addEventListener('click', e => {
  const btn = e.target.closest('.fmt-tab');
  if (!btn) return;
  state.dir = btn.dataset.dir;
  selectTab(dirTabs, 'dir', state.dir);
  render();
});

for (const el of [urlSafe, urlScope, asciiOnly]) {
  el.addEventListener('change', render);
}

$('sampleBtn').addEventListener('click', () => {
  input.value = SAMPLE[`${state.mode}:${state.dir}`] || '';
  render();
  input.focus();
});

$('clearBtn').addEventListener('click', () => {
  input.value = '';
  render();
  input.focus();
});

$('pasteBtn').addEventListener('click', async () => {
  try {
    const text = await navigator.clipboard.readText();
    if (!text) { toast(t('剪贴板是空的')); return; }
    input.value = text;
    render();
  } catch {
    toast(t('读不到剪贴板，请手动粘贴'));
    input.focus();
  }
});

$('copyBtn').addEventListener('click', async () => {
  const text = output.textContent;
  if (!text) return;
  const ok = await copyText(text);
  toast(ok ? t('已复制') : t('复制失败，请手动选择'));
});

// t() 生成的内容不归 i18n 的 WeakMap 管，切换语言要自己重渲染一遍
window.addEventListener('pixkit:langchange', render);

// 把结果放回输入框并翻转方向：一次往返就能看出有没有丢字符
$('swapBtn').addEventListener('click', () => {
  const text = output.textContent;
  if (!text) return;
  input.value = text;
  state.dir = state.dir === 'enc' ? 'dec' : 'enc';
  selectTab(dirTabs, 'dir', state.dir);
  render();
  input.focus();
});

render();
