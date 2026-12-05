#!/usr/bin/env node
// Check that the HTML page of an alignment chart works in a real browser (headless Chrome, Edge, Brave or
// Chromium): the page script finishes, the last cell dragged onto the first one swaps the two, the link gets the
// new arrangement, a click opens the reason with where it came from, and opening that link shows the same chart.
//   node scripts/check-page.mjs examples/claude-code.align
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { compile, renderHTML } from '../skills/alignment/scripts/alignment-core.mjs';
import { findBrowser } from '../skills/alignment/scripts/png.mjs';

const file = process.argv[2];
if (!file) { console.error('usage: node scripts/check-page.mjs <file.align>'); process.exit(2); }
const browser = findBrowser();
if (!browser) { console.error('no Chrome, Edge, Brave or Chromium found'); process.exit(2); }

const src = fs.readFileSync(file, 'utf8');
const res = compile(src);
if (!res.ok) { console.error(`${file} does not compile`); process.exit(1); }
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'alignment-page-'));
const page = path.join(dir, 'page.html');
fs.writeFileSync(page, renderHTML(res.scene, res.svg, src));
const pageUrl = pathToFileURL(page).href;

// the harness drives the page in an iframe and writes what it saw as JSON
fs.writeFileSync(path.join(dir, 'harness.html'), `<!doctype html><meta charset="utf-8"><body>
<iframe id="f" src="${pageUrl}" style="width:1400px;height:1000px"></iframe><pre id="out"></pre>
<script>
const out = {}, f = document.getElementById('f');
const done = () => { document.getElementById('out').textContent = JSON.stringify(out); document.title = 'done'; };
const tip = (d, p) => { const t = d.querySelector('svg .cell[data-p="' + p + '"] > title'); return t ? t.textContent : ''; };
f.onload = () => setTimeout(() => {
  try {
    const w = f.contentWindow, d = f.contentDocument;
    out.ready = d.documentElement.dataset.ready === '1';
    out.list = !!d.querySelector('section.list');
    const svg = d.querySelector('svg');
    const cells = [...svg.querySelectorAll('.cell')];
    const last = cells[cells.length - 1], first = cells[0];
    const lastName = tip(d, last.dataset.p), firstName = tip(d, 0);
    const a = last.querySelector('.body').getBoundingClientRect(), b = first.getBoundingClientRect();
    const ev = (type, x, y, target) => target.dispatchEvent(new w.PointerEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: y, pointerId: 1, button: 0, isPrimary: true }));
    const ax = a.x + a.width / 2, ay = a.y + a.height / 2, bx = b.x + b.width / 2, by = b.y + b.height / 2;
    ev('pointerdown', ax, ay, last.querySelector('.bg'));
    ev('pointermove', ax + 20, ay - 10, svg);
    ev('pointermove', bx, by, svg);
    ev('pointerup', bx, by, svg);
    out.swapped = tip(d, 0) === lastName && tip(d, last.dataset.p) === firstName;
    out.hash = w.location.hash;
    out.moved = d.getElementById('moved').textContent;
    const g = d.querySelector('svg .cell[data-p="0"]'), r = g.getBoundingClientRect();
    ev('pointerdown', r.x + r.width / 2, r.y + r.height / 2, g.querySelector('.bg'));
    ev('pointerup', r.x + r.width / 2, r.y + r.height / 2, d.querySelector('svg'));
    out.panel = d.getElementById('panel').classList.contains('open') && !d.getElementById('was').hidden && !!d.querySelector('#items h2');
    const g2 = document.createElement('iframe');
    g2.style.cssText = 'width:1400px;height:1000px';
    g2.onload = () => setTimeout(() => { out.shared = tip(g2.contentDocument, 0) === lastName; done(); }, 300);
    g2.src = '${pageUrl}' + out.hash;
    document.body.append(g2);
  } catch (e) { out.error = String(e.stack || e); done(); }
}, 300);
</script>`);

const args = ['--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check', '--allow-file-access-from-files',
  `--user-data-dir=${path.join(dir, 'profile')}`, '--virtual-time-budget=10000', '--dump-dom', pathToFileURL(path.join(dir, 'harness.html')).href];
if (process.env.CI || (typeof process.getuid === 'function' && process.getuid() === 0)) args.unshift('--no-sandbox');
const r = spawnSync(browser, args, { encoding: 'utf8', timeout: 120_000 });
fs.rmSync(dir, { recursive: true, force: true });
const m = /<pre id="out">([\s\S]*?)<\/pre>/.exec(r.stdout || '');
let out = null;
try { out = JSON.parse(m[1].replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')); } catch { /* reported below */ }
if (!out) { console.error(`the browser gave no result\n${(r.stderr || '').split('\n').slice(-5).join('\n')}`); process.exit(1); }
const checks = [
  ['the page script finished', out.ready],
  ['the reasons are listed under the picture', out.list],
  ['the last cell dragged onto the first swapped the two', out.swapped],
  ['the link carries the new arrangement', /^#s=[0-9a-z]+$/.test(out.hash || '')],
  ['the page says what moved', !!out.moved],
  ['a click opens the reason, with where it came from', out.panel],
  ['the shared link shows the same chart', out.shared],
];
for (const [what, ok] of checks) console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`);
if (out.error) console.error(out.error);
if (checks.some(([, ok]) => !ok) || out.error) process.exit(1);
