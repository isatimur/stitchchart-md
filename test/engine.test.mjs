// Engine tests: validation, the pattern model, page planning, rendering, images, direction, schema agreement.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { validate, LIMITS, KEY_LIMITS, REQUIRED, FIELDS, KEY_FIELDS } from '../skills/stitchchart-md/scripts/lib/validate.mjs';
import { renderChart, renderPreview, planFor } from '../skills/stitchchart-md/scripts/lib/render.mjs';
import { buildModel, parseGrid, normHex } from '../skills/stitchchart-md/scripts/lib/pattern.mjs';
import { planPattern, letters } from '../skills/stitchchart-md/scripts/lib/layout.mjs';
import { decodeImage, imageToDoc } from '../skills/stitchchart-md/scripts/lib/image.mjs';
import { SYMBOL_IDS, STITCH_IDS } from '../skills/stitchchart-md/scripts/lib/symbols.mjs';
import { textDir, langDir, esc } from '../skills/stitchchart-md/scripts/lib/text.mjs';
import { LABELS, LABEL_KEYS } from '../skills/stitchchart-md/scripts/lib/labels.mjs';
import { PAPERS, PAPER_IDS } from '../skills/stitchchart-md/scripts/lib/papers.mjs';
import { THEMES, THEME_IDS } from '../skills/stitchchart-md/scripts/themes/index.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const examples = fs.readdirSync(path.join(root, 'examples')).filter((f) => f.endsWith('.json'));
const load = (f) => JSON.parse(fs.readFileSync(path.join(root, 'examples', f), 'utf8'));
const base = {
  title: 'Tiny heart',
  grid: ['.R.R.', 'RRRRR', '.RRR.', '..R..'],
  key: { '.': { blank: true }, R: { name: 'Red', color: '#cc2233' } },
};

test('there are at least five examples, and every example is valid', () => {
  assert.ok(examples.length >= 5);
  for (const f of examples) assert.deepEqual(validate(load(f)).errors, [], f);
});

test('validate: required fields, unknown fields, limits, enums', () => {
  assert.deepEqual(validate(base), { errors: [], warnings: [] });
  assert.match(validate({ grid: base.grid, key: base.key }).errors.join(), /"title" is required/);
  assert.match(validate({ title: 'x', key: base.key }).errors.join(), /"grid" is required/);
  assert.match(validate({ title: 'x', grid: base.grid }).errors.join(), /"key" is required/);
  assert.match(validate({ ...base, colour: 'red' }).errors.join(), /unknown field "colour"/);
  assert.match(validate({ ...base, title: 'x'.repeat(121) }).errors.join(), /121 characters; the limit is 120/);
  assert.match(validate({ ...base, theme: 'neon' }).errors.join(), /"theme" is "neon"/);
  assert.match(validate({ ...base, paper: 'a3' }).errors.join(), /"paper" is "a3"/);
  assert.match(validate({ ...base, mode: 'weaving' }).errors.join(), /"mode" is "weaving"/);
  assert.match(validate({ ...base, working: 'sideways' }).errors.join(), /"working" is "sideways"/);
  assert.match(validate({ ...base, lang: 'english!' }).errors.join(), /"lang"/);
  assert.match(validate({ ...base, footer: 5 }).errors.join(), /"footer" must be text/);
  assert.match(validate({ ...base, overlap: 11 }).errors.join(), /"overlap"/);
  assert.match(validate({ ...base, cell: 1 }).errors.join(), /"cell"/);
  assert.match(validate([]).errors.join(), /one JSON object/);
  assert.match(validate(null).errors.join(), /one JSON object/);
});

test('validate: every grid character must be in the key, and the error says where', () => {
  const bad = { ...base, grid: ['.R.R.', 'RRxRR', '.RRz.', '..R..'] };
  const { errors } = validate(bad);
  assert.equal(errors.length, 2);
  assert.match(errors[0], /grid row 2, column 3: "x" is not in the key \(1 cell\)/);
  assert.match(errors[1], /grid row 3, column 4: "z" is not in the key/);
  assert.match(errors[0], /Add it to "key" or fix the grid/);
  const many = validate({ ...base, grid: ['xx', 'xx'] });
  assert.match(many.errors[0], /"x" is not in the key \(4 cells\)/);
});

