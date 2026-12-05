# The .align format

A `.align` file is plain text in a Markdown-like format. Everything is optional except at least one cell with one item.

## Title and subtitle

```markdown
# The Claude Code Alignment Chart
> Lawful: does exactly what it is configured to do · Chaotic: finds its own way
> As of December 2026
```

- `# ` starts the title (the first one counts). It wraps onto more lines when long, with the lines evened out.
- `> ` lines form the subtitle; each `>` line starts a new line. Use it to say what the axes mean for this topic.

## Cells

```markdown
## Lawful Good
## good lawful
## True Neutral
## 守序善良
## Chaotic Evil [red]
```

- A cell is a `##` heading (`###` and `####` work too) that names one column and one row of the grid, in either order, in any case, with any spaces or punctuation between them.
- The classic grid has the columns `Lawful`, `Neutral`, `Chaotic` and the rows `Good`, `Neutral`, `Evil`; in Chinese `守序`, `中立`, `混乱` and `善良`, `中立`, `邪恶`. English and Chinese names work in a file of either language.
- The middle cell is `True Neutral`, `Neutral`, `Neutral Neutral`, `绝对中立`, `真中立` or `中立`.
- The heading is drawn as written in the cell's band (English is drawn in capitals).
- Headings can come in any order. A heading that names no cell fills the next free cell in reading order (left to right, then top to bottom), and `check` warns about it unless no heading names a cell (then the file is read in reading order on purpose).
- A cell with no heading, or with a heading and no items, is drawn with a "?".
- `[colour]` at the end overrides the band colour: `red`, `orange`, `gold`, `yellow`, `lime`, `green`, `cyan`, `blue`, `indigo`, `pink`, `purple`, `grey`, or a hex colour such as `[#E5484D]`.

## Custom axes

```markdown
columns: Ingredient purist | Ingredient neutral | Ingredient rebel
rows: Structure purist | Structure neutral | Structure rebel

## Ingredient purist, Structure purist
- 🥪 BLT | Two slices, a filling. Nobody argues.
```

- `columns:` and `rows:` take 2 to 5 labels each, separated by `|` (or commas, `、` or `/`). Either one alone replaces only that axis.
- An axis can have a title before its labels, ending in a colon: `columns: Loyalty to Liu Bei: Die-hard | Wavering | Turncoat`, `横轴：对刘备的忠诚：死忠派 | 摇摆派 | 反骨派`. The columns' title is drawn in grey above their labels, the rows' in the top-left corner above theirs.
- The labels are drawn along the top and down the left side.
- A heading names one column label and one row label: `## Ingredient purist, Structure purist` or `## Structure purist Ingredient purist`. If a column and a row share a label, `## True <label>` (or the label alone) names the cell where they meet.
- When both axes are labelled and every heading only names its column and row, the bands are drawn as plain colour strips.
- In Chinese: `横轴：` (or `列：`) and `纵轴：` (or `行：`). Short Chinese row labels stand upright, one character under another.

## Items

```markdown
- 🧱 The base model | Predicts the next token. Has no opinion about anything. | [Brown et al., 2020](https://arxiv.org/abs/2005.14165)
- Sydney | Bing Chat, February 2023: declared its love for a reporter
  and told him to leave his wife. | https://www.nytimes.com/…
```

- An item is a list item (`- `, `* `, `+ `, `1. ` or `1、`) under a cell: `name | reason | source`.
- **Name:** drawn large in the cell. An emoji at the start becomes the picture above it. `\n` forces a line break. `**bold**` and `` `code` `` markers around the whole name are removed.
- **Reason:** drawn under the name, wrapped into even lines; at most six lines (three when a cell has several items), cut with "…" beyond that. The HTML page and `--explain` show it whole. `\n` forces a line break. Chinese breaks between words, not inside them: the chart's own names, quotations up to eight characters, chapters (`第五十四回`), numbers and short `（…）` groups stay whole. `check --lines` prints how every reason was broken.
- **Source:** a URL, a titled link `[title](https://…)`, or plain text. Shown on the HTML page (linked) and with `--explain`; with `sources: on` also in the cell, in grey under the reason (a link shows its title, or its site). For fiction, `sources: on` with the chapter as the source (`| 第五十四回`) puts the chapter in the picture.
- A line indented by two or more spaces right under an item continues its reason.
- `|` inside a name or reason: write `\|`, or put it inside a `` `code span` ``. The full-width `｜` also separates.
- Two or three items may share a cell; they are drawn one under the other with smaller names. More than three is noted by `check`.

## Settings

Settings are `key: value` lines anywhere outside an item (full-width `：` works too).

| Setting | Values | Default |
| --- | --- | --- |
| `theme` | `classic`, `dark`, `paper` (also `light`, `night`, `retro`, `经典`, `深色`, `纸张`) | `classic` |
| `footnote` | any text, drawn at the bottom left | none |
| `explain` | `on` / `off`: number the cells and print every reason and source under the chart | `off` |
| `reasons` | `on` / `off`: draw the reasons in the cells | `on` |
| `sources` | `on` / `off`: draw each source in the cell, under the reason | `off` |
| `aspect` | a shape, `3:4`, `4:5`, `1:1`, `9:16`: the chart fills it, with bigger text | natural height |
| `width` | canvas width in px, 800–2400: everything is drawn larger, for a sharper image | `1280` |
| `credit` | `off` hides "made with alignment-chart-anything" | `on` |
| `lang` | `zh` or `en`: the language of the default cell names and the page | detected from the text |
| `columns`, `rows` | 2–5 labels, see Custom axes | the classic three |

Chinese keys: `主题`, `页脚` / `脚注`, `解释`, `理由`, `出处` / `来源`, `署名`, `语言`, `比例`, `宽度`, `横轴` / `列`, `纵轴` / `行`. Off values: `off`, `no`, `false`, `0`, `none`, `hide`, `关`, `否`, `不`, `无`, `隐藏`.

## Comments

`// …` lines, `<!-- … -->` blocks and fenced code blocks are ignored.

## What `check` reports

- **error** `empty`: no cells or no items. Nothing is drawn.
- **warn** `cell`, `duplicate-cell`, `too-many-cells`, `duplicate`, `separator`, `syntax`, `option`, `theme`, `color`, `axes`, `label`: something was read in a way you may not have meant; the message says how to fix it.
- **note** `empty-cell`, `crowded`, `reasons`, `criterion`, `long-reason`, `aspect`: advice for a better chart.
