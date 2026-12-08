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
  "熵 = 长度 × log₂(字符集大小)。默认三类（大小写 + 数字，共 62 个）时， 每增加一个字符，熵增加约 5.95 比特；选齐四类（再加符号，共 94 个）则约 6.55 比特。 默认的 20 位已经到 119 比特。":
    "Entropy = length × log₂(alphabet size). With the default three sets (62 characters) each extra character adds about 5.95 bits; turning symbols on as well (94 characters) makes it 6.55. The default length of 20 already reaches 119 bits.",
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
  "为什么默认不带符号": "Why symbols are off by default",
  "不少老旧系统会过滤特殊字符，或者把": "Plenty of legacy systems strip special characters, or treat",
  "当成 HTML 处理，注册时直接报错。所以默认只开大小写和数字。需要更强时勾上「符号」—— 不过 20 位纯字母数字已有 119 比特熵，真实场景里并不缺这一点。":
    " as HTML and reject the signup outright. That is why only letters and digits start enabled. Turn symbols on if you want them — though twenty alphanumeric characters already carry 119 bits, which is not the part you are short of.",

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
  /* ============================================================
     文件与文本哈希
     ============================================================ */
  "文件与文本哈希 — MD5 / SHA-1 / SHA-256 在线计算 | PixKit":
    "File & Text Hashes — MD5, SHA-1, SHA-256, computed locally | PixKit",
  "在线计算 MD5、SHA-1、SHA-256、SHA-512 哈希值。支持拖入任意大小的文件（边读边算，不占内存）、多文件批量、粘贴官方校验值自动比对。文件和文本都在浏览器本地处理，不上传。":
    "Compute MD5, SHA-1, SHA-256 and SHA-512 hashes. Drop files of any size (hashed as they are read, no memory spike), hash several at once, and paste the published checksum to compare. Everything runs in your browser; nothing is uploaded.",
  "文件与文本哈希 — MD5 / SHA-1 / SHA-256": "File & Text Hashes — MD5, SHA-1, SHA-256",
  "边读边算，几 GB 的文件也能算；支持粘贴校验值自动比对，全程不联网。":
    "Hashed while being read, so multi-gigabyte files work; paste a checksum to compare. No network involved.",
  "文件与文本哈希": "File & text hashes",
  "MD5 / SHA-1 / SHA-256 / SHA-512，大文件边读边算不吃内存，粘上校验值直接比对。":
    "MD5, SHA-1, SHA-256 and SHA-512. Large files are hashed as they are read, and a pasted checksum is compared for you.",
  "MD5 / SHA-1 / SHA-256 / SHA-512，大文件边读边算不吃内存，粘上校验值直接比对。":
    "MD5, SHA-1, SHA-256 and SHA-512. Large files are hashed as they are read, and a pasted checksum is compared for you.",
  "/ 文件与文本哈希": "/ File & text hashes",
  "计算 MD5、SHA-1、SHA-256、SHA-512。文件是边读边算的，几 GB 的镜像也不会把内存吃满；粘上官方给的校验值可以直接比对。":
    "Compute MD5, SHA-1, SHA-256 and SHA-512. Files are hashed as they are read, so a multi-gigabyte image never fills memory — and a pasted checksum can be compared directly.",
  "本地处理：文件一个字节都不会发出去。哈希只读取内容，不改动原文件。":
    "Local only: not a single byte leaves the machine. Hashing reads the content and never touches the original file.",
  "文本": "Text",
  "文件": "File",
  "文件数": "Files",
  "哈希值": "Hashes",
  "复制全部": "Copy all",
  "拖入文件，或点击选择": "Drop files here, or click to pick",
  "可以多选；文件不会被上传，也不会被修改": "Several at once is fine. Nothing is uploaded, nothing is modified.",
  "同时计算 SHA-1（多一份 CPU，结果多一列）": "Also compute SHA-1 (extra CPU, one more column)",
  "校验值": "Checksum",
  "这里没找到 32–128 位的十六进制串，检查一下粘的内容":
    "No 32–128 character hex string in there — check what you pasted",
  "粘贴要计算哈希的文本": "Paste the text you want to hash",
  "粘贴官方给的 MD5 / SHA-256，整行也可以": "Paste the published MD5 / SHA-256 — a whole line works too",
  "选择文件": "Choose files",
  "计算中…": "Computing…",
  "计算中 {p}%": "Computing {p}%",
  "当前浏览器不支持 SHA-512": "This browser doesn't support SHA-512",
  "移除": "Remove",
  "已完成": "Done",
  "总大小": "Total size",
  "已复制全部 {n} 项": "Copied all {n} values",
  "读取失败：{msg}": "Read failed: {msg}",
  "还没有可比的哈希值": "Nothing to compare against yet",
  "✗ 和已算出的 {n} 个值都不一致 —— 文件可能损坏，或者这个校验值不是它的":
    "✗ Matches none of the {n} computed values — the file may be damaged, or this checksum belongs to something else",
  "✓ 与 {name} 的 {alg} 一致": "✓ Matches the {alg} of {name}",
  "✓ 与这段文本的 {alg} 一致": "✓ Matches the {alg} of this text",

  /* 正文 */
  "MD5 已经不安全了，但校验还在用": "MD5 is broken, yet still used for checksums",
  "先说清楚边界：": "First, the boundary: ",
  "MD5 和 SHA-1 都不能用于安全场景": "neither MD5 nor SHA-1 is safe for security",
  "。两者都已被构造出碰撞， 攻击者可以让两个不同的文件拥有同一个 MD5 —— 所以下载站给的 MD5 不能用来证明文件\"没被人动过手脚\"。":
    ". Collisions have been constructed for both: an attacker can give two different files the same hash. A published MD5 therefore cannot prove a file wasn't tampered with.",
  "但它们仍然是好用的": "They are still useful for ",
  "完整性校验": "integrity checks",
  "工具：传输中断、磁盘坏块、下载被截断， 都会让哈希值完全不同。这类\"意外损坏\"不是攻击者制造的，MD5 完全够用，而且算得最快。 如果要做防篡改校验，用 SHA-256。":
    ": an interrupted transfer, a bad disk sector or a truncated download changes the hash completely. That is accidental damage, not an attacker, so MD5 is fine — and the fastest option. For tamper detection, use SHA-256.",
  "为什么几 GB 的文件也能算": "Why a multi-gigabyte file still works",
  "浏览器的": "The browser's ",
  "只有\"一次性\"接口：要把整个文件先读进内存才能开始算。 一个 4GB 的镜像在手机上是绝对读不进来的。":
    " is one-shot only: the whole file must be in memory before hashing starts. A 4GB image simply will not fit on a phone.",
  "所以这里 MD5 / SHA-1 / SHA-256 都是自己实现的": "So MD5 / SHA-1 / SHA-256 here are hand-written ",
  "增量算法": "incremental implementations",
  "：每次读 1MB， 喂给哈希器，然后丢掉这块数据。内存占用是恒定的几十 KB，文件多大都一样。 你可以打开任务管理器看内存曲线 —— 它是平的。":
    ": read 1MB, feed it to the hasher, drop it. Memory stays at a few dozen KB no matter the file size. Watch the memory graph in your task manager — it is flat.",
  "SHA-512 为什么只给文本：": "Why SHA-512 is text-only: ",
  "SHA-512 交给浏览器原生实现（更快），而原生接口不支持边读边算， 所以它只能处理已经完整读进内存的内容。文件那一栏因此只提供 MD5 / SHA-1 / SHA-256。":
    "SHA-512 is delegated to the browser's native implementation, which is faster but cannot stream. It only handles content already in memory, so the file side offers MD5 / SHA-1 / SHA-256.",
  "哈希不能被\"反推\"回原文": "A hash cannot be reversed",
  "哈希是单向的：从值推回原文在计算上不可行。但要注意 —— 这不等于\"安全\"。 如果原文是常见密码（比如":
    "Hashing is one-way: recovering the input from the value is not feasible. But that does not make it secure. If the input is a common password such as ",
  "），它的 MD5 早就被收录进彩虹表了， 搜一下就能查到原文。所以不要用\"把密码哈希一下\"当作保护手段。":
    ", its MD5 sits in every rainbow table and a search hands back the plaintext. Never treat hashing a password as protection.",
  "同一个文件算两次结果不一样？": "Why does the same file hash differently twice?",
  "那说明两次读到的字节不同。常见原因是文件正在被写入（下载还没完成、程序还在保存），或者读取时磁盘出错。等文件写完再算一次。":
    "Because the bytes differed between reads. Usually the file was still being written (a download in progress, an app saving), or the disk returned an error. Let it finish, then hash again.",
  "校验值里的空格和文件名要一起粘吗": "Do I paste the filename too?",
  "不用。校验值输入框会自动从整行里挑出 32–128 位的十六进制串，所以":
    "No. The field extracts the 32–128 character hex string from the line, so ",
  "这种格式整行粘贴也能识别，大小写也不敏感。": " pasted whole is understood, and case does not matter.",
  "算大文件的时候页面会卡住吗": "Does the page freeze on large files?",
  "每读完 1MB 就让出一次主线程，所以进度会实时更新，页面也还能点。但哈希本身是纯计算，速度取决于 CPU —— 一般 50–150MB/s，1GB 的文件大约十几秒。":
    "It yields after every 1MB, so progress keeps updating and the page stays clickable. Hashing itself is pure computation at roughly 50–150MB/s — about ten seconds for 1GB.",
  "为什么没有 SHA-384 / BLAKE3": "Why no SHA-384 or BLAKE3?",
  "SHA-384 用得比 SHA-512 少得多，暂时没加。BLAKE3 浏览器没有原生支持，自己实现要几千行，和\"零依赖、首屏快\"冲突。真要算它们，命令行一条":
    "SHA-384 is far rarer than SHA-512 and is not included yet. BLAKE3 has no native browser support and would take thousands of lines, which conflicts with zero dependencies. For either, a single ",
  "更合适。": " on the command line is the better tool.",
  "上传的文件会被保存吗": "Are uploaded files stored?",
  "没有上传这一步。文件是通过浏览器的 File API 本地读取的，开发者工具的 Network 面板里看不到任何文件数据发出。":
    "There is no upload step. Files are read locally through the browser's File API; the Network panel shows no file data leaving.",
  "EXIF 清除": "Strip EXIF",
};
