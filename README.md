<p align="center">
  <a href="https://zszdsze.github.io/alignment-chart-anything/examples/ai-alignment.html">
    <img src="examples/ai-alignment.webp" alt="The AI Alignment Alignment Chart: nine things a language model does, from Constitutional AI in Lawful Good to Sydney in Chaotic Evil, each cell with the reason it is there.">
  </a>
</p>

<h3 align="center">Turn anything into an alignment chart.</h3>

<p align="center">
An agent skill for <b>Claude Code</b>, <b>Codex</b>, <b>Cursor</b>, <b>Gemini CLI</b>, <b>OpenCode</b> and any agent that reads Agent Skills.<br>
Your agent sorts any topic from Lawful Good to Chaotic Evil, with a reason and a source in every cell. Readers swap the cells to argue back.
</p>

<p align="center">
  <a href="https://agentskills.io"><img src="https://img.shields.io/badge/Agent_Skill-alignment-15171C?style=flat-square" alt="Agent Skill"></a>
  <a href="#install"><img src="https://img.shields.io/badge/Claude_Code-plugin-D97757?style=flat-square" alt="Claude Code plugin"></a>
  <img src="https://img.shields.io/badge/dependencies-0-15171C?style=flat-square" alt="Zero dependencies">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-15171C?style=flat-square" alt="MIT license"></a>
  <a href="https://github.com/zszdsze/alignment-chart-anything/actions/workflows/ci.yml"><img src="https://github.com/zszdsze/alignment-chart-anything/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
</p>

<p align="center">
  <a href="https://zszdsze.github.io/alignment-chart-anything/"><b>Live playground</b></a> ·
  <a href="#gallery">Gallery</a> ·
  <a href="#install">Install</a> ·
  <a href="#what-can-you-chart">Ideas</a> ·
  <a href="#the-align-format">Format</a> ·
  <a href="#how-it-works">How it works</a> ·
  <a href="README.zh-CN.md">简体中文</a>
</p>

---

Ask your agent for an alignment chart of anything: Git commands, AI models, programming languages, the characters of a novel, your own team's tools. It works out **what lawful and chaotic, good and evil mean for that topic** and says so in the subtitle, researches the candidates, puts the best fit in each of the nine cells, and writes **one sentence on why it is there**, with a source a reader can check. The bundled renderer draws the classic chart: a colour band for each cell, blue for lawful through purple to red for chaotic, light for good and dark for evil; the pick's name large in the middle, the reason under it, an emoji picture on top.

Every chart is also an HTML page that people can argue with. Click a cell for its reason and source; **drag one cell onto another to swap them**; the page notes where each pick was in the original and puts your chart in a link you can send back.

<p align="center">
  <img src="assets/demo.gif" width="760" alt="Animation: on the HTML page of The Claude Code Alignment Chart, the Chaotic Evil cell, --dangerously-skip-permissions, is dragged onto Lawful Good and the two swap. 'You moved 2 cells' and the Reset and Copy link buttons appear, and clicking the cell opens its panel: Lawful Good, Originally Chaotic Evil, the reason, and a link to the Permission modes docs.">
  <br><sub>Disagree? Swap the cells, copy the link, send it back.</sub>
</p>

```text
/alignment the Git commands, from Lawful Good to Chaotic Evil
```

The chart at the top is [`examples/ai-alignment.align`](examples/ai-alignment.align): every cell links to its paper or report. Click it for the interactive page.

## Quick start

```bash
npx skills add zszdsze/alignment-chart-anything
```

Then, in Claude Code (or `$alignment` in Codex):

```text
/alignment the AI coding tools, lawful = does what you asked, chaotic = does what it thinks you meant
/alignment is it a sandwich? ingredient purist to rebel, structure purist to rebel
/alignment 西游记阵营九宫格，只算原著，每一格写出处
```

No API keys, no `npm install`. The renderer is one zero-dependency JavaScript file that runs on Node 18+ (and in the browser).

## Gallery

