<p align="center">
  <a href="https://zszdsze.github.io/alignment-chart-anything/examples/xiyouji.html">
    <img src="examples/xiyouji.webp" alt="原著《西游记》阵营九宫格：从守序善良的唐僧到混乱邪恶的六耳猕猴，每一格都写了理由，注明出自第几回。">
  </a>
</p>

<h3 align="center">万物皆可阵营九宫格。</h3>

<p align="center">
给 <b>Claude Code</b>、<b>Codex</b>、<b>Cursor</b>、<b>Gemini CLI</b>、<b>OpenCode</b> 以及所有支持 Agent Skills 的 AI 助手用的技能。<br>
让 AI 调研任何话题，从守序善良排到混乱邪恶，每一格都写上理由和出处。不服的人可以直接把两格拖着互换。
</p>

<p align="center">
  <a href="https://agentskills.io"><img src="https://img.shields.io/badge/Agent_Skill-alignment-15171C?style=flat-square" alt="Agent Skill"></a>
  <a href="#安装"><img src="https://img.shields.io/badge/Claude_Code-plugin-D97757?style=flat-square" alt="Claude Code plugin"></a>
  <img src="https://img.shields.io/badge/dependencies-0-15171C?style=flat-square" alt="零依赖">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-15171C?style=flat-square" alt="MIT license"></a>
  <a href="https://github.com/zszdsze/alignment-chart-anything/actions/workflows/ci.yml"><img src="https://github.com/zszdsze/alignment-chart-anything/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
</p>

<p align="center">
  <a href="https://zszdsze.github.io/alignment-chart-anything/?lang=zh"><b>在线试玩</b></a> ·
  <a href="#作品集">作品集</a> ·
  <a href="#安装">安装</a> ·
  <a href="#能做什么">灵感</a> ·
  <a href="#align-格式">格式</a> ·
  <a href="#原理">原理</a> ·
  <a href="README.md">English</a>
</p>

---

让你的 AI 助手给任何东西做一张阵营九宫格：Git 命令、AI 模型、编程语言、小说里的人物，甚至你们团队自己用的工具。它会先想清楚**在这个话题里，守序和混乱、善良和邪恶分别是什么意思**，写进副标题；再去查资料，给九格各挑一个最贴切的，每一格写**一句为什么在这里**，附上读者能核对的出处。排版交给内置的渲染器：每一格一条彩色标题栏，从守序的蓝经过紫到混乱的红，善良浅、邪恶深；名字大大地写在中间，理由在下面，名字前面放一个 emoji 就成了格子里的图。

生成的每一张图都是一个可以吵架的网页。点格子看理由和出处；**把一格拖到另一格上，两格互换**，页面会记下每一项原来在哪一格，并把你的排法写进链接，复制发回去就行。

<p align="center">
  <img src="assets/demo.gif" width="760" alt="动图：在 Claude Code 阵营九宫格的网页上，把混乱邪恶那一格 --dangerously-skip-permissions 拖到守序善良上，两格互换。页面出现“You moved 2 cells”和 Reset、Copy link 按钮，点开这一格，面板显示：Lawful Good，Originally Chaotic Evil，理由，以及 Permission modes 文档的链接。">
  <br><sub>不服？拖一下，复制链接，发回去。</sub>
</p>

```text
/alignment 西游记阵营九宫格，只算原著，每一格注明第几回
```

上面这张图就是 [`examples/xiyouji.align`](examples/xiyouji.align)：九个人物，每一条理由都对照过百回本原文，注明回目。点击打开可以拖动互换的网页版。

## 快速开始

```bash
npx skills add zszdsze/alignment-chart-anything
```

然后在 Claude Code 里（Codex 里用 `$alignment`）：

```text
/alignment 三国演义人物阵营九宫格，只算原著
/alignment AI 编程工具阵营九宫格：守序 = 你说什么做什么，混乱 = 做它觉得你想要的
/alignment 什么才算三明治？横轴食材保守派到激进派，纵轴结构保守派到激进派
```

不需要 API key，不需要 `npm install`。渲染器是一个零依赖的 JavaScript 文件，Node 18+ 就能跑（浏览器里也能跑）。

## 作品集

