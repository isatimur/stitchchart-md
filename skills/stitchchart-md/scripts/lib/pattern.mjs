// Turn a pattern document into a model the layout and the chart can draw:
// a grid of key entries, symbols assigned, stitch counts counted.
// Run validate() first; this module trusts its input.

import { POOL, LETTERS, SYMBOLS, STITCHES, STITCH_SHAPES } from './symbols.mjs';

export const MODES = ['cross-stitch', 'knitting'];
export const WORKING = ['flat', 'round'];
export const MAX_SIDE = 300;

/** The grid as an array of rows, each row an array of characters (code points). */
export function parseGrid(grid) {
  let rows;
  if (Array.isArray(grid)) rows = grid.map((r) => String(r));
  else rows = String(grid ?? '').replace(/\r\n?/g, '\n').split('\n');
  while (rows.length && rows[rows.length - 1].trim() === '') rows.pop();
  while (rows.length && rows[0].trim() === '') rows.shift();
  return rows.map((r) => Array.from(r));
}

/** "#abc" or "#aabbcc" to "#aabbcc"; null when it is neither. */
export function normHex(value) {
  const m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(String(value ?? '').trim());
  if (!m) return null;
  const h = m[1].toLowerCase();
  return '#' + (h.length === 3 ? [...h].map((c) => c + c).join('') : h);
}

export function rgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/** Relative luminance, 0 (black) to 1 (white). */
export function luminance(hex) {
  const lin = (v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  const [r, g, b] = rgb(hex);
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

/** Black or white ink, whichever reads better on the colour. */
export const inkFor = (hex) => (luminance(hex) > 0.34 ? '#141414' : '#ffffff');

/** A grey with the same lightness, for themes that print symbols only. */
export function greyOf(hex) {
  const l = luminance(hex);
  const v = Math.round(255 * (l <= 0.0031308 ? 12.92 * l : 1.055 * l ** (1 / 2.4) - 0.055));
  return '#' + v.toString(16).padStart(2, '0').repeat(3);
}

/**
 * Build the model. Entries keep the order of the key; counts come from the grid.
 * Symbols: the one you set, else the stitch symbol (knitting), else the next free shape.
 */
export function buildModel(doc) {
  const mode = doc.mode || 'cross-stitch';
  const working = mode === 'knitting' ? doc.working || 'flat' : null;
  const cells = parseGrid(doc.grid);
  const rows = cells.length;
  const cols = rows ? cells[0].length : 0;

  const counts = new Map();
  for (const row of cells) for (const ch of row) counts.set(ch, (counts.get(ch) || 0) + 1);

  const entries = Object.entries(doc.key || {}).map(([id, e], index) => ({
    id,
    index,
    blank: !!e.blank,
    name: e.name ?? '',
    code: e.code ?? '',
    color: e.blank ? null : normHex(e.color),
    stitch: mode === 'knitting' ? e.stitch || null : null,
    symbol: e.symbol ?? null,
    count: counts.get(id) || 0,
  }));

  // Hand out automatic symbols, most used colour first, so the busiest get the clearest shapes.
  const taken = new Set(entries.map((e) => e.symbol).filter(Boolean));
  const usesStitch = entries.some((e) => e.stitch);
  const reserved = usesStitch ? STITCH_SHAPES : new Set();
  const pool = [...POOL.filter((s) => !reserved.has(s)), ...LETTERS];
  let next = 0;
  const free = () => {
    while (next < pool.length && taken.has(pool[next])) next++;
    const s = pool[next++] ?? '?';
    taken.add(s);
    return s;
  };
  const autoOrder = entries.filter((e) => !e.blank).sort((a, b) => b.count - a.count || a.index - b.index);
  // A ground colour that fills much of the chart gets the quiet dot, so the motif stands out.
  const lead = autoOrder[0];
  const stitched = autoOrder.reduce((n, e) => n + e.count, 0);
  if (!usesStitch && lead &&!lead.symbol && autoOrder.length > 2 && lead.count > stitched * 0.4 && !taken.has('dot')) {
    lead.symbol = 'dot';
    taken.add('dot');
  }
  for (const e of autoOrder) {
    if (e.symbol) continue;
    if (e.stitch) e.symbol = STITCHES[e.stitch].symbol; // may stay null: a plain knit stitch
    else e.symbol = free();
    if (e.stitch) e.auto = true;
  }
  for (const e of entries) {
    e.shape = e.symbol && e.symbol in SYMBOLS ? e.symbol : null;
    e.glyph = e.symbol && !e.shape ? e.symbol : null;
    e.ink = e.color ? inkFor(e.color) : '#141414';
  }

  const byId = new Map(entries.map((e) => [e.id, e]));
  const used = entries.filter((e) => !e.blank);
  // Our own generic codes (C01, C02, ...) when the key gives none. No brand numbering.
  used.forEach((e, i) => {
    if (!e.code) e.code = 'C' + String(i + 1).padStart(2, '0');
  });
  const total = used.reduce((n, e) => n + e.count, 0);
  return { mode, working, cols, rows, cells, entries, used, byId, total };
}
