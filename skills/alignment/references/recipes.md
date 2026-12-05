# Recipes

## What the axes mean

The classic axes need a meaning for each topic. Say it in the subtitle.

| Topic | Lawful … Chaotic | Good … Evil |
| --- | --- | --- |
| Tools and features | does exactly what it is configured to do … finds its own way | helps you … costs you |
| Programming habits | by the book … whatever works | kind to the next person … a trap for them |
| AI models and behaviours | follows its rules … unpredictable | helps people … harms them |
| Fiction | keeps the rules of its world … breaks them | how the story treats them, or what they do to others |
| Food | the recipe … improvised | good for you or delicious … a crime |

## Classic 3×3 charts

- Fill all nine cells. The top-left and bottom-right are the anchors: pick the most obvious Lawful Good and the most memorable Chaotic Evil first, then fill the middle.
- True Neutral is the hardest cell: something that takes no side at all (the base model, Switzerland, `git status`).
- The Evil row is where charts get shared. Make it funny and true, never cruel.

## AI tools, models and features

- Date the chart ("as of December 2026") and link the docs page for every feature: readers will check.
- Behaviours make better cells than brands: `Sycophancy`, `Over-refusal` and `Reward hacking` start a conversation; ranking companies starts a fight.

## Commands, code and CLI tools

- Name a command the way people type it, with the flags that make it what it is (`git push --force`, `rm -rf`, `kubectl delete`), not the whole invocation.
- A pipe inside a name or reason must not split the item: put the command in backticks (`` `ps aux | grep node` ``) or write `\|`. The backticks are not drawn.
- Link the official manual page for every command, and quote it when the manual itself warns ("It can cause the remote repository to lose commits").
- Good axes for tools: lawful = does only what you asked, chaotic = rewrites or deletes something; good = your work survives, evil = somebody's doesn't.

## Characters (books, films, games)

- The classic Chinese 阵营九宫格 uses `守序 / 中立 / 混乱` × `善良 / 中立 / 邪恶`. Write the headings as `## 守序善良` etc.
- Cite the chapter or episode for every reason (`第五十四回`, `S2E5`), and check the source text, not adaptations or fan wikis. Say "only the original novel" in the subtitle when adaptations differ.

## Purist vs rebel charts ("Is it a sandwich?")

- Two stances about a definition: what counts as a sandwich, an AI agent, a sport, a game. `columns: Ingredient purist | Ingredient neutral | Ingredient rebel`, `rows: Structure purist | Structure neutral | Structure rebel`.
- Top-left is something everyone accepts; bottom-right is the item only the most generous definition allows (a thermostat as an AI agent, a Pop-Tart as a ravioli).
- The subtitle defines each axis in one phrase each.

## 2×2 matrices

- `columns: Easy | Hard`, `rows: High impact | Low impact`, with one to three items per cell, makes a prioritisation matrix. Start from `alignment new matrix`.
- For a matrix the reasons matter more than the jokes; keep them concrete.

## For social media

- `--aspect 3:4` (小红书, Instagram portrait), `--aspect 1:1` or `4:5` (Instagram), `--aspect 9:16` (stories). The extra height goes to bigger names and reasons.
- `--explain` as a second image, for the sources. `--explain --no-reasons` makes a compact grid of names with the reasons and sources listed underneath, for charts whose reasons are long.
- The HTML page is the place for arguments: share its link, let people swap cells and send their chart back.

## Reading a chart back

When someone sends a link with `#s=…`, open it: the page shows their chart, and **Copy .align** gives the file with their arrangement, so you can render it or compare it with yours.
