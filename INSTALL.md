# Installing the alignment skill (instructions for AI agents)

You are an AI coding agent and the user asked you to install **alignment**, a skill that turns anything into an alignment chart. Follow these steps. Ask the user only if a step fails.

## 1. Check Node.js

Run `node --version`. The skill needs Node 18 or newer. If Node is missing or older, tell the user and offer to install it (for example `brew install node` on macOS, `winget install OpenJS.NodeJS` on Windows, or the package manager on Linux). Do not continue without Node.

## 2. Install

Pick the first option that applies:

1. **Claude Code** (you are Claude Code, or `claude` is on the PATH):
   ```bash
   claude plugin marketplace add zszdsze/alignment-chart-anything
   claude plugin install alignment@alignment-chart-anything
   ```
2. **Any other agent, with npx available:**
   ```bash
   npx -y skills add zszdsze/alignment-chart-anything
   ```
   If the command asks which agents to set up, choose the one you are.
3. **Manual fallback:**
   ```bash
   git clone --depth 1 https://github.com/zszdsze/alignment-chart-anything /tmp/alignment-chart-anything
   ```
   Then copy `/tmp/alignment-chart-anything/skills/alignment` into your skills folder:
   - Claude Code: `~/.claude/skills/alignment`
   - Codex and agents that use the shared folder: `~/.agents/skills/alignment`
   - Other agents: the folder where your agent loads `SKILL.md` skills from.

If the skill is already installed, leave it as it is and say so.

## 3. Verify

Find the installed `SKILL.md` for alignment and run its renderer on a starter chart:

```bash
node <skill-folder>/scripts/alignment.mjs new basic > /tmp/alignment-test.align
node <skill-folder>/scripts/alignment.mjs check /tmp/alignment-test.align
```

`check` should end with `ok · 0 error(s), 0 warning(s)`.

## 4. Tell the user

Say that alignment is installed, that a new session may be needed for the agent to see it, and give two example prompts:

- `/alignment the Git commands, from Lawful Good to Chaotic Evil` (in Codex: `$alignment …`)
- `/alignment 西游记阵营九宫格，只算原著`
