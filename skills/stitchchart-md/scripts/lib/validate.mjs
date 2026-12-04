// Validate a pattern document. Zero dependencies: this mirrors schema/stitchchart-md.schema.json,
// and test/engine.test.mjs keeps the two in step.

import { THEME_IDS } from '../themes/index.mjs';
import { PAPER_IDS } from './papers.mjs';
import { charCount } from './text.mjs';
import { LABEL_KEYS } from './labels.mjs';
import { isSymbol, STITCH_IDS } from './symbols.mjs';
import { MODES, WORKING, MAX_SIDE, parseGrid, normHex, buildModel } from './pattern.mjs';

export const LIMITS = { title: 120, kicker: 60, notes: 600, footer: 120, fabric: 60 };
export const KEY_LIMITS = { name: 40, code: 12, entries: 48 };
export const REQUIRED = ['title', 'grid', 'key'];
export const FIELDS = ['$schema', 'title', 'kicker', 'mode', 'working', 'grid', 'key', 'fabric', 'notes', 'overlap', 'cell', 'footer', 'theme', 'paper', 'lang', 'labels'];
export const KEY_FIELDS = ['name', 'code', 'color', 'symbol', 'stitch', 'blank'];
const LANG = /^[A-Za-z]{2,3}(-[A-Za-z0-9]{2,8})*$/;
const show = (ch) => JSON.stringify(ch);

