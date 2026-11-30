/* ============================================================
   增量哈希：MD5 / SHA-1 / SHA-256

   为什么手写而不是用 crypto.subtle：
   1. WebCrypto 没有 MD5 —— 而这个站最常被要的就是 MD5（老旧接口签名、网盘校验值）。
   2. WebCrypto 是「一次性」接口，没有 update()。要算 2GB 文件的 SHA-256，
      得先 file.arrayBuffer() 把它整个读进内存 —— 手机上直接崩。
      所以 SHA-1 / SHA-256 也自己写，三个算法共用一个「喂块」的结构，
      可以边读边算，内存恒定为几十 KB。

   正确性靠测试兜底：MD5 用 RFC 1321 的公开向量，
   SHA-1 / SHA-256 直接和浏览器的 crypto.subtle.digest 对账（含随机数据、各种边界长度）。
   ============================================================ */

const ROTR = (x, n) => ((x >>> n) | (x << (32 - n))) | 0;
const ROTL = (x, n) => ((x << n) | (x >>> (32 - n))) | 0;

const BLOCK = 64;

/** 把块缓冲 + 增量喂数据的逻辑抽出来，三个算法只有 compress 和收尾不同 */
function makeHasher({ init, compress, bigEndian, words }) {
  // DataView 的第三个参数叫 littleEndian，和这里的 bigEndian 正好相反 —— 传错一次
  // 结果就是整串哈希字节倒序，而且看起来"很像"正确答案，特别难发现。
  const le = !bigEndian;

  let state = init.slice();
  let total = 0;
  const block = new Uint8Array(BLOCK);
  const view = new DataView(block.buffer);
  let used = 0;

  function update(bytes) {
    total += bytes.length;
    let off = 0;

    if (used > 0) {
      const take = Math.min(BLOCK - used, bytes.length);
      block.set(bytes.subarray(0, take), used);
      used += take;
      off = take;
      if (used === BLOCK) { compress(state, view); used = 0; }
      if (off === bytes.length) return;
    }

    while (off + BLOCK <= bytes.length) {
      block.set(bytes.subarray(off, off + BLOCK));
      compress(state, view);
      off += BLOCK;
    }

    const rest = bytes.length - off;
    if (rest > 0) {
      block.set(bytes.subarray(off), 0);
      used = rest;
    }
  }

  function digest() {
    // 长度写在最后 8 字节。字节数乘以 8 后可能超过 32 位（>512MB），所以拆高低位。
    const bits = total * 8;
    const lo = bits >>> 0;
    const hi = Math.floor(bits / 0x100000000) >>> 0;

    block[used++] = 0x80;
    if (used > BLOCK - 8) {
      block.fill(0, used);
      compress(state, view);
      used = 0;
    }
    block.fill(0, used, BLOCK - 8);
    if (le) {
      // 小端：64 位长度也是低位在前，所以偏移 56 放低 32 位
      view.setUint32(BLOCK - 8, lo, true);
      view.setUint32(BLOCK - 4, hi, true);
    } else {
      view.setUint32(BLOCK - 8, hi, false);
      view.setUint32(BLOCK - 4, lo, false);
    }
    compress(state, view);

    const out = new Uint8Array(words * 4);
    const ov = new DataView(out.buffer);
    for (let i = 0; i < words; i++) ov.setUint32(i * 4, state[i], le);
    return out;
  }

  return { update, digest };
}

/* ---------------- MD5 ---------------- */

const MD5_S = [
  7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22,
  5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20,
  4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23,
  6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21,
];

// K[i] = floor(|sin(i+1)| * 2^32)，标准写法，省掉 64 个常量
const MD5_K = new Int32Array(64);
for (let i = 0; i < 64; i++) MD5_K[i] = Math.floor(Math.abs(Math.sin(i + 1)) * 4294967296) | 0;

const MD5_W = new Int32Array(16);

function md5Compress(state, view) {
  const W = MD5_W;
  for (let i = 0; i < 16; i++) W[i] = view.getInt32(i * 4, true);

  let a = state[0], b = state[1], c = state[2], d = state[3];

  for (let i = 0; i < 64; i++) {
    let f, g;
    if (i < 16) { f = (b & c) | (~b & d); g = i; }
    else if (i < 32) { f = (d & b) | (~d & c); g = (5 * i + 1) & 15; }
    else if (i < 48) { f = b ^ c ^ d; g = (3 * i + 5) & 15; }
    else { f = c ^ (b | ~d); g = (7 * i) & 15; }

    const sum = (a + f + MD5_K[i] + W[g]) | 0;
    const tmp = d;
    d = c;
    c = b;
    b = (b + ROTL(sum, MD5_S[i])) | 0;
    a = tmp;
  }

  state[0] = (state[0] + a) | 0;
  state[1] = (state[1] + b) | 0;
  state[2] = (state[2] + c) | 0;
  state[3] = (state[3] + d) | 0;
}