<table>
  <tr>
    <td width="50%"><a href="https://zszdsze.github.io/alignment-chart-anything/examples/claude-code.html"><img src="examples/claude-code.webp" alt="The Claude Code Alignment Chart: from CLAUDE.md in Lawful Good to --dangerously-skip-permissions in Chaotic Evil."></a></td>
    <td width="50%"><a href="https://zszdsze.github.io/alignment-chart-anything/examples/xiyouji.html"><img src="examples/xiyouji.webp" alt="原著《西游记》阵营九宫格: the characters of Journey to the West in the nine Chinese alignment cells, each with its chapter."></a></td>
  </tr>
  <tr>
    <td><sub><b>A tool, sorted.</b> The Claude Code Alignment Chart: lawful does exactly what it is configured to do, chaotic finds its own way. Every cell links to the docs. <a href="examples/claude-code.align">source</a></sub></td>
    <td><sub><b>阵营九宫格.</b> Journey to the West, by the novel only: 唐僧 is Lawful Good for a line in chapter 54, 六耳猕猴 is Chaotic Evil for chapters 57–58. Every pick cites its chapter. <a href="examples/xiyouji.align">source</a></sub></td>
  </tr>
  <tr>
    <td><a href="https://zszdsze.github.io/alignment-chart-anything/examples/ai-agent.html"><img src="examples/ai-agent.webp" alt="What Counts as an AI Agent?: a purist-to-rebel chart with custom axes, from Claude Code to a thermostat and Clippy."></a></td>
    <td><a href="examples/claude-code-explained.webp"><img src="examples/claude-code-explained.webp" alt="The Claude Code Alignment Chart with --explain: numbered cells and every reason and source printed underneath."></a></td>
  </tr>
  <tr>
    <td><sub><b>Your own axes.</b> What Counts as an AI Agent? Autonomy purist to rebel across, action purist to rebel down: Claude Code is an agent to everyone, a thermostat only to a rebel. <a href="examples/ai-agent.align">source</a></sub></td>
    <td><sub><b>Explained.</b> With <code>--explain</code>, the cells are numbered and every reason and source is printed under the chart, so one image carries the argument.</sub></td>
  </tr>
</table>

