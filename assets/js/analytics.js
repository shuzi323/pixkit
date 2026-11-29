/**
 * Cloudflare Web Analytics
 *
 * token 从 Dashboard → Web Analytics → 添加站点 拿到，填到下面一行即可。
 * 留空时这个文件不发任何请求 —— 所以本地预览、离线测试都不会有多余的网络活动。
 *
 * 为什么不用直接往每个页面塞 <script data-cf-beacon> 标签：
 * 13 个页面 + 构建期生成的预设页，token 一换就得改十几处，漏一个就一直丢数据。
 * 集中在一行，改一次全站生效。
 *
 * 它不使用 Cookie、不做跨设备追踪、不记录完整 IP，也看不到用户输入的任何内容
 * （内容根本没有离开浏览器）。这是能在"零上传"承诺下说明白的统计方式。
 */

const TOKEN = '';

if (TOKEN) {
  const s = document.createElement('script');
  s.defer = true;
  s.src = 'https://static.cloudflareinsights.com/beacon.min.js';
  s.setAttribute('data-cf-beacon', JSON.stringify({ token: TOKEN }));
  document.head.appendChild(s);
}