test('validate: grid shape', () => {
  assert.match(validate({ ...base, grid: ['..R', '..'] }).errors.join(), /same length: row 1 has 3, but row 2 has 2/);
  assert.match(validate({ ...base, grid: '' }).errors.join(), /"grid" is empty/);
  assert.match(validate({ ...base, grid: 5 }).errors.join(), /"grid" must be text/);
  assert.match(validate({ ...base, grid: [1, 2] }).errors.join(), /"grid" must be text/);
  const huge = { ...base, grid: Array(301).fill('R') };
  assert.match(validate(huge).errors.join(), /limit is 300 by 300/);
  assert.deepEqual(validate({ ...base, grid: '.R.R.\nRRRRR\n.RRR.\n..R..\n\n' }).errors, [], 'a string grid works; blank lines at the end are ignored');
});

test('validate: key entries', () => {
  const k = (e) => validate({ ...base, key: { ...base.key, R: e } }).errors.join('|');
  assert.match(k({ color: '#cc2233' }), /"name" is required/);
  assert.match(k({ name: 'Red' }), /"color" must be a hex colour/);
  assert.match(k({ name: 'Red', color: 'red' }), /"color" must be a hex colour/);
  assert.match(k({ name: 'Red', color: '#c23', extra: 1 }), /unknown field "extra"/);
  assert.match(k({ name: 'x'.repeat(41), color: '#c23' }), /"name" has 41 characters; the limit is 40/);
  assert.match(k({ name: 'Red', color: '#c23', symbol: 'blob' }), /"symbol" must be a shape name/);
  assert.match(k({ name: 'Red', color: '#c23', stitch: 'purl' }), /only works with "mode": "knitting"/);
  assert.equal(k({ name: 'Red', color: '#c23', symbol: 'star', code: 'A1' }), '');
  assert.match(validate({ ...base, key: { RR: { name: 'x', color: '#fff' } } }).errors.join(), /exactly one character/);
  assert.match(validate({ ...base, key: {} }).errors.join(), /"key" is empty/);
  assert.match(validate({ ...base, key: [] }).errors.join(), /"key" must be an object/);
  const knit = { ...base, mode: 'knitting' };
  assert.match(validate({ ...knit, key: { ...base.key, R: { name: 'Red', color: '#c23', stitch: 'weave' } } }).errors.join(), /"stitch" is "weave"/);
});

test('validate: two entries a stitcher could not tell apart', () => {
  const doc = {
    title: 'Look-alikes',
    grid: ['AB'],
    key: { A: { name: 'One', color: '#112233', symbol: 'star' }, B: { name: 'Two', color: '#445566', symbol: 'star' } },
  };
  assert.match(validate(doc).errors.join(), /look the same/);
  const knit = { ...doc, mode: 'knitting' };
  assert.deepEqual(validate(knit).errors, [], 'in knitting the colour tells them apart');
  const same = { ...knit, key: { A: { name: 'One', color: '#112233', symbol: 'star' }, B: { name: 'Two', color: '#112233', symbol: 'star' } } };
  assert.match(validate(same).errors.join(), /look the same/);
});

test('validate: warnings for unused keys and long charts', () => {
  const w = validate({ ...base, key: { ...base.key, Z: { name: 'Unused', color: '#000' } } }).warnings;
  assert.match(w.join(), /key "Z" is never used/);
});

test('limits count characters, not UTF-16 units', () => {
  assert.deepEqual(validate({ ...base, kicker: '🌱'.repeat(60) }).errors, []);
  assert.equal(validate({ ...base, kicker: '🌱'.repeat(61) }).errors.length, 1);
  const emoji = { title: 'x', grid: ['🌱🌸'], key: { '🌱': { name: 'Leaf', color: '#0a0' }, '🌸': { name: 'Bloom', color: '#f9a' } } };
  assert.deepEqual(validate(emoji).errors, [], 'grid characters are code points');
  assert.equal(buildModel(emoji).cols, 2);
});

