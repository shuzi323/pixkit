/* ============================================================
   文本对比

   按行做 LCS（最长公共子序列），再对成对的增删行做字符级 LCS。
   两步用同一个核心函数，只是喂的东西不同（行数组 / 字符数组）。

   为什么不逐字符比全文：真实编辑是"删几行、加几行"，
   逐字符会输出一整片红，等于什么都没说。
   ============================================================ */

import { toast, copyText } from './common.js';
import { t } from './i18n.js';

const $ = id => document.getElementById(id);

const leftEl = $('left');
const rightEl = $('right');
const outEl = $('out');
const statsEl = $('stats');
const ignoreCase = $('ignoreCase');
const ignoreSpace = $('ignoreSpace');

const MAX_LINES = 8000;        // 超过就不比了，平方复杂度会把页面拖死
const MAX_DP = 4_000_000;      // 单元格上限，约 2000×2000

const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/* ---------------- 核心：LCS ---------------- */

/**
 * 求最小编辑序列。返回 [{ type:'eq'|'del'|'ins', a?, b? }]，索引指向传入的数组。
 * 太大时退化成"整段删除 + 整段新增"—— 结果依然正确，只是不够精细。
 */
function lcsOps(a, b) {
  const n = a.length;
  const m = b.length;
  if (!n) return b.map((_, j) => ({ type: 'ins', b: j }));
  if (!m) return a.map((_, i) => ({ type: 'del', a: i }));

  if (n * m > MAX_DP) {
    const out = a.map((_, i) => ({ type: 'del', a: i }));
    for (let j = 0; j < m; j++) out.push({ type: 'ins', b: j });
    return out;
  }

  // dp[i][j] = a[i..] 与 b[j..] 的 LCS 长度，倒着填，回溯时才好走
  const W = m + 1;
  const dp = new Uint32Array((n + 1) * W);
  for (let i = n - 1; i >= 0; i--) {
    const row = i * W;
    const next = row + W;
    for (let j = m - 1; j >= 0; j--) {
      dp[row + j] = a[i] === b[j]
        ? dp[next + j + 1] + 1
        : Math.max(dp[next + j], dp[row + j + 1]);
    }
  }

  const ops = [];
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    if (a[i] === b[j]) { ops.push({ type: 'eq', a: i, b: j }); i++; j++; }
    else if (dp[(i + 1) * W + j] >= dp[i * W + j + 1]) { ops.push({ type: 'del', a: i }); i++; }
    else { ops.push({ type: 'ins', b: j }); j++; }
  }
  while (i < n) ops.push({ type: 'del', a: i++ });
  while (j < m) ops.push({ type: 'ins', b: j++ });
  return ops;
}

/* ---------------- 行级对比 ---------------- */

function splitLines(text) {
  return text.replace(/\r\n?/g, '\n').split('\n');
}

function normalize(line) {
  let s = line;
  if (ignoreSpace.checked) s = s.replace(/\s+/g, ' ').trim();
  if (ignoreCase.checked) s = s.toLowerCase();
  return s;
}

function diffLines(aRaw, bRaw) {
  const a = aRaw.map(normalize);
  const b = bRaw.map(normalize);

  // 砍掉相同的前后缀：改动很少的大文件也能瞬间出结果
  let head = 0;
  while (head < a.length && head < b.length && a[head] === b[head]) head++;

  let endA = a.length;
  let endB = b.length;
  while (endA > head && endB > head && a[endA - 1] === b[endB - 1]) { endA--; endB--; }

  const ops = [];
  for (let i = 0; i < head; i++) ops.push({ type: 'eq', a: i, b: i });

  for (const op of lcsOps(a.slice(head, endA), b.slice(head, endB))) {
    if (op.type === 'eq') ops.push({ type: 'eq', a: op.a + head, b: op.b + head });
    else if (op.type === 'del') ops.push({ type: 'del', a: op.a + head });
    else ops.push({ type: 'ins', b: op.b + head });
  }

  for (let i = endA; i < a.length; i++) {
    ops.push({ type: 'eq', a: i, b: endB + (i - endA) });
  }
  return ops;
}

/* ---------------- 行内字符高亮 ---------------- */

/** 只对成对的行做，且限制长度 —— 长行做字符级 LCS 既慢又没意义 */
function inlineHighlight(aStr, bStr) {
  const A = [...aStr];
  const B = [...bStr];
  const ops = lcsOps(A, B);

  let ah = '';
  let bh = '';
  let side = null;
  let buf = '';

  const flush = () => {
    if (!side) return;
    if (side === 'a') ah += `<mark>${esc(buf)}</mark>`;
    else bh += `<mark>${esc(buf)}</mark>`;
    side = null;
    buf = '';
  };

  for (const op of ops) {
    if (op.type === 'eq') {
      flush();
      ah += esc(A[op.a]);
      bh += esc(B[op.b]);
    } else if (op.type === 'del') {
      if (side !== 'a') { flush(); side = 'a'; }
      buf += A[op.a];
    } else {
      if (side !== 'b') { flush(); side = 'b'; }
      buf += B[op.b];
    }
  }
  flush();
  return [ah, bh];
}

