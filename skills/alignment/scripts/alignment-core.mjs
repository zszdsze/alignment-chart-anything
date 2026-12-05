// alignment-chart-anything · alignment-core.mjs
// Turn anything into an alignment chart.
//
// A zero-dependency parser, layout engine, linter and SVG/HTML renderer for `.align` files. The same module runs in
// Node 18+ (see alignment.mjs) and in any modern browser: the playground in /site imports it, and every HTML page it
// writes carries a copy of it, so readers can swap the cells around and share their own chart as a link.
//
// MIT License · https://github.com/zszdsze/alignment-chart-anything

function factory() {
  const VERSION = '0.2.0';

  /* ======================================================================== */
  /* Themes                                                                   */
  /* ======================================================================== */

  const EMOJI_FONTS = '"Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji"';
  const SANS = `"Helvetica Neue", Helvetica, Arial, "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Noto Sans CJK SC", "Noto Sans SC", ${EMOJI_FONTS}, sans-serif`;
  const SERIF = `Georgia, "Times New Roman", "Songti SC", STSong, "Noto Serif CJK SC", "Noto Serif SC", ${EMOJI_FONTS}, serif`;
  // for Chinese text the Chinese fonts come first, so quotes and dashes get their full-width Chinese shapes
  const SANS_ZH = `"PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Noto Sans CJK SC", "Noto Sans SC", "Helvetica Neue", Helvetica, Arial, ${EMOJI_FONTS}, sans-serif`;
  const SERIF_ZH = `"Songti SC", STSong, "Noto Serif CJK SC", "Noto Serif SC", Georgia, "Times New Roman", ${EMOJI_FONTS}, serif`;

  // Named colours for a cell's band ("## Lawful Good [green]"). The same twelve names in every theme.
  const COLORS = ['red', 'orange', 'gold', 'yellow', 'lime', 'green', 'cyan', 'blue', 'indigo', 'pink', 'purple', 'grey'];
  const COLOR_ALIAS = { amber: 'gold', teal: 'cyan', sky: 'blue', violet: 'purple', magenta: 'pink', gray: 'grey', silver: 'grey', black: 'grey' };
  const NAMED = ['#E5484D', '#F76B15', '#E2A336', '#F5D90A', '#99D52A', '#30A46C', '#12A594', '#0090FF', '#3E63DD', '#D6409F', '#8E4EC6', '#80838D'];

  // The bands go from blue (lawful, or the first column) through purple to red (chaotic, or the last column),
  // light in the top row (good) and dark in the bottom row (evil).
  const HUES = { 2: ['#2F6FEB', '#E5484D'], 3: ['#2F6FEB', '#8E4EC6', '#E5484D'], 4: ['#2F6FEB', '#12A594', '#F76B15', '#E5484D'], 5: ['#2F6FEB', '#12A594', '#8E4EC6', '#F76B15', '#E5484D'] };

  const THEMES = {
    classic: {
      label: 'Classic', font: SANS, titleFont: SANS,
      page: '#FFFFFF', cell: '#F4F5F7', edge: '#E1E4E9', ink: '#15171C', muted: '#5D6370', soft: '#3A3F4A', caret: '#15171C', tint: 0,
    },
    dark: {
      label: 'Dark', font: SANS, titleFont: SANS,
      page: '#131418', cell: '#1E2026', edge: '#2B2E36', ink: '#F3F2EF', muted: '#9DA2AC', soft: '#CDD0D6', caret: '#FFFFFF', tint: 0,
    },
    paper: {
      label: 'Paper', font: SANS, titleFont: SERIF,
      page: '#F5EFE0', cell: '#FFFCF4', edge: '#DDD1B6', ink: '#2A2520', muted: '#7A6F5C', soft: '#4A4238', caret: '#2A2520', tint: 0.22,
    },
  };

  const THEME_ALIAS = { default: 'classic', light: 'classic', white: 'classic', clean: 'classic', black: 'dark', night: 'dark', vintage: 'paper', retro: 'paper', cream: 'paper', print: 'paper', 经典: 'classic', 浅色: 'classic', 白色: 'classic', 深色: 'dark', 黑色: 'dark', 纸张: 'paper', 复古: 'paper' };

  function resolveTheme(name) {
    const key = String(name || 'classic').trim().toLowerCase();
    const id = THEMES[key] ? key : THEME_ALIAS[key];
    return id ? { id, ...THEMES[id] } : null;
  }

  // "[red]", "[#ff7f7f]" or "[f80]"; null when it cannot be read
  function resolveColor(spec) {
    const s = String(spec || '').trim().toLowerCase();
    if (/^#?([0-9a-f]{3}|[0-9a-f]{6})$/.test(s)) { let h = s.replace('#', ''); if (h.length === 3) h = h.split('').map((c) => c + c).join(''); return `#${h.toUpperCase()}`; }
    const i = COLORS.indexOf(COLOR_ALIAS[s] || s);
    return i >= 0 ? NAMED[i] : null;
  }

  /* ======================================================================== */
  /* Small helpers                                                            */
  /* ======================================================================== */

  function isWide(c) {
    return (c >= 0x1100 && c <= 0x115f) || (c >= 0x2e80 && c <= 0xa4cf) || (c >= 0xac00 && c <= 0xd7a3) ||
      (c >= 0xf900 && c <= 0xfaff) || (c >= 0xfe30 && c <= 0xfe4f) || (c >= 0xff00 && c <= 0xff60) ||
      (c >= 0xffe0 && c <= 0xffe6) || (c >= 0x20000 && c <= 0x3fffd);
  }

  // Approximate advance width of a string in px (Helvetica-like metrics; CJK full width). Chinese fonts draw curly
  // quotes, the ellipsis and the long dash a full em wide, so a Chinese chart measures them wide.
  const ZH_WIDE_MARKS = '“”‘’…—';
  let wideMarks = false;

  function textWidth(str, size, bold = false) {
    let w = 0;
    for (const ch of String(str)) {
      const c = ch.codePointAt(0);
      if (c === 0xfe0f || c === 0x200d || (c >= 0x1f3fb && c <= 0x1f3ff)) continue;
      if (isWide(c) || (wideMarks && ZH_WIDE_MARKS.includes(ch))) w += 1.0;
      else if ((c >= 0x1f000 && c <= 0x1faff) || (c >= 0x2600 && c <= 0x27bf)) w += 1.25;
      else if (ch === ' ') w += 0.28;
      else if ("iIl.,:;|!'`·".includes(ch)) w += 0.27;
      else if ('fjrt()[]{}/\\-'.includes(ch)) w += 0.37;
      else if ('mwMW@%'.includes(ch)) w += 0.85;
      else if (ch >= 'A' && ch <= 'Z') w += 0.68;
      else if (ch >= '0' && ch <= '9') w += 0.56;
      else w += 0.54;
    }
    return w * size * (bold ? 1.07 : 1);
  }

  const r1 = (v) => (Math.round(v * 10) / 10).toString();
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  function hexRgb(h) {
    let s = String(h).replace('#', '');
    if (s.length === 3) s = s.split('').map((c) => c + c).join('');
    return [0, 2, 4].map((i) => parseInt(s.slice(i, i + 2), 16));
  }
  function rgbHex(c) { return `#${c.map((v) => clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0')).join('').toUpperCase()}`; }
  function mix(a, b, t) { const x = hexRgb(a), y = hexRgb(b); return rgbHex(x.map((v, i) => v + (y[i] - v) * t)); }
  function luminance(h) {
    const [r, g, b] = hexRgb(h).map((v) => { const s = v / 255; return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  }
  function contrast(a, b) { const x = luminance(a), y = luminance(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }
  const inkOn = (bg) => (contrast("#15171C", bg) > contrast("#FFFFFF", bg) * 1.5 ? '#15171C' : '#FFFFFF');

  // Closing marks never start a line and opening marks never end one (the usual Chinese line-breaking rules).
  const NO_LINE_START = '，。、；：！？）》」』】〕〉”’…·・,.;:!?)]}';
  const NO_LINE_END = '（《「『【〔〈“‘([{';
  const CJK = /[㐀-鿿　-〿＀-￯]/;

  // Chinese is broken between words, not inside them: the words come from Intl.Segmenter, every Chinese name in
  // the chart counts as one word (set by layout), runs of single characters go in pairs (most words have two),
  // and a chapter (第五十四回), a number (十五万) and short （…）, “…” and 《…》 groups stay whole.
  const HAN = /[㐀-鿿]/;
  let keepWords = [];
  const unitCache = new Map();
  const segmenter = typeof Intl !== 'undefined' && Intl.Segmenter ? new Intl.Segmenter('zh', { granularity: 'word' }) : null;
  const ATOMS = [/（[^（）\n]{1,12}）/g, /“[^“”\n]{1,8}”/g, /《[^《》\n]{1,10}》/g, /第[〇零一二三四五六七八九十百千\d]+[回章集话節节卷篇幕季]/g, /[〇零一二两三四五六七八九十百千万亿\d]{2,}/g];
  function glueMap(para) {
    const glue = new Uint8Array(para.length + 1); // glue[i] = 1: no break before index i
    if (!HAN.test(para)) return glue;
    const starts = new Set([0, para.length]); // where the segmenter's words begin
    if (segmenter) {
      const segs = [...segmenter.segment(para)];
      for (const sg of segs) starts.add(sg.index);
      let run = [];
      const flush = () => { // single characters in a row: pairs, with a run of three kept whole
        for (let i = 0; i + 1 < run.length; i += 2) { glue[run[i + 1]] = 1; if (run.length - i === 3) { glue[run[i + 2]] = 1; break; } }
        run = [];
      };
      for (const sg of segs) {
        const han = HAN.test(sg.segment);
        if (han && [...sg.segment].length === 1) {
          // 儿 ends its word (女儿, 红孩儿, 一会儿): it joins the character before it, which pairs as one
          if (sg.segment === '儿' && run.length) { glue[sg.index] = 1; continue; }
          run.push(sg.index); continue;
        }
        flush();
        if (han) for (let i = sg.index + 1; i < sg.index + sg.segment.length; i++) glue[i] = 1;
      }
      flush();
    }
    for (let i = para.indexOf('儿'); i > 0; i = para.indexOf('儿', i + 1)) if (HAN.test(para[i - 1])) glue[i] = 1;
    const spans = [];
    for (const w of keepWords) { let i = para.indexOf(w); while (i >= 0) { spans.push([i, i + w.length, true, true]); i = para.indexOf(w, i + 1); } }
    // a run of numerals opens a break only where the words around it begin or end too:
    // 十五万|大军, but never 唯|一一|次 out of 唯一一次
    const NUM = ATOMS[ATOMS.length - 1];
    for (const re of ATOMS) for (const m of para.matchAll(re)) {
      const a = m.index, b = a + m[0].length;
      spans.push([a, b, re !== NUM || starts.has(a), re !== NUM || starts.has(b)]);
    }
    for (const [a, b, openA, openB] of spans) {
      // a name inside a longer word breaks that word around it; inside, nothing breaks
      if (openA && HAN.test(para[a - 1] || '') && HAN.test(para[a]) && !spans.some(([x, y]) => x < a && y > a)) glue[a] = 0;
      if (openB && b < para.length && HAN.test(para[b]) && HAN.test(para[b - 1]) && !spans.some(([x, y]) => x < b && y > b)) glue[b] = 0;
      for (let i = a + 1; i < b; i++) glue[i] = 1;
    }
    return glue;
  }

  function breakUnits(para) {
    const cacheKey = `${keepWords.join('|')}\u0000${para}`;
    if (unitCache.has(cacheKey)) return unitCache.get(cacheKey);
    const glue = glueMap(para);
    const raw = [];
    let at = 0;
    for (const tok of para.match(/[㐀-鿿　-〿＀-￯“”‘’…—·・]|[^\s㐀-鿿　-〿＀-￯“”‘’…—·・]+|\s+/gu) || ['']) {
      if (raw.length && glue[at] && !/^\s/.test(tok) && !/\s$/.test(raw[raw.length - 1])) raw[raw.length - 1] += tok;
      else raw.push(tok);
      at += tok.length;
    }
    const out = [];
    for (const tok of raw) {
      const prev = out[out.length - 1];
      const space = (x) => /^\s+$/.test(x);
      if (prev !== undefined && !space(tok) && !space(prev) && (NO_LINE_START.includes(tok[0]) || NO_LINE_END.includes(prev.slice(-1)) || (tok === '—' && prev.endsWith('—')))) out[out.length - 1] = prev + tok;
      else out.push(tok);
    }
    if (unitCache.size > 4000) unitCache.clear();
    unitCache.set(cacheKey, out);
    return out;
  }
  // a word wider than the line is broken between its characters after all
  const fitUnits = (units, size, max, bold) => units.flatMap((u) => (HAN.test(u) && textWidth(u.trim(), size, bold) > max ? u.match(/[㐀-鿿　-〿＀-￯“”‘’…—·・][，。、；：！？）》」』】〕〉”’…·・,.;:!?)\]}]*|[^㐀-鿿　-〿＀-￯“”‘’…—·・]+/gu) || [u] : [u]));

  function wrapUnits(units, size, max, bold = false) {
    units = fitUnits(units, size, max, bold);
    const out = [];
    let line = '';
    for (const unit of units) {
      const next = line + unit;
      if (line.trim() && !/^\s+$/.test(unit) && textWidth(next.trimEnd(), size, bold) > max) {
        out.push(line.trimEnd());
        line = unit;
      } else line = next;
    }
    out.push(line.trimEnd());
    return out;
  }
  function wrapText(text, size, max, bold = false) {
    return String(text).split('\n').flatMap((para) => wrapUnits(breakUnits(para), size, max, bold));
  }
  const widest = (lines, fs, bold = true) => Math.max(0, ...lines.map((l) => textWidth(l, fs, bold)));
  // wrapped, with the lines evened out ("lawful good and / a bit" becomes "lawful good / and a bit")
  function wrapEven(text, size, max, bold = false) {
    const g = wrapText(text, size, max, bold);
    if (g.length < 2) return g;
    // evening the lines never narrows them below the widest word, which would break it
    const widestUnit = Math.max(0, ...String(text).split('\n').flatMap((para) => breakUnits(para)).map((u) => textWidth(u.trim(), size, bold)));
    let lo = Math.max(max * 0.4, Math.min(widestUnit, max)), hi = max, best = g;
    for (let i = 0; i < 7; i++) {
      const mid = (lo + hi) / 2, t = wrapText(text, size, mid, bold);
      if (t.length === g.length && widest(t, size, bold) <= mid + 0.01) { best = t; hi = mid; } else lo = mid;
    }
    return best;
  }

  // A name, wrapped: at spaces and between Chinese characters, and a word too wide for the cell also after its
  // hyphens and inside CamelCase ("--dangerously-|skip-permissions"). splits counts the words broken in the middle.
  function wrapGreedy(text, size, max) {
    const toks = [];
    for (const u of breakUnits(text)) {
      if (/^\s+$/.test(u) || textWidth(u, size, true) <= max) { toks.push({ s: u }); continue; }
      if (HAN.test(u)) { fitUnits([u], size, max, true).forEach((x, i) => toks.push({ s: x, mid: i > 0, hy: true })); continue; }
      const parts = u.split(/(?<=[^\s-]-)(?=[^-\s])|(?<=[a-z])(?=[A-Z])|(?<=[A-Z])(?=[A-Z][a-z])|(?<=[/_.])(?=\w)/);
      parts.forEach((x, i) => toks.push({ s: x, mid: i > 0, hy: i > 0 && /[-/_.]$/.test(parts[i - 1]) }));
    }
    const lines = [];
    let line = '', splits = 0;
    for (const t of toks) {
      const space = /^\s+$/.test(t.s);
      if (line.trim() && !space && textWidth((line + t.s).trimEnd(), size, true) > max) {
        lines.push(line.trimEnd());
        line = t.s;
        if (t.mid) splits += t.hy ? 0.3 : 1;
      } else if (!(space && !line.trim())) line += t.s;
    }
    lines.push(line.trimEnd());
    return { lines, splits };
  }
  function wrapLabel(text, size, max) {
    if (String(text).includes('\n')) return { lines: String(text).split('\n'), splits: 0 };
    const g = wrapGreedy(text, size, max);
    if (g.lines.length < 2) return g;
    let lo = max * 0.4, hi = max, best = g;
    for (let i = 0; i < 7; i++) {
      const mid = (lo + hi) / 2, t = wrapGreedy(text, size, mid);
      if (t.lines.length === g.lines.length && t.splits <= g.splits && widest(t.lines, size) <= mid + 0.01) { best = t; hi = mid; } else lo = mid;
    }
    return best;
  }

  // A name as one line of text: a "\n" typed to break it stands for a space, except after a hyphen or next to Chinese.
  function plainLabel(label) {
    return String(label).replace(/-\n/g, '-').replace(/([㐀-鿿　-〿＀-￯])\n|\n(?=[㐀-鿿　-〿＀-￯])/g, '$1').replace(/\n/g, ' ');
  }

  // Markdown marks are not drawn: **bold**, __bold__ and `code` keep their text and lose the marks.
  function unmark(t) {
    return String(t).replace(/\*\*([^*\n]+)\*\*/g, '$1').replace(/(^|[^\w])__([^_\n]+)__(?!\w)/g, '$1$2').replace(/`([^`\n]+)`/g, '$1');
  }

  function ellipsize(s, fs, max, bold = false) {
    let out = s;
    while (out.length > 1 && textWidth(`${out}…`, fs, bold) > max) out = out.slice(0, -1);
    return `${out.trimEnd().replace(/[，。、；：,.;:]$/, '')}…`;
  }

  // An emoji at the start of a name becomes its picture: "🐒 Sun Wukong".
  const EMOJI_LEAD = /^(?:\p{Regional_Indicator}{2}|[#*0-9]️?⃣|\p{Extended_Pictographic}(?:️|\p{Emoji_Modifier}|‍\p{Extended_Pictographic}️?)*)(?:\s+|$)/u;
  function splitIcon(label) {
    const m = EMOJI_LEAD.exec(label);
    if (!m || /^[©®™]/.test(label)) return { icon: '', text: label };
    return { icon: m[0].trim(), text: label.slice(m[0].length).trim() };
  }

  /* ======================================================================== */
  /* The grid                                                                 */
  /* ======================================================================== */

  const AXES = {
    en: { columns: ['Lawful', 'Neutral', 'Chaotic'], rows: ['Good', 'Neutral', 'Evil'] },
    zh: { columns: ['守序', '中立', '混乱'], rows: ['善良', '中立', '邪恶'] },
  };
  const norm = (s) => String(s).toLowerCase().normalize('NFKC').replace(/[^\p{L}\p{N}]+/gu, '');

  // Split "Lawful | Neutral | Chaotic" (or commas, 、 or slashes) into labels.
  function splitList(v) {
    const t = String(v || '').trim();
    if (!t) return [];
    for (const re of [/\s*[|｜]\s*/, /\s*[,，、;；]\s*/, /\s*[/／]\s*/]) {
      const parts = t.split(re).map((x) => x.trim()).filter(Boolean);
      if (parts.length > 1) return parts;
    }
    return [t];
  }

  // The title a cell gets when the file has no heading for it.
  function defaultTitle(grid, c, r, lang) {
    const col = grid.columns[c], row = grid.rows[r];
    if (!grid.custom) {
      if (lang === 'zh') return c === 1 && r === 1 ? '绝对中立' : `${AXES.zh.columns[c]}${AXES.zh.rows[r]}`;
      return c === 1 && r === 1 ? 'True Neutral' : `${AXES.en.columns[c]} ${AXES.en.rows[r]}`;
    }
    if (norm(col) === norm(row)) return lang === 'zh' ? `绝对${col}` : `True ${col}`;
    return lang === 'zh' ? `${col}·${row}` : `${col} · ${row}`;
  }

  // The cell name closest to a misspelt heading: ' (did you mean "Lawful Neutral"?)', or ''.
  function suggest(heading, grid) {
    const h = norm(heading);
    if (h.length < 4) return '';
    const dist = (a, b) => {
      let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
      for (let i = 1; i <= a.length; i++) {
        const cur = [i];
        for (let j = 1; j <= b.length; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        prev = cur;
      }
      return prev[b.length];
    };
    let best = null;
    for (let r = 0; r < grid.rows.length; r++) for (let c = 0; c < grid.columns.length; c++) {
      for (const lang of grid.custom ? ['en'] : ['en', 'zh']) {
        const name = defaultTitle(grid, c, r, lang), d = dist(h, norm(name));
        if (!best || d < best.d) best = { d, name };
      }
    }
    return best && best.d > 0 && best.d <= Math.max(2, Math.round(h.length * 0.2)) ? ` (did you mean "${best.name}"?)` : '';
  }

  // Which cell a heading names: a column and a row in either order ("Lawful Good", "Good Lawful", "守序善良"),
  // or the middle of the classic chart ("True Neutral", "Neutral", "绝对中立"). -1 when it names none.
  function cellOf(heading, grid) {
    const h = norm(heading);
    if (!h) return -1;
    const C = grid.columns.length, R = grid.rows.length;
    const sets = grid.custom ? [grid] : [AXES.en, AXES.zh];
    for (const set of sets) {
      for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) {
        const a = norm(set.columns[c]), b = norm(set.rows[r]);
        if (h === a + b || h === b + a) return r * C + c;
        if (a === b && (h === a || h === `true${a}` || h === `绝对${a}` || h === `真${a}`)) return r * C + c;
      }
    }
    return -1;
  }

  /* ======================================================================== */
  /* Parser                                                                   */
  /* ======================================================================== */

  const SETTINGS = ['theme', 'footnote', 'explain', 'reasons', 'sources', 'credit', 'lang', 'aspect', 'width', 'columns', 'rows'];
  // the settings can be written in Chinese too: "页脚：……", "比例：3:4", "横轴：守序 | 中立 | 混乱"
  const ZH_SETTINGS = { 主题: 'theme', 页脚: 'footnote', 脚注: 'footnote', 解释: 'explain', 理由: 'reasons', 出处: 'sources', 来源: 'sources', 署名: 'credit', 语言: 'lang', 比例: 'aspect', 宽度: 'width', 列: 'columns', 横轴: 'columns', 行: 'rows', 纵轴: 'rows' };

  function parseAspect(v) {
    const t = String(v ?? '').trim();
    const m = /^(\d+(?:\.\d+)?)\s*[:/x×]\s*(\d+(?:\.\d+)?)$/i.exec(t);
    const r = m ? Number(m[1]) / Number(m[2]) : Number(t);
    return t && Number.isFinite(r) && r >= 0.25 && r <= 4 ? r : null;
  }

  // Split a line on "|" (or the full-width "｜"). A bar written as \| is part of the text, and so is a bar inside
  // a `code span`.
  function splitBars(text) {
    const ticks = [];
    for (let i = 0; i < text.length; i++) if (text[i] === '`' && text[i - 1] !== '\\') ticks.push(i);
    const inCode = (i) => { for (let j = 0; j + 1 < ticks.length; j += 2) if (i > ticks[j] && i < ticks[j + 1]) return true; return false; };
    const out = [];
    let cur = '';
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (ch === '\\' && (text[i + 1] === '|' || text[i + 1] === '｜')) { cur += text[i + 1]; i++; continue; }
      if ((ch === '|' || ch === '｜') && !inCode(i)) { out.push(cur); cur = ''; continue; }
      cur += ch;
    }
    out.push(cur);
    return out;
  }

  function parseItem(text, ln, diag) {
    const parts = splitBars(text).map((p) => p.trim());
    let label = parts[0];
    let source = parts.slice(2).join(' | ').trim();
    let m;
    if ((m = /^\[([^\]]+)\]\((\S+?)\)$/.exec(label))) { label = m[1]; if (!source) source = m[2]; }
    const lead = splitIcon(label.trim());
    label = unmark(lead.text).replace(/\\n/g, '\n').trim();
    if (lead.icon) label = label ? `${lead.icon} ${label}` : lead.icon;
    const breaks = unmark((parts[1] || '').trim()).replace(/\\n/g, '\n');
    const note = plainLabel(breaks);
    if (!label) return null;
    let sourceTitle = '';
    if ((m = /^\[([^\]]+)\]\((https?:\/\/\S+?)\)$/.exec(source))) { sourceTitle = m[1].trim(); source = m[2]; }
    const words = (t) => (t.match(/[㐀-鿿]/g) || []).length / 2 + (t.replace(/[㐀-鿿]/g, ' ').match(/[^\s]+/g) || []).length;
    if (parts.length === 3 && !sourceTitle && !/^https?:\/\//.test(source) && words(note) <= 3 && words(source) >= 4 && /[.!?。！？]$/.test(source)) diag('warn', 'separator', `"${plainLabel(label)}" has a short reason ("${note}") and a source that reads like a sentence ("${source}"). If the name or reason contains a "|" (a shell pipe, say), write it as \\| or put it in backticks; otherwise the reason goes second and the source third.`, ln);
    if (parts.length > 3) diag('warn', 'separator', `"${plainLabel(label)}" has ${parts.length - 1} "|" separators, but an item takes at most two (name | reason | source), so the rest went into the source. Write \\| for a "|" that is part of the text, or put commands in backticks.`, ln);
    return { label, note, breaks: breaks.includes('\n') ? breaks : '', source, sourceTitle, ln, end: ln };
  }

  const linesOf = (src) => String(src ?? '').replace(/^﻿/, '').replace(/\r\n?/g, '\n').split('\n');

  function docLang(doc) {
    const set = String(doc.options.lang || '').trim().toLowerCase();
    if (/^zh/.test(set)) return 'zh';
    if (/^en/.test(set)) return 'en';
    const text = [doc.title || '', doc.subtitle || '', ...doc.headings.map((h) => h.text), ...doc.items.map((it) => `${it.label} ${it.note}`)].join(' ');
    if (/[぀-ヿ가-힯]/.test(text)) return 'en';
    const han = (text.match(/[㐀-鿿]/g) || []).length;
    const latin = (text.match(/[A-Za-z]/g) || []).length;
    return han * 2 > latin ? 'zh' : 'en';
  }

  const flag = (v, def) => {
    if (v === undefined || v === null || v === '') return def;
    return !/^(off|no|false|0|none|hide|hidden|关|否|不|无|隐藏)$/i.test(String(v).trim());
  };

  function parse(src) {
    const doc = { title: '', subtitle: '', options: {}, optionLines: {}, headings: [], items: [], cells: [], grid: null, lang: 'en', diagnostics: [] };
    const diag = (level, code, message, line) => doc.diagnostics.push({ level, code, message, line });
    let head = null, last = null, fence = false, comment = false;
    linesOf(src).forEach((raw, i) => {
      const ln = i + 1;
      const line = raw.replace(/\s+$/, '');
      if (/^\s*(```|~~~)/.test(line)) { fence = !fence; last = null; return; }
      if (fence) return;
      if (comment) { if (line.includes('-->')) comment = false; return; }
      if (/^\s*<!--/.test(line)) { if (!line.includes('-->')) comment = true; return; }
      if (/^\s*\/\//.test(line)) return;
      if (!line.trim()) { last = null; return; }
      if (last && /^\s{2,}\S/.test(line) && !/^\s*(?:[-*•+]|\d{1,3}[.)、])\s*/.test(line)) {
        const more = unmark(line.trim()).replace(/\\n/g, '\n');
        const glue = /[㐀-鿿，。]$/.test(last.note) ? '' : ' ';
        if (last.breaks || more.includes('\n')) last.breaks = last.note ? `${last.breaks || last.note}${glue}${more}` : more;
        last.note = last.note ? `${last.note}${glue}${plainLabel(more)}` : plainLabel(more);
        last.end = ln;
        return;
      }
      let m;
      if ((m = /^#\s+(.+)$/.exec(line))) { doc.title = m[1].trim(); last = null; return; }
      if ((m = /^>\s?(.*)$/.exec(line))) { doc.subtitle = doc.subtitle ? `${doc.subtitle}\n${m[1].trim()}` : m[1].trim(); last = null; return; }
      if ((m = /^#{2,4}\s*(.*)$/.exec(line))) {
        let text = m[1].trim(), color = '';
        const cm = /\s*\[([^\]]*)\]\s*$/.exec(text);
        if (cm) { color = cm[1].trim(); text = text.slice(0, cm.index).trim(); }
        head = { text, color, items: [], ln };
        doc.headings.push(head);
        last = null;
        return;
      }
      if ((m = /^\s*(?:[-*•+]\s+|\d{1,3}[.)]\s+|\d{1,3}、\s*)(.*)$/.exec(line))) {
        if (!head) {
          head = { text: '', color: '', items: [], ln, implicit: true };
          doc.headings.push(head);
          diag('warn', 'cell', `Items before the first "## " heading go into the first free cell. Put a heading such as "## Lawful Good" above line ${ln}.`, ln);
        }
        const it = parseItem(m[1], ln, diag);
        if (it) { head.items.push(it); doc.items.push(it); last = it; }
        return;
      }
      if ((m = /^([A-Za-z][\w-]*|[一-鿿]{1,3})\s*[:：]\s*(.*)$/.exec(line.trim())) && (/^[A-Za-z]/.test(m[1]) || ZH_SETTINGS[m[1]])) {
        const key = ZH_SETTINGS[m[1]] || m[1].toLowerCase();
        if (SETTINGS.includes(key)) { doc.options[key] = m[2].trim(); doc.optionLines[key] = ln; (doc.optionNames ||= {})[key] = m[1]; }
        else diag('warn', 'option', `Unknown setting "${m[1]}". Settings are: ${SETTINGS.join(', ')}.`, ln);
        last = null;
        return;
      }
      diag('warn', 'syntax', `Skipped a line that is not a title (#), a cell (##), an item (- ) or a setting (key: value): "${line.trim().slice(0, 48)}". A reason that runs on must be indented under its item.`, ln);
    });

    const O = doc.options, OL = doc.optionLines;
    doc.lang = docLang(doc);

    // the grid: the classic three by three, or the columns and rows the file names
    // an axis may have a title before its labels: "columns: Loyalty to Liu Bei: Die-hard | Wavering | Turncoat"
    const axisOf = (v) => {
      const m = /^([^|｜:：,，、/／]{1,40})[:：]\s*(.+)$/.exec(String(v || '').trim());
      if (m && splitList(m[2]).length >= 2) return { title: m[1].trim(), list: splitList(m[2]) };
      return { title: '', list: splitList(v) };
    };
    const colAxis = axisOf(O.columns), rowAxis = axisOf(O.rows);
    const cols = colAxis.list, rows = rowAxis.list;
    const okCount = (list, key) => {
      if (!O[key]) return false;
      if (list.length >= 2 && list.length <= 5) return true;
      const name = (doc.optionNames && doc.optionNames[key]) || key, sep = /[㐀-鿿]/.test(name) ? '：' : ': ';
      const guess = String(O[key]).split(/[\s,，、;；/／|｜]+/).filter(Boolean);
      const example = guess.length >= 2 && guess.length <= 5 ? guess.join(' | ') : key === 'columns' ? 'Lawful | Neutral | Chaotic' : 'Good | Neutral | Evil';
      const what = key === 'columns' ? (list.length === 1 ? 'column' : 'columns') : (list.length === 1 ? 'row' : 'rows');
      diag('warn', 'axes', `"${name}${sep}${O[key]}" names ${list.length} ${what}, but a chart takes 2 to 5, so ${list.length < 2 ? 'the classic three are used' : 'only the first 5 are used'}. Separate the labels with "|": "${name}${sep}${example}".`, OL[key]);
      return list.length > 5;
    };
    const useCols = okCount(cols, 'columns'), useRows = okCount(rows, 'rows');
    const base = AXES[doc.lang];
    const grid = {
      columns: useCols ? cols.slice(0, 5) : base.columns.slice(),
      rows: useRows ? rows.slice(0, 5) : base.rows.slice(),
      custom: useCols || useRows,
      showColumns: useCols, showRows: useRows,
      columnsTitle: useCols ? colAxis.title : '', rowsTitle: useRows ? rowAxis.title : '',
    };
    doc.grid = grid;
    const C = grid.columns.length, R = grid.rows.length, N = C * R;

    // each heading takes the cell it names; a heading that names none takes the next free cell in reading order
    const cells = Array.from({ length: N }, (_, p) => ({ pos: p, c: p % C, r: Math.floor(p / C), title: '', color: '', items: [], ln: null, head: null }));
    const named = doc.headings.map((h) => (h.implicit ? -1 : cellOf(h.text, grid)));
    const anyNamed = named.some((p) => p >= 0);
    const taken = new Set();
    const unplaced = [];
    doc.headings.forEach((h, i) => {
      let p = named[i];
      if (p >= 0 && taken.has(p)) { h.dup = { title: cells[p].title, ln: cells[p].ln }; p = -1; }
      if (p >= 0) { taken.add(p); Object.assign(cells[p], { title: h.text, color: h.color, items: h.items, ln: h.ln, head: h }); h.pos = p; h.named = true; }
      else unplaced.push(h);
    });
    const freeCells = cells.filter((c) => !taken.has(c.pos));
    unplaced.forEach((h, j) => {
      const cell = freeCells[j];
      if (!cell && h.dup) {
        diag('warn', 'duplicate-cell', `Two headings name the same cell ("${h.dup.title}" on line ${h.dup.ln} and "${h.text}" on line ${h.ln}), and the grid has no free cell left, so the second and what is under it are left out. Give each cell one heading.`, h.ln);
        h.items.forEach((it) => { it.dropped = true; });
        return;
      }
      if (!cell) {
        diag('warn', 'too-many-cells', `There are more headings than the ${C}×${R} grid has cells, so "${h.text || h.items[0]?.label || '?'}" (line ${h.ln}) and what is under it are left out. ${grid.custom ? 'Add a column or a row to "columns:" or "rows:", or' : 'Set "columns:" and "rows:" for a bigger grid, or'} merge cells.`, h.ln);
        h.items.forEach((it) => { it.dropped = true; });
        return;
      }
      Object.assign(cell, { title: h.text, color: h.color, items: h.items, ln: h.ln, head: h });
      h.pos = cell.pos;
      if (h.dup) diag('warn', 'duplicate-cell', `Two headings name the same cell ("${h.dup.title}" on line ${h.dup.ln} and "${h.text}" on line ${h.ln}), so the second fills the next free cell, ${defaultTitle(grid, cell.c, cell.r, doc.lang)}. Give each cell one heading.`, h.ln);
      else if (anyNamed && h.text) diag('warn', 'cell', `"## ${h.text}" does not name a column and a row${suggest(h.text, grid)}${grid.custom ? ` (columns: ${grid.columns.join(', ')}; rows: ${grid.rows.join(', ')})` : ' ("Lawful Good", "True Neutral", "守序善良")'}, so it fills the next free cell, ${defaultTitle(grid, cell.c, cell.r, doc.lang)}.`, h.ln);
    });
    if (!anyNamed && doc.headings.length > 1 && doc.headings.some((h) => h.text)) diag('info', 'cell', `No heading names a column and a row, so the cells are filled in reading order, left to right and top to bottom. Name them ("## Lawful Good", "## 守序善良"${grid.custom ? `, or "## ${grid.columns[0]} ${grid.rows[0]}"` : ''}) to place them yourself.`, doc.headings[0].ln);
    for (const cell of cells) if (!cell.title) cell.title = defaultTitle(grid, cell.c, cell.r, doc.lang);
    doc.cells = cells;
    doc.items = doc.items.filter((it) => !it.dropped);
    // items numbered in reading order of the grid
    doc.items = cells.flatMap((c) => c.items);
    doc.items.forEach((it, i) => { it.n = i + 1; });
    cells.forEach((c) => c.items.forEach((it) => { it.cell = c.pos; }));

    // checks that need the whole file
    const items = doc.items;
    if (!doc.headings.length) diag('error', 'empty', 'Nothing to draw yet. Add a heading for a cell, such as "## Lawful Good", and put "- Name | why it belongs there" under it.');
    else if (!items.length) diag('error', 'empty', 'No items yet. Put one under each cell heading: "- Name | why it belongs there".');
    if (items.length) {
      const empty = cells.filter((c) => !c.items.length);
      if (empty.length) diag('info', 'empty-cell', `${empty.length === 1 ? `The cell "${empty[0].title}" is` : `${empty.length} cells (${empty.slice(0, 4).map((c) => `"${c.title}"`).join(', ')}${empty.length > 4 ? ', …' : ''}) are`} empty. An alignment chart is funniest with every cell filled.`, empty[0].ln ?? undefined);
      const crowded = cells.filter((c) => c.items.length > 3);
      if (crowded.length) diag('info', 'crowded', `The cell "${crowded[0].title}" holds ${crowded[0].items.length} items. An alignment chart puts one thing in each cell, two or three at most; pick the one that fits best and mention the others in its reason.`, crowded[0].ln);
    }
    const seen = new Map();
    for (const it of items) {
      const key = plainLabel(it.label).toLowerCase().replace(/\s+/g, ' ');
      if (seen.has(key)) diag('warn', 'duplicate', `"${plainLabel(it.label)}" appears twice (lines ${seen.get(key).ln} and ${it.ln}). Put each thing in one cell.`, it.ln);
      else seen.set(key, it);
    }
    const withNotes = items.filter((it) => it.note).length;
    if (items.length && withNotes === 0) diag('info', 'reasons', 'No item has a reason. Add one short sentence after "|" ("- CLAUDE.md | Writes the rules down and follows them"): the reason is what makes the chart land, and it is printed in the cell.');
    else if (withNotes && withNotes < items.length) {
      const missing = items.filter((it) => !it.note);
      diag('info', 'reasons', `${missing.length} of ${items.length} items ${missing.length === 1 ? 'has' : 'have'} no reason (${missing.slice(0, 3).map((it) => `"${plainLabel(it.label)}"`).join(', ')}${missing.length > 3 ? ', …' : ''}). Every cell reads better with one.`);
    }
    if (items.length && doc.title && !doc.subtitle) diag('info', 'criterion', 'There is no subtitle. Say what the axes mean for this topic on a "> " line under the title ("> Lawful: follows the docs · Chaotic: finds another way"), so readers argue about the picks and not about the words.');
    // settings whose values cannot be used as written
    if (O.theme && !resolveTheme(O.theme)) diag('warn', 'theme', `Unknown theme "${O.theme}", so classic is used. Themes are: ${Object.keys(THEMES).join(', ')}.`, OL.theme);
    doc.headings.forEach((h) => { if (h.color && !resolveColor(h.color)) diag('warn', 'color', `Unknown colour "[${h.color}]" for "${h.text}", so it keeps its own colour. Use ${COLORS.join(', ')} or a hex colour such as [#E5484D].`, h.ln); });
    if (O.width !== undefined) {
      const w = Number(O.width);
      if (!O.width || !Number.isFinite(w)) diag('warn', 'option', `"width: ${O.width}" is not a number, so 1280 is used. Give the canvas width in px, 800 to 2400.`, OL.width);
      else if (w < 800 || w > 2400) diag('warn', 'option', `"width: ${O.width}" is outside 800 to 2400, so ${clamp(Math.round(w), 800, 2400)} is used.`, OL.width);
    }
    if (O.lang && !/^(zh|en)/i.test(O.lang)) diag('warn', 'option', `"lang: ${O.lang}" is not supported, so the language is detected from the text. Use zh or en.`, OL.lang);
    if (O.aspect && !parseAspect(O.aspect)) diag('warn', 'option', `"aspect: ${O.aspect}" cannot be read, so the chart keeps its natural height. Use width:height, such as 3:4 or 1:1.`, OL.aspect);
    return doc;
  }

  /* ======================================================================== */
  /* Swapping cells                                                           */
  /* ======================================================================== */

  // A chart's arrangement is a permutation: perm[p] is the cell whose items are shown at position p.
  const identity = (doc) => doc.cells.map((c) => c.pos);
  function swapPerm(perm, a, b) { const out = perm.slice(); [out[a], out[b]] = [out[b], out[a]]; return out; }
  function encodePerm(perm) { return perm.map((i) => i.toString(36)).join(''); }
  function decodePerm(str, doc) {
    const s = String(str || '');
    if (s.length !== doc.cells.length) return null;
    const perm = [...s].map((ch) => parseInt(ch, 36));
    if (perm.some((i) => !(i >= 0 && i < doc.cells.length)) || new Set(perm).size !== perm.length) return null;
    return perm;
  }

  // The same file with the items moved between cells. Headings stay where they are (a cell keeps its name and
  // place); the items of cell perm[p] are written under the heading of cell p. A cell with no heading that
  // receives items gets one at the end of the file.
  function arrange(src, perm) {
    const doc = parse(src);
    const lines = linesOf(src);
    const own = new Set();
    for (const h of doc.headings) for (const it of h.items) for (let l = it.ln; l <= it.end; l++) own.add(l);
    const block = (cellPos) => doc.cells[cellPos].items.flatMap((it) => lines.slice(it.ln - 1, it.end));
    const headAt = new Map(doc.cells.filter((c) => c.head && !c.head.implicit).map((c) => [c.ln, c.pos]));
    const implicitCell = doc.cells.find((c) => c.head?.implicit);
    const out = [];
    lines.forEach((line, i) => {
      const ln = i + 1;
      if (implicitCell && ln === implicitCell.ln) out.push(...block(perm[implicitCell.pos]));
      if (own.has(ln)) return;
      out.push(line);
      const p = headAt.get(ln);
      if (p !== undefined) out.push(...block(perm[p]));
    });
    for (const c of doc.cells) {
      if (c.head) continue;
      const moved = block(perm[c.pos]);
      if (moved.length) {
        if (out.length && out[out.length - 1].trim()) out.push('');
        out.push(`## ${c.title}`, ...moved);
      }
    }
    return out.join('\n');
  }

  /* ======================================================================== */
  /* Layout                                                                   */
  /* ======================================================================== */

  const UI = {
    en: { credit: 'made with alignment-chart-anything', explained: 'Why each one is where it is' },
    zh: { credit: '用 alignment-chart-anything 绘制', explained: '每一格的理由' },
  };
  const labelSep = (label, lang) => (lang === 'zh' ? (/[？！?!。…：]$/.test(label.trim()) ? '' : '：') : ' — ');

  // the band colour of every cell: a hue per column, lighter in the top row and darker in the bottom one
  function bandColors(grid, theme, headings) {
    const C = grid.columns.length, R = grid.rows.length;
    const hues = HUES[C] || HUES[3];
    const out = [];
    for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) {
      const t = R === 1 ? 0 : r / (R - 1); // 0 top, 1 bottom
      let col = t < 0.5 ? mix(hues[c], '#FFFFFF', 0.28 * (1 - t * 2)) : mix(hues[c], '#000000', 0.42 * (t - 0.5) * 2);
      if (theme.tint) col = mix(col, theme.page, theme.tint);
      out.push(col);
    }
    for (const h of headings) if (h.pos !== undefined && h.color && resolveColor(h.color)) out[h.pos] = resolveColor(h.color);
    return out;
  }

  function layout(doc, opts = {}) {
    const diags = [];
    const info = (code, message, line) => diags.push({ level: 'info', code, message, line });
    const theme = resolveTheme(opts.theme || doc.options.theme) || resolveTheme('classic');
    const lang = doc.lang;
    keepWords = [...new Set(doc.items.flatMap((it) => (plainLabel(splitIcon(it.label).text).match(/[㐀-鿿]{2,6}/g) || [])))].sort((a, b) => b.length - a.length);
    const ui = UI[lang];
    const font = lang === 'zh' ? SANS_ZH : theme.font;
    const titleFont = lang === 'zh' ? (theme.titleFont === SERIF ? SERIF_ZH : SANS_ZH) : theme.titleFont;
    const explain = flag(opts.explain ?? doc.options.explain, false);
    const showReasons = flag(opts.reasons ?? doc.options.reasons, true);
    const showSources = flag(opts.sources ?? doc.options.sources, false);
    const credit = opts.credit === false ? false : flag(doc.options.credit, true);
    const { grid, cells } = doc;
    const C = grid.columns.length, R = grid.rows.length;

    const W = clamp(Math.round(Number(opts.width || doc.options.width) || 1280), 800, 2400);
    const k = W / 1280;
    const M = 40 * k;
    const GAP = 14 * k;
    const CP = 18 * k; // padding inside a cell

    // a set shape (3:4 for a phone) gets bigger header and footer text, and bigger text in the cells (see below)
    const aspectSetting = opts.aspect ?? doc.options.aspect;
    const aspect = parseAspect(aspectSetting);
    const hs = aspect ? 1.25 : 1;

    /* ---------- header ---------- */
    const TFS = 46 * k * hs, SFS = 19 * k * (aspect ? 1.45 : 1);
    const titleLines = doc.title ? wrapEven(doc.title, TFS, W - 2 * M, true) : [];
    const subLines = doc.subtitle ? doc.subtitle.split('\n').flatMap((s) => wrapText(s, SFS, W - 2 * M)) : [];
    let y = M + (titleLines.length ? TFS * 0.9 : 0);
    const header = { titleLines, subLines, TFS, SFS, titleY: y };
    y += titleLines.length ? (titleLines.length - 1) * TFS * 1.12 : 0;
    header.subY = y + (subLines.length ? SFS * 1.95 : 0);
    y = header.subY + (subLines.length ? (subLines.length - 1) * SFS * 1.4 : 0) + (titleLines.length || subLines.length ? 30 * k : 0);
    const boardY = y;

    /* ---------- axis labels (only when the file names its own columns or rows) ---------- */
    const AFS = 20 * k * (aspect ? 1.4 : 1);
    // axis titles, in grey: the columns' centred above their labels, the rows' in the corner above the row labels
    const ATFS = AFS * 0.85;
    const upright = (t) => lang === 'zh' && /^[㐀-鿿]{1,8}$/.test(t);
    const AXW = grid.showRows ? (grid.rows.every((l) => upright(l)) ? AFS * 1.3 : 2 * AFS * 1.2) + 16 * k : 0;
    const gx0 = M + AXW;
    const cellW = (W - M - gx0 - (C - 1) * GAP) / C;
    const colLabels = grid.showColumns ? grid.columns.map((l) => { const ls = wrapEven(l, AFS, cellW - 12 * k, true); return ls.length > 2 ? [ls[0], ellipsize(ls.slice(1).join(' '), AFS, cellW - 12 * k, true)] : ls; }) : [];
    const colTitleH = grid.columnsTitle ? ATFS * 1.6 : 0;
    // the corner reaches from the left margin to the first column's label
    const cornerW = AXW + (grid.showColumns ? (cellW - widest(colLabels[0], AFS)) / 2 : cellW) - 10 * k;
    let rowTitleLines = grid.rowsTitle ? wrapEven(grid.rowsTitle, ATFS, cornerW, true) : [];
    if (rowTitleLines.length > 2) rowTitleLines = [rowTitleLines[0], ellipsize(rowTitleLines.slice(1).join(lang === 'zh' ? '' : ' '), ATFS, cornerW, true)];
    const labelsH = Math.max(grid.showColumns ? Math.max(...colLabels.map((l) => l.length)) * AFS * 1.2 : 0, rowTitleLines.length * ATFS * 1.2);
    const AXH = grid.showColumns || rowTitleLines.length ? colTitleH + labelsH + 14 * k : 0;
    const gy0 = boardY + AXH;

    // English band names are drawn in capitals, as on the classic chart
    const upper = (t) => (lang === 'en' && /^[A-Za-z][A-Za-z '’&.,-]*$/.test(t) ? t.toUpperCase() : t);

    /* ---------- footer and the explained list ---------- */
    const FFS = 13 * k * (aspect ? 1.35 : 1);
    const footLines = doc.options.footnote ? wrapText(doc.options.footnote, FFS, W - 2 * M - (credit ? 290 * k : 0)) : [];
    const footH = footLines.length || credit ? 22 * k + Math.max(footLines.length, 1) * FFS * 1.45 : 0;
    const explainBlock = explain ? explainList() : null;

    /* ---------- cell bands ---------- */
    const colors = bandColors(grid, theme, doc.headings);
    // with both axes labelled, a heading that only names its column and row would say it twice: the bands become
    // plain strips of colour
    const strips = grid.showColumns && grid.showRows && cells.every((c) => !c.head || c.head.named);
    // the bands grow with the text in the cells, by half as much
    function bandsAt(s) {
      const HFS = clamp(cellW * 0.05, 14 * k, 21 * k) * (1 + (s - 1) * 0.45);
      if (strips) return { HFS, HB: 10 * k * (1 + (s - 1) * 0.45), bands: cells.map((cell) => ({ lines: [], color: colors[cell.pos], ink: inkOn(colors[cell.pos]) })) };
      const bands = cells.map((cell) => {
        let lines = wrapEven(upper(cell.title), HFS, cellW - 24 * k, true);
        if (lines.length > 2) lines = [lines[0], ellipsize(lines.slice(1).join(lang === 'zh' ? '' : ' '), HFS, cellW - 24 * k, true)];
        return { lines, color: colors[cell.pos], ink: inkOn(colors[cell.pos]) };
      });
      return { HFS, bands, HB: Math.max(...bands.map((b) => b.lines.length)) * HFS * 1.18 + 20 * k * (1 + (s - 1) * 0.45) };
    }

    /* ---------- cell contents, for one text scale ---------- */
    const prep = cells.map((cell) => cell.items.map((it) => ({ it, ...splitIcon(it.label) })));
    const textW = cellW - 2 * CP;
    function pack(s) {
      const found = [];
      const { HFS, bands, HB } = bandsAt(s);
      const RFS = Math.max(12 * k, 16 * k * s);
      const ICON = 46 * k * s;
      const capN = Math.min(34 * k * s, cellW * 0.17);
      // a name may pull the shared size down to here; one that needs less than this breaks at a hyphen instead
      const okN = Math.max(Math.min(capN, 16 * k), capN * 0.72);
      const multi = (p) => (cells[p].items.length > 1 ? 0.78 : 1);
      const fits = (x, p, f) => { const fs = f * multi(p), r = wrapLabel(x.text, fs, textW); return r.lines.length <= 2 && widest(r.lines, fs) <= textW + 0.01 && r.splits === 0; };
      // one size for every name: the largest at which each fits in two lines without breaking a word, but no
      // smaller than a comfortable size (a long command alone does not shrink every other name)
      let NFS = capN;
      prep.forEach((list, p) => list.forEach((x) => {
        if (!x.text) return;
        let f = NFS;
        while (f >= okN && !fits(x, p, f)) f -= 0.5 * k;
        if (f >= okN) NFS = f;
      }));
      const cut = [];
      const bodies = prep.map((list, p) => {
        const entries = list.map((x) => {
          let fs = NFS * multi(p), lines = x.text ? wrapLabel(x.text, fs, textW).lines : [];
          // a name too long even at the smallest size gets smaller letters of its own, and is cut off last of all
          while (x.text && (lines.length > 2 || widest(lines, fs) > textW + 0.01) && fs > 14 * k) { fs -= 0.5 * k; lines = wrapLabel(x.text, fs, textW).lines; }
          if (lines.length > 3 || widest(lines, fs) > textW + 0.01) {
            lines = lines.slice(0, 3).map((l) => (textWidth(l, fs, true) > textW ? ellipsize(l, fs, textW, true) : l));
            found.push(['warn', 'label', `The name "${plainLabel(x.it.label)}" is too long for its cell and is cut off. Keep names to a few words and put the rest in the reason after "|".`, x.it.ln]);
          }
          const rfs = RFS * (multi(p) < 1 ? 0.92 : 1);
          let reason = showReasons && x.it.note ? wrapEven(x.it.breaks || x.it.note, rfs, textW) : [];
          const maxR = cells[p].items.length > 1 ? 3 : 6;
          if (reason.length > maxR) { reason = [...reason.slice(0, maxR - 1), ellipsize(reason.slice(maxR - 1).join(lang === 'zh' ? '' : ' '), rfs, textW)]; cut.push(x.it); }
          const iconH = x.icon ? ICON * multi(p) * (x.text ? 1.12 : 1.3) : 0;
          const sfs = rfs * 0.8;
          let src = [];
          if (showSources && x.it.source) {
            const t = x.it.sourceTitle || (/^https?:\/\//.test(x.it.source) ? x.it.source.replace(/^https?:\/\/(www\.)?/, '').replace(/[/?#].*$/, '') : x.it.source);
            src = wrapEven(lang === 'zh' ? `——${t}` : `— ${t}`, sfs, textW);
            if (src.length > 2) src = [src[0], ellipsize(src.slice(1).join(lang === 'zh' ? '' : ' '), sfs, textW)];
          }
          const h = iconH + (x.icon && x.text ? 4 * k : 0) + lines.length * fs * 1.14 + (reason.length ? 8 * k * s + reason.length * rfs * 1.42 : 0) + (src.length ? 6 * k * s + src.length * sfs * 1.35 : 0);
          return { it: x.it, icon: x.icon, iconSize: ICON * multi(p) * (x.text ? 1 : 1.3), iconH, text: x.text, lines, fs, reason, rfs, src, sfs, h };
        });
        const between = 16 * k * s;
        const h = entries.reduce((a, e) => a + e.h, 0) + Math.max(0, entries.length - 1) * between;
        const above = entries.length ? entries[0].iconH + (entries[0].icon && entries[0].text ? 4 * k : 0) : 0;
        return { entries, h, between, above };
      });
      // in each row the names start at one height: the pictures above them line up at the bottom, and the row's
      // contents are centred as one block
      const rowsAB = Array.from({ length: R }, (_, r) => {
        const inRow = bodies.filter((b, p) => cells[p].r === r && b.entries.length);
        const A = Math.max(0, ...inRow.map((b) => b.above)), B = Math.max(0, ...inRow.map((b) => b.h - b.above));
        return { A, B };
      });
      const bodyH = Math.max(cellW * 0.42, ...rowsAB.map((x) => x.A + x.B + 2 * CP + (explain ? 14 * k : 0)));
      const cellH = HB + bodyH;
      const gridH = R * cellH + (R - 1) * GAP;
      return { s, NFS, RFS, HFS, HB, bands, cellH, bodyH, gridH, bodies, rowsAB, found, cut };
    }
    const tailH = footH + M * 0.75 + (explainBlock ? M * 0.75 + explainBlock.h - 20 * k : 0);
    const natural = (P) => gy0 + P.gridH + tailH;

    /* ---------- the text scale, and the shape ---------- */
    let P = pack(1);
    if (aspect) {
      const target = W / aspect;
      if (natural(P) < target) {
        // a tall shape gets bigger text, as big as fits (the height grows with the scale, so a binary search finds it)
        let lo = 1, hi = 1.9;
        if (natural(pack(hi)) <= target) lo = hi;
        else for (let i = 0; i < 9; i++) { const mid = (lo + hi) / 2; if (natural(pack(mid)) <= target) lo = mid; else hi = mid; }
        P = pack(lo);
      } else {
        for (let s = 0.97; s >= 0.8; s -= 0.03) { const Q = pack(s); if (natural(Q) <= target) { P = Q; break; } }
      }
      const nat = natural(P);
      if (target > nat + 1) { P.cellH += (target - nat) / R; P.bodyH += (target - nat) / R; P.gridH = R * P.cellH + (R - 1) * GAP; }
      else if (target < nat - 1) {
        const fix = explainBlock ? 'The reasons printed under the chart take most of the height: make the shaped picture without "explain", and a second one with it.' : 'Pick a taller shape, or shorten the reasons.';
        info('aspect', `At ${W}px wide this chart needs ${Math.round(nat)}px of height, more than ${aspectSetting} allows (${Math.round(target)}px), so it keeps its natural height. ${fix}`, doc.optionLines.aspect);
      }
    }
    for (const [level, code, message, line] of P.found) diags.push({ level, code, message, line });
    const wordsOf = (t) => (t.match(/[㐀-鿿]/g) || []).length / 2 + (t.replace(/[㐀-鿿]/g, ' ').match(/[^\s]+/g) || []).length;
    const long = showReasons ? doc.items.filter((it) => !P.cut.includes(it) && wordsOf(it.note) > 25) : [];
    if (long.length) info('long-reason', `${long.length === 1 ? 'The reason' : `${long.length} reasons, the first`} for "${plainLabel(long[0].label)}" ${long.length === 1 ? 'runs' : 'run'} to about ${Math.round(wordsOf(long[0].note))} words${lang === 'zh' ? ' (two Chinese characters count as one)' : ''}. Every cell in a row is as tall as its longest reason, so one long reason leaves the others with empty space; one sentence of 8 to 20 words (15 to 40 Chinese characters) reads best.`, long[0].ln);
    const firsts = cells.filter((c) => c.items.length).map((c) => splitIcon(c.items[0].label).icon);
    const withIcon = firsts.filter(Boolean).length;
    if (withIcon && withIcon < firsts.length) info('emoji', `${withIcon} of ${firsts.length} filled cells start their pick with an emoji, which becomes its picture, and ${firsts.length - withIcon} do not. Give every cell a picture, or none, so the chart looks even.`, (cells.find((c) => c.items.length && !splitIcon(c.items[0].label).icon) || {}).ln);
    if (P.cut.length) info('long-reason', `${P.cut.length === 1 ? 'The reason' : `${P.cut.length} reasons, the first`} for "${plainLabel(P.cut[0].label)}" ${P.cut.length === 1 ? 'is' : 'are'} too long to show whole in ${P.cut.length === 1 ? 'its cell' : 'their cells'} and ${P.cut.length === 1 ? 'is' : 'are'} cut short. Keep a reason to one punchy sentence; the HTML page and "explain: on" show it whole.`, P.cut[0].ln);

    /* ---------- place everything ---------- */
    const placed = cells.map((cell, p) => {
      const x = gx0 + cell.c * (cellW + GAP), yy = gy0 + cell.r * (P.cellH + GAP);
      const { A, B } = P.rowsAB[cell.r];
      const oy = (P.bodyH - A - B) / 2 + (A - P.bodies[p].above);
      return { cell, pos: p, x, y: yy, w: cellW, h: P.cellH, band: P.bands[p], body: P.bodies[p], oy };
    });
    const axes = {
      cols: grid.showColumns ? colLabels.map((lines, c) => ({ lines, x: gx0 + c * (cellW + GAP) + cellW / 2, y: boardY + colTitleH })) : [],
      rows: grid.showRows ? grid.rows.map((l, r) => {
        // Chinese labels stand upright, one character under another, when they fit the cell's height
        if (upright(l) && [...l].length * AFS * 1.15 <= P.cellH - 16 * k) return { upright: [...l], x: M, y: gy0 + r * (P.cellH + GAP) + P.cellH / 2 };
        let lines = wrapEven(l, AFS, P.cellH - 16 * k, true);
        if (lines.length > 2) lines = [lines[0], ellipsize(lines.slice(1).join(' '), AFS, P.cellH - 16 * k, true)];
        return { lines, x: M, y: gy0 + r * (P.cellH + GAP) + P.cellH / 2 };
      }) : [],
      AFS, AXW, ATFS,
      colTitle: grid.columnsTitle ? { text: ellipsize(grid.columnsTitle, ATFS, W - gx0 - M, true), x: gx0 + (W - M - gx0) / 2, y: boardY + ATFS * 0.95 } : null,
      rowTitle: rowTitleLines.length ? { lines: rowTitleLines, centre: widest(rowTitleLines, ATFS) <= AXW - 8 * k, x: M, y: boardY + colTitleH } : null,
    };
    const gridBottom = gy0 + P.gridH;
    // the explained list comes straight after the grid, and the footnote and credit close the picture
    let after = gridBottom;
    if (explainBlock) { explainBlock.y = gridBottom + M * 0.75; after = explainBlock.y + explainBlock.h - 20 * k; }
    const footY = after + (footH ? 22 * k + FFS : 0);
    const H = Math.ceil(after + footH + M * 0.75);

    // the explained list: every cell with its items and their reasons, in two columns under the chart
    function explainList() {
      const EFS = 14 * k, colGap = 36 * k;
      const colW = (W - 2 * M - colGap) / 2;
      const entries = [];
      cells.forEach((cell) => {
        if (!cell.items.length) return;
        entries.push({ head: true, pos: cell.pos, lines: wrapText(upper(cell.title), EFS * 1.08, colW - 24 * k, true), h: EFS * 1.08 * 1.3 + 12 * k });
        for (const it of cell.items) {
          const label = plainLabel(it.label);
          const maxW = colW - 30 * k;
          const bare = it.source.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '');
          let src = it.sourceTitle || bare;
          const wrapSrc = (x) => (lang === 'zh' ? `（${x}）` : `· ${x}`);
          if (src === bare && textWidth(wrapSrc(src), EFS) > maxW) src = src.replace(/[?#].*$/, '');
          if (src && textWidth(wrapSrc(src), EFS) > maxW) src = ellipsize(src, EFS, maxW - textWidth(wrapSrc(''), EFS));
          const tail = src ? wrapSrc(src) : '';
          const main = it.note ? `${label}${labelSep(label, lang)}${it.note}` : label;
          const room = maxW - (textWidth(label, EFS, true) - textWidth(label, EFS));
          const flow = lang === 'zh' && !!tail;
          const full = flow ? main + tail : main;
          const lines = flow ? wrapUnits([...breakUnits(main), tail], EFS, room) : wrapText(main, EFS, room);
          let at = 0;
          const segs = lines.map((l) => {
            const i0 = Math.max(at, full.indexOf(l, at));
            at = i0 + l.length;
            const c1 = clamp(label.length, i0, at), c2 = clamp(main.length, i0, at);
            const out = [];
            if (c1 > i0) out.push(['b', l.slice(0, c1 - i0)]);
            if (c2 > c1) out.push(['', l.slice(c1 - i0, c2 - i0)]);
            if (at > c2) out.push(['m', l.slice(c2 - i0)]);
            return out;
          });
          if (tail && !flow) {
            const lastSeg = segs[segs.length - 1];
            const lastW = lastSeg.reduce((w, [st, x]) => w + textWidth(x, EFS, st === 'b'), 0);
            if (lastW + textWidth(` ${tail}`, EFS) <= maxW) lastSeg.push(['m', ` ${tail}`]);
            else segs.push([['m', tail]]);
          }
          entries.push({ n: it.n, it, segs, h: segs.length * EFS * 1.4 + 6 * k });
        }
      });
      const total = entries.reduce((s, e) => s + e.h, 0);
      let acc = 0, cutAt = entries.length;
      for (let i = 0; i < entries.length; i++) { if (acc + entries[i].h / 2 > total / 2 && !entries[i - 1]?.head) { cutAt = i; break; } acc += entries[i].h; }
      if (entries[cutAt - 1]?.head) cutAt -= 1;
      const cols = [entries.slice(0, cutAt), entries.slice(cutAt)];
      const colH = cols.map((c) => c.reduce((s, e) => s + e.h, 0));
      const headH = 64 * k;
      return { y: 0, h: headH + Math.max(...colH) + 40 * k, cols, colW, colGap, EFS, headH };
    }

    return {
      doc, theme, lang, ui, font, titleFont, W, H, k, M, GAP, CP, HB: P.HB, HFS: P.HFS, cellW, cellH: P.cellH, NFS: P.NFS, RFS: P.RFS, scale: P.s,
      header, boardY, gx0, gy0, axes, placed, colors, footLines, footY, FFS, credit, explain, showReasons, showSources, explainBlock, diagnostics: diags,
    };
  }

  /* ======================================================================== */
  /* SVG                                                                      */
  /* ======================================================================== */

  function renderSVG(scene, src = '') {
    const { theme: T, W, H, k, M, header } = scene;
    const o = [];
    o.push(`<svg xmlns="http://www.w3.org/2000/svg" class="alignment" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" font-family='${scene.font}' data-caret="${T.caret}"${scene.lang === 'zh' ? ' xml:lang="zh-CN"' : ''}>`);
    o.push(`<metadata id="alignment-source" data-generator="alignment-chart-anything ${VERSION}"><![CDATA[${String(src).replace(/]]>/g, ']]]]><![CDATA[>')}]]></metadata>`);
    o.push(`<rect x="0" y="0" width="${W}" height="${H}" fill="${T.page}"/>`);

    const tf = scene.titleFont;
    const pull = (l, fs) => (scene.lang === 'zh' && /^[（《「『【〔“‘]/.test(l) ? fs * 0.5 : 0);
    header.titleLines.forEach((l, i) => o.push(`<text x="${r1(M - pull(l, header.TFS))}" y="${r1(header.titleY + i * header.TFS * 1.12)}" font-family='${tf}' font-size="${r1(header.TFS)}" font-weight="800" fill="${T.ink}" letter-spacing="${r1(-0.4 * k)}">${esc(l)}</text>`));
    header.subLines.forEach((l, i) => o.push(`<text x="${r1(M - pull(l, header.SFS))}" y="${r1(header.subY + i * header.SFS * 1.4)}" font-size="${r1(header.SFS)}" fill="${T.muted}">${esc(l)}</text>`));

    // axis labels
    const A = scene.axes;
    for (const a of A.cols) a.lines.forEach((l, j) => o.push(`<text x="${r1(a.x)}" y="${r1(a.y + A.AFS * 0.95 + j * A.AFS * 1.2)}" font-size="${r1(A.AFS)}" font-weight="800" text-anchor="middle" fill="${T.ink}">${esc(l)}</text>`));
    if (A.colTitle) o.push(`<text x="${r1(A.colTitle.x)}" y="${r1(A.colTitle.y)}" font-size="${r1(A.ATFS)}" font-weight="700" text-anchor="middle" fill="${T.muted}">${esc(A.colTitle.text)}</text>`);
    if (A.rowTitle) {
      const t = A.rowTitle;
      t.lines.forEach((l, j) => o.push(`<text x="${r1(t.centre ? t.x + A.AXW / 2 - 8 * k : t.x)}" y="${r1(t.y + A.ATFS * 0.95 + j * A.ATFS * 1.2)}" font-size="${r1(A.ATFS)}" font-weight="700"${t.centre ? ' text-anchor="middle"' : ''} fill="${T.muted}">${esc(l)}</text>`));
    }
    for (const a of A.rows) {
      if (a.upright) {
        const cx = a.x + A.AXW / 2 - 8 * k;
        a.upright.forEach((c, j) => o.push(`<text x="${r1(cx)}" y="${r1(a.y + (j - (a.upright.length - 1) / 2) * A.AFS * 1.15 + A.AFS * 0.35)}" font-size="${r1(A.AFS)}" font-weight="800" text-anchor="middle" fill="${T.ink}">${esc(c)}</text>`));
        continue;
      }
      const n = a.lines.length;
      a.lines.forEach((l, j) => {
        const cx = a.x + A.AXW / 2 - 8 * k + (j - (n - 1) / 2) * A.AFS * 1.2 + A.AFS * 0.35;
        o.push(`<text transform="translate(${r1(cx)} ${r1(a.y)}) rotate(-90)" font-size="${r1(A.AFS)}" font-weight="800" text-anchor="middle" fill="${T.ink}">${esc(l)}</text>`);
      });
    }

    // cells
    const R = 12 * k;
    for (const p of scene.placed) {
      const { x, y, w, h, band, body, cell } = p;
      const filled = cell.items.length > 0;
      const tip = cell.items.map((it) => (it.note ? `${plainLabel(it.label)}${scene.lang === 'zh' ? labelSep(it.label, 'zh') : ': '}${it.note}` : plainLabel(it.label))).join('\n');
      o.push(`<g class="cell${filled ? ' filled' : ''}" data-p="${p.pos}" data-x="${r1(x)}" data-y="${r1(y)}" data-w="${r1(w)}" data-h="${r1(h)}">${tip ? `<title>${esc(tip)}</title>` : ''}`);
      o.push(`<rect class="bg" x="${r1(x)}" y="${r1(y)}" width="${r1(w)}" height="${r1(h)}" rx="${r1(R)}" fill="${T.cell}" stroke="${T.edge}" stroke-width="${r1(1.2 * k)}"/>`);
      // the band: rounded at the top, square at the bottom
      const hb = scene.HB;
      o.push(`<path class="band" d="M${r1(x)} ${r1(y + hb)}V${r1(y + R)}Q${r1(x)} ${r1(y)} ${r1(x + R)} ${r1(y)}H${r1(x + w - R)}Q${r1(x + w)} ${r1(y)} ${r1(x + w)} ${r1(y + R)}V${r1(y + hb)}Z" fill="${band.color}"/>`);
      const n = band.lines.length;
      band.lines.forEach((l, j) => o.push(`<text x="${r1(x + w / 2)}" y="${r1(y + hb / 2 + (j - (n - 1) / 2) * scene.HFS * 1.18 + scene.HFS * 0.35)}" font-size="${r1(scene.HFS)}" font-weight="800" text-anchor="middle" fill="${band.ink}" letter-spacing="${r1((scene.lang === 'zh' ? 2 : 1.2) * k)}">${esc(l)}</text>`));
      // the body: the items, centred
      o.push(`<g class="body" data-p="${p.pos}">`);
      const top = y + hb, bh = h - hb;
      if (!filled) o.push(`<text x="${r1(x + w / 2)}" y="${r1(top + bh / 2 + 14 * k)}" font-size="${r1(40 * k)}" font-weight="300" text-anchor="middle" fill="${T.muted}" fill-opacity=".5">?</text>`);
      else {
        let yy = top + p.oy + (scene.explain ? 7 * k : 0);
        const cx = x + w / 2;
        body.entries.forEach((e, ei) => {
          if (ei > 0) {
            o.push(`<line x1="${r1(cx - 22 * k)}" y1="${r1(yy - body.between / 2)}" x2="${r1(cx + 22 * k)}" y2="${r1(yy - body.between / 2)}" stroke="${T.muted}" stroke-opacity=".4" stroke-width="${r1(1.5 * k)}"/>`);
          }
          if (e.icon) {
            o.push(`<text x="${r1(cx)}" y="${r1(yy + e.iconSize * 0.86)}" font-size="${r1(e.iconSize)}" text-anchor="middle">${esc(e.icon)}</text>`);
            yy += e.iconH + (e.text ? 4 * k : 0);
          }
          e.lines.forEach((l, j) => o.push(`<text x="${r1(cx)}" y="${r1(yy + j * e.fs * 1.14 + e.fs * 0.86)}" font-size="${r1(e.fs)}" font-weight="800" text-anchor="middle" fill="${T.ink}">${esc(l)}</text>`));
          yy += e.lines.length * e.fs * 1.14;
          if (e.reason.length) {
            yy += 8 * k * scene.scale;
            e.reason.forEach((l, j) => o.push(`<text x="${r1(cx)}" y="${r1(yy + j * e.rfs * 1.42 + e.rfs * 0.95)}" font-size="${r1(e.rfs)}" text-anchor="middle" fill="${T.soft}">${esc(l)}</text>`));
            yy += e.reason.length * e.rfs * 1.42;
          }
          if (e.src.length) {
            yy += 6 * k * scene.scale;
            e.src.forEach((l, j) => o.push(`<text x="${r1(cx)}" y="${r1(yy + j * e.sfs * 1.35 + e.sfs * 0.95)}" font-size="${r1(e.sfs)}" text-anchor="middle" fill="${T.muted}">${esc(l)}</text>`));
            yy += e.src.length * e.sfs * 1.35;
          }
          yy += body.between;
        });
        if (scene.explain) {
          const nums = cell.items.map((it) => it.n);
          const label = nums.length > 1 ? `${nums[0]}–${nums[nums.length - 1]}` : String(nums[0]);
          o.push(`<text x="${r1(x + 12 * k)}" y="${r1(top + 22 * k)}" font-size="${r1(13 * k)}" font-weight="700" fill="${T.muted}">${label}</text>`);
        }
      }
      o.push('</g></g>');
    }

    // footer
    const FFS = scene.FFS;
    scene.footLines.forEach((l, i) => o.push(`<text x="${r1(M)}" y="${r1(scene.footY + i * FFS * 1.45)}" font-size="${r1(FFS)}" fill="${T.muted}">${esc(l)}</text>`));
    if (scene.credit) o.push(`<text x="${r1(W - M)}" y="${r1(scene.footY)}" font-size="${r1(FFS)}" fill="${T.muted}" text-anchor="end">${esc(scene.ui.credit)}</text>`);

    // explained list
    const E = scene.explainBlock;
    if (E) {
      o.push(`<line x1="${r1(M)}" y1="${r1(E.y + 1)}" x2="${r1(W - M)}" y2="${r1(E.y + 1)}" stroke="${T.muted}" stroke-opacity=".35"/>`);
      o.push(`<text x="${r1(M)}" y="${r1(E.y + 42 * k)}" font-size="${r1(22 * k)}" font-weight="800" fill="${T.ink}">${esc(scene.ui.explained)}</text>`);
      E.cols.forEach((col, ci) => {
        let yy = E.y + E.headH + 14 * k;
        const xc = M + ci * (E.colW + E.colGap);
        for (const e of col) {
          if (e.head) {
            yy += 8 * k;
            o.push(`<rect x="${r1(xc)}" y="${r1(yy - E.EFS * 0.95)}" width="${r1(16 * k)}" height="${r1(16 * k)}" rx="${r1(3 * k)}" fill="${scene.colors[e.pos]}"/>`);
            e.lines.forEach((l, j) => o.push(`<text x="${r1(xc + 24 * k)}" y="${r1(yy + j * E.EFS * 1.3)}" font-size="${r1(E.EFS * 1.08)}" font-weight="800" fill="${T.ink}">${esc(l)}</text>`));
            yy += e.h - 8 * k;
            continue;
          }
          o.push(`<text x="${r1(xc)}" y="${r1(yy)}" font-size="${r1(E.EFS * 0.86)}" font-weight="700" fill="${T.muted}">${e.n}</text>`);
          e.segs.forEach((line, j) => {
            const body = line.map(([st, x]) => (st === 'b' ? `<tspan font-weight="700">${esc(x)}</tspan>` : st === 'm' ? `<tspan fill="${T.muted}">${esc(x)}</tspan>` : esc(x))).join('');
            const pl = scene.lang === 'zh' && '（《「『【〔“‘'.includes(line[0]?.[1]?.[0]) ? E.EFS * 0.5 : 0;
            o.push(`<text x="${r1(xc + 30 * k - pl)}" y="${r1(yy + j * E.EFS * 1.4)}" font-size="${r1(E.EFS)}" fill="${T.ink}" xml:space="preserve">${body}</text>`);
          });
          yy += e.h;
        }
      });
    }
    o.push('</svg>');
    return o.join('\n');
  }

  /* ======================================================================== */
  /* Dragging cells (in a browser)                                            */
  /* ======================================================================== */

  // Lets the contents of a cell be dragged onto another cell, which swaps the two. A press that does not move is a
  // click. onDrop(from, to) gets the two positions; onClick(position) gets clicks.
  function attachDrag(svg, { onDrop, onClick }) {
    const num = (el, key) => Number(el.getAttribute(`data-${key}`));
    const toSvg = (e) => { const m = svg.getScreenCTM(); return m ? new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse()) : { x: 0, y: 0 }; };
    const cellAt = (p) => [...svg.querySelectorAll('.cell')].find((g) => p.x >= num(g, 'x') && p.x <= num(g, 'x') + num(g, 'w') && p.y >= num(g, 'y') && p.y <= num(g, 'y') + num(g, 'h'));
    let st = null;
    const end = () => {
      if (!st) return;
      st.ghost?.remove();
      st.body.style.opacity = '';
      st.over?.classList.remove('over');
      svg.style.cursor = '';
      st = null;
    };
    svg.addEventListener('pointerdown', (e) => {
      const g = e.target.closest('.cell');
      if (!g || e.button > 0) return;
      st = { g, p: num(g, 'p'), sx: e.clientX, sy: e.clientY, p0: toSvg(e), body: g.querySelector('.body'), moving: false, filled: g.classList.contains('filled') };
    });
    svg.addEventListener('pointermove', (e) => {
      if (!st) return;
      if (!st.moving) {
        if (!st.filled || Math.hypot(e.clientX - st.sx, e.clientY - st.sy) < 6) return;
        st.moving = true;
        try { svg.setPointerCapture(e.pointerId); } catch { /* not every browser captures on svg */ }
        st.ghost = st.body.cloneNode(true);
        st.ghost.removeAttribute('class');
        st.ghost.style.pointerEvents = 'none';
        st.ghost.style.opacity = '0.9';
        st.ghost.style.filter = 'drop-shadow(0 6px 12px rgba(0,0,0,.3))';
        svg.append(st.ghost);
        st.body.style.opacity = '0.25';
        svg.style.cursor = 'grabbing';
      }
      e.preventDefault();
      const p = toSvg(e);
      st.ghost.setAttribute('transform', `translate(${p.x - st.p0.x} ${p.y - st.p0.y})`);
      const over = cellAt(p);
      if (over !== st.over) { st.over?.classList.remove('over'); st.over = over && over !== st.g ? over : null; st.over?.classList.add('over'); }
    });
    svg.addEventListener('pointerup', (e) => {
      if (!st) return;
      const { moving, p, over } = st;
      end();
      if (!moving) { onClick?.(p, e); return; }
      if (over) onDrop?.(p, num(over, 'p'));
    });
    svg.addEventListener('pointercancel', end);
    svg.addEventListener('lostpointercapture', () => { if (st?.moving) end(); });
    svg.querySelectorAll('.cell.filled').forEach((g) => { g.style.touchAction = 'none'; });
  }

  /* ======================================================================== */
  /* HTML                                                                     */
  /* ======================================================================== */

  function renderHTML(scene, rawSvg, src = '', opts = {}) {
    const { theme: T, doc, lang } = scene;
    const svg = rawSvg.replace(/<metadata([^>]*)><!\[CDATA\[([\s\S]*?)\]\]><\/metadata>/, (m, attrs, body) => `<metadata${attrs}>${esc(body.replace(/\]\]\]\]><!\[CDATA\[>/g, ']]>'))}</metadata>`);
    const zh = lang === 'zh';
    const ui = zh
      ? { lang: 'zh-CN', hint: '点格子看理由 · 把一格拖到另一格上，两格互换', close: '关闭', source: '来源：', paren: ['（', '）'], explained: '每一格的理由', made: '用 alignment-chart-anything 绘制 · 开源免费，AI 帮你做阵营九宫格',
        reset: '还原', link: '复制链接', copySrc: '复制 .align', copied: '已复制', summary: (n, all) => `${n} 格阵营图${all ? '，每一格都有理由' : ''}。` }
      : { lang: 'en', hint: 'Click a cell for the reason · drag one cell onto another to swap them', close: 'Close', source: 'Source: ', paren: [' (', ')'], explained: 'Why each one is where it is', made: 'Made with alignment-chart-anything, a free, open-source alignment chart maker',
        reset: 'Reset', link: 'Copy link', copySrc: 'Copy .align', copied: 'Copied', summary: (n, all) => `An alignment chart in ${n} cells${all ? ', each with its reason' : ''}.` };
    const sub = String(doc.subtitle || '').split('\n').map((l) => plainLabel(l).trim()).filter(Boolean).join(zh ? '；' : ' · ');
    const summary = ui.summary(doc.cells.length, doc.items.length > 0 && doc.items.every((it) => it.note));
    const description = sub ? `${sub}${/[.!?。！？]$/.test(sub) ? '' : zh ? '。' : '.'}${zh ? '' : ' '}${summary}` : summary;
    const isUrl = (u) => /^https?:\/\/\S+$/.test(u);
    const list = scene.explain ? '' : `<section class="list" aria-label="${ui.explained}"><h2>${ui.explained}</h2>${doc.cells.filter((c) => c.items.length).map((c) => `<h3><i style="background:${scene.colors[c.pos]}"></i>${esc(c.title)}</h3>${c.items.map((it) => {
      const src2 = !it.source ? '' : isUrl(it.source)
        ? `${zh ? '' : ' '}<a href="${esc(it.source)}" target="_blank" rel="noopener">${esc(it.sourceTitle || it.source.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, ''))}</a>`
        : `<span class="src">${ui.paren[0]}${esc(it.source)}${ui.paren[1]}</span>`;
      return `<p><b>${esc(plainLabel(it.label))}</b>${it.note ? `${labelSep(it.label, lang)}${esc(it.note)}` : ''}${src2}</p>`;
    }).join('')}`).join('')}</section>`;
    const data = JSON.stringify({
      src: String(src),
      opts: { theme: scene.theme.id, explain: scene.explain ? 'on' : 'off', reasons: scene.showReasons ? 'on' : 'off', sources: scene.showSources ? 'on' : 'off', aspect: opts.aspect, width: scene.W, credit: scene.credit },
    }).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
    const core = JSON.stringify(`(${factory.toString()})()`).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
    const dark = luminance(T.page) < 0.3;
    return `<!doctype html>
<html lang="${ui.lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(doc.title || 'Alignment chart')}</title>
<meta name="description" content="${esc(description)}">
<meta property="og:type" content="article">
<meta property="og:title" content="${esc(doc.title || 'Alignment chart')}">
<meta property="og:description" content="${esc(description)}">
<meta name="twitter:card" content="summary">
<meta name="generator" content="alignment-chart-anything ${VERSION}">
<style>
  html,body{margin:0;background:${T.page};color:${T.ink};font-family:${scene.font};}
  main{max-width:${scene.W}px;margin:0 auto;}
  main svg{display:block;width:100%;height:auto;user-select:none;-webkit-user-select:none;}
  .alignment .cell.filled{cursor:grab;}
  .alignment .cell:hover .bg,.alignment .cell.on .bg{stroke:${T.caret};stroke-width:${r1(2.5 * scene.k)}px;}
  .alignment .cell.over .bg{stroke:${T.caret};stroke-width:${r1(4 * scene.k)}px;stroke-dasharray:${r1(10 * scene.k)} ${r1(6 * scene.k)};}
  .panel{position:fixed;right:20px;bottom:20px;width:min(380px,calc(100vw - 40px));max-height:60vh;overflow:auto;background:#FFFFFF;color:#15171C;border-radius:14px;box-shadow:0 12px 40px rgba(0,0,0,.35);padding:18px 20px 12px;display:none;z-index:3;}
  .panel.open{display:block;}
  .panel .lv{display:flex;align-items:center;gap:8px;}
  .panel .lv i{display:inline-block;padding:4px 8px;border-radius:5px;font:800 12px/1.2 ${scene.font};font-style:normal;letter-spacing:.06em;}
  .panel .was{font:12px/1.4 ${scene.font};color:#7A7F8A;margin-top:6px;}
  .panel h2{font:800 21px/1.25 ${scene.font};margin:10px 0 6px;}
  .panel p{font:15px/1.55 ${scene.font};margin:0 0 6px;}
  .panel a{color:#1F6FB2;overflow-wrap:anywhere;font-size:13px;display:inline-block;margin-bottom:8px;}
  .panel .x{position:absolute;right:10px;top:8px;border:0;background:none;font-size:22px;line-height:1;color:#8A8F99;cursor:pointer;padding:6px;}
  .panel.top{top:16px;bottom:auto;}
  .panel.left{left:20px;right:auto;}
  .top{max-width:${scene.W}px;margin:0 auto;box-sizing:border-box;display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px;padding:10px 16px;}
  .top .hint{flex:1;min-width:200px;font-size:12px;color:${T.muted};}
  .top .moved{font-size:12px;font-weight:700;color:${T.ink};}
  .bar{display:flex;flex-wrap:wrap;gap:8px;}
  .bar button{font:600 12px/1 ${scene.font};padding:9px 12px;border-radius:8px;border:1px solid ${dark ? 'rgba(255,255,255,.3)' : 'rgba(0,0,0,.18)'};background:${dark ? 'rgba(255,255,255,.06)' : '#FFFFFF'};color:${T.ink};cursor:pointer;}
  .bar button.hot{background:${T.ink};color:${T.page};border-color:${T.ink};}
  [hidden]{display:none !important;}
  .list{max-width:${scene.W}px;margin:0 auto;padding:8px 40px 40px;box-sizing:border-box;columns:2 380px;column-gap:44px;}
  .list h2{column-span:all;font:800 22px/1.2 ${scene.font};margin:24px 0 6px;}
  .list h3{display:flex;align-items:center;gap:8px;font:800 14px/1.3 ${scene.font};margin:16px 0 8px;break-after:avoid;}
  .list h3 i{width:14px;height:14px;border-radius:3px;flex:none;}
  .list p{font:14px/1.5 ${scene.font};margin:0 0 9px;break-inside:avoid;}
  .list a,.list .src{color:${T.muted};}
  .list a{overflow-wrap:anywhere;}
  .made{max-width:${scene.W}px;margin:0 auto;padding:0 40px 40px;box-sizing:border-box;font-size:12px;color:${T.muted};}
  .made a{color:inherit;}
  .toast{position:fixed;left:50%;bottom:24px;transform:translateX(-50%);background:${T.ink};color:${T.page};padding:9px 14px;border-radius:9px;font-size:13px;opacity:0;transition:opacity .2s;pointer-events:none;z-index:4;}
  .toast.on{opacity:1;}
  @media (max-width:640px){.panel{bottom:12px;right:12px;width:calc(100vw - 24px);}.list{padding:4px 16px 32px;}.made{padding:0 16px 32px;}}
</style>
</head>
<body>
<header class="top"><span class="hint">${ui.hint}</span><span class="moved" id="moved" hidden></span><span class="bar"><button id="reset" hidden>${ui.reset}</button><button id="link" class="hot" hidden>${ui.link}</button><button id="copy-src" hidden>${ui.copySrc}</button><button id="dl-svg">SVG</button><button id="dl-png">PNG</button></span></header>
<main id="stage">${svg}</main>
${list}
${scene.credit ? `<footer class="made"><a href="https://github.com/zszdsze/alignment-chart-anything">${esc(ui.made)}</a></footer>` : ''}
<div class="panel" id="panel" role="dialog" aria-live="polite"><button class="x" id="close" aria-label="${ui.close}">×</button><div class="lv" id="lv"></div><div class="was" id="was" hidden></div><div id="items"></div></div>
<div class="toast" id="toast"></div>
<script>
(() => {
  const DATA = ${data};
  const UI = ${JSON.stringify({ copied: ui.copied, source: ui.source, paren: ui.paren }).replace(/</g, '\\u003c')};
  const moved = ${zh ? '(n) => `你换了 ${n} 格`' : '(n) => `You moved ${n} cell${n === 1 ? \'\' : \'s\'}`'};
  const was = ${zh ? '(t) => `原来在：${t}`' : '(t) => `Originally ${t}`'};
  const $ = (id) => document.getElementById(id);
  let core = null;
  try { core = new Function('return ' + ${core})(); } catch (e) { /* the picture still works without dragging */ }
  const stage = $('stage'), panel = $('panel');
  const orig = core ? core.parse(DATA.src) : null;
  const base = orig ? orig.cells.map((c) => c.pos) : null;
  let perm = base, cur = -1;
  const changed = () => perm && perm.some((v, i) => v !== base[i]);
  const colorOf = (p) => { const b = stage.querySelector('.cell[data-p="' + p + '"] .band'); return b ? b.getAttribute('fill') : '#ccc'; };
  let toastTimer;
  const toast = (m) => { const el = $('toast'); el.textContent = m; el.classList.add('on'); clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('on'), 1400); };
  const copy = async (text) => { try { await navigator.clipboard.writeText(text); toast(UI.copied); } catch (e) { prompt('', text); } };
  const place = (g) => {
    panel.classList.remove('top', 'left');
    if (!g) return;
    const r = g.getBoundingClientRect();
    const covers = () => { const p = panel.getBoundingClientRect(); return r.left < p.right && r.right > p.left && r.top < p.bottom && r.bottom > p.top; };
    for (const c of [[], ['top'], ['left'], ['top', 'left']]) { panel.classList.remove('top', 'left'); panel.classList.add(...c); if (!covers()) return; }
    panel.classList.remove('top', 'left');
  };
  const show = (p, step) => {
    if (!orig) return;
    const from = perm[p];
    const cell = orig.cells[from], here = orig.cells[p];
    const svg = stage.querySelector('svg');
    svg.querySelectorAll('.cell.on').forEach((g) => g.classList.remove('on'));
    const g = svg.querySelector('.cell[data-p="' + p + '"]');
    if (g) { g.classList.add('on'); if (step) g.scrollIntoView({ block: 'nearest' }); }
    cur = p;
    const chip = document.createElement('i'); chip.textContent = here.title; chip.style.background = colorOf(p); const ink = g && g.querySelector('.band + text'); chip.style.color = ink ? ink.getAttribute('fill') : '#FFFFFF';
    $('lv').replaceChildren(chip);
    $('was').hidden = from === p || !cell.items.length;
    $('was').textContent = was(cell.title);
    const box = $('items');
    box.replaceChildren();
    if (!cell.items.length) { const q = document.createElement('p'); q.textContent = '—'; box.append(q); }
    for (const it of cell.items) {
      const h = document.createElement('h2'); h.textContent = core.plainLabel(it.label);
      const n = document.createElement('p'); n.textContent = it.note || '';
      box.append(h, n);
      if (it.source) {
        if (/^https?:\\/\\//.test(it.source)) { const a = document.createElement('a'); a.href = it.source; a.target = '_blank'; a.rel = 'noopener'; a.textContent = UI.source + (it.sourceTitle || it.source); box.append(a); }
        else n.textContent += UI.paren[0] + UI.source + it.source + UI.paren[1];
      }
    }
    panel.classList.add('open');
    place(g);
  };
  const hide = () => { panel.classList.remove('open'); stage.querySelectorAll('.cell.on').forEach((g) => g.classList.remove('on')); cur = -1; };
  const bind = () => {
    const svg = stage.querySelector('svg');
    if (!core) { svg.addEventListener('click', (e) => { const g = e.target.closest('.cell'); if (g) show(Number(g.dataset.p)); }); return; }
    core.attachDrag(svg, {
      onClick: (p) => show(p),
      onDrop: (a, b) => { perm = core.swapPerm(perm, a, b); hide(); draw(); },
    });
  };
  const draw = () => {
    const res = core.compile(core.arrange(DATA.src, perm), DATA.opts);
    if (!res.ok) return;
    stage.innerHTML = res.svg;
    bind();
    const n = perm.filter((v, i) => v !== i && orig.cells[v].items.length).length;
    $('moved').hidden = $('reset').hidden = $('link').hidden = $('copy-src').hidden = !changed();
    $('moved').textContent = n ? moved(n) : '';
    const hash = changed() ? '#s=' + core.encodePerm(perm) : '';
    try { history.replaceState(null, '', location.pathname + location.search + hash); } catch (e) { /* file pages may refuse */ }
  };
  $('close').onclick = hide;
  $('reset').onclick = () => { perm = base; hide(); draw(); };
  $('link').onclick = () => copy(location.href);
  $('copy-src').onclick = () => copy(core.arrange(DATA.src, perm));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') hide();
    const n = base ? base.length : 0;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); show(Math.min(n - 1, cur + 1), true); }
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); show(Math.max(0, cur - 1), true); }
  });
  const name = (document.title || 'alignment chart').replace(/[\\\\/:*?"<>|]+/g, '').trim() || 'alignment chart';
  const save = (blob, ext) => { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name + '.' + ext; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); };
  const raw = () => { const svg = stage.querySelector('svg'); const c = svg.cloneNode(true); c.querySelectorAll('.on,.over').forEach((g) => g.classList.remove('on', 'over')); c.querySelectorAll('[style]').forEach((el) => el.removeAttribute('style')); return { text: new XMLSerializer().serializeToString(c), w: Number(svg.getAttribute('width')), h: Number(svg.getAttribute('height')) }; };
  $('dl-svg').onclick = () => save(new Blob([raw().text], { type: 'image/svg+xml' }), 'svg');
  $('dl-png').onclick = () => {
    const r = raw(), img = new Image();
    img.onload = () => { const c = document.createElement('canvas'); c.width = r.w * 2; c.height = r.h * 2; const x = c.getContext('2d'); x.scale(2, 2); x.drawImage(img, 0, 0); c.toBlob((b) => save(b, 'png')); };
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(r.text);
  };
  // a shared link carries its arrangement after #s=
  const m = /^#s=([0-9a-z]*)$/.exec(location.hash);
  if (core && m) { const q = core.decodePerm(m[1], orig); if (q) { perm = q; draw(); } else bind(); }
  else bind();
  document.documentElement.dataset.ready = '1';
})();
</script>
</body>
</html>
`;
  }

  /* ======================================================================== */
  /* One call                                                                 */
  /* ======================================================================== */

  const byLine = (list) => list.map((d, i) => [d, i]).sort(([a, i], [b, j]) => (a.line ?? Infinity) - (b.line ?? Infinity) || i - j).map(([d]) => d);

  function compile(src, opts = {}) {
    const doc = parse(src);
    const errors = doc.diagnostics.filter((d) => d.level === 'error');
    if (errors.length) return { ok: false, diagnostics: byLine(doc.diagnostics), svg: '', scene: null, stats: null };
    wideMarks = doc.lang === 'zh';
    let scene, svg;
    try {
      scene = layout(doc, opts);
      svg = renderSVG(scene, src);
    } finally { wideMarks = false; keepWords = []; }
    const diagnostics = byLine([...doc.diagnostics, ...scene.diagnostics]);
    const stats = {
      columns: doc.grid.columns.length, rows: doc.grid.rows.length, cells: doc.cells.length, items: doc.items.length,
      filled: doc.cells.filter((c) => c.items.length).length, size: { width: scene.W, height: scene.H }, scale: Math.round(scene.scale * 100) / 100,
    };
    return { ok: true, diagnostics, svg, scene, stats };
  }

  return {
    VERSION, THEMES, THEME_ALIAS, COLORS, AXES, resolveTheme, resolveColor, parseAspect, splitBars, splitIcon, splitList, textWidth, plainLabel, wrapLabel,
    cellOf, parse, docLang, layout, renderSVG, renderHTML, compile, arrange, swapPerm, encodePerm, decodePerm, attachDrag,
  };
}

const core = factory();
export const {
  VERSION, THEMES, THEME_ALIAS, COLORS, AXES, resolveTheme, resolveColor, parseAspect, splitBars, splitIcon, splitList, textWidth, plainLabel, wrapLabel,
  cellOf, parse, docLang, layout, renderSVG, renderHTML, compile, arrange, swapPerm, encodePerm, decodePerm, attachDrag,
} = core;
export default core;
