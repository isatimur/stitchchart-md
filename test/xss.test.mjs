// Every piece of user text must reach the page escaped. Two layers:
//   1. known attack strings in every text field, theme and paper;
//   2. a seeded property test with random hostile text (replay with the seed).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { renderChart, renderPreview } from '../skills/stitchchart-md/scripts/lib/render.mjs';
import { THEME_IDS } from '../skills/stitchchart-md/scripts/themes/index.mjs';
import { PAPER_IDS } from '../skills/stitchchart-md/scripts/lib/papers.mjs';

const ATTACKS = [
  '<script>alert(1)</script>',
  '<img src=x onerror=alert(1)>',
  '"><svg onload=alert(1)>',
  "'><iframe src=javascript:alert(1)>",
  '</title><script>alert(1)</script>',
  '</style><script>alert(1)</script>',
  '- <b onmouseover=alert(1)>list item</b>',
  '&lt;script&gt; already escaped &amp; stays text',
];

// A small pattern with a text slot in every place user text can go.
function docWith(slot, value) {
  const doc = {
    title: 'T',
    kicker: 'K',
    fabric: 'F',
    notes: 'N',
    footer: 'Foot',
    grid: ['.AB.', 'ABBA', '.AB.'],
    key: { '.': { blank: true }, A: { name: 'Alpha', code: 'A1', color: '#336699' }, B: { name: 'Beta', code: 'B1', color: '#cc3366', symbol: 'star' } },
    mode: 'cross-stitch',
  };
  if (['title', 'kicker', 'fabric', 'notes', 'footer'].includes(slot)) doc[slot] = value;
  else if (slot === 'name') doc.key.A.name = value;
  else if (slot === 'code') doc.key.A.code = value;
  else if (slot === 'symbol') doc.key.B.symbol = value;
  return doc;
}
const SLOTS = ['title', 'kicker', 'fabric', 'notes', 'footer', 'name', 'code', 'symbol'];

/** The only <script> in a page is the fit script; no tag carries an on* handler. */
function assertSafe(html, label) {
  assert.equal((html.match(/<script\b/gi) || []).length, 1, `${label}: one script only`);
  // Look at attribute names only: drop quoted values, which hold escaped text.
  for (const [tag] of html.matchAll(/<[a-z][^>]*>/gi)) {
    assert.doesNotMatch(tag.replace(/"[^"]*"/g, '""'), /\son[a-z]+\s*=/i, `${label}: event handler attribute in ${tag.slice(0, 80)}`);
  }
  assert.doesNotMatch(html, /<(img|iframe|object|embed|a)\b|<b\s/i, `${label}: injected tag`);
  assert.doesNotMatch(html, /<svg[^>]*\sonload/i, `${label}: svg onload`);
  assert.doesNotMatch(html, /<[^>]*javascript:/i, `${label}: javascript: URL in a tag`);
}

test('attack strings in every text slot, theme and paper are escaped', () => {
  for (const attack of ATTACKS) {
    for (const slot of SLOTS) {
      const doc = docWith(slot, attack);
      for (const theme of THEME_IDS) {
        for (const paper of PAPER_IDS) assertSafe(renderChart(doc, { theme, paper }), `${slot}/${theme}/${paper}: ${attack}`);
      }
    }
  }
});

test('a hostile character in the grid or the key id never reaches the page as markup', () => {
  const doc = {
    title: 'T',
    grid: ['<>"', "'&<"],
    key: { '<': { name: 'a', color: '#123456' }, '>': { name: 'b', color: '#654321' }, '"': { name: 'c', color: '#abcdef' }, "'": { name: 'd', color: '#fedcba' }, '&': { name: 'e', color: '#111111' } },
  };
  for (const theme of THEME_IDS) assertSafe(renderChart(doc, { theme }), `grid chars/${theme}`);
});

test('a hostile colour value is dropped, not printed', () => {
  const doc = { ...docWith('title', 'T'), key: { '.': { blank: true }, A: { name: 'x', color: '"><script>alert(1)</script>' }, B: { name: 'y', color: '#cc3366' } } };
  const html = renderChart(doc);
  assertSafe(html, 'colour');
  assert.doesNotMatch(html, /alert\(1\)/);
});

test('the lang attribute cannot break out of its quotes', () => {
  const html = renderChart({ ...docWith('title', 'T'), lang: 'en" onload="alert(1)' });
  assert.match(html, /lang="en&quot; onload=&quot;alert\(1\)"/);
  assertSafe(html, 'lang');
});

test('preview escapes too', () => {
  const doc = docWith('title', ATTACKS[0]);
  doc.kicker = ATTACKS[2];
  doc.footer = ATTACKS[3];
  assertSafe(renderPreview(doc), 'preview');
});

// mulberry32: small, fast, deterministic.
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const PIECES = ['<', '>', '"', "'", '&', '/', '=', 'script', 'onerror', ' ', '\n', '\n\n', '- ', 'مرحبا', 'שלום', '種', '🌱', 'é', 'x', String.fromCharCode(0x202e), String.fromCharCode(0)];

test('property: random hostile text never injects markup', () => {
  const SEED = 20261204;
  const CASES = 200;
  const r = rng(SEED);
  const text = (max) => Array.from({ length: 1 + Math.floor(r() * max) }, () => PIECES[Math.floor(r() * PIECES.length)]).join('');
  for (let i = 0; i < CASES; i++) {
    const doc = docWith('title', text(12));
    doc.kicker = text(6);
    doc.notes = text(30);
    doc.footer = text(8);
    doc.fabric = text(6);
    doc.key.A.name = text(8);
    doc.key.A.code = text(4);
    const theme = THEME_IDS[i % THEME_IDS.length];
    try {
      assertSafe(renderChart(doc, { theme }), `case ${i}`);
    } catch (e) {
      e.message += `\n(seed ${SEED}, case ${i}, doc ${JSON.stringify(doc)})`;
      throw e;
    }
  }
});