/** Check a document. Returns { errors, warnings }; errors block rendering. */
export function validate(doc) {
  const errors = [];
  const warnings = [];
  if (!doc || typeof doc !== 'object' || Array.isArray(doc)) {
    return { errors: ['the file must hold one JSON object'], warnings };
  }
  for (const key of Object.keys(doc)) {
    if (!FIELDS.includes(key)) errors.push(`unknown field "${key}" (allowed: ${FIELDS.slice(1).join(', ')})`);
  }
  for (const key of ['title']) {
    if (typeof doc[key] !== 'string' || doc[key].trim() === '') errors.push(`"${key}" is required and must be non-empty text`);
  }
  for (const key of ['$schema', 'kicker', 'fabric', 'notes', 'footer', 'mode', 'working', 'theme', 'paper', 'lang']) {
    if (doc[key] !== undefined && typeof doc[key] !== 'string') errors.push(`"${key}" must be text`);
  }
  for (const [key, max] of Object.entries(LIMITS)) {
    if (typeof doc[key] === 'string' && charCount(doc[key]) > max) {
      errors.push(`"${key}" has ${charCount(doc[key])} characters; the limit is ${max}`);
    }
  }
  if (typeof doc.mode === 'string' && !MODES.includes(doc.mode)) errors.push(`"mode" is "${doc.mode}"; use one of: ${MODES.join(', ')}`);
  if (typeof doc.working === 'string' && !WORKING.includes(doc.working)) errors.push(`"working" is "${doc.working}"; use one of: ${WORKING.join(', ')}`);
  if (typeof doc.theme === 'string' && !THEME_IDS.includes(doc.theme)) errors.push(`"theme" is "${doc.theme}"; use one of: ${THEME_IDS.join(', ')}`);
  if (typeof doc.paper === 'string' && !PAPER_IDS.includes(doc.paper)) errors.push(`"paper" is "${doc.paper}"; use one of: ${PAPER_IDS.join(', ')}`);
  if (typeof doc.lang === 'string' && !LANG.test(doc.lang)) errors.push(`"lang" is "${doc.lang}"; use a language tag such as "en", "pt-BR" or "ar"`);
  if (doc.labels !== undefined) {
    if (!doc.labels || typeof doc.labels !== 'object' || Array.isArray(doc.labels)) errors.push('"labels" must be an object of words, such as {"key": "Legend"}');
    else {
      for (const [k, v] of Object.entries(doc.labels)) {
        if (!LABEL_KEYS.includes(k)) errors.push(`"labels.${k}" is not a known word (allowed: ${LABEL_KEYS.join(', ')})`);
        else if (typeof v !== 'string') errors.push(`"labels.${k}" must be text`);
        else if (charCount(v) > 300) errors.push(`"labels.${k}" has ${charCount(v)} characters; the limit is 300`);
      }
    }
  }
  if (doc.overlap !== undefined && !(Number.isInteger(doc.overlap) && doc.overlap >= 0 && doc.overlap <= 10)) {
    errors.push('"overlap" must be a whole number from 0 to 10 (rows and columns repeated on the next page)');
  }
  if (doc.cell !== undefined && !(typeof doc.cell === 'number' && doc.cell >= 2.5 && doc.cell <= 8)) {
    errors.push('"cell" must be a number from 2.5 to 8 (the cell size in millimetres); leave it out to fit the page');
  }

  // The grid.
  let cells = null;
  if (doc.grid === undefined) errors.push('"grid" is required: rows of characters, one per stitch');
  else if (typeof doc.grid === 'string' || (Array.isArray(doc.grid) && doc.grid.every((r) => typeof r === 'string'))) {
    cells = parseGrid(doc.grid);
    if (!cells.length) errors.push('"grid" is empty; add at least one row');
    else {
      const width = cells[0].length;
      const odd = cells.map((r, i) => [i, r.length]).filter(([, n]) => n !== width);
      if (odd.length) {
        const list = odd.slice(0, 4).map(([i, n]) => `row ${i + 1} has ${n}`).join(', ');
        errors.push(`every grid row must have the same length: row 1 has ${width}, but ${list}${odd.length > 4 ? ', ...' : ''}. Pad short rows with the blank character`);
        cells = null;
      } else if (width === 0) errors.push('"grid" rows are empty');
      else if (width > MAX_SIDE || cells.length > MAX_SIDE) {
        errors.push(`"grid" is ${width} wide and ${cells.length} high; the limit is ${MAX_SIDE} by ${MAX_SIDE}. Make the chart smaller or split it`);
        cells = null;
      }
    }
  } else errors.push('"grid" must be text with one row per line, or a list of row strings');

  // The key.
  const key = doc.key;
  let keyOk = false;
  if (key === undefined) errors.push('"key" is required: it maps each grid character to a colour');
  else if (!key || typeof key !== 'object' || Array.isArray(key)) errors.push('"key" must be an object: each grid character maps to { "name", "color" }');
  else {
    const ids = Object.keys(key);
    keyOk = true;
    if (!ids.length) {
      errors.push('"key" is empty; add one entry per character used in the grid');
      keyOk = false;
    }
    if (ids.length > KEY_LIMITS.entries) errors.push(`"key" has ${ids.length} entries; the limit is ${KEY_LIMITS.entries}`);
    for (const id of ids) {
      const e = key[id];
      const at = `key ${show(id)}`;
      if (charCount(id) !== 1) {
        errors.push(`${at}: each key must be exactly one character`);
        keyOk = false;
        continue;
      }
      if (!e || typeof e !== 'object' || Array.isArray(e)) {
        errors.push(`${at} must be an object such as { "name": "Red", "color": "#c0392b" }`);
        keyOk = false;
        continue;
      }
      for (const f of Object.keys(e)) if (!KEY_FIELDS.includes(f)) errors.push(`${at}: unknown field "${f}" (allowed: ${KEY_FIELDS.join(', ')})`);
      if (e.blank !== undefined && typeof e.blank !== 'boolean') errors.push(`${at}: "blank" must be true or false`);
      if (!e.blank) {
        if (typeof e.name !== 'string' || e.name.trim() === '') errors.push(`${at}: "name" is required, such as "Sky blue"`);
        if (!normHex(e.color)) errors.push(`${at}: "color" must be a hex colour such as "#3a6ea5"`);
      }
      for (const f of ['name', 'code']) {
        if (e[f] !== undefined && typeof e[f] !== 'string') errors.push(`${at}: "${f}" must be text`);
        else if (typeof e[f] === 'string' && charCount(e[f]) > KEY_LIMITS[f]) errors.push(`${at}: "${f}" has ${charCount(e[f])} characters; the limit is ${KEY_LIMITS[f]}`);
      }
      if (e.symbol !== undefined && !isSymbol(e.symbol)) errors.push(`${at}: "symbol" must be a shape name (see references/schema.md) or one character`);
      if (e.stitch !== undefined) {
        if (!STITCH_IDS.includes(e.stitch)) errors.push(`${at}: "stitch" is "${e.stitch}"; use one of: ${STITCH_IDS.join(', ')}`);
        else if ((doc.mode || 'cross-stitch') !== 'knitting') errors.push(`${at}: "stitch" only works with "mode": "knitting"`);
      }
    }
  }

  // Every grid character must be in the key.
  if (cells && key && typeof key === 'object' && !Array.isArray(key)) {
    const missing = new Map();
    cells.forEach((row, r) =>
      row.forEach((ch, c) => {
        if (key[ch] === undefined) {
          const m = missing.get(ch) || { first: [r + 1, c + 1], n: 0 };
          m.n++;
          missing.set(ch, m);
        }
      }),
    );
    for (const [ch, m] of missing) {
      errors.push(`grid row ${m.first[0]}, column ${m.first[1]}: ${show(ch)} is not in the key (${m.n} cell${m.n > 1 ? 's' : ''}). Add it to "key" or fix the grid`);
    }
    const seen = new Set(cells.flat());
    const unused = Object.keys(key).filter((k) => !seen.has(k));
    if (unused.length) warnings.push(`key ${unused.map(show).join(', ')} ${unused.length > 1 ? 'are' : 'is'} never used in the grid`);
  }

  // Look-alikes: two entries a stitcher could not tell apart.
  if (cells && keyOk && !errors.length) {
    const model = buildModel(doc);
    const seen = new Map();
    for (const e of model.used) {
      const strict = model.mode === 'cross-stitch';
      const sig = strict ? `${e.symbol}` : `${e.symbol}|${e.color}`;
      if (seen.has(sig)) {
        errors.push(`key ${show(seen.get(sig))} and ${show(e.id)} look the same (${strict ? 'the same symbol' : 'the same symbol and colour'}). Give one a different symbol`);
      } else seen.set(sig, e.id);
    }
    if (model.used.length > 20) warnings.push(`${model.used.length} colours is a lot to tell apart; fewer colours make a clearer chart`);
    if (cells.length * cells[0].length > 20000) warnings.push('this chart is large and will print on many pages; check the page count with render');
  }
  return { errors, warnings };
}
