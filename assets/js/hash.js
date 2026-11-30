/* ============================================================
   文件与文本哈希

   关键点：
   1. 文件走「切片 → 喂哈希器 → 丢弃」的循环，内存恒定。
      不能 file.arrayBuffer()，那样 1GB 的文件在手机上直接崩。
   2. 多个文件排队算，不并行 —— 并行只会让每个文件都变慢，
      而且进度条会同时跳好几条，看着像卡住了。
   3. 每读完一块就 await 一次，主线程有机会刷新界面。
   ============================================================ */

import { formatBytes, toast, copyText, esc, bindFilePicker } from './common.js';
import { t } from './i18n.js';
import { md5, sha1, sha256, toHex, digestHex, webDigestHex } from './hashlib.js';

const $ = id => document.getElementById(id);

const modeTabs = $('modeTabs');
const textPane = $('textPane');
const filePane = $('filePane');
const textEl = $('text');
const textHashes = $('textHashes');
const textStats = $('textStats');
const fileList = $('fileList');
const fileStats = $('fileStats');
const dropzone = $('dropzone');
const fileInput = $('fileInput');
const withSha1 = $('withSha1');
const expectEl = $('expect');
const verifyOut = $('verifyOut');

const SAMPLE = 'The quick brown fox jumps over the lazy dog';
const CHUNK = 1 << 20;   // 1MB：一次哈希约 6–12ms，界面不会卡

const state = {
  mode: 'text',
  files: [],      // { id, file, name, size, state, progress, md5, sha1, sha256, error }
  nextId: 1,
  running: false,
};

/* ---------------- 工具 ---------------- */

/** 行 key：用来在"校验值"命中时把对应的那一行标绿 */
const keyOf = (owner, alg) => `${owner}::${alg}`;

function hashRow(key, alg, value, busyText) {
  const busy = value == null;
  return `<div class="hash-row${busy ? ' is-busy' : ''}" data-key="${esc(key)}" data-alg="${alg}">
    <span class="hash-row__alg">${alg}</span>
    <code class="hash-row__val">${esc(value ?? busyText)}</code>
    <button class="mini-btn" data-copy type="button"${busy ? ' disabled' : ''}>${t('复制')}</button>
  </div>`;
}

/* ---------------- 文本 ---------------- */

let textToken = 0;      // 防止慢的那个 SHA-512 覆盖新结果
let textTimer = null;

function renderText() {
  const raw = textEl.value;
  const bytes = new TextEncoder().encode(raw);

  const md5v = digestHex(md5(), bytes);
  const sha1v = digestHex(sha1(), bytes);
  const sha256v = digestHex(sha256(), bytes);

  textHashes.innerHTML =
    hashRow('text::MD5', 'MD5', md5v) +
    hashRow('text::SHA-1', 'SHA-1', sha1v) +
    hashRow('text::SHA-256', 'SHA-256', sha256v) +
    hashRow('text::SHA-512', 'SHA-512', null, t('计算中…'));

  textStats.innerHTML = [
    [t('字符'), [...raw].length],
    [t('字节'), bytes.length],
  ].map(([k, v]) => `<div class="stat">${esc(k)} <strong>${v}</strong></div>`).join('');

  const token = ++textToken;
  webDigestHex('SHA-512', bytes).then(hex => {
    if (token !== textToken) return;
    const row = textHashes.querySelector('[data-alg="SHA-512"]');
    if (!row) return;
    row.classList.remove('is-busy');
    row.querySelector('.hash-row__val').textContent = hex;
    row.querySelector('[data-copy]').disabled = false;
    checkExpected();
  }).catch(() => {
    if (token !== textToken) return;
    const row = textHashes.querySelector('[data-alg="SHA-512"]');
    if (row) row.querySelector('.hash-row__val').textContent = t('当前浏览器不支持 SHA-512');
  });

  checkExpected();
}

textEl.addEventListener('input', () => {
  clearTimeout(textTimer);
  textTimer = setTimeout(renderText, 160);
});

$('sampleBtn').addEventListener('click', () => {
  textEl.value = SAMPLE;
  renderText();
  textEl.focus();
});

$('clearBtn').addEventListener('click', () => {
  textEl.value = '';
  renderText();
  textEl.focus();
});

$('pasteBtn').addEventListener('click', async () => {
  try {
    const s = await navigator.clipboard.readText();
    if (!s) { toast(t('剪贴板是空的')); return; }
    textEl.value = s;
    renderText();
  } catch {
    toast(t('读不到剪贴板，请手动粘贴'));
    textEl.focus();
  }
});