export function md5() {
  return makeHasher({
    init: [0x67452301, 0xefcdab89, 0x98badcfe, 0x10325476],
    compress: md5Compress,
    bigEndian: false,   // MD5 全部小端
    words: 4,
  });
}

/* ---------------- SHA-1 ---------------- */

const SHA1_W = new Int32Array(80);

function sha1Compress(state, view) {
  const W = SHA1_W;
  for (let i = 0; i < 16; i++) W[i] = view.getInt32(i * 4);
  for (let i = 16; i < 80; i++) W[i] = ROTL(W[i - 3] ^ W[i - 8] ^ W[i - 14] ^ W[i - 16], 1);

  let a = state[0], b = state[1], c = state[2], d = state[3], e = state[4];

  for (let i = 0; i < 80; i++) {
    let f, k;
    if (i < 20) { f = (b & c) | (~b & d); k = 0x5a827999; }
    else if (i < 40) { f = b ^ c ^ d; k = 0x6ed9eba1; }
    else if (i < 60) { f = (b & c) | (b & d) | (c & d); k = 0x8f1bbcdc; }
    else { f = b ^ c ^ d; k = 0xca62c1d6; }

    const t = (ROTL(a, 5) + f + e + k + W[i]) | 0;
    e = d;
    d = c;
    c = ROTL(b, 30);
    b = a;
    a = t;
  }

  state[0] = (state[0] + a) | 0;
  state[1] = (state[1] + b) | 0;
  state[2] = (state[2] + c) | 0;
  state[3] = (state[3] + d) | 0;
  state[4] = (state[4] + e) | 0;
}

export function sha1() {
  return makeHasher({
    init: [0x67452301, 0xefcdab89, 0x98badcfe, 0x10325476, 0xc3d2e1f0],
    compress: sha1Compress,
    bigEndian: true,
    words: 5,
  });
}

/* ---------------- SHA-256 ---------------- */

const SHA256_K = new Int32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
]);

const SHA256_W = new Int32Array(64);

function sha256Compress(state, view) {
  const W = SHA256_W;
  for (let i = 0; i < 16; i++) W[i] = view.getInt32(i * 4);
  for (let i = 16; i < 64; i++) {
    const x = W[i - 15];
    const y = W[i - 2];
    const s0 = (ROTR(x, 7) ^ ROTR(x, 18) ^ (x >>> 3)) | 0;
    const s1 = (ROTR(y, 17) ^ ROTR(y, 19) ^ (y >>> 10)) | 0;
    W[i] = (W[i - 16] + s0 + W[i - 7] + s1) | 0;
  }

  let a = state[0], b = state[1], c = state[2], d = state[3];
  let e = state[4], f = state[5], g = state[6], h = state[7];

  for (let i = 0; i < 64; i++) {
    const S1 = (ROTR(e, 6) ^ ROTR(e, 11) ^ ROTR(e, 25)) | 0;
    const ch = ((e & f) ^ (~e & g)) | 0;
    const t1 = (h + S1 + ch + SHA256_K[i] + W[i]) | 0;
    const S0 = (ROTR(a, 2) ^ ROTR(a, 13) ^ ROTR(a, 22)) | 0;
    const maj = ((a & b) ^ (a & c) ^ (b & c)) | 0;
    const t2 = (S0 + maj) | 0;

    h = g;
    g = f;
    f = e;
    e = (d + t1) | 0;
    d = c;
    c = b;
    b = a;
    a = (t1 + t2) | 0;
  }

  state[0] = (state[0] + a) | 0;
  state[1] = (state[1] + b) | 0;
  state[2] = (state[2] + c) | 0;
  state[3] = (state[3] + d) | 0;
  state[4] = (state[4] + e) | 0;
  state[5] = (state[5] + f) | 0;
  state[6] = (state[6] + g) | 0;
  state[7] = (state[7] + h) | 0;
}

export function sha256() {
  return makeHasher({
    init: [
      0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
      0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19,
    ],
    compress: sha256Compress,
    bigEndian: true,
    words: 8,
  });
}

/* ---------------- 工具 ---------------- */

export function toHex(bytes) {
  let s = '';
  for (let i = 0; i < bytes.length; i++) s += bytes[i].toString(16).padStart(2, '0');
  return s;
}

/** 一次性算完（文本用），省得调用方自己拼 update/digest */
export function digestHex(hasher, bytes) {
  hasher.update(bytes);
  return toHex(hasher.digest());
}

/** SHA-384 / SHA-512 交给浏览器实现：WebCrypto 没有流式接口，只用于文本和小文件 */
export async function webDigestHex(algo, bytes) {
  const buf = await crypto.subtle.digest(algo, bytes);
  return toHex(new Uint8Array(buf));
}
