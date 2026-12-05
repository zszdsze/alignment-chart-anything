#!/usr/bin/env node
// alignment-chart-anything CLI: render, check and export `.align` alignment charts.
// Zero dependencies. Node 18+. MIT License.

import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { compile, renderHTML, resolveTheme, parseAspect, THEMES, THEME_ALIAS, COLORS, VERSION } from './alignment-core.mjs';
import { TEMPLATES } from './templates.mjs';
import { svgToPng } from './png.mjs';

const HELP = `alignment-chart-anything ${VERSION}: turn anything into an alignment chart

Usage
  alignment render <file.align> [-o out.svg|out.html|out.png|folder/] [--theme NAME] [--png] [--explain] [--sources] [--aspect 3:4] [--scale N] [--open]
  alignment check  <file.align> [--json] [--strict] [--lines]
  alignment png    <file.align> [-o out.png] [--scale N] [--theme NAME] [--explain] [--aspect 3:4]
  alignment new    <${Object.keys(TEMPLATES.en).join('|')}> [--lang zh] [-o file.align]
  alignment themes

Options
  -o, --out FILE   Output file. The extension picks the format (.svg, .html, .png).
                   A folder (ending in /) gets <name>.svg and <name>.html (and .png with --png).
                   Without -o, render writes <name>.svg and <name>.html next to the input.
  --theme NAME     ${Object.keys(THEMES).join(', ')} (overrides "theme:" in the file)
  --png            Also write <name>.png (needs a local Chrome, Edge, Brave or Chromium)
  --explain        Number the cells and print every reason and source under the chart
  --no-reasons     Leave the reasons out of the cells (names only)
  --sources        Also print each pick's source (a chapter, a paper, a site) under its reason in the cell
  --lines          check: print how every name and reason is broken into lines
  --aspect W:H     Stretch the chart to this shape with bigger text, e.g. 3:4 for 小红书, 1:1 or 4:5 for Instagram
  --scale N        PNG pixel ratio, default 2
  --open           Open the HTML in your browser when done
  --json           Machine-readable output for check
  --strict         check exits with code 1 on warnings too

The HTML page is interactive: click a cell for its reason and source, drag one cell onto another to swap them,
and copy a link to your own chart. Use "-" as the file name to read from stdin. Set ALIGNMENT_CHROME to choose
the browser for PNG. Docs: https://github.com/zszdsze/alignment-chart-anything`;

function parseArgs(argv) {
  const a = { _: [], scale: 2 };
  for (let i = 0; i < argv.length; i++) {
    const t = argv[i];
    const next = () => { if (i + 1 >= argv.length) fail(`${t} needs a value`); return argv[++i]; };
    if (t === '-o' || t === '--out') a.out = next();
    else if (t === '--theme') a.theme = next();
    else if (t === '--aspect') a.aspect = next();
    else if (t === '--scale') a.scale = Number(next());
    else if (t === '--lang') a.lang = next();
    else if (t === '--png') a.png = true;
    else if (t === '--explain') a.explain = 'on';
    else if (t === '--no-reasons') a.reasons = 'off';
    else if (t === '--sources') a.sources = 'on';
    else if (t === '--lines') a.lines = true;
    else if (t === '--open') a.open = true;
    else if (t === '--json') a.json = true;
    else if (t === '--strict') a.strict = true;
    else if (t === '--no-credit') a.credit = false;
    else if (t === '-h' || t === '--help') a.help = true;
    else if (t === '-v' || t === '--version') a.version = true;
    else if (t.startsWith('--') && t.includes('=')) { const [key, v] = t.slice(2).split(/=(.*)/s); a[key] = key === 'scale' ? Number(v) : v; }
    else a._.push(t);
  }
  if (!Number.isFinite(a.scale) || a.scale <= 0 || a.scale > 6) a.scale = 2;
  if (a.aspect !== undefined && !parseAspect(a.aspect)) fail(`cannot read --aspect "${a.aspect}". Use width:height, such as 3:4 or 1:1.`);
  if (a.theme !== undefined && !resolveTheme(a.theme)) fail(`unknown theme "${a.theme}". Themes are: ${Object.keys(THEMES).join(', ')} (run "alignment themes").`);
  return a;
}

function fail(msg, code = 2) {
  process.stderr.write(`alignment: ${msg}\n`);
  process.exit(code);
}

function readSource(file) {
  if (!file) fail('missing input file. Try: alignment render topic.align');
  if (file === '-') return fs.readFileSync(0, 'utf8');
  if (!fs.existsSync(file)) fail(`no such file: ${file}`);
  return fs.readFileSync(file, 'utf8');
}

const TAG = { error: 'error', warn: 'warn ', info: 'note ' };

function printDiagnostics(file, diagnostics, stream = process.stderr) {
  for (const d of diagnostics) {
    const where = d.line ? `${file === '-' ? 'stdin' : path.basename(file)}:${d.line} ` : '';
    stream.write(`${TAG[d.level]} ${where}${d.message} [${d.code}]\n`);
  }
}

function summary(diagnostics) {
  const n = (lvl) => diagnostics.filter((d) => d.level === lvl).length;
  return `${n('error')} error(s), ${n('warn')} warning(s), ${n('info')} note(s)`;
}

function describe(stats) {
  return `${stats.columns}×${stats.rows} grid, ${stats.filled} of ${stats.cells} cells filled, ${stats.items} item${stats.items === 1 ? '' : 's'}, text scale ${stats.scale}`;
}

function openFile(file) {
  const cmd = process.platform === 'darwin' ? ['open', [file]] : process.platform === 'win32' ? ['cmd', ['/c', 'start', '', file]] : ['xdg-open', [file]];
  spawnSync(cmd[0], cmd[1], { stdio: 'ignore', detached: true });
}