$('copyAllBtn').addEventListener('click', async () => {
  const rows = [...textHashes.querySelectorAll('.hash-row')];
  const text = rows
    .map(r => `${r.dataset.alg}: ${r.querySelector('.hash-row__val').textContent.trim()}`)
    .join('\n');
  const ok = await copyText(text);
  toast(ok ? t('已复制全部 {n} 项', { n: rows.length }) : t('复制失败，请手动选择'));
});

/* ---------------- 文件 ---------------- */

function addFiles(list) {
  for (const file of list) {
    state.files.push({
      id: state.nextId++,
      file,
      name: file.name,
      size: file.size,
      state: 'idle',
      progress: 0,
      md5: null, sha1: null, sha256: null,
    });
  }
  renderFiles();
  processQueue();
}

async function processQueue() {
  if (state.running) return;
  state.running = true;
  try {
    for (;;) {
      const next = state.files.find(f => f.state === 'idle');
      if (!next) break;
      await hashFile(next);
    }
  } finally {
    state.running = false;
    renderFiles();
    checkExpected();
  }
}

async function hashFile(item) {
  item.state = 'busy';
  item.progress = 0;
  renderFiles();

  const md = md5();
  const sh = sha256();
  const s1 = withSha1.checked ? sha1() : null;

  try {
    let off = 0;
    let lastPaint = 0;
    while (off < item.size) {
      const buf = await item.file.slice(off, off + CHUNK).arrayBuffer();
      const bytes = new Uint8Array(buf);
      if (!bytes.length) break;
      md.update(bytes);
      sh.update(bytes);
      if (s1) s1.update(bytes);
      off += bytes.length;
      item.progress = off / item.size;

      // 每 120ms 刷一次进度就够了，每块都重绘反而更慢
      const now = performance.now();
      if (now - lastPaint > 120) {
        lastPaint = now;
        paintProgress(item);
      }
    }

    item.md5 = toHex(md.digest());
    item.sha256 = toHex(sh.digest());
    item.sha1 = s1 ? toHex(s1.digest()) : null;
    item.state = 'done';
  } catch (e) {
    item.state = 'error';
    item.error = e?.message || 'READ_FAILED';
  }

  renderFiles();
}

/** 只改进度文案，不重建整个列表 */
function paintProgress(item) {
  const card = fileList.querySelector(`.file-hash[data-id="${item.id}"]`);
  if (!card) return;
  const pct = Math.round(item.progress * 100);
  for (const row of card.querySelectorAll('.hash-row')) {
    row.classList.add('is-busy');
    row.querySelector('.hash-row__val').textContent = t('计算中 {p}%', { p: pct });
  }
}

function rowsOf(item) {
  if (item.state === 'busy') {
    const pct = Math.round(item.progress * 100);
    return hashRow(keyOf(item.name, 'MD5'), 'MD5', null, t('计算中 {p}%', { p: pct }))
      + hashRow(keyOf(item.name, 'SHA-256'), 'SHA-256', null, t('计算中 {p}%', { p: pct }));
  }
  if (item.state === 'error') {
    return `<div class="hash-row"><span class="hash-row__alg">!</span>
      <code class="hash-row__val">${t('读取失败：{msg}', { msg: item.error })}</code></div>`;
  }
  let html = hashRow(keyOf(item.name, 'MD5'), 'MD5', item.md5)
    + hashRow(keyOf(item.name, 'SHA-256'), 'SHA-256', item.sha256);
  if (withSha1.checked && item.sha1) html += hashRow(keyOf(item.name, 'SHA-1'), 'SHA-1', item.sha1);
  return html;
}

function renderFiles() {
  if (!state.files.length) {
    fileList.innerHTML = '';
    fileStats.innerHTML = '';
    return;
  }

  fileList.innerHTML = state.files.map(item => `
    <div class="file-hash" data-id="${item.id}">
      <div class="file-hash__head">
        <span class="file-hash__name" title="${esc(item.name)}">${esc(item.name)}</span>
        <span class="file-hash__size">${formatBytes(item.size)}</span>
        <span class="spacer"></span>
        <button class="icon-btn" data-remove="${item.id}" type="button" aria-label="${t('移除')}">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>
        </button>
      </div>
      ${rowsOf(item)}
    </div>
  `).join('');

  const done = state.files.filter(f => f.state === 'done').length;
  const total = state.files.reduce((n, f) => n + f.size, 0);
  fileStats.innerHTML = [
    [t('文件数'), `${state.files.length}`],
    [t('已完成'), `${done} / ${state.files.length}`],
    [t('总大小'), formatBytes(total)],
  ].map(([k, v]) => `<div class="stat">${esc(k)} <strong>${esc(v)}</strong></div>`).join('');
}