<table>
  <tr>
    <td width="50%"><a href="https://zszdsze.github.io/alignment-chart-anything/examples/ai-alignment.html"><img src="examples/ai-alignment.webp" alt="AI 对齐阵营九宫格：从守序善良的 Constitutional AI 到混乱邪恶的 Sydney。"></a></td>
    <td width="50%"><a href="https://zszdsze.github.io/alignment-chart-anything/examples/claude-code.html"><img src="examples/claude-code.webp" alt="Claude Code 阵营九宫格：从守序善良的 CLAUDE.md 到混乱邪恶的 --dangerously-skip-permissions。"></a></td>
  </tr>
  <tr>
    <td><sub><b>AI 对齐的阵营九宫格。</b>语言模型会做的九件事：Constitutional AI 守序善良，幻觉混乱中立，谄媚中立邪恶，Sydney 混乱邪恶。每一格都链到论文或报道。<a href="examples/ai-alignment.align">源文件</a></sub></td>
    <td><sub><b>一个工具的九种性格。</b>Claude Code 阵营九宫格：守序是严格照配置办事，混乱是自己想办法。每一格都链到官方文档。<a href="examples/claude-code.align">源文件</a></sub></td>
  </tr>
  <tr>
    <td><a href="https://zszdsze.github.io/alignment-chart-anything/examples/ai-agent.html"><img src="examples/ai-agent.webp" alt="什么才算 AI Agent：自定义横纵轴的保守派到激进派图，从 Claude Code 到恒温器和 Clippy。"></a></td>
    <td><a href="examples/claude-code-explained.webp"><img src="examples/claude-code-explained.webp" alt="加了 --explain 的 Claude Code 阵营九宫格：格子编号，下面列出每一条理由和出处。"></a></td>
  </tr>
  <tr>
    <td><sub><b>自定义坐标轴。</b>什么才算 AI Agent？横轴是自主性的保守派到激进派，纵轴是行动力的保守派到激进派：Claude Code 人人都认，恒温器只有激进派认。<a href="examples/ai-agent.align">源文件</a></sub></td>
    <td><sub><b>带解释。</b>加上 <code>--explain</code>，格子会编号，每一条理由和出处都列在图下面，一张图就能把道理讲完。</sub></td>
  </tr>
</table>

