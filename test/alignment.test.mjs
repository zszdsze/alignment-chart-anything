// node --test test/alignment.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  parse, compile, renderHTML, arrange, swapPerm, encodePerm, decodePerm, cellOf, splitList, resolveTheme, wrapLabel,
} from '../skills/alignment/scripts/alignment-core.mjs';
import { TEMPLATES } from '../skills/alignment/scripts/templates.mjs';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const codes = (res, level) => res.diagnostics.filter((d) => !level || d.level === level).map((d) => d.code);
const nine = (names) => names.map((n, i) => `## ${n}\n- Item ${i + 1} | Reason ${i + 1}.`).join('\n\n');
const EN = ['Lawful Good', 'Neutral Good', 'Chaotic Good', 'Lawful Neutral', 'True Neutral', 'Chaotic Neutral', 'Lawful Evil', 'Neutral Evil', 'Chaotic Evil'];
const ZH = ['守序善良', '中立善良', '混乱善良', '守序中立', '绝对中立', '混乱中立', '守序邪恶', '中立邪恶', '混乱邪恶'];

test('cells: named in English or Chinese, in any order and any case, land in their place', () => {
  const shuffled = [8, 3, 0, 5, 1, 7, 4, 6, 2];
  const doc = parse(`# T\n> s\n\n${shuffled.map((i) => `## ${EN[i].toLowerCase()}\n- Item ${i} | r.`).join('\n\n')}`);
  doc.cells.forEach((c, p) => assert.equal(c.items[0].label, `Item ${p}`));
  const zh = parse(`# 标题\n> 说明\n\n${ZH.map((n, i) => `## ${n}\n- 名字${i} | 理由${i}。`).join('\n\n')}`);
  assert.equal(zh.lang, 'zh');
  assert.deepEqual(zh.cells.map((c) => c.title), ZH);
  // other ways to name a cell
  const grid = parse('## x\n- a').grid;
  for (const [h, p] of [['Good Lawful', 0], ['Neutral', 4], ['Neutral Neutral', 4], ['真中立', 4], ['chaotic-evil', 8], ['守序 善良', 0], ['Lawful, Evil', 6], ['Purple', -1]]) assert.equal(cellOf(h, grid), p, h);
});

test('cells: headings that name no cell fill the free cells in reading order', () => {
  const plain = compile('# T\n> s\n\n## One\n- A | r.\n\n## Two\n- B | r.');
  assert.deepEqual(plain.scene.doc.cells.slice(0, 2).map((c) => c.items[0].label), ['A', 'B']);
  assert.deepEqual(codes(plain, 'warn'), []);
  assert.ok(codes(plain, 'info').includes('cell'));
  const mixed = compile('# T\n> s\n\n## Chaotic Evil\n- A | r.\n\n## Something\n- B | r.');
  assert.equal(mixed.scene.doc.cells[0].items[0].label, 'B');
  assert.ok(codes(mixed, 'warn').includes('cell'));
  const dup = compile('# T\n> s\n\n## Lawful Good\n- A | r.\n\n## lawful good\n- B | r.');
  assert.ok(codes(dup, 'warn').includes('duplicate-cell'));
  assert.equal(dup.scene.doc.cells[1].items[0].label, 'B');
  const over = compile(`# T\n> s\n\n${nine(EN)}\n\n## Tenth\n- J | r.`);
  assert.ok(codes(over, 'warn').includes('too-many-cells'));
  assert.equal(over.stats.items, 9);
});

test('cells: empty cells are drawn and noted; no items is an error', () => {
  const res = compile('# T\n> s\n\n## Lawful Good\n- A | r.');
  assert.ok(res.ok);
  assert.ok(codes(res, 'info').includes('empty-cell'));
  assert.equal((res.svg.match(/class="cell"/g) || []).length, 8); // the eight empty ones (filled cells carry "filled")
  assert.equal(compile('# T\n\n## Lawful Good').ok, false);
  assert.equal(compile('').ok, false);
});

test('custom axes: columns and rows name the grid, headings name one of each, bands become strips', () => {
  const src = '# T\n> s\ncolumns: Easy | Hard\nrows: High | Low\n\n## High, Easy\n- A | r.\n\n## Hard Low\n- B | r.\n\n## Easy Low\n- C | r.\n\n## Hard, High\n- D | r.';
  const res = compile(src);
  assert.equal(res.stats.cells, 4);
  assert.deepEqual(res.scene.doc.cells.map((c) => c.items[0].label), ['A', 'D', 'C', 'B']);
  assert.equal(res.scene.placed[0].band.lines.length, 0);
  assert.ok(res.svg.includes('>Easy</text>') && res.svg.includes('rotate(-90)'));
  // a heading of its own keeps a band with text
  const own = compile('# T\n> s\ncolumns: Easy | Hard\nrows: High | Low\n\n## Quick wins\n- A | r.\n\n## Hard, High\n- D | r.');
  assert.ok(own.scene.placed[0].band.lines.length > 0);
  assert.deepEqual(splitList('a, b, c'), ['a', 'b', 'c']);
  assert.deepEqual(splitList('甲、乙'), ['甲', '乙']);
  assert.ok(codes(compile('# T\n> s\ncolumns: Only\n\n## Lawful Good\n- A | r.'), 'warn').includes('axes'));
});

test('swapping: arrange moves items between cells and keeps the headings; links round-trip', () => {
  const src = `# T\n> s\n\n${nine(EN)}`;
  const doc = parse(src);
  const perm = swapPerm(doc.cells.map((c) => c.pos), 0, 8);
  const moved = parse(arrange(src, perm));
  assert.equal(moved.cells[0].items[0].label, 'Item 9');
  assert.equal(moved.cells[8].items[0].label, 'Item 1');
  assert.equal(moved.cells[0].title, 'Lawful Good');
  assert.deepEqual(decodePerm(encodePerm(perm), doc), perm);
  assert.equal(decodePerm('00', doc), null);
  assert.equal(decodePerm('012345677', doc), null);
  // a cell with no heading that receives items gets one
  const sparse = '# T\n> s\n\n## Lawful Good\n- A | r.\n\n## Chaotic Evil\n- B | r.';
  const sdoc = parse(sparse);
  const out = arrange(sparse, swapPerm(sdoc.cells.map((c) => c.pos), 0, 4));
  assert.match(out, /## True Neutral\n- A \| r\./);
  assert.equal(parse(out).cells[4].items[0].label, 'A');
});

test('layout: one name size, a long command does not shrink the rest, and 3:4 fills the shape with bigger text', () => {
  const names = EN.map((n, i) => (i === 8 ? '--dangerously-skip-permissions' : `Item ${i}`));
  const src = `# T\n> s\n\n${EN.map((n, i) => `## ${n}\n- ${names[i]} | A reason of a few words.`).join('\n\n')}`;
  const res = compile(src);
  const sizes = new Set(res.scene.placed.slice(0, 8).map((p) => p.body.entries[0].fs));
  assert.equal(sizes.size, 1);
  const longEntry = res.scene.placed[8].body.entries[0];
  assert.ok(longEntry.lines.length === 2 && longEntry.lines[0].endsWith('-'), JSON.stringify(longEntry.lines));
  assert.ok([...sizes][0] >= 30 * 0.72);
  const tall = compile(src, { aspect: '3:4' });
  assert.equal(tall.scene.H, Math.ceil(1280 / 0.75));
  assert.ok(tall.scene.scale > 1.2);
  assert.ok(tall.scene.NFS >= res.scene.NFS);
  // the explained list
  const ex = compile(src, { explain: 'on' });
  assert.ok(ex.scene.H > res.scene.H && ex.svg.includes('Why each one is where it is'));
  // long reasons are cut in the picture and noted
  const wordy = compile(`# T\n> s\n\n## Lawful Good\n- A | ${'word '.repeat(120)}`);
  assert.ok(codes(wordy, 'info').includes('long-reason'));
  assert.deepEqual(wrapLabel('Flash Attention', 30, 400).lines, ['Flash Attention']);
});

test('text: Chinese charts measure and wrap Chinese', () => {
  const res = compile(`# 原著《西游记》阵营九宫格\n> 说明\n\n${ZH.map((n, i) => `## ${n}\n- 名字${i} | 一句很长的理由，用来测试中文的换行是不是均匀，看看效果。`).join('\n\n')}`);
  assert.equal(res.scene.lang, 'zh');
  assert.ok(res.svg.includes('PingFang SC'));
  const r = res.scene.placed[0].body.entries[0].reason;
  assert.ok(r.length >= 2 && !r.some((l) => /^[，。]/.test(l)));
});

test('themes, templates, the SKILL.md example and the gallery all pass with no warnings', () => {
  for (const id of ['classic', 'dark', 'paper', 'night', '深色']) assert.ok(resolveTheme(id), id);
  for (const lang of ['en', 'zh']) for (const [kind, t] of Object.entries(TEMPLATES[lang])) {
    const res = compile(t);
    assert.ok(res.ok, `${lang}/${kind}`);
    assert.deepEqual(codes(res).filter((c) => c !== 'empty-cell'), [], `${lang}/${kind}: ${JSON.stringify(res.diagnostics)}`);
  }
  const skill = fs.readFileSync(path.join(root, 'skills/alignment/SKILL.md'), 'utf8');
  const block = /## The \.align format\s+```markdown\n([\s\S]*?)```/.exec(skill)[1];
  const res = compile(block);
  assert.equal(res.stats.filled, 3);
  assert.deepEqual(codes(res, 'warn'), []);
  for (const f of fs.readdirSync(path.join(root, 'examples')).filter((n) => n.endsWith('.align'))) {
    const ex = compile(fs.readFileSync(path.join(root, 'examples', f), 'utf8'));
    assert.deepEqual(codes(ex), [], f);
  }
});

test('html: the page carries the source and a working copy of the renderer, with nothing that ends its script early', () => {
  const src = '# A </script> title\n> s\n\n## Lawful Good\n- A | r </script><b>.';
  const res = compile(src);
  const html = renderHTML(res.scene, res.svg, src);
  const script = html.slice(html.indexOf('<script>'), html.lastIndexOf('</script>'));
  assert.ok(!script.slice(8).includes('</script>'));
  assert.ok(html.includes('attachDrag') && html.includes('#s='));
  assert.ok(html.includes('<title>A &lt;/script&gt; title</title>'));
});