test('the skill copy of the schema matches schema/, and both match the engine', () => {
  const a = fs.readFileSync(path.join(root, 'schema/stitchchart-md.schema.json'), 'utf8');
  const b = fs.readFileSync(path.join(root, 'skills/stitchchart-md/schema.json'), 'utf8');
  assert.equal(b, a, 'copy schema/stitchchart-md.schema.json to skills/stitchchart-md/schema.json');
  const schema = JSON.parse(a);
  assert.deepEqual(schema.properties.theme.enum, THEME_IDS);
  assert.deepEqual(schema.properties.paper.enum, PAPER_IDS);
  assert.deepEqual(schema.properties.mode.enum, ['cross-stitch', 'knitting']);
  assert.deepEqual(schema.properties.working.enum, ['flat', 'round']);
  assert.deepEqual(schema.required, REQUIRED);
  assert.deepEqual(Object.keys(schema.properties), FIELDS);
  for (const [k, max] of Object.entries(LIMITS)) assert.equal(schema.properties[k].maxLength, max, k);
  const entry = schema.properties.key.additionalProperties;
  assert.deepEqual(Object.keys(entry.properties), KEY_FIELDS);
  assert.equal(entry.properties.name.maxLength, KEY_LIMITS.name);
  assert.equal(entry.properties.code.maxLength, KEY_LIMITS.code);
  assert.equal(schema.properties.key.maxProperties, KEY_LIMITS.entries);
  assert.deepEqual(entry.properties.stitch.enum, STITCH_IDS);
  for (const id of SYMBOL_IDS) assert.match(entry.properties.symbol.description, new RegExp(`\\b${id}\\b`), `schema names the ${id} symbol`);
});

test('the grid parser reads strings and arrays, by code point', () => {
  assert.deepEqual(parseGrid('ab\ncd\n'), [['a', 'b'], ['c', 'd']]);
  assert.deepEqual(parseGrid(['ab', 'cd']), [['a', 'b'], ['c', 'd']]);
  assert.deepEqual(parseGrid('\n\nab\r\ncd\n\n'), [['a', 'b'], ['c', 'd']]);
  assert.equal(normHex('#ABC'), '#aabbcc');
  assert.equal(normHex('#12345'), null);
});

test('the model counts stitches and hands out unique symbols', () => {
  const m = buildModel(base);
  assert.equal(m.cols, 5);
  assert.equal(m.rows, 4);
  assert.equal(m.total, 11);
  assert.equal(m.used.length, 1);
  assert.equal(m.used[0].count, 11);
  assert.equal(m.used[0].code, 'C01', 'a generic code when the key gives none');
  const ex = buildModel(load('pixel-rocket.json'));
  const shapes = ex.used.map((e) => e.shape || e.glyph);
  assert.equal(new Set(shapes).size, shapes.length, 'every colour has its own symbol');
  const picked = buildModel({ ...base, key: { ...base.key, R: { name: 'Red', color: '#cc2233', symbol: 'star' } } });
  assert.equal(picked.used[0].shape, 'star');
  const letter = buildModel({ ...base, key: { ...base.key, R: { name: 'Red', color: '#cc2233', symbol: 'Q' } } });
  assert.equal(letter.used[0].glyph, 'Q');
  assert.equal(ex.used.find((e) => e.id === 'N').shape, 'dot', 'the ground colour gets the quiet dot');
});