Open any of them in the [playground](https://zszdsze.github.io/alignment-chart-anything/), or as a page of its own: click a cell for the reason, swap the cells into your chart, and copy the link.

## What can you chart?

Anything with characters, or with things that behave like characters. The trick is to say what the axes mean:

| Alignment chart | Lawful / chaotic means | Try |
| --- | --- | --- |
| Developer tools | follows the config / finds its own way | `/alignment the Git commands` |
| AI models and features | does what you asked / does what it thinks you meant | `/alignment the AI coding agents, as of this month` |
| Concepts in a field | by the book / bends the rules | `/alignment the AI alignment problems, with a paper for each` |
| Your own stack | predictable / surprising | `/alignment the services in this repo, by how they behave at 3 a.m.` |
| Purist vs rebel debates | custom axes | `/alignment what counts as a sandwich` |
| Novels, films, games | what the source text says | `/alignment 三国演义人物阵营九宫格，只算原著` |
| A 2×2 matrix | custom axes, 2 columns and 2 rows | `/alignment what to automate first, effort vs payoff` |
| Food, places, anything fun | taste, with reasons | `/alignment the ways to eat an Oreo` |

## Install

**Claude Code (plugin)**

```bash
claude plugin marketplace add zszdsze/alignment-chart-anything
claude plugin install alignment@alignment-chart-anything
```

**Any agent (Claude Code, Codex, Cursor, Gemini CLI, OpenCode, …) with the skills CLI**

```bash
npx skills add zszdsze/alignment-chart-anything
```

**Let your agent install it.** Paste this into any coding agent:

> Install the alignment skill: read https://raw.githubusercontent.com/zszdsze/alignment-chart-anything/main/INSTALL.md and follow it.

**By hand.** Copy [`skills/alignment`](skills/alignment) into your agent's skills folder, for example `~/.claude/skills/alignment` for Claude Code or `~/.agents/skills/alignment` for Codex.

**Just the renderer**, no agent:

```bash
npx github:zszdsze/alignment-chart-anything render chart.align --png
```

PNG export drives a local Chrome, Edge, Brave or Chromium in headless mode. Without one you still get the SVG and the interactive HTML (which has its own PNG button).

## The .align format

An alignment chart is a short Markdown-like file. Each cell is a `##` heading that names its column and row; the pick goes under it.

```markdown
# The Git Alignment Chart
> Lawful: follows the docs · Chaotic: rewrites history

footnote: As of December 2026

## Lawful Good
- ✅ git commit | Saves a snapshot, with a message for whoever comes next. | https://git-scm.com/docs/git-commit

## True Neutral
- 🔍 git status | Tells you what is going on. Changes nothing, judges nothing.

## Chaotic Evil
- 💥 git push --force | Replaces what everyone else has with what you have.
```

- `## Lawful Good`, `## good lawful`, `## 守序善良`: column and row in either order, any case. The middle cell is `True Neutral` (or `Neutral`, `绝对中立`). Headings can come in any order; a cell left out is drawn with a "?".
- `- Name | reason | source`. The name is drawn large; the reason under it; the source appears on the HTML page (linked), with `--explain`, and in the cell itself with `sources: on`. An emoji at the start of the name becomes the picture. Two or three picks can share a cell.
- `columns:` and `rows:` give the chart axes of its own, 2 to 5 labels each (`columns: Ingredient purist | Ingredient neutral | Ingredient rebel`); headings then name a label from each. A title before the labels names the axis: `columns: Loyalty: Die-hard | Wavering | Turncoat`. In Chinese, `横轴：` and `纵轴：`.
- `theme:` (`classic`, `dark`, `paper`), `footnote:`, `explain: on`, `reasons: off`, `sources: on`, `aspect: 3:4` (a tall image for social feeds), `width: 1600`, `lang: zh`, `credit: off`.
- Chinese works as typed: `｜` and `：` are understood, and the bands read 守序善良 to 混乱邪恶.

Full reference: [skills/alignment/references/syntax.md](skills/alignment/references/syntax.md). Recipes for different kinds of charts: [recipes.md](skills/alignment/references/recipes.md).

## CLI

```text
alignment render <file.align> [-o out.svg|out.html|out.png|folder/] [--theme NAME] [--png] [--explain] [--sources] [--no-reasons] [--aspect 3:4] [--scale N] [--open]
alignment check  <file.align> [--json] [--strict] [--lines]
alignment png    <file.align> [-o out.png] [--scale N] [--theme NAME] [--explain] [--aspect 3:4]
alignment new    <basic|custom|matrix> [--lang zh] [-o file.align]
alignment themes
```

`alignment check` is the agent's feedback loop. It reports headings that name no cell, cells named twice, empty cells, picks without reasons, misspelt cell names and a missing criterion, each with the fix. `--lines` also prints how every name and reason was broken into lines, for agents that cannot look at the picture:

```text
warn  git.align:6 Two headings name the same cell ("Lawful Good" on line 3 and "Lawful Good" on line 6), so the second fills the next free cell, Neutral Good. Give each cell one heading. [duplicate-cell]
note  5 cells ("Chaotic Good", "Lawful Neutral", "True Neutral", "Lawful Evil", …) are empty. An alignment chart is funniest with every cell filled. [empty-cell]
note  1 of 4 items has no reason ("git rebase -i"). Every cell reads better with one. [reasons]
note  There is no subtitle. Say what the axes mean for this topic on a "> " line under the title ("> Lawful: follows the docs · Chaotic: finds another way"), so readers argue about the picks and not about the words. [criterion]
ok · 0 error(s), 1 warning(s), 3 note(s) · 3×3 grid, 4 of 9 cells filled, 4 items, text scale 1
```

## How it works

1. **Parse.** The `.align` file becomes a grid. Each heading is matched to a cell by its column and row words, in English or Chinese, in either order; anything unmatched fills the next free cell, and `check` says so.
2. **Colour.** The bands run from blue (lawful) through purple to red (chaotic), and from light (good) to dark (evil), whatever the number of columns and rows. Band text is white where white reads, dark where it does not.
3. **Fit the names.** Every name in the chart is set at one size, the largest at which the longest fits its cell on two lines, broken at the most even point (at a space or a hyphen, or between Chinese words, never before a closing mark). Reasons wrap into even lines under it; Chinese is broken between words, and the chart's own names, short quotations and chapter numbers stay whole.
4. **Fill the shape.** For `--aspect 3:4` and the like, the text scale is searched so the chart fills the shape with the biggest text that still fits.
5. **Explain.** The HTML page shows a cell's reason and source when you click it, and lists them all under the picture. `--explain` numbers the cells and prints every reason and source under the chart.
6. **Swap.** The page holds a copy of the renderer. Dropping one cell on another rewrites the `.align` text with the two picks exchanged (comments, settings and headings stay where they were) and redraws the chart; the arrangement also goes into the page's address as `#s=…`, so a link restores it.
7. **Lint and look.** `check` turns problems into plain-language fixes; the skill tells the agent to define its axes, verify every fact, render a PNG, look at it and iterate.

## What it runs

Everything stays on your machine. The skill runs the readable, unminified, zero-dependency scripts in [`skills/alignment/scripts`](skills/alignment/scripts) with your local Node.js:

- `alignment.mjs` (the CLI) reads the `.align` file you name and writes `.svg`, `.html` and `.png` next to it, or where `-o` says.
- `png.mjs` makes PNGs by starting your installed Chrome, Edge, Brave or Chromium in headless mode with a throwaway profile in a temp folder, screenshotting a local page, then deleting the folder. Set `ALIGNMENT_CHROME` to pick the browser.
- `--open` asks your operating system to open the result.

Nothing is downloaded, uploaded or sent anywhere, and the generated HTML page makes no network requests. Source links open only when you click them.

## FAQ

**Will the agent make things up?** The skill tells it to research before it places anything, to check every reason, to cite a source a reader can follow, and to leave a cell empty rather than invent a pick. Agents still make mistakes, so read the reasons before you publish a chart; that is what they are for.

**Isn't it all just opinion?** The placements are, which is why the skill makes the agent say what the axes mean in the subtitle and give every pick a reason you can disagree with. The facts in the reasons should not be. The page is built for disagreeing: swap the cells and send your chart back.

**Can it do more than three by three?** Yes. `columns:` and `rows:` take 2 to 5 labels each, so a 2×2 matrix or a 5×5 grid work too, and two or three picks can share a cell.

**Can I edit the result?** Yes. The SVG is plain and clean (Figma, Illustrator, Inkscape and Keynote all open it), and the original `.align` source is embedded inside it. On the HTML page, **Copy .align** gives you the file as you arranged it.

**Which fonts?** System fonts (Helvetica Neue, Arial, PingFang SC, Microsoft YaHei, Noto Sans CJK) and your system's colour emoji. The paper theme uses a serif for titles. Chinese, Japanese and Korean text works.

## Also by zszdsze

The whole series, with a gallery of every example, is at **[zszdsze.github.io](https://zszdsze.github.io/)**.

<table>
  <tr>
    <td width="40%"><a href="https://github.com/zszdsze/tierlist-anything"><img src="https://raw.githubusercontent.com/zszdsze/tierlist-anything/main/examples/claude-code.webp" alt="The Claude Code Features Tier List, drawn with tierlist-anything."></a></td>
    <td><b><a href="https://github.com/zszdsze/tierlist-anything">tierlist-anything</a></b>: turn anything into a tier list. Ranked from S to D, a reason for every pick, and tiles readers drag to re-rank.</td>
  </tr>
  <tr>
    <td width="40%"><a href="https://github.com/zszdsze/iceberg-anything"><img src="https://raw.githubusercontent.com/zszdsze/iceberg-anything/main/examples/llm.webp" alt="The LLM Iceberg, drawn with iceberg-anything."></a></td>
    <td><b><a href="https://github.com/zszdsze/iceberg-anything">iceberg-anything</a></b>: turn anything into an iceberg chart. What everyone knows on top, the deep cuts in the abyss, every item explained.</td>
  </tr>
  <tr>
    <td width="40%"><a href="https://github.com/zszdsze/metro-anything"><img src="https://raw.githubusercontent.com/zszdsze/metro-anything/main/examples/ai-history.png" alt="The AI Metro, a subway map of the history of AI drawn with metro-anything."></a></td>
    <td><b><a href="https://github.com/zszdsze/metro-anything">metro-anything</a></b>: turn anything into a subway map. Learning paths, codebases, roadmaps, histories and stories drawn as transit maps.</td>
  </tr>
  <tr>
    <td width="40%"><a href="https://github.com/zszdsze/periodic-anything"><img src="https://raw.githubusercontent.com/zszdsze/periodic-anything/main/examples/ai-agents.png" alt="The Periodic Table of AI Agents, drawn with periodic-anything."></a></td>
    <td><b><a href="https://github.com/zszdsze/periodic-anything">periodic-anything</a></b>: turn anything into a periodic table. The building blocks of any topic as a classic periodic-table poster.</td>
  </tr>
  <tr>
    <td width="40%"><a href="https://github.com/zszdsze/tech-radar-anything"><img src="https://raw.githubusercontent.com/zszdsze/tech-radar-anything/main/examples/ai-coding.webp" alt="The AI Coding Radar, drawn with tech-radar-anything."></a></td>
    <td><b><a href="https://github.com/zszdsze/tech-radar-anything">tech-radar-anything</a></b>: turn anything into a tech radar. Adopt, Trial, Assess and Hold, with a reason and a source for every blip, on a page where readers drag blips to another ring to disagree and share their own radar.</td>
  </tr>
</table>

## Contributing

Issues and pull requests are welcome, especially new example charts (with reasons and sources), themes and layout improvements. Run `npm test` and `npm run check` before sending a change, and `npm run examples` to re-render the gallery.

If alignment-chart-anything made something you like, a star helps other people find it.

## License

[MIT](LICENSE) © zszdsze
