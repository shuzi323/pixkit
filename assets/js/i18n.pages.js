/**
 * 英文词典（新增页面）：文本编解码 / 隐私政策
 *
 * 键必须与页面里写的完全一致 —— 引擎按「中文原文」查表，
 * 长句被 <code>/<strong> 切成了多段，所以这里会出现只含半句的键。
 * 改页面文案就要同步改这里，否则英文界面会露出中文（i18n 测试会抓）。
 */

export const PAGES = {
  /* ============================================================
     文本编解码 /tools/encode/
     ============================================================ */
  "文本 Base64 / URL 编解码 — 在线转换，不上传 | PixKit":
    "Text Base64 / URL Encoder — Local, nothing uploaded | PixKit",
  "在线文本 Base64 编解码、URL 编码解码、HTML 实体转义，支持 URL 安全变体、中文与 emoji、非法字符定位。所有内容在浏览器本地处理，token 和密码不会离开你的设备。":
    "Encode and decode text with Base64, URL encoding and HTML entities, including URL-safe variants, proper Chinese and emoji handling, and clear errors on bad input. Everything runs in your browser, so tokens and passwords never leave your device.",
  "文本 Base64 / URL 编解码":
    "Text Base64 / URL Encoder",
  "Base64、URL 编码、HTML 实体三合一，编码解码双向切换。中文和 emoji 按 UTF-8 处理，不会变成乱码。":
    "Base64, URL encoding and HTML entities in one place, switchable in both directions. Chinese and emoji are handled as UTF-8, so nothing turns into mojibake.",
  "Base64、URL、HTML 实体三合一，中文与 emoji 不乱码，本地处理不上传。":
    "Base64, URL encoding and HTML entities in one place. Chinese and emoji survive intact. Nothing is uploaded.",
  "Base64、URL 编码、HTML 实体三合一，中文和 emoji 不乱码。粘进来的 token 不出浏览器。":
    "Base64, URL encoding and HTML entities in one place, with Chinese and emoji handled correctly. Pasted tokens stay in your browser.",
  "/ 文本编解码": "/ Text encoding",
  "本地处理：粘进来的 token、连接串、客户名单不会离开浏览器，也不会被记录。":
    "Local only: tokens, connection strings and customer lists never leave the browser, and are never logged.",

  /* 控件 */
  "转换方式": "Transform",
  "HTML 实体": "HTML entities",
  "编码": "Encode",
  "解码": "Decode",
  "字符集": "Alphabet",
  "URL 安全变体（": "URL-safe variant (",
  "且不补": " and no ",
  "转换方向": "Direction",
  "作用范围": "Scope",
  "参数值（& = ? 也转义）": "Query value (escapes & = ?)",
  "整条链接（保留 : / ? & =）": "Whole URL (keeps : / ? & =)",
  "表单格式（空格转 +）": "Form encoding (space becomes +)",
  "转义范围": "Escaping",
  "只转义": "Escape only ",
  "，中文原样保留": ", leave Chinese untouched",
  "原文": "Input",
  "结果": "Output",
  // 这两个名字本身就是英文，但 t() 会查一次表；给恒等映射，免得进「词典缺失」统计
  "Base64": "Base64",
  "URL": "URL",
  "字符": "characters",
  "字节": "bytes",
  "{name} 编码结果": "{name} encoded",
  "{name} 解码结果": "{name} decoded",
  "用作输入": "Use as input",
  "在这里粘贴要转换的文本": "Paste the text you want to convert",
  "转换失败，检查一下输入内容": "Conversion failed — check the input",

  /* 错误提示 */
  "这段内容里有不属于 Base64 的字符，只允许 A–Z a–z 0–9 + / - _ =":
    "This contains characters that aren't valid Base64. Allowed: A–Z a–z 0–9 + / - _ =",
  "不是合法的 Base64：长度对不上，补位等号可能被改动过":
    "Not valid Base64: the length is wrong, so the padding was probably altered",
  "Base64 解析失败，检查中间有没有被插入换行以外的字符":
    "Base64 decode failed — check whether something other than a line break was inserted",
  "解出来的字节不是 UTF-8 文本，可能是图片、压缩包或加密后的密文":
    "The decoded bytes aren't UTF-8 text. This is probably an image, an archive, or ciphertext",
  "百分号编码不合法：出现了单独的 % 或 %ZZ 这种写法":
    "Invalid percent-encoding: there's a lone % or something like %ZZ",
  "实体写法无法解析：形如 &#123; &#x4f60; 或 &amp;":
    "Unparseable entity. Expected forms like &#123; &#x4f60; or &amp;",
  "把原始版本贴在这里": "Paste the original version here",
  "把新版本贴在这里": "Paste the new version here",
  "剪贴板是空的": "The clipboard is empty",
  "读不到剪贴板，请手动粘贴": "Couldn't read the clipboard — paste manually",

  /* 说明正文 */
  "Base64 不是加密": "Base64 is not encryption",
  "这一点值得先说清楚：Base64 只是把字节换成 64 个可打印字符，任何人都能还原，":
    "Worth stating up front: Base64 just maps bytes onto 64 printable characters, and anyone can reverse it. ",
  "没有任何保密作用": "It provides no confidentiality at all",
  "。把密码 Base64 一下再发出去，等于没做任何保护。 它真正的用途是让二进制数据能安全地穿过只接受文本的通道 —— 邮件正文、JSON 字段、CSS 里的内嵌图片、URL 参数。":
    ". Base64-encoding a password before sending it protects nothing. Its real job is letting binary data travel through text-only channels: email bodies, JSON fields, inline images in CSS, URL parameters.",
  "所以如果你在找一个\"把内容藏起来\"的办法，Base64 不是那个答案。真要加密得用 AES 之类的算法， 而且密钥怎么传又是另一个问题。":
    "So if you're looking for a way to hide content, Base64 isn't it. That takes real encryption such as AES — and then passing the key becomes the next problem.",

  "中文为什么会乱码": "Why Chinese text turns into mojibake",
  "只接受每个字符都在 0–255 范围内的字符串。直接把中文丢进去会抛异常， 很多工具的做法是先":
    "only accepts characters in the 0–255 range. Handing it Chinese throws, so many tools first run ",
  "再转，绕一圈能跑通，但对 emoji 和生僻字仍会出错。":
    " and convert, which works until you hit emoji or rare characters.",
  "这里的做法是标准的：先按": "This tool does it properly: encode the text as ",
  "把文本编码成字节，再对字节做 Base64。 解码时反过来，并且用严格模式校验 —— 如果解出来的字节不是合法的 UTF-8（比如你拿一段图片的 Base64 来解）， 页面会明确告诉你\"这不是文本\"，而不是塞一堆":
    " bytes first, then Base64 the bytes. Decoding reverses that and validates strictly — if the bytes aren't valid UTF-8 (say you paste the Base64 of an image), the page says so instead of filling the screen with ",
  "给你。": ".",

  "URL 编码的三种范围，选错了就会出问题":
    "Three URL scopes, and picking the wrong one breaks things",
  "参数值": "Query value",
  "。连": ". It escapes ",
  "一起转义。拼接查询参数时用这个，否则参数里的":
    " as well. Use this when building a query string, otherwise an ",
  "会把一个参数劈成两个。": " inside a value splits it into two parameters.",
  "整条链接": "Whole URL",
  "。保留协议头和路径分隔符，适合把一条已经拼好的 URL 里的中文转掉。":
    ". Keeps the scheme and path separators, which suits escaping the Chinese in an already assembled URL.",
  "表单格式": "Form encoding",
  "：把空格转成": ": turns spaces into ",
  "，这是": ", the rule from ",
  "的规则。很多后端表单解析器只认这种。":
    ". Plenty of server-side form parsers accept nothing else.",
  "这三者在大部分情况下结果一样，所以问题往往在线上才暴露 —— 参数里带了一个":
    "All three usually produce the same output, so the bug only surfaces in production — a value contains a single ",
  "，接口收到的值被截断了。":
    " and the API quietly receives a truncated value.",

  "HTML 实体什么时候需要": "When HTML entities matter",
  "把用户输入拼进 HTML 之前必须转义": "Escape user input before assembling it into HTML: ",
  "，否则一个": ", otherwise a single ",
  "就能改变页面结构。现代的框架（React、Vue）在插值时会自动做，但拼字符串、写模板、生成邮件正文时经常漏掉。":
    " can change the page structure. React and Vue do it for you on interpolation, but string concatenation, templates and email bodies regularly miss it.",
  "另一个用途是让特殊字符在任何编码下都能显示：勾选\"只转义 ASCII 特殊字符\"之外的默认行为会把非 ASCII 字符 转成":
    "The other use is making characters survive any encoding: by default every non-ASCII character becomes ",
  "这种数字实体，适合生成对编码不友好的旧系统里用的内容。":
    " — a numeric entity, which suits old systems that choke on raw UTF-8.",

  "Base64 后面那些等号是干什么的": "What are those equals signs at the end?",
  "补位。Base64 每 3 个字节编成 4 个字符，字节数不是 3 的倍数时用":
    "Padding. Base64 turns every 3 bytes into 4 characters; when the byte count isn't a multiple of three it uses ",
  "补齐长度。解码时这些等号可以省略，本工具会自动补回来。":
    " to fill the length. Decoders may omit them, and this one puts them back for you.",
  "为什么我的 Base64 里有 - 和 _": "Why does my Base64 contain - and _?",
  "那是 URL 安全变体：把": "That's the URL-safe variant: ",
  "换成": " becomes ",
  "，避免在 URL 里被当成空格或路径分隔符。JWT 用的就是这种。勾上\"URL 安全变体\"再解码即可，本工具解码时两种都认。":
    ", so they aren't read as a space or a path separator inside a URL. JWTs use this form. Tick \"URL-safe variant\" when decoding — this tool accepts either.",
  "解码报错说不是合法文本": "Decoding says the result isn't valid text",
  "说明这段 Base64 还原出来的字节不是 UTF-8 文本，很可能是图片、压缩包或加密后的密文。二进制内容没法当作文本显示，这不是转换失败。":
    "It means the decoded bytes aren't UTF-8 text — most likely an image, an archive, or ciphertext. Binary content can't be shown as text; that isn't a conversion failure.",
  "能处理多大的文本": "How much text can it handle?",
  "几 MB 没问题，输入框会先变卡。再大就不适合放在浏览器输入框里了 —— 这种情况应该写脚本处理。":
    "A few megabytes is fine, though the textarea starts to lag. Beyond that it doesn't belong in a browser form — write a script instead.",

  /* ============================================================
     隐私政策 /privacy/
     ============================================================ */
  "隐私政策 — 不上传、不存储、不追踪 | PixKit":
    "Privacy Policy — No uploads, no storage, no tracking | PixKit",
  "PixKit 隐私政策：所有图片和文本处理都在你的浏览器本地完成，没有上传接口；只做不使用 Cookie 的匿名访问统计；不建账号、不存储文件。":
    "PixKit's privacy policy: every image and text tool runs locally in your browser with no upload endpoint; anonymous, cookie-free visit counts; no accounts and no stored files.",
  "隐私政策 — PixKit": "Privacy Policy — PixKit",
  "处理全在本地完成，没有上传接口；只做不使用 Cookie 的访问统计。":
    "Everything runs locally, there is no upload endpoint, and visits are counted without cookies.",
  "隐私政策": "Privacy policy",
  "/ 隐私政策": "/ Privacy",
  "这份说明写清楚三件事：我们能看到什么、看不到什么、以及你怎么自己验证。":
    "This page covers three things: what we can see, what we can't, and how you can check for yourself.",
  "最后更新：2026 年 11 月 29 日": "Last updated: 29 November 2026",

  "不用相信这段话，你可以自己看。": "Don't take our word for it — go and look.",
  "打开浏览器开发者工具（F12）的 Network 面板，然后拖一张图片进任意工具 —— 你会发现没有任何图片数据被发出去。这不是我们\"保证不看\"，而是页面上根本没有能接收它的接口。":
    "Open the Network panel in your browser's developer tools (F12), then drop an image into any tool. You won't see any image data being sent. This isn't a promise that we don't look — the page simply has no endpoint that could receive it.",

  "你处理的内容，我们收不到": "What you process, we never receive",
  "PixKit 的所有工具 —— 图片压缩、证件照、格式转换、批量改尺寸、图片转 PDF、EXIF 清除、 JSON 格式化、时间戳换算、密码生成、文本对比、编解码 —— 都在你的浏览器里运行。":
    "Every PixKit tool — image compression, ID photos, format conversion, batch resizing, image-to-PDF, EXIF stripping, JSON formatting, timestamp conversion, password generation, text diff, encoding — runs inside your browser.",
  "你选择的文件、粘贴的文本、生成的密码，从头到尾没有离开这台设备。 服务器只提供 HTML、CSS 和 JavaScript 这些静态文件，除此之外没有任何接收数据的接口。 换句话说：即使我们想知道你压了什么图，也拿不到。":
    "The files you pick, the text you paste, the passwords you generate: none of it leaves this device. The server only hands out static HTML, CSS and JavaScript; there is no endpoint that accepts data. In other words, even if we wanted to know which photo you compressed, we couldn't.",
  "这也是为什么装到桌面之后，断网也能继续用 —— 处理过程本来就不需要网络。":
    "That's also why the installed app keeps working offline — the processing never needed a network to begin with.",

  "访问统计": "Visit statistics",
  "本站使用 Cloudflare Web Analytics 统计访问量。它记录的是页面层面的信息， 不涉及你在工具里输入的任何内容。具体范围：":
    "This site uses Cloudflare Web Analytics to count visits. It records page-level information only and never touches what you type into a tool. Specifically:",
  "会记录": "Recorded",
  "页面地址、来源站点、浏览器与操作系统的大类、国家/地区、访问时间与停留时长":
    "Page URL, referring site, broad browser and OS family, country/region, visit time and time on page",
  "不会记录": "Not recorded",
  "Cookie、设备指纹、跨站行为、完整 IP 地址、你在工具里输入或生成的内容":
    "Cookies, device fingerprints, cross-site behaviour, full IP addresses, anything you type or generate",
  "用途": "Purpose",
  "知道哪些工具真的有人用，从而决定先修哪个、先做哪个。仅此而已":
    "Knowing which tools people actually use, so we can decide what to fix or build first. That's all",
  "它不使用 Cookie，因此不需要你点\"同意\"才能继续浏览。 如果你仍然不想被统计，浏览器插件（例如各类拦截器）可以屏蔽它，不影响任何功能。":
    "It sets no cookies, so you don't have to click \"accept\" before reading. If you'd still rather not be counted, a content blocker will hide it, and every feature keeps working.",

  "浏览器里的本地存储": "Local storage in your browser",
  "本站只在你的浏览器里存一个键：": "The site stores exactly one key in your browser:",
  "你选择的界面语言（中文或英文），存在 localStorage 里，用来避免下次进来又切回默认":
    "The interface language you picked (Chinese or English), kept in localStorage so a return visit doesn't reset it",
  "没有账号系统，没有 Cookie，没有用户标识。清空浏览器数据就会全部删除， 我们这边没有任何副本可以删 —— 因为从来没有上传过。":
    "No accounts, no cookies, no user identifiers. Clearing your browser data deletes all of it; there is no copy on our side to delete, because nothing was ever uploaded.",

  "第三方服务": "Third parties",
  "目前只有一个：": "There is exactly one:",
  "网站托管与内容分发，以及上面提到的访问统计。你的请求会经过它的网络":
    "Hosting and content delivery, plus the visit statistics described above. Your requests travel through its network",
  "本站没有接入字体 CDN、广告联盟、客服插件、社交媒体按钮或其它任何第三方脚本。 页面用到的字体是系统自带的，图标是内嵌的 SVG —— 所以打开页面时不会有额外的跨域请求。":
    "The site loads no font CDN, ad network, support widget, social button or any other third-party script. Fonts are the ones your system already has and icons are inline SVG, so opening a page triggers no extra cross-origin requests.",

  "广告": "Advertising",
  "现在页面上没有任何广告。这个站靠工具本身存在，不靠卖你的注意力。":
    "There are no ads on any page right now. This site exists because of the tools themselves, not because of your attention.",
  "如果将来接入广告（例如 Google AdSense），广告服务方可能会使用 Cookie 来展示个性化广告。 按照规则，我们会在接入之前更新这一页、写明具体服务方，并提供关闭个性化广告的方式。 在那之前，本页描述的\"没有广告脚本\"就是当前事实。":
    "If advertising is added later (Google AdSense, for example), the ad provider may use cookies to show personalised ads. As required, this page will be updated before that happens, name the provider, and explain how to turn off personalised ads. Until then, \"no ad scripts\" is simply the current state.",

  "儿童隐私": "Children's privacy",
  "本站不收集任何个人信息，也不要求注册，因此不存在针对儿童的额外数据收集。 工具本身面向一般用户，没有针对儿童设计的内容。":
    "The site collects no personal information and requires no sign-up, so there is no additional data collection aimed at children. The tools target a general audience and contain nothing designed for children.",

  "你的权利": "Your rights",
  "通常的隐私政策在这里会写\"你可以要求导出或删除你的数据\"。 本站的情况简单得多：没有账号、没有服务端存储，所以没有这样的流程需要走。 你要清理的只有浏览器 localStorage 里的那一项语言偏好，清空浏览器数据即可。":
    "Most privacy policies say \"you may request an export or deletion of your data\". Here it's simpler: no accounts, no server-side storage, so there's no such request to file. The only thing to clear is that one language preference in localStorage — clearing your browser data does it.",

  "政策变更": "Changes to this policy",
  "本页内容如果有实质变化（例如接入广告、增加统计方式），会同时更新顶部的\"最后更新\"日期。 建议在关注这类变化时以该日期为准。":
    "If anything material changes here (ads being added, a new kind of analytics), the \"last updated\" date at the top changes with it. Treat that date as the reference point.",

  "关于这一页": "About this page",
  "这份说明没有留下邮箱或其它联系方式，因为它不需要：本站没有账号、没有服务端存储， 也没有任何可以关联到具体某个人的数据。需要联系的情形在这里不存在。":
    "This page leaves no email address or other contact details because it doesn't need any: no accounts, no server-side storage, and nothing that could be tied to a specific person. The situations that would require contact don't exist here.",
  "如果你在核对时发现某一句话与页面的实际行为不符，那说明代码或这份文档有一边写错了 —— 这种情况下以你在开发者工具里看到的实际请求为准。":
    "If, while checking, you find a sentence here that doesn't match what the page actually does, then either the code or this document is wrong — and in that case, trust the requests you see in developer tools.",
};