bindFilePicker({
  zone: dropzone,
  input: fileInput,
  multiple: true,
  accept: 'any',       // 哈希不挑类型：镜像、压缩包、文档都可能是要校验的对象
  onFiles: addFiles,
});

fileList.addEventListener('click', e => {
  const btn = e.target.closest('[data-remove]');
  if (!btn) return;
  const id = Number(btn.dataset.remove);
  state.files = state.files.filter(f => f.id !== id);
  renderFiles();
  checkExpected();
});

withSha1.addEventListener('change', () => {
  // 勾上之后，已经算完但缺 SHA-1 的文件排回队列重算
  if (withSha1.checked) {
    for (const f of state.files) if (f.state === 'done' && !f.sha1) f.state = 'idle';
  }
  renderFiles();
  processQueue();
});

/* ---------------- 校验值比对 ---------------- */

function allHashes() {
  const out = [];
  if (state.mode === 'text') {
    for (const row of textHashes.querySelectorAll('.hash-row')) {
      const val = row.querySelector('.hash-row__val').textContent.trim();
      if (/^[0-9a-f]+$/i.test(val)) out.push({ alg: row.dataset.alg, value: val.toLowerCase() });
    }
  } else {
    for (const f of state.files) {
      if (f.state !== 'done') continue;
      for (const [alg, val] of [['MD5', f.md5], ['SHA-256', f.sha256], ['SHA-1', f.sha1]]) {
        if (val) out.push({ alg, value: val.toLowerCase(), owner: f.name });
      }
    }
  }
  return out;
}

function clearHits() {
  for (const el of document.querySelectorAll('.hash-row.is-hit')) el.classList.remove('is-hit');
}

function checkExpected() {
  const raw = expectEl.value.trim();
  clearHits();

  if (!raw) {
    verifyOut.className = '';
    verifyOut.textContent = '';
    return;
  }

  // 校验文件里常见的格式：`d41d8cd9…  file.zip`、`SHA256(file)= d41d…`，直接整行粘也认
  const m = raw.match(/[a-f0-9]{32,128}/i);
  if (!m) {
    verifyOut.className = 'verify__out is-hint';
    verifyOut.textContent = t('这里没找到 32–128 位的十六进制串，检查一下粘的内容');
    return;
  }

  const want = m[0].toLowerCase();
  const pool = allHashes();
  if (!pool.length) {
    verifyOut.className = 'verify__out is-hint';
    verifyOut.textContent = t('还没有可比的哈希值');
    return;
  }

  const hits = pool.filter(h => h.value === want);
  if (!hits.length) {
    verifyOut.className = 'verify__out is-bad';
    verifyOut.textContent = t('✗ 和已算出的 {n} 个值都不一致 —— 文件可能损坏，或者这个校验值不是它的', { n: pool.length });
    return;
  }

  const hit = hits[0];
  for (const row of document.querySelectorAll('.hash-row')) {
    if (row.dataset.alg === hit.alg && (!hit.owner || row.dataset.key === keyOf(hit.owner, hit.alg))) {
      row.classList.add('is-hit');
    }
  }

  verifyOut.className = 'verify__out is-ok';
  verifyOut.textContent = hit.owner
    ? t('✓ 与 {name} 的 {alg} 一致', { name: hit.owner, alg: hit.alg })
    : t('✓ 与这段文本的 {alg} 一致', { alg: hit.alg });
}

expectEl.addEventListener('input', checkExpected);
$('expectClear').addEventListener('click', () => {
  expectEl.value = '';
  checkExpected();
  expectEl.focus();
});

/* ---------------- 模式切换 ---------------- */

modeTabs.addEventListener('click', e => {
  const btn = e.target.closest('.fmt-tab');
  if (!btn) return;
  state.mode = btn.dataset.mode;
  for (const b of modeTabs.querySelectorAll('.fmt-tab')) {
    b.classList.toggle('is-active', b === btn);
  }
  textPane.classList.toggle('hidden', state.mode !== 'text');
  filePane.classList.toggle('hidden', state.mode !== 'file');
  checkExpected();
});

/* ---------------- 复制（事件委托，动态行也能用） ---------------- */

document.addEventListener('click', async e => {
  const btn = e.target.closest('[data-copy]');
  if (!btn) return;
  const row = btn.closest('.hash-row');
  const val = row?.querySelector('.hash-row__val')?.textContent.trim();
  if (!val) return;
  const ok = await copyText(val);
  toast(ok ? t('已复制') : t('复制失败，请手动选择'));
});

window.addEventListener('pixkit:langchange', () => {
  renderText();
  renderFiles();
  checkExpected();
});

renderText();
renderFiles();
