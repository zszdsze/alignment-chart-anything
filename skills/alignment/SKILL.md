---
name: alignment
description: Turn anything into an alignment chart. Places the things, people or characters of any topic (AI tools and models, programming habits, product features, coworkers' archetypes, book and film characters, foods) on the classic Dungeons & Dragons grid from Lawful Good to Chaotic Evil (阵营九宫格 in Chinese), or on any two axes you name ("Is it a sandwich?"-style purist/rebel charts, 2×2 matrices), with a short reason for every pick, and draws it (SVG, interactive HTML where readers click a cell for its reason and source and drag one cell onto another to swap them and share their own chart, and PNG) with a bundled zero-dependency renderer. Use when the user asks for an alignment chart, 阵营九宫格, 阵营图, a lawful/chaotic or good/evil sorting of anything, a purist-vs-rebel chart, or a 2×2 / 3×3 grid of examples with reasons.
license: MIT
metadata:
  author: zszdsze
  homepage: https://github.com/zszdsze/alignment-chart-anything
  version: 0.2.0
---

# Alignment: turn anything into an alignment chart

You sort whatever the user cares about onto an alignment chart and draw it: a grid of cells, each named by its alignment, each holding the one thing that fits it best with a short reason.

- A **cell** is one combination of the two axes: `Lawful Good`, `True Neutral`, `Chaotic Evil` (or `守序善良`, `绝对中立`, `混乱邪恶`).
- An **item** is the thing placed in a cell: a tool, a habit, a character, a dish. It gets a short name and one punchy sentence on why it belongs there.

The classic chart is 3×3: columns Lawful, Neutral, Chaotic; rows Good, Neutral, Evil. You can name your own axes, from 2×2 to 5×5.

You write a short `.align` file in a Markdown-like format, and the bundled CLI does the rest: band colours from blue (lawful) to red (chaotic) and light (good) to dark (evil), names and reasons fitted into the cells, emoji pictures, axis labels for custom charts, and export to SVG, interactive HTML and PNG. Never hand-write SVG.

## Run the CLI

The CLI is `scripts/alignment.mjs` in the folder that contains this SKILL.md. It needs Node 18+ and nothing else. Keep the quotes: skill folders often have spaces in their path.

```bash
A="<this-skill-folder>/scripts/alignment.mjs"
node "$A" new basic > topic.align          # starter: basic | custom | matrix   (add --lang zh)
node "$A" check topic.align                # lint; fix every error and warn
node "$A" check topic.align --lines        # also print how every name and reason is broken into lines
node "$A" render topic.align --png         # writes topic.svg, topic.html and topic.png
node "$A" render topic.align --png -o out/ # the same three files, in the folder out/
node "$A" render topic.align --explain -o explained.png   # every reason and source printed under the chart
node "$A" render topic.align --theme dark -o dark.png     # classic | dark | paper
node "$A" render topic.align --aspect 3:4 -o post.png     # a tall image for social feeds, with bigger text
node "$A" render topic.align --explain --no-reasons -o list.png  # a compact grid of names, with the reasons listed below
node "$A" png topic.align --scale 3                       # only the PNG, at 3× pixel density (default 2)
```

PNG export uses a local Chrome, Edge, Brave or Chromium in headless mode. If none is installed, deliver the SVG and HTML; the HTML page has a PNG button.

## Workflow

1. **Decide what the axes mean for this topic.** "Lawful" and "chaotic", "good" and "evil" mean something different for Git commands, for AI models and for 西游记. Say it in the subtitle (`> Lawful: follows the docs · Chaotic: finds its own way`). If the topic has a natural pair of opposing stances (purist vs rebel about what counts as a sandwich, an agent, a game), use custom axes instead (see below).
2. **Gather candidates and facts.** Research the topic: docs, papers, the source text. The placement is a joke or an opinion, but every fact in a reason must be true. Cite a source for anything a reader could dispute; for fiction, the chapter or episode. To show the sources in the picture itself, set `sources: on` (`出处：开`): each source is drawn in grey under its reason, so a chapter belongs in the source column, not in the reason. Date charts about things that change ("as of December 2026").
3. **Fill every cell with the best fit.** One item per cell. The chart works when each pick makes a reader nod or laugh: the obvious Lawful Good, a surprising but defensible Chaotic Good, and an Evil row that is funny rather than cruel. Prefer a well-known example to an obscure one. If two things fit a cell, pick one and mention the other in its reason. Leave a cell empty only when nothing fits; it is drawn with a "?".
4. **Write names and reasons.** A name is what people call the thing, in one to three short words (`CLAUDE.md`, `Sycophancy`, `六耳猕猴`). A reason is one short sentence, about 8 to 20 words or 15 to 40 Chinese characters, that shows the alignment through a concrete fact ("Skips every permission check, and warns you in its own name"). Long reasons are cut in the picture (the page shows them whole). Add the source after a second `|`. An emoji at the start of a name becomes the cell's picture (`🧱 The base model`); use emoji on every cell or on none. A command with a pipe in it goes in backticks or gets `\|` (`` `ls | wc -l` ``); backticks and `**bold**` marks are not drawn. `\n` in a name or reason forces a line break.
5. **Check.** Run `check` and fix every `error` and `warn`; each message says how. Notes are advice.
6. **Render and look.** Run `render topic.align --png` and look at the PNG if you can view images. Names should be large and reasons whole. A cut reason or a name in small letters means it is too long.
7. **Deliver.** Give the paths to `topic.html` (click a cell for its reason and source; drag a cell onto another to swap them, then "Copy link" shares that chart; download PNG or SVG), `topic.svg` and `topic.png`, plus one or two sentences on the picks. Mention `--aspect 3:4` (for 小红书 or Instagram), `--explain` (reasons and sources printed under the chart) and the other themes.

## The .align format

```markdown
# The Something Alignment Chart
> What lawful/chaotic and good/evil mean here (optional; repeat the line for a second line)

// Lines starting with // are comments. Settings go anywhere outside an item.
theme: classic
footnote: Sources: … · as of December 2026

## Lawful Good
- 📜 First pick | Why it is lawful and why it is good. | https://example.com/source

## True Neutral
- 🧱 Second pick | Why it takes no side.

## Chaotic Evil [red]
- 😈 Third pick | A reason that runs on
  continues on an indented line.
```

This block is itself a valid chart: three cells filled, the other six drawn with a "?".

- **Cells** are `##` headings that name an alignment, in either order and any case: `Lawful Good`, `good lawful`, `True Neutral` (also `Neutral`, `Neutral Neutral`), `守序善良`, `绝对中立`. The order of the headings in the file does not matter. A heading that names no cell fills the next free one, left to right and top to bottom. A colour in brackets overrides the band: red, orange, gold, yellow, lime, green, cyan, blue, indigo, pink, purple, grey, or a hex colour.
- **Items** are list items: `- Name | reason | source`. The name and the reason are drawn in the cell; the source appears on the HTML page and with `--explain`. One item per cell is the norm; two or three share a cell with smaller text.
- **Sources** are a URL, a titled link `[Bai et al., 2022](https://arxiv.org/abs/2212.08073)` or plain text (`第五十四回`).
- **Custom axes:** `columns: Purist | Neutral | Rebel` and `rows: …` (2 to 5 each) replace the classic axes and are drawn as labels along the top and the left. Give an axis a title with a colon before its labels: `columns: How much it decides: Purist | Neutral | Rebel` (`横轴：对刘备的忠诚：死忠派 | 摇摆派 | 反骨派`). Each heading names one column and one row: `## Ingredient purist, Structure rebel`. When every heading only names its column and row, the bands are plain colour strips, since the labels already say it.
- **Settings:** `theme:` (classic, dark, paper), `footnote:`, `explain: on`, `reasons: off` (names only), `sources: on` (sources under the reasons), `aspect: 3:4` (a shape for social posts, with bigger text), `width: 1600` (a sharper image), `credit: off`, `lang: zh|en`. Command-line options override the file.
- **Chinese:** full-width `｜` and `：` work like `|` and `:`, and settings can be written in Chinese (`页脚：`, `比例：3:4`, `主题：深色`, `横轴：…`, `纵轴：…`).

The full reference is in [references/syntax.md](references/syntax.md); recipes for different kinds of charts are in [references/recipes.md](references/recipes.md).

## How the layout works

- The title and subtitle sit at the top, then the grid. Each cell has a coloured band with its alignment and a body with the emoji, the name and the reason. In each row the names start at the same height, so the pictures and names line up across the row.
- Every cell in a row is as tall as the longest reason in that row, so keep reasons about the same length.
- Every name uses one text size: the largest at which each name fits in two lines, unless a single long name would shrink all the others (then that name breaks after a hyphen instead). Reasons are wrapped into even lines.
- `aspect:` makes the chart that shape and spends the extra room on bigger text, so a 3:4 image reads on a phone.
- The HTML page lists every reason and source under the picture. `--explain` prints them into the picture instead, numbered.
- On the HTML page, readers can drag the contents of one cell onto another to swap them. The page redraws the chart, notes where each moved item was, and puts the new arrangement in the link (`#s=…`) so it can be shared.

## Quality bar

- `check` reports zero errors and zero warnings.
- The subtitle says what the axes mean, and every pick follows from it.
- Every cell is filled, and every reason states a true, concrete fact.
- Place work, products, ideas and fictional characters, not private people. Real public figures only for what they did in public, and nothing cruel; the Evil row should be funny, not hurtful.