每一张都可以在[在线试玩](https://zszdsze.github.io/alignment-chart-anything/?lang=zh)里打开，或者打开它自己的网页：点格子看理由，拖成你自己的排法，复制链接。

## 能做什么

凡是有“角色”的东西都行，或者行为像角色的东西。关键是说清楚两个轴在这里是什么意思：

| 阵营九宫格 | 守序 / 混乱的意思 | 试试 |
| --- | --- | --- |
| 开发工具 | 照配置办事 / 自己想办法 | `/alignment Git 命令阵营九宫格` |
| AI 模型和功能 | 你说什么做什么 / 做它觉得你想要的 | `/alignment 这个月的 AI 编程 Agent 阵营九宫格` |
| 一个领域的概念 | 照规矩来 / 钻规则的空子 | `/alignment AI 对齐问题阵营九宫格，每一格给一篇论文` |
| 你自己的技术栈 | 可预测 / 出人意料 | `/alignment 这个仓库里的服务，按半夜三点出事时的表现` |
| 保守派对激进派 | 自定义坐标轴 | `/alignment 什么才算三明治` |
| 小说、电影、游戏 | 以原文为准 | `/alignment 红楼梦阵营九宫格，只算前八十回` |
| 2×2 四象限 | 自定义坐标轴，两列两行 | `/alignment 先自动化哪件事：投入 vs 回报` |
| 美食、地方、好玩的 | 口味，附理由 | `/alignment 粽子馅阵营九宫格` |

## 安装

**Claude Code（插件）**

```bash
claude plugin marketplace add zszdsze/alignment-chart-anything
claude plugin install alignment@alignment-chart-anything
```

**任何 Agent（Claude Code、Codex、Cursor、Gemini CLI、OpenCode……）用 skills CLI**

```bash
npx skills add zszdsze/alignment-chart-anything
```

**让 AI 自己装。** 把这句话发给任意一个编程 Agent：

> Install the alignment skill: read https://raw.githubusercontent.com/zszdsze/alignment-chart-anything/main/INSTALL.md and follow it.

**手动安装。** 把 [`skills/alignment`](skills/alignment) 复制到 Agent 的技能目录，比如 Claude Code 的 `~/.claude/skills/alignment`，或 Codex 的 `~/.agents/skills/alignment`。

**只用渲染器**，不需要 AI：

```bash
npx github:zszdsze/alignment-chart-anything render chart.align --png
```

导出 PNG 会以无头模式调用本机的 Chrome、Edge、Brave 或 Chromium。没有也没关系，SVG 和可交互的 HTML 照样生成（HTML 页面上自带 PNG 按钮）。

## .align 格式

一张阵营图就是一个很短的、类似 Markdown 的文本文件。每一格是一个 `##` 标题，写明这一格的阵营；人选写在它下面。

```markdown
# 原著《西游记》阵营九宫格
> 守序：守戒律、讲规矩 · 混乱：不按套路出牌

页脚：出处为百回本回目

## 守序善良
- 唐僧 | 戒律一条不破：女儿国国王要招他为夫，他想的是“怎肯丧元阳，败坏了佛家德行”。 | 第五十四回

## 绝对中立
- 白龙马 | 一路驮人不吭声。

## 混乱邪恶
- 六耳猕猴 | 变成悟空的样子，一棒打晕唐僧，抢走包袱。 | 第五十七至五十八回
```

- `## 守序善良`、`## Lawful Good`、`## good lawful`：列和行哪个在前都行，大小写随意，中英文在任何文件里都认。正中间那格叫 `绝对中立`（或 `真中立`、`中立`、`True Neutral`）。标题顺序随意；没写的格子会画成“?”。
- `- 名字 | 理由 | 出处`。名字大字写在格子中间，理由在下面；出处在网页上（带链接）和 `--explain` 里显示，写 `出处：开` 还会印在格子里理由下面。名字开头的 emoji 会变成图。一格里可以放两三个。
- `横轴：` 和 `纵轴：`（或 `columns:`、`rows:`）可以自定义坐标轴，各 2 到 5 个标签（`横轴：食材保守派 | 食材中立派 | 食材激进派`），标题里各写一个标签就能定位到格子。标签前面可以加轴名：`横轴：对刘备的忠诚：死忠派 | 摇摆派 | 反骨派`。
- `主题：`（`经典`、`深色`、`纸张`）、`页脚：`、`解释：开`、`理由：关`、`出处：开`、`比例：3:4`（小红书竖图）、`宽度：1600`、`语言：zh`、`署名：关`。
- 中文直接写：`｜` 和 `：` 都认，标题栏写的是守序善良到混乱邪恶。

完整说明：[skills/alignment/references/syntax.md](skills/alignment/references/syntax.md)。各类阵营图的做法：[recipes.md](skills/alignment/references/recipes.md)。

## 命令行

```text
alignment render <file.align> [-o out.svg|out.html|out.png|folder/] [--theme NAME] [--png] [--explain] [--sources] [--no-reasons] [--aspect 3:4] [--scale N] [--open]
alignment check  <file.align> [--json] [--strict] [--lines]
alignment png    <file.align> [-o out.png] [--scale N] [--theme NAME] [--explain] [--aspect 3:4]
alignment new    <basic|custom|matrix> [--lang zh] [-o file.align]
alignment themes
```

`alignment check` 是给 AI 自查用的：哪个标题没对上格子、哪一格写了两遍、哪些格子空着、哪一项没写理由、副标题有没有说清两个轴、格子名是不是写错了，都会指出来并告诉它怎么改。`--lines` 还会把每个名字和理由的折行打印出来，看不了图的 AI 也能检查。

## 原理

1. **解析。** `.align` 文件变成一张网格。每个标题按其中的列名和行名对到格子上，中英文都认，顺序不限；对不上的放进下一个空格子，`check` 会提醒。
2. **配色。** 标题栏从守序的蓝经过紫到混乱的红，从善良的浅到邪恶的深，不管几行几列都这样排。白字看得清就用白字，看不清就用深色字。
3. **排名字。** 整张图的名字用同一个字号：最长的那个在自己格子里两行放得下的最大字号。折行挑最均匀的位置（空格、连字符或词与词之间，不会把收尾标点挤到行首）。理由在下面均匀折行，中文按词断开，图里的人名、短引语和回目不会被拆到两行。
4. **撑满比例。** 用 `--aspect 3:4` 这类比例时，会搜索文字缩放，让图正好撑满这个形状，字尽量大。
5. **解释。** 网页上点格子会显示理由和出处，图下面也全部列出。`--explain` 会给格子编号，把每一条理由和出处印在图下面。
6. **互换。** 网页里带着一份渲染器。把一格拖到另一格上，会改写 `.align` 文本、交换两格的人选（注释、设置和标题都不动），再重画；排法也写进网址的 `#s=…`，链接打开就是你的版本。
7. **自查。** `check` 把问题翻译成人话；技能要求 AI 说清坐标轴、核对每一条事实、渲染 PNG、看一眼、再改。

## 运行了什么

一切都在你自己的电脑上。技能用你本机的 Node.js 运行 [`skills/alignment/scripts`](skills/alignment/scripts) 里可读的、未压缩的、零依赖的脚本：

- `alignment.mjs`（命令行）读取你指定的 `.align` 文件，在旁边（或 `-o` 指定的位置）写出 `.svg`、`.html` 和 `.png`。
- `png.mjs` 以无头模式启动你已安装的 Chrome、Edge、Brave 或 Chromium，用临时目录里的一次性配置截图一个本地页面，然后删掉临时目录。用 `ALIGNMENT_CHROME` 环境变量指定浏览器。
- `--open` 让操作系统打开生成的结果。

不会下载、上传或发送任何东西，生成的网页也不发起任何网络请求。出处链接只有你点了才会打开。

## 常见问题

**AI 会不会瞎编？** 技能要求它先查资料再放格子，核对每一条理由，给出读者能核对的出处；找不到合适的人选就让那一格空着，不硬编。AI 仍然可能出错，所以发出去之前先读一遍理由，理由就是为此写的。

**阵营不就是主观看法吗？** 放哪一格是主观的，所以技能要求 AI 在副标题里说清两个轴的意思，并给每一格写一个你可以反驳的理由。理由里的事实不能是主观的。网页就是为反驳设计的：拖动格子互换，把你的版本发回去。

**只能三乘三吗？** 不是。`横轴：` 和 `纵轴：` 各可以写 2 到 5 个标签，2×2 四象限、5×5 大表都行，一格里也可以放两三个。

**结果能再改吗？** 能。SVG 干净规整（Figma、Illustrator、Inkscape、Keynote 都能打开），里面还嵌着原始的 `.align` 源文件。在网页上点 **Copy .align** 就能拿到按你的排法改好的文件。

**用什么字体？** 系统字体（Helvetica Neue、Arial、苹方、微软雅黑、Noto Sans CJK）和系统自带的彩色 emoji。纸张主题的标题用衬线体。中日韩文字都支持。

## 同系列

整个系列和所有示例都在 **[zszdsze.github.io](https://zszdsze.github.io/)**。

- **[tierlist-anything](https://github.com/zszdsze/tierlist-anything)**：万物皆可排成从夯到拉。每一项都有理由，读者可以拖格子改排名。
- **[iceberg-anything](https://github.com/zszdsze/iceberg-anything)**：万物皆可冰山图。人人都知道的在水面上，越冷门越往深处沉。
- **[metro-anything](https://github.com/zszdsze/metro-anything)**：万物皆可地铁图。学习路线、代码库、路线图、历史和故事都画成地铁线路图。
- **[periodic-anything](https://github.com/zszdsze/periodic-anything)**：万物皆可元素周期表。把任何领域的基本组成画成一张周期表海报。
- **[tech-radar-anything](https://github.com/zszdsze/tech-radar-anything)**：万物皆可技术雷达。采纳、试验、评估、暂缓，每个圆点都有理由和出处，读者可以拖圆点表达不同意见。

## 参与贡献

欢迎提 issue 和 PR，尤其是新的示例图（带理由和出处）、主题和排版改进。改动之前请跑 `npm test` 和 `npm run check`，用 `npm run examples` 重新渲染作品集。

如果 alignment-chart-anything 帮你做出了喜欢的东西，点个 star 能让更多人找到它。

## 许可证

[MIT](LICENSE) © zszdsze
