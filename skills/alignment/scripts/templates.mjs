// alignment-chart-anything · templates.mjs
// Starter files for `alignment new <kind>`. Each one passes `alignment check --strict`.

export const TEMPLATES = {
  en: {
    basic: `# The Something Alignment Chart
> Lawful: what following the rules means here · Chaotic: what breaking them means

footnote: Sources: … · as of December 2026

// One "## " heading per cell, named by its alignment. Under it: - Name | why it belongs there | source
// Every fact in a reason should be true; put a link or a citation after the second "|". An emoji at the
// start of a name becomes the cell's picture: - 📜 First pick | …
// A colour goes in brackets after a cell's name to override its band: ## Lawful Good [green]

## Lawful Good
- First pick | Follows the rules, and the rules are good. | https://example.com/source

## Neutral Good
- Second pick | Does good, rules or no rules.

## Chaotic Good
- Third pick | Breaks the rules to do good.

## Lawful Neutral
- Fourth pick | The rules are the point.

## True Neutral
- Fifth pick | No side taken.

## Chaotic Neutral
- Sixth pick | Does what it likes.

## Lawful Evil
- Seventh pick | Does harm by the book.

## Neutral Evil
- Eighth pick | Does harm when it pays.

## Chaotic Evil
- Ninth pick | Does harm for the fun of it.
`,
    custom: `# Is It a Sandwich?
> Ingredient purists want bread and filling; structure purists want two slices

// Name your own columns and rows; each heading names one of each, in either order.
columns: Ingredient purist | Ingredient neutral | Ingredient rebel
rows: Structure purist | Structure neutral | Structure rebel

## Ingredient purist, Structure purist
- 🥪 BLT | Two slices, a filling. Nobody argues.

## Ingredient neutral, Structure purist
- 🍔 Burger | A bun is bread, if you squint.

## Ingredient rebel, Structure purist
- 🍦 Ice cream sandwich | Two wafers and a filling: structurally perfect.

## Ingredient purist, Structure neutral
- 🌯 Wrap | Bread and filling, one piece folded.

## Ingredient neutral, Structure neutral
- 🌭 Hot dog | The eternal question.

## Ingredient rebel, Structure neutral
- 🌮 Taco | A folded tortilla around anything.

## Ingredient purist, Structure rebel
- 🍞 Toast | Bread with something on top counts, apparently.

## Ingredient neutral, Structure rebel
- 🍕 Pizza | An open-faced sandwich, technically.

## Ingredient rebel, Structure rebel
- 🥟 Dumpling | Dough around a filling. Why not?
`,
    matrix: `# What to Automate First
> Effort to automate against time it saves each week

// Any grid from 2×2 to 5×5: name the columns and the rows, then one heading per cell.
columns: Easy | Hard
rows: Saves a lot | Saves a little

## Easy, Saves a lot
- Release notes | The agent reads the merged PRs and writes them in a minute.

## Hard, Saves a lot
- Code review | Worth it, but it needs your conventions written down first.

## Easy, Saves a little
- Commit messages | Quick to set up, saves seconds each time.

## Hard, Saves a little
- Meeting notes | Needs access to calls, for a summary nobody reads.
`,
  },
  zh: {
    basic: `# 某某阵营九宫格
> 守序：这里“守规矩”指什么 · 混乱：这里“不按套路”指什么

页脚：出处：…… · 截至 2026 年 12 月

// 每格一个“## ”标题，写阵营名。下面一行：- 名字 | 为什么在这一格 | 出处
// 理由里的事实要属实，出处写在第二个“|”后面（链接、书名、第几回都行）。名字开头放一个 emoji，就成了这一格的图：- 📜 第一个 | ……
// 想换某一格的颜色，在标题后加方括号：## 守序善良 [green]

## 守序善良
- 第一个 | 守规矩，规矩也是好的。 | 出处

## 中立善良
- 第二个 | 做好事，不管规矩。

## 混乱善良
- 第三个 | 为了做好事打破规矩。

## 守序中立
- 第四个 | 规矩本身就是目的。

## 绝对中立
- 第五个 | 不站队。

## 混乱中立
- 第六个 | 想干嘛干嘛。

## 守序邪恶
- 第七个 | 照章办事地使坏。

## 中立邪恶
- 第八个 | 有好处就使坏。

## 混乱邪恶
- 第九个 | 纯粹为了好玩使坏。
`,
    custom: `# 这算不算三明治？
> 原料派要面包加馅，结构派要两片夹一层

// 自己定义横轴和纵轴；每个标题写一个横轴名和一个纵轴名，顺序随意。
横轴：原料保守派 | 原料中立派 | 原料激进派
纵轴：结构保守派 | 结构中立派 | 结构激进派

## 原料保守派 结构保守派
- 🥪 培根生菜番茄三明治 | 两片面包一层馅，没人有意见。

## 原料中立派 结构保守派
- 🍔 汉堡 | 面包胚也算面包。

## 原料激进派 结构保守派
- 🍦 冰淇淋三明治 | 两片饼干夹一层，结构满分。

## 原料保守派 结构中立派
- 🌯 卷饼 | 有饼有馅，只是卷起来了。

## 原料中立派 结构中立派
- 🌭 热狗 | 永恒的争论。

## 原料激进派 结构中立派
- 🌮 塔可 | 一张饼对折，什么都能夹。

## 原料保守派 结构激进派
- 🍞 吐司 | 面包上放点东西也算？

## 原料中立派 结构激进派
- 🍕 披萨 | 严格来说是开口三明治。

## 原料激进派 结构激进派
- 🥟 饺子 | 面皮包馅，凭什么不算？
`,
    matrix: `# 先自动化哪件事
> 横轴：做起来难不难 · 纵轴：每周能省多少时间

// 从 2×2 到 5×5 都行：写好横轴和纵轴，再每格一个标题。
横轴：容易 | 难
纵轴：省很多 | 省一点

## 容易 省很多
- 发版说明 | AI 读一遍合并的 PR，一分钟写完。

## 难 省很多
- 代码评审 | 值得做，但得先把团队规范写下来。

## 容易 省一点
- 提交信息 | 很快配好，每次省几秒。

## 难 省一点
- 会议纪要 | 要能接入会议，写出来也没人看。
`,
  },
};
