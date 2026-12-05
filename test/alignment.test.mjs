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

test('agent test fixes: marks, pipes, forced breaks, duplicates, misspellings, row alignment', () => {
  // markdown marks are dropped after the emoji is split off, in names and in reasons
  const marks = parse('## Lawful Good\n- 🧘 `git status` | Shows **what** changed with `git diff --stat`.\n## Chaotic Evil\n- 💥 **git push -f** | Rewrites.');
  assert.equal(marks.cells[0].items[0].label, '🧘 git status');
  assert.equal(marks.cells[0].items[0].note, 'Shows what changed with git diff --stat.');
  assert.equal(marks.cells[8].items[0].label, '💥 git push -f');
  // a pipe in a command that splits the item is flagged
  const pipe = compile(`# T\n> s\n\n${nine(EN).replace('- Item 1 | Reason 1.', '- git log --oneline | grep fix | Finds the commit that fixed it.')}`);
  assert.ok(codes(pipe, 'warn').includes('separator'));
  assert.deepEqual(codes(compile(`# T\n> s\n\n${nine(EN).replace('- Item 1 | Reason 1.', '- `git log | grep fix` | Finds the commit that fixed it. | https://git-scm.com/docs/git-log')}`), 'warn'), []);
  // "\n" breaks a reason in the picture, and reads as a space everywhere else
  const br = compile(`# T\n> s\n\n${nine(EN).replace('Reason 1.', 'First half,\\nsecond half.')}`);
  const e = br.scene.placed[0].body.entries[0];
  assert.deepEqual(e.reason, ['First half,', 'second half.']);
  assert.equal(br.scene.doc.cells[0].items[0].note, 'First half, second half.');
  // a duplicate heading in a full grid is a duplicate, not "too many cells"
  const full = compile(`# T\n> s\n\n${nine(EN)}\n\n## Chaotic Evil\n- Extra | r.`);
  assert.ok(codes(full, 'warn').includes('duplicate-cell'));
  assert.ok(!codes(full, 'warn').includes('too-many-cells'));
  // a misspelt cell name gets a suggestion
  const typo = compile(`# T\n> s\n\n${nine(EN).replace('## Lawful Neutral', '## Lawfull Neutral')}`);
  assert.match(typo.diagnostics.find((d) => d.code === 'cell').message, /did you mean "Lawful Neutral"/);
  // a very long reason, and pictures on some cells only, get notes
  const long = compile(`# T\n> s\n\n${nine(EN).replace('Reason 1.', 'word '.repeat(34).trim() + '.').replace('- Item 2', '- 🐒 Item 2')}`);
  assert.ok(codes(long, 'info').includes('long-reason'));
  assert.ok(codes(long, 'info').includes('emoji'));
  // names start at the same height across a row, whatever the pictures and reasons
  const row = compile(`# T\n> s\n\n${nine(EN).replace('- Item 1 |', '- 🐒 Item 1 |').replace('Reason 2.', 'A much longer reason that wraps onto two or three lines in its cell, at least.')}`);
  const nameTop = (p) => { const q = row.scene.placed[p]; return q.oy + q.body.above; };
  assert.ok(Math.abs(nameTop(0) - nameTop(1)) < 0.01 && Math.abs(nameTop(1) - nameTop(2)) < 0.01);
  // the page description joins subtitle lines with a separator
  const two = compile('# T\n> Lawful: a\n> Good: b\n\n## Lawful Good\n- A | r.');
  assert.match(renderHTML(two.scene, two.svg, ''), /content="Lawful: a · Good: b/);
});

test('Chinese: breaks between words, axis titles, sources in the cells', () => {
  // the chart's names, quotations, chapters and numbers are never broken
  const src = `# 三国\n> 只算原著\n比例：3:4\n\n## 守序善良\n- 诸葛亮 | “若须废法，何以讨贼耶？”挥泪斩了马谡，又自贬三等（第九十六回） | 第九十六回\n## 混乱中立\n- 吕布 | 两任义父都死在他手里：为赤兔马杀丁原，又一戟刺死董卓 | 第三、九回\n## 守序中立\n- 司马懿 | 认定“亮平生谨慎，不曾弄险”，十五万大军见空城掉头就走 | 第九十五回\n## 中立善良\n- 张飞 | 长坂桥喝退曹军，转头就拆了桥 | 第四十二回`;
  const res = compile(src);
  const text = res.scene.placed.flatMap((p) => p.body.entries.flatMap((e) => e.reason)).join('\n');
  const lines = text.split('\n');
  const hai = compile('比例：3:4\n\n## 中立善良\n- 观音菩萨 | 一路救场，救完顺手收编：黑熊精带回去当守山大神，红孩儿收作善财童子。');
  const haiReason = hai.scene.placed.find((p) => p.body.entries.length).body.entries[0].reason;
  assert.ok(!haiReason.some((l) => l.startsWith('儿')), haiReason.join('/'));
  const once = compile('比例：3:4\n\n## 绝对中立\n- 白龙马 | 一路驮人不吭声。唯一一次出手是变成宫娥舞剑刺妖，没打过，腿上挨了一下，躲进御水河。');
  const onceReason = once.scene.placed.find((p) => p.body.entries.length).body.entries[0].reason;
  assert.ok(onceReason.some((l) => l.includes('唯一一次')), onceReason.join('/'));
  for (const word of ['马谡', '董卓', '赤兔马', '丁原', '十五万', '（第九十六回）', '讨贼耶', '长坂桥', '曹军']) {
    assert.ok(text.replace(/\n/g, '').includes(word), `missing: ${word}`);
    assert.ok(lines.some((l) => l.includes(word)), `broken: ${word}`);
  }
  // an axis title before the labels, and labels separated by a bare slash
  const doc = parse('横轴：对刘备的忠诚：死忠派/摇摆派/反骨派\n纵轴：智力：智将 | 普通 | 莽夫\n\n## 死忠派 智将\n- 诸葛亮 | 理由。');
  assert.deepEqual(doc.grid.columns, ['死忠派', '摇摆派', '反骨派']);
  assert.equal(doc.grid.columnsTitle, '对刘备的忠诚');
  assert.equal(doc.grid.rowsTitle, '智力');
  const one = compile('横轴：死忠派 摇摆派\n\n## 甲\n- 名字 | 理由。');
  assert.match(one.diagnostics.find((d) => d.code === 'axes').message, /"横轴：死忠派 \| 摇摆派"/);
  // sources drawn under the reasons
  const s1 = compile(`${src}\n出处：开`);
  assert.deepEqual(s1.scene.placed[0].body.entries[0].src, ['——第九十六回']);
  assert.match(s1.svg, /——第九十六回/);
  assert.match(compile('## Lawful Good\n- A | r. | [Bai et al., 2022](https://arxiv.org/abs/2212.08073)\nsources: on').svg, /— Bai et al., 2022/);
  assert.equal(compile(src).scene.placed[0].body.entries[0].src.length, 0);
});