function cmdRender(a, forcePng = false) {
  const file = a._[1];
  const src = readSource(file);
  const opts = { theme: a.theme, credit: a.credit, explain: a.explain, reasons: a.reasons, sources: a.sources, aspect: a.aspect };
  const res = compile(src, opts);
  printDiagnostics(file, res.diagnostics);
  if (!res.ok) {
    process.stderr.write(`alignment: not rendered, fix the error(s) above first (${summary(res.diagnostics)}).\n`);
    process.exit(1);
  }
  let base = file && file !== '-' ? file.replace(/\.(align|alignment|md|txt)$/i, '') : 'alignment';
  if (a.out && (/[\\/]$/.test(a.out) || (fs.existsSync(a.out) && fs.statSync(a.out).isDirectory()))) {
    base = path.join(a.out, path.basename(base));
    a.out = undefined;
  }
  const want = [];
  if (a.out) want.push(a.out);
  else if (forcePng) want.push(`${base}.png`);
  else want.push(`${base}.svg`, `${base}.html`);
  if (a.png && !want.some((f) => /\.png$/i.test(f))) want.push(a.out ? `${a.out.replace(/\.(svg|html?)$/i, '')}.png` : `${base}.png`);
  const outputs = [];
  for (const out of want) {
    const ext = path.extname(out).toLowerCase();
    fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
    if (ext === '.svg') fs.writeFileSync(out, res.svg);
    else if (ext === '.html' || ext === '.htm') fs.writeFileSync(out, renderHTML(res.scene, res.svg, src, opts));
    else if (ext === '.png') {
      try { svgToPng(res.svg, res.scene.W, res.scene.H, out, a.scale); }
      catch (e) { process.stderr.write(`alignment: ${e.message}\n`); process.exitCode = 1; continue; }
    } else fail(`unknown output format "${ext}". Use .svg, .html or .png.`);
    outputs.push(out);
  }
  const { stats } = res;
  process.stdout.write(`${outputs.map((o) => `wrote ${o}`).join('\n')}\n`);
  const pngNote = outputs.some((o) => /\.png$/i.test(o)) ? ` (PNG at ${a.scale}×: ${Math.round(stats.size.width * a.scale)}×${Math.round(stats.size.height * a.scale)}px)` : '';
  process.stdout.write(`${describe(stats)}, ${stats.size.width}×${stats.size.height}px${pngNote} · ${summary(res.diagnostics)}\n`);
  const html = outputs.find((o) => /\.html?$/i.test(o));
  if (a.open && html) openFile(html);
}

function cmdCheck(a) {
  const file = a._[1];
  const res = compile(readSource(file), { theme: a.theme, explain: a.explain, reasons: a.reasons, sources: a.sources, aspect: a.aspect });
  // --lines: how every name and reason is broken into lines, for agents that cannot look at the picture
  if (a.lines && res.ok && !a.json) {
    for (const p of res.scene.placed) {
      if (!p.body.entries.length) { process.stdout.write(`${p.cell.title}: (empty)\n`); continue; }
      for (const e of p.body.entries) {
        process.stdout.write(`${p.cell.title}: ${[e.icon, e.lines.join(' / ')].filter(Boolean).join(' ')}\n`);
        if (e.reason.length) process.stdout.write(`    ${e.reason.join(' / ')}\n`);
        if (e.src.length) process.stdout.write(`    ${e.src.join(' / ')}\n`);
      }
    }
  }
  if (a.json) process.stdout.write(`${JSON.stringify({ ok: res.ok, diagnostics: res.diagnostics, stats: res.stats }, null, 2)}\n`);
  else {
    printDiagnostics(file, res.diagnostics, process.stdout);
    process.stdout.write(`${res.ok ? 'ok' : 'failed'} · ${summary(res.diagnostics)}${res.stats ? ` · ${describe(res.stats)}` : ''}\n`);
  }
  const warned = res.diagnostics.some((d) => d.level === 'warn');
  if (!res.ok || (a.strict && warned)) process.exit(1);
}

function cmdNew(a) {
  const kind = a._[1] || 'basic';
  const lang = (a.lang || 'en').toLowerCase().startsWith('zh') ? 'zh' : 'en';
  const t = TEMPLATES[lang][kind];
  if (!t) fail(`unknown template "${kind}". Choose one of: ${Object.keys(TEMPLATES.en).join(', ')}`);
  if (a.out) { fs.mkdirSync(path.dirname(path.resolve(a.out)), { recursive: true }); fs.writeFileSync(a.out, t); process.stdout.write(`wrote ${a.out}\n`); }
  else process.stdout.write(t);
}

function cmdThemes() {
  for (const [id, t] of Object.entries(THEMES)) {
    const aliases = Object.keys(THEME_ALIAS).filter((k) => THEME_ALIAS[k] === id);
    process.stdout.write(`${id.padEnd(8)} page ${t.page}, cells ${t.cell}${aliases.length ? `   also: ${aliases.join(', ')}` : ''}\n`);
  }
  process.stdout.write(`\nBand colours for "## Cell [colour]": ${COLORS.join(', ')}, or a hex colour such as [#E5484D]\n`);
}

const a = parseArgs(process.argv.slice(2));
const cmd = a._[0];
if (a.version) process.stdout.write(`${VERSION}\n`);
else if (a.help || !cmd || cmd === 'help') process.stdout.write(`${HELP}\n`);
else if (cmd === 'render') cmdRender(a);
else if (cmd === 'png') cmdRender(a, true);
else if (cmd === 'check' || cmd === 'lint') cmdCheck(a);
else if (cmd === 'new' || cmd === 'init') cmdNew(a);
else if (cmd === 'themes') cmdThemes();
else fail(`unknown command "${cmd}". Run "alignment --help".`);
