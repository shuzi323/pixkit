/**
 * 密码生成器 / 文本对比 的英文词典
 *
 * 这两个工具不属于图片，也不是"文本处理工具"（JSON/时间戳那一组），
 * 单独一个文件，避免再往已有词典里堆。
 */

export const DEV = {

  /* ---------- 密码生成器 ---------- */
  "/ 随机密码生成器": "/ Password generator",
  "随机密码生成器": "Password generator",
  "用浏览器的加密级随机数生成密码，可调长度和字符集，并实时告诉你这个密码有多难猜。":
    "Generate passwords from the browser's cryptographic random source, choose the length and character set, and see in real time how hard the result is to guess.",
  "密码在本地生成，不上传、不记录、不写任何日志。关掉页面就什么也不剩。":
    "Passwords are generated locally — never uploaded, never logged. Close the tab and nothing remains.",
  "长度": "Length",
  "生成数量": "How many",
  "1 个": "1",
  "3 个": "3",
  "5 个": "5",
  "10 个": "10",
  "包含字符": "Character sets",
  "小写 a-z": "Lowercase a-z",
  "大写 A-Z": "Uppercase A-Z",
  "数字 0-9": "Digits 0-9",
  "符号 !@#$": "Symbols !@#$",
  "排除易混字符 0O1lI|": "Skip look-alikes 0O1lI|",
  "弱": "Weak",
  "一般": "Fair",
  "强": "Strong",
  "很强": "Very strong",
  "熵 {bits} 比特 · 字符集 {size} 个": "{bits} bits of entropy · {size} characters",
  "暴力破解约需 {time}": "Brute force ≈ {time}",
  "按这个速度，实际无法破解": "Beyond any practical attack",
  "重新生成": "Regenerate",
  "全部复制": "Copy all",
  "至少要选择一类字符": "Pick at least one character set",
  "复制": "Copy",
  "已复制": "Copied",
  "已复制 {n} 个密码": "Copied {n} passwords",
  "剪贴板被拒绝，请手动选择复制": "Clipboard blocked — select and copy manually",

  "这里的随机数是真随机吗": "Is this actually random?",
  "用的是": "It uses",
  "，也就是操作系统提供的密码学安全随机数（CSPRNG），和":
    ", the operating system's cryptographically secure generator (CSPRNG) — an entirely different thing from",
  "完全不是一回事。 后者是伪随机，知道种子就能复现，任何涉及密码的场景都不该用它。":
    ". The latter is pseudo-random: recover the seed and you can reproduce its output, which rules it out for anything password-related.",
  "另外做了拒绝采样：如果直接把随机整数对字符集长度取模，靠前的字符出现概率会略高。 概率差异很小，但既然目标是密码，就不该有偏差。":
    "There's also rejection sampling. Taking a random integer modulo the alphabet size would make the first few characters marginally more likely; the bias is tiny, but this is a password, so it shouldn't exist at all.",
  "熵值怎么算，破解时间怎么估": "How entropy and crack time are estimated",
  "熵 = 长度 × log₂(字符集大小)。选齐四类字符（大小写 + 数字 + 符号，共 94 个）时， 每增加一个字符，熵增加约 6.55 比特。":
    "Entropy = length × log₂(alphabet size). With all four sets enabled (94 characters in total), every extra character adds roughly 6.55 bits.",
  "破解时间按\"离线暴力破解、每秒 100 亿次\"估算，这是消费级显卡跑哈希的乐观量级。 注意这是":
    "Crack time assumes offline brute force at 10 billion guesses per second — an optimistic figure for a consumer GPU. Note this is the",
  "平均": "average",
  "所需时间 —— 运气好可能第一秒就撞上。":
    " time; a lucky guess could land on the very first second.",
  "但长度不是全部。": "But length isn't everything.",
  "一个 20 位但包含你生日、名字拼音的密码， 实际强度远低于随机 20 位。这里是随机生成，天然没有这个问题；自己起密码时别照抄这里的字符组合思路。":
    "A 20-character password built from your birthday and the pinyin of your name is far weaker than twenty random characters. Everything here is random, so that problem can't arise — just don't copy the pattern when composing your own.",
  "生成出来怎么用": "What to do with the result",
  "不要记，交给密码管理器。人脑记不住十几个随机密码，硬记的结果一定是复用或简化 —— 那才是真正的风险来源。这里生成的密码复制到管理器里，之后浏览器自动填充即可。":
    "Don't memorise it — put it in a password manager. Nobody keeps a dozen random strings in their head; the result is always reuse or simplification, and that's where the real risk comes from. Copy these into your manager and let the browser autofill.",
  "唯一需要自己记的": "The one thing you do have to remember",
  "是密码管理器的主密码。那一个用一句长口令（四五个不相关的词拼起来）比随机字符更好记也更安全。":
    " is your manager's master password. For that, a passphrase of four or five unrelated words is both easier to recall and stronger than random characters.",
  "生成过程会不会被记录": "Is the generation logged anywhere?",
  "不会。页面没有任何上报接口，密码只存在于当前页面的内存里。想验证可以按 F12 打开网络面板，点「重新生成」——看不到任何请求发出。关掉标签页，内存里的内容也随之释放。":
    "No. The page has no reporting endpoint; passwords live only in memory. Open DevTools (F12) → Network and hit Regenerate — nothing is sent. Close the tab and that memory is released.",
  "为什么不在每类字符里强制各选一个": "Why not force one character from each set?",
  "那会降低熵。强制\"至少一个大写、一个数字\"意味着结果空间变小，攻击者可以少试一部分组合。现代系统的密码策略也早就放弃了这类规则（NIST SP 800-63B 明确不建议），改为要求长度。":
    "It would lower entropy. Forcing \"at least one uppercase, one digit\" shrinks the result space, letting an attacker skip part of the combinations. Modern policy dropped these rules long ago (NIST SP 800-63B advises against them) in favour of length.",
  "密码多长才够": "How long is long enough?",
  "随机密码 16 位、四类字符齐备时熵约 104 比特，已经远超任何实际攻击能力。日常账号 16 位足够，重要账号（邮箱、银行、密码管理器主密码）建议 20 位以上。":
    "A random 16-character password with all four sets carries about 104 bits — far beyond any practical attack. Sixteen is plenty for everyday accounts; email, banking and a master password deserve twenty or more.",
  "符号会不会导致某些网站不认": "Will symbols break some sites?",
  "有些老旧系统的表单会过滤特殊字符，或者把": "Some legacy forms strip special characters, or treat",
  "当成 HTML 处理。遇到注册失败就取消「符号」再生成一次，纯字母数字的 24 位密码强度同样充足。":
    " as HTML. If signup fails, uncheck symbols and generate again — a 24-character alphanumeric password is just as strong.",

  /* ---------- 文本对比 ---------- */
  "/ 文本对比": "/ Text diff",
  "文本对比": "Text diff",
  "把两段文本或代码贴进来，逐行标出新增与删除，改动的那几个字符也会单独高亮。":
    "Paste two versions of a text or a chunk of code; every added and removed line is marked, and the characters that actually changed are highlighted on their own.",
  "本地对比：合同、配置、密钥这类内容不会离开你的设备，可以按 F12 验证。":
    "Compared locally: contracts, configs and keys never leave your device. Check with F12 if you want.",
  "忽略大小写": "Ignore case",
  "忽略空白差异": "Ignore whitespace",
  "交换两侧": "Swap sides",
  "原始文本": "Original",
  "新文本": "New",
  "− 删除": "− removed",
  "+ 新增": "+ added",
  "复制结果": "Copy result",
  "两侧都贴上内容之后，这里会自动显示差异。":
    "Paste something on both sides and the differences appear here.",
  "再贴另一侧的内容就能开始对比。": "Add the other side to start comparing.",
  "差异是怎么算出来的": "How the diff is computed",
  "按行比较，用最长公共子序列（LCS）求最小编辑。先砍掉开头和结尾完全相同的部分， 只在中间真正有差异的区间做计算 —— 所以改动很少的大文件也很快。":
    "Line by line, using a longest-common-subsequence edit script. Identical leading and trailing lines are trimmed first, so only the region that genuinely differs gets computed — which keeps large files with few edits fast.",
  "行内的字符级高亮，是对\"被删的那一行\"和\"新增的那一行\"再做一次 LCS。 这就是为什么你能一眼看到「这一行只改了一个数字」，而不是整行涂红。":
    "The character-level highlight runs a second LCS over a removed line and its added counterpart. That's why you see \"one number changed\" instead of a whole line painted red.",
  "为什么不用逐字符对比全文": "Why not compare character by character?",
  "那会得到一篇几乎全红的输出。真实编辑是「删掉几行、加几行」， 按行对齐才符合人阅读的方式，字符级只用在成对的行上做补充。":
    "That would paint almost everything red. Real edits delete lines and add lines; aligning by line is how people read. Character-level detail is layered on top, only for paired lines.",
  "两边行数差很多的时候：": "When the two sides differ a lot in line count:",
  "比如把一段话拆成三行， 差异会显示为「删一行、加三行」，而不是「这一行被改了」。 这是按行比较的固有特性，所有 diff 工具都一样。":
    "Splitting one paragraph into three shows up as \"one line removed, three added\" rather than \"this line changed\". That's inherent to line-based comparison — every diff tool behaves this way.",
  "适合对什么": "What it's good for",
  "两份合同的条款、两版配置文件的差异、代码提交前后的变化、翻译稿和原文的对照。 这类内容往往带保密要求，而绝大多数在线 diff 工具是把你粘贴的内容发到服务器再返回结果的 —— 这里整个过程在本地完成，断网也能用。":
    "Two drafts of a contract, two versions of a config file, code before and after a commit, a translation against its source. Material like this is often confidential, yet most online diff tools send what you paste to a server. Here everything runs locally — it even works offline.",
  "能对比多大的文本": "How much text can it handle?",
  "单侧建议不超过 3000 行。超过之后计算量按平方增长，页面会明显变慢，所以到 8000 行会停止对比并给出提示。日常的配置、合同、代码文件远小于这个量级。":
    "Keep each side under 3000 lines. Cost grows with the square of the input, so the page slows noticeably; at 8000 lines it stops and tells you. Everyday configs, contracts and source files are far below that.",
  "忽略空白差异是什么意思": "What does \"ignore whitespace\" mean?",
  "把连续空白压成一个空格并去掉行首尾空白之后再比较。适合缩进被编辑器改过、或者从网页复制时多出空格的情况。改动的内容仍然按原文显示，只是判定「是否相同」时忽略空白。":
    "Runs of whitespace collapse to a single space and each line is trimmed before comparing — useful when an editor re-indented a file or a copy-paste added stray spaces. The text still displays as written; whitespace only affects the equality test.",
  "能把结果保存下来吗": "Can I save the result?",
  "可以直接选中输出区域复制，粘贴到邮件或文档里。没有单独导出文件的功能 —— 差异结果通常需要配合上下文说明，落成文档更合适。":
    "Select the output and copy it into an email or a document. There's no file export — a diff usually needs surrounding explanation, so a document is a better home for it.",
  "为什么两段看起来一样却没显示差异": "Why does identical-looking text show no differences?",
  "如果输出为空且提示「两侧内容一致」，说明按当前选项（可能勾了忽略大小写或空白）判定为相同。取消勾选再看一次，通常能发现全角/半角空格、Tab 与空格混用这类看不见的区别。":
    "If the output is empty and says the sides match, the current options (ignore case or whitespace) consider them equal. Uncheck and compare again — you'll usually find full-width spaces, or tabs mixed with spaces.",
  "剪贴板被拒绝，请用 Ctrl+V 粘贴": "Clipboard blocked — paste with Ctrl+V",
  "文本超过 {n} 行，超出本工具的计算范围。建议先分段对比。":
    "Over {n} lines — beyond what this tool will compute. Compare it in smaller chunks.",
  "两侧内容一致": "Identical",
  "{n} 行相同": "{n} lines unchanged",
  "复制失败，请手动选择": "Copy failed — select manually",

  /* ---------- 首页与页脚 ---------- */
  "加密级随机数生成，实时算熵值和破解时间。不上传、不记录，关掉页面什么都不剩。":
    "Cryptographic randomness with live entropy and crack-time estimates. Nothing uploaded, nothing logged.",
  "逐行标出新增与删除，改动精确到字符。合同、配置、代码版本之间比一遍。":
    "Marks added and removed lines down to the character. Compare contracts, configs and code versions.",
  "密码生成器": "Password generator",
  "批量加水印、图片拼图、批量去 EXIF 正在开发中 —— 有想加的可以直接提。":
    "Batch watermarking, stitching and bulk EXIF removal are in the works — tell us what else you need.",
};