test('knitting: stitch types set symbols, and rows count from the bottom', () => {
  const doc = load('purl-heart.json');
  const m = buildModel(doc);
  assert.equal(m.byId.get('P').shape, 'dot');
  assert.equal(m.byId.get('O').shape, 'ring');
  assert.equal(m.byId.get('/').shape, 'slash');
  assert.equal(m.byId.get('K').symbol, null, 'a knit stitch is an empty cell');
  const html = renderChart(doc, { theme: 'nordic', webfonts: false });
  const right = [...html.matchAll(/class="num row-right[^"]*"[^>]*>(\d+)</g)].map((x) => Number(x[1]));
  const left = [...html.matchAll(/class="num row-left[^"]*"[^>]*>(\d+)</g)].map((x) => Number(x[1]));
  assert.deepEqual(right, [1, 3, 5, 7, 9, 11, 13, 15, 17].reverse(), 'odd rows: number on the right, from the top down');
  assert.deepEqual(left, [2, 4, 6, 8, 10, 12, 14, 16].reverse(), 'even rows: number on the left');
  const round = renderChart(load('fair-isle-band.json'), { webfonts: false });
  assert.equal((round.match(/row-left/g) || []).length, 0, 'in the round every number sits on the right');
});

test('cross-stitch: row numbers every 10, bold lines every 10, centre arrows', () => {
  const html = renderChart(load('strawberry-sampler.json'), { webfonts: false });
  assert.match(html, /class="num num-10" x="[^"]+" y="[^"]+" text-anchor="middle">10</);
  assert.match(html, /class="num num-10"[^>]*text-anchor="end">30</);
  assert.match(html, /class="centre"/);
  const bold = html.match(/class="grid-major" d="([^"]+)"/)[1];
  assert.equal((bold.match(/V/g) || []).length, 3, 'columns 10, 20 and 30');
  assert.equal((bold.match(/H/g) || []).length, 3, 'rows 10, 20 and 30');
});

test('layout: letters, one page when it fits, several pages with overlap when it does not', () => {
  assert.deepEqual([0, 1, 25, 26, 27].map(letters), ['A', 'B', 'Z', 'AA', 'AB']);
  const small = planFor(base);
  assert.equal(small.layout, 'single');
  assert.equal(small.pages.length, 1);
  assert.ok(small.cell >= 6, 'a tiny chart gets big cells');
  const quilt = load('quilt-stars.json');
  const plan = planFor(quilt, 'a4');
  assert.equal(plan.layout, 'multi');
  assert.equal(plan.pages[0].kind, 'cover');
  const parts = plan.pages.filter((p) => p.kind === 'chart');
  assert.equal(parts.length, plan.xs.length * plan.ys.length);
  assert.equal(parts[0].label, 'A1');
  // The windows cover every column and row, and neighbours repeat exactly `overlap` cells.
  for (const [wins, total] of [[plan.xs, 60], [plan.ys, 70]]) {
    assert.equal(wins[0].start, 0);
    const last = wins[wins.length - 1];
    assert.equal(last.start + last.size, total);
    for (let i = 1; i < wins.length; i++) assert.equal(wins[i - 1].start + wins[i - 1].size - wins[i].start, plan.overlap);
  }
  assert.equal(planFor({ ...quilt, overlap: 0 }, 'a4').overlap, 0);
  assert.equal(planFor({ ...quilt, overlap: 5 }, 'a4').overlap, 5);
  const fixed = planFor({ ...base, cell: 4 });
  assert.equal(fixed.cell, 4, 'an explicit cell size is kept');
  assert.equal(planFor(load('fair-isle-band.json')).layout, 'single');
});

test('layout: a very large key moves to its own page', () => {
  const grid = Array.from({ length: 80 }, (_, r) => Array.from({ length: 80 }, (_, c) => String.fromCharCode(65 + ((r + c) % 26))).join(''));
  const key = Object.fromEntries([...Array(26)].map((_, i) => [String.fromCharCode(65 + i), { name: `Colour number ${i + 1} of the set`, color: `#${(i * 8 + 30).toString(16).padStart(2, '0')}80c0` }]));
  const doc = { title: 'Big key', grid, key };
  assert.deepEqual(validate(doc).errors, []);
  const plan = planPattern(buildModel(doc), doc, 'letter');
  assert.equal(plan.layout, 'multi');
  assert.ok(plan.pages.length > 4);
});

test('render: one sheet per planned page, the right page size, theme CSS, fit script', () => {
  for (const theme of THEME_IDS) {
    for (const paper of PAPER_IDS) {
      for (const f of ['strawberry-sampler.json', 'quilt-stars.json']) {
        const doc = load(f);
        const html = renderChart(doc, { theme, paper });
        const p = PAPERS[paper];
        assert.match(html, new RegExp(`@page\\{size:${p.w}mm ${p.h}mm;margin:0\\}`));
        assert.equal((html.match(/<section class="sheet /g) || []).length, planFor(doc, paper).pages.length, `${f} ${theme} ${paper}`);
        assert.match(html, new RegExp(`theme-${theme}`));
        assert.match(html, /data-fit="pending"/);
        assert.match(html, /<title>[^<]+<\/title>/);
      }
    }
  }
});

test('render: options override the document; unknown theme throws', () => {
  assert.match(renderChart({ ...base, theme: 'pixel' }), /theme-pixel/);
  assert.match(renderChart({ ...base, theme: 'pixel' }, { theme: 'nordic' }), /class="sheet theme-nordic/);
  assert.throws(() => renderChart(base, { theme: 'neon' }), /unknown theme/);
  assert.throws(() => renderChart(base, { paper: 'a3' }), /unknown paper/);
  assert.doesNotMatch(renderChart(base, { webfonts: false }), /fonts\.googleapis/);
  assert.match(renderChart(base), /fonts\.googleapis/);
});

test('the contrast theme draws symbols only: no colour fills', () => {
  const html = renderChart(load('strawberry-sampler.json'), { theme: 'contrast', webfonts: false });
  assert.doesNotMatch(html, /<g class="fills">/);
  assert.doesNotMatch(html, /fill="#cf2b3f"/);
  const colour = renderChart(load('strawberry-sampler.json'), { theme: 'sampler', webfonts: false });
  assert.match(colour, /<g class="fills">/);
});

test('large charts: the cover has a map, chart pages shade the repeated rows', () => {
  const html = renderChart(load('quilt-stars.json'), { webfonts: false });
  assert.match(html, /class="overview"/);
  assert.match(html, /class="ov-label"[^>]*>B2</);
  assert.match(html, /class="overlap"/);
  assert.match(html, /class="locator"/);
  assert.match(html, /Part B2 of B2/);
  assert.match(html, /Colours on this part/);
});

test('preview: the first sheet in every theme, with labels', () => {
  const html = renderPreview(load('quilt-stars.json'));
  assert.equal((html.match(/<figure class="preview">/g) || []).length, THEME_IDS.length);
  for (const id of THEME_IDS) assert.match(html, new RegExp(`${id} <span>· ${esc(THEMES[id].label)}`));
  assert.equal((renderPreview(base, { themes: ['pixel'] }).match(/<figure/g) || []).length, 1);
  assert.equal((renderPreview(load('quilt-stars.json')).match(/<section class="sheet /g) || []).length, THEME_IDS.length, 'one sheet each');
});

// A small PNG encoder for the tests: 8-bit RGBA or palette, filter 0.
function crc32(buf) {
  let c;
  let crc = 0xffffffff;
  for (let n = 0; n < buf.length; n++) {
    c = (crc ^ buf[n]) & 0xff;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    crc = (crc >>> 8) ^ c;
  }
  return (crc ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, 'latin1'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}
function png({ width, height, ctype, rows, plte, filter = 0 }) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = ctype;
  const raw = Buffer.concat(rows.map((r) => Buffer.concat([Buffer.from([filter]), Buffer.from(r)])));
  const parts = [Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk('IHDR', ihdr)];
  if (plte) parts.push(chunk('PLTE', Buffer.from(plte)));
  parts.push(chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0)));
  return Buffer.concat(parts);
}

test('images: PPM (text and binary) and PNG decode to pixels', () => {
  const p3 = decodeImage(Buffer.from('P3\n# a comment\n2 1\n255\n255 0 0  0 0 255\n'));
  assert.deepEqual([p3.width, p3.height, ...p3.data], [2, 1, 255, 0, 0, 255, 0, 0, 255, 255]);
  const p6 = decodeImage(Buffer.concat([Buffer.from('P6\n2 1\n255\n'), Buffer.from([0, 255, 0, 10, 20, 30])]));
  assert.deepEqual([...p6.data], [0, 255, 0, 255, 10, 20, 30, 255]);
  const rgba = decodeImage(png({ width: 2, height: 1, ctype: 6, rows: [[1, 2, 3, 255, 4, 5, 6, 0]] }));
  assert.deepEqual([...rgba.data], [1, 2, 3, 255, 4, 5, 6, 0]);
  const pal = decodeImage(png({ width: 3, height: 1, ctype: 3, plte: [255, 0, 0, 0, 255, 0], rows: [[0, 1, 0]] }));
  assert.deepEqual([...pal.data.slice(0, 4), ...pal.data.slice(4, 8)], [255, 0, 0, 255, 0, 255, 0, 255]);
  const sub = decodeImage(png({ width: 3, height: 1, ctype: 0, rows: [[10, 5, 5]], filter: 1 }));
  assert.deepEqual([sub.data[0], sub.data[4], sub.data[8]], [10, 15, 20], 'the sub filter is undone');
  assert.throws(() => decodeImage(Buffer.from('GIF89a')), /not a PNG or PPM/);
  assert.throws(() => decodeImage(Buffer.from('P6\n2 1\n255\n\0')), /cut short/);
  assert.throws(() => decodeImage(Buffer.from('P3\n999 2\n255\n')), /too big/);
  const inter = png({ width: 1, height: 1, ctype: 0, rows: [[0]] });
  inter[28] = 1;
  assert.throws(() => decodeImage(inter), /interlaced|damaged/);
});

test('images: pixels become a valid pattern; colours merge; clear pixels become blank', () => {
  const img = decodeImage(png({ width: 4, height: 2, ctype: 6, rows: [[255, 0, 0, 255, 250, 5, 5, 255, 0, 0, 255, 255, 0, 0, 0, 0], [255, 0, 0, 255, 255, 0, 0, 255, 0, 0, 250, 255, 0, 0, 0, 0]] }));
  const doc = imageToDoc(img, { maxColors: 2, title: 'Tiny' });
  assert.equal(doc.grid.length, 2);
  assert.equal(doc.grid[0].length, 4);
  assert.deepEqual(validate(doc).errors, []);
  assert.equal(Object.values(doc.key).filter((e) => !e.blank).length, 2, 'the two reds merged');
  assert.ok(doc.key['.'].blank, 'a clear pixel is a blank cell');
  assert.equal(doc.grid[0][3], '.');
  const names = Object.values(doc.key).map((e) => e.name).filter(Boolean);
  assert.match(names.join(), /Red/);
  assert.match(names.join(), /Blue/);
});

test('engine labels follow lang, and labels overrides single words', () => {
  const big = { ...base, grid: ('R.'.repeat(60) + '\n').repeat(60).trim(), lang: 'fr' };
  const fr = renderChart(big);
  assert.match(fr, /<h2 class="key-title">Légende<\/h2>/);
  assert.match(fr, /Page 1 sur \d+/);
  assert.doesNotMatch(fr, /Page \d+ of \d+/);
  assert.match(renderChart({ ...base, lang: 'de' }), /<h2 class="key-title">Legende<\/h2>/);
  assert.match(renderChart({ ...base, lang: 'pt-BR' }), /<h2 class="key-title">Legenda<\/h2>/);
  assert.match(renderChart({ ...base, lang: 'ja' }), /<h2 class="key-title">凡例<\/h2>/);
  assert.match(renderChart({ ...base, lang: 'es' }), /<h2 class="key-title">Leyenda<\/h2>/);
  assert.match(renderChart({ ...base, lang: 'sv' }), /<h2 class="key-title">Key<\/h2>/, 'no table: English');
  const own = renderChart({ ...base, lang: 'fr', labels: { key: 'Fils' } });
  assert.match(own, /<h2 class="key-title">Fils<\/h2>/);
  assert.match(own, /points par couleur/);
  assert.match(renderChart({ ...base, labels: { key: '<b>x</b>' } }), /&lt;b&gt;x&lt;\/b&gt;/);
  assert.match(validate({ ...base, labels: { nope: 'x' } }).errors.join(), /labels\.nope/);
  assert.match(validate({ ...base, labels: { key: 3 } }).errors.join(), /labels\.key/);
  assert.match(validate({ ...base, labels: [] }).errors.join(), /"labels"/);
  assert.deepEqual(validate({ ...base, labels: { key: 'Legend' } }).errors, []);
  for (const [lang, table] of Object.entries(LABELS)) assert.deepEqual(Object.keys(table), LABEL_KEYS, `${lang} has every word`);
});

test('right-to-left and non-Latin text', () => {
  assert.equal(textDir('مرحبا'), 'rtl');
  assert.equal(textDir('שלום'), 'rtl');
  assert.equal(textDir('123 hello'), 'ltr');
  assert.equal(langDir('ar'), 'rtl');
  assert.equal(langDir('pt-BR'), 'ltr');
  const doc = {
    ...base,
    title: 'نمط القلب الصغير',
    kicker: 'سلسلة',
    notes: 'ابدأ من الأعلى.\n\n- خيط أحمر',
    key: { '.': { blank: true }, R: { name: 'أحمر', color: '#cc2233' } },
    lang: 'ar',
  };
  assert.deepEqual(validate(doc).errors, []);
  const html = renderChart(doc);
  assert.match(html, /<html lang="ar" dir="rtl"/);
  assert.match(html, /<h1 class="title" dir="auto">نمط القلب الصغير<\/h1>/);
  assert.match(html, /<span class="key-name" dir="auto" data-clip>أحمر<\/span>/);
  assert.match(html, /\.sheet svg\{display:block;direction:ltr\}/, 'the chart keeps its own left-to-right grid');
  const jp = renderChart(load('kanji-wa.json'));
  assert.match(jp, /<html lang="ja" dir="ltr"/);
  assert.match(jp, /和 · Harmony/);
  assert.match(jp, /和紙 Washi white/);
  const ru = renderChart({ ...base, title: 'Клубничный узор', key: { '.': { blank: true }, R: { name: 'Красный', color: '#cc2233' } } });
  assert.match(ru, /Клубничный узор/);
  assert.match(ru, /Красный/);
});

test('every theme has an id, label, mood, fonts, fills and scoped CSS', () => {
  assert.equal(THEME_IDS.length, 5);
  for (const [id, t] of Object.entries(THEMES)) {
    assert.equal(t.id, id);
    for (const k of ['label', 'mood', 'css']) assert.equal(typeof t[k], 'string', `${id}.${k}`);
    assert.equal(typeof t.fills, 'boolean');
    assert.ok(Array.isArray(t.fonts) && t.fonts.length > 0);
    assert.doesNotMatch(t.css, /@media|@font-face/, `${id}: keep theme CSS to plain rules`);
    // Drop data URIs and strings, then split rules on closing braces.
    const flat = t.css.replace(/url\("[^"]*"\)/g, 'url()').replace(/"[^"]*"/g, '""');
    for (const rule of flat.split('}').map((r) => r.trim()).filter(Boolean)) {
      assert.match(rule, new RegExp(`^\\.theme-${id}`), `${id}: scope every rule to .theme-${id}: ${rule.slice(0, 60)}`);
    }
  }
  assert.equal(THEMES.contrast.fills, false);
  assert.ok(THEME_IDS.filter((id) => THEMES[id].fills).length >= 4);
  const pairs = THEME_IDS.map((id) => THEMES[id].fonts.join('|'));
  assert.equal(new Set(pairs).size, THEME_IDS.length, 'each theme has its own type pairing');
});