/* ---------------- 渲染 ---------------- */

function emptyBox(msg, cls = '') {
  outEl.innerHTML = `<div class="diff-empty${cls ? ' ' + cls : ''}">${msg}</div>`;
  statsEl.innerHTML = '';
}

function render() {
  const lText = leftEl.value;
  const rText = rightEl.value;

  if (!lText.trim() && !rText.trim()) {
    emptyBox(t('两侧都贴上内容之后，这里会自动显示差异。'));
    return;
  }
  if (!lText.trim() || !rText.trim()) {
    emptyBox(t('再贴另一侧的内容就能开始对比。'));
    return;
  }

  const aRaw = splitLines(lText);
  const bRaw = splitLines(rText);

  if (aRaw.length > MAX_LINES || bRaw.length > MAX_LINES) {
    emptyBox(t('文本超过 {n} 行，超出本工具的计算范围。建议先分段对比。', { n: MAX_LINES }), 'is-warn');
    return;
  }

  const ops = diffLines(aRaw, bRaw);

  const rows = [];
  let ins = 0;
  let del = 0;
  let same = 0;

  for (let i = 0; i < ops.length;) {
    const op = ops[i];

    if (op.type === 'eq') {
      same++;
      rows.push(rowHtml('eq', String(op.a + 1), String(op.b + 1), ' ', esc(aRaw[op.a])));
      i++;
      continue;
    }

    // 收集连续的增删块。diff 可能先给 ins 再给 del，所以两类都要收
    const dels = [];
    const inses = [];
    while (i < ops.length && ops[i].type !== 'eq') {
      (ops[i].type === 'del' ? dels : inses).push(ops[i]);
      i++;
    }

    // 成对的行做字符级高亮；多出来的就是纯新增或纯删除
    const pairs = Math.min(dels.length, inses.length);
    for (let k = 0; k < dels.length; k++) {
      del++;
      const text = aRaw[dels[k].a];
      let html = esc(text);
      if (k < pairs && text.length + bRaw[inses[k].b].length <= 600) {
        html = inlineHighlight(text, bRaw[inses[k].b])[0];
      }
      rows.push(rowHtml('del', String(dels[k].a + 1), '', '−', html));
    }
    for (let k = 0; k < inses.length; k++) {
      ins++;
      const text = bRaw[inses[k].b];
      let html = esc(text);
      if (k < pairs && text.length + aRaw[dels[k].a].length <= 600) {
        html = inlineHighlight(aRaw[dels[k].a], text)[1];
      }
      rows.push(rowHtml('ins', '', String(inses[k].b + 1), '+', html));
    }
  }

  outEl.innerHTML = `<table class="diff-table">${rows.join('')}</table>`;

  statsEl.innerHTML =
    (ins || del
      ? `<span class="st st--ins">+${ins}</span><span class="st st--del">−${del}</span>`
      : `<span class="st st--same">${t('两侧内容一致')}</span>`) +
    (same > 0 ? `<span class="st st--dim">${t('{n} 行相同', { n: same })}</span>` : '');
}

function rowHtml(type, lnA, lnB, sign, html) {
  return `<tr class="diff-row is-${type}">` +
    `<td class="diff-ln">${lnA}</td>` +
    `<td class="diff-ln">${lnB}</td>` +
    `<td class="diff-sign">${sign}</td>` +
    `<td class="diff-code">${html}</td>` +
    '</tr>';
}

/* ---------------- 事件 ---------------- */

let timer = null;
function schedule() {
  clearTimeout(timer);
  timer = setTimeout(render, 220);
}

[leftEl, rightEl].forEach(el => el.addEventListener('input', schedule));
[ignoreCase, ignoreSpace].forEach(el => el.addEventListener('change', render));

$('swapBtn').addEventListener('click', () => {
  const tmp = leftEl.value;
  leftEl.value = rightEl.value;
  rightEl.value = tmp;
  render();
});

async function pasteInto(el) {
  try {
    const text = await navigator.clipboard.readText();
    el.value = text;
    el.focus();
    render();
  } catch {
    toast(t('剪贴板被拒绝，请用 Ctrl+V 粘贴'));
    el.focus();
  }
}

$('pasteL').addEventListener('click', () => pasteInto(leftEl));
$('pasteR').addEventListener('click', () => pasteInto(rightEl));

$('clearL').addEventListener('click', () => { leftEl.value = ''; render(); });
$('clearR').addEventListener('click', () => { rightEl.value = ''; render(); });

$('sampleBtn').addEventListener('click', () => {
  leftEl.value = `会议时间：周三 14:00
参会人：产品、研发、设计
议题：新版首页改版
预算：8 万元`;
  rightEl.value = `会议时间：周四 15:30
参会人：产品、研发、设计、运营
议题：新版首页改版与定价
预算：12 万元`;
  render();
});

$('copyOut').addEventListener('click', async () => {
  const text = outEl.innerText.trim();
  if (!text) return;
  const ok = await copyText(text);
  toast(ok ? t('已复制') : t('复制失败，请手动选择'));
});

render();
