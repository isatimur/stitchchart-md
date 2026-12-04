// Plan the pages. All sizes are millimetres. The plan is pure arithmetic, so the
// page count is known before any browser runs, and print-check can hold the output to it.
//
// One page when the chart and its key fit at a readable cell size.
// Otherwise: a cover page (overview map and key), then chart pages that overlap
// by a few rows and columns, so the stitcher never loses the place.

import { PAPERS, DEFAULT_PAPER } from './papers.mjs';

export const M = 12; // page margin
export const FOOT = 10; // footer band
export const HEAD_FIRST = 30; // header on the first page
export const HEAD_NEXT = 16; // header on the other pages
export const GUT = 7.5; // number gutter around a chart
export const GAP = 5;
export const KEY_ROW = 8.5;
export const KEY_COL_W = 62;
export const KEY_TITLE = 9;
export const KEY_TOTAL = 7;
export const SIDE_KEY_W = 64;
export const LEG_ROW = 5.6;
export const LEG_COL_W = 46;
export const LEG_TITLE = 6;
export const CELL_MAX = 7;
export const CELL_MIN = 3;
export const CELL_MULTI = 4.5;

/** Spreadsheet-style letters: 0 -> A, 25 -> Z, 26 -> AA. */
export function letters(n) {
  let s = '';
  for (let i = n + 1; i > 0; i = Math.floor((i - 1) / 26)) s = String.fromCharCode(65 + ((i - 1) % 26)) + s;
  return s;
}

/** Rough line count for text of a given width, counting wide characters double. */
export function estimateLines(text, widthMm, charMm = 1.95) {
  const per = Math.max(8, Math.floor(widthMm / charMm));
  return String(text)
    .split(/\n[ \t]*\n|\n/)
    .filter((p) => p.trim())
    .reduce((n, p) => n + Math.max(1, Math.ceil([...p].reduce((w, ch) => w + (/[⺀-鿿가-힯＀-￯]/.test(ch) ? 1.9 : 1), 0) / per)), 0);
}

/** Notes shown with the key: the reading rule for knitting, then the user's notes. */
export function noteTexts(model, doc) {
  const out = [];
  if (model.mode === 'knitting') {
    out.push(
      model.working === 'round'
        ? 'Worked in the round: every row reads from right to left. Row 1 is at the bottom.'
        : 'Row 1 is at the bottom. Odd rows (number on the right) read right to left. Even rows (number on the left) read left to right; on those wrong-side rows, work the opposite of each stitch shown.',
    );
  }
  if (doc.notes) out.push(String(doc.notes));
  return out;
}

export function notesHeight(texts, widthMm) {
  if (!texts.length) return 0;
  const lines = texts.reduce((n, t) => n + estimateLines(t, widthMm), 0);
  return lines * 4.9 + (texts.length - 1) * 1.6 + 4;
}

export function keyColumns(widthMm) {
  return Math.max(1, Math.floor(widthMm / KEY_COL_W));
}

/** Height of the key: title, rows, total line. */
export function keyHeight(n, widthMm) {
  return KEY_TITLE + Math.ceil(n / keyColumns(widthMm)) * KEY_ROW + KEY_TOTAL;
}

export function legendColumns(widthMm) {
  return Math.max(1, Math.floor(widthMm / LEG_COL_W));
}

export function legendHeight(n, widthMm) {
  return LEG_TITLE + Math.ceil(n / legendColumns(widthMm)) * LEG_ROW;
}

/** Split `total` cells into n balanced windows that overlap by `ov` cells. */
function windows(total, per, ov) {
  if (total <= per) return [{ start: 0, size: total }];
  const n = Math.ceil((total - ov) / (per - ov));
  const size = Math.min(per, Math.ceil((total + (n - 1) * ov) / n));
  return Array.from({ length: n }, (_, i) => {
    const start = i * (size - ov);
    return { start, size: Math.min(size, total - start) };
  });
}

/**
 * Plan the pages for a model and paper. Returns:
 *   { paper, cell, bodyW, pages: [{ kind, head, ... }], cols, rows }
 * Page kinds: single, cover, key, chart.
 */
export function planPattern(model, doc = {}, paperId = DEFAULT_PAPER) {
  const paper = PAPERS[paperId] || PAPERS[DEFAULT_PAPER];
  const W = paper.w - 2 * M;
  const bodyFirst = paper.h - 2 * M - HEAD_FIRST - FOOT;
  const bodyNext = paper.h - 2 * M - HEAD_NEXT - FOOT;
  const { cols, rows } = model;
  const n = model.used.length;
  const notes = noteTexts(model, doc);
  const below = keyHeight(n, W) + notesHeight(notes, W);
  const sideW = SIDE_KEY_W;
  const side = KEY_TITLE + n * KEY_ROW + KEY_TOTAL + notesHeight(notes, sideW);

  const single = (c) => {
    const cw = cols * c + 2 * GUT;
    const ch = rows * c + 2 * GUT;
    if (cw <= W && ch + GAP + below <= bodyFirst) return { place: 'below', cw, ch };
    if (cw + GAP + sideW <= W && ch <= bodyFirst && side <= bodyFirst) return { place: 'side', cw, ch };
    return null;
  };

  const base = { paper, paperId, cols, rows, bodyW: W, notes };
  const wanted = typeof doc.cell === 'number' ? doc.cell : null;
  let fit = null;
  if (wanted) {
    const f = single(wanted);
    if (f) fit = { c: wanted, ...f };
  } else {
    for (let c = CELL_MAX; c >= CELL_MIN - 1e-9; c -= 0.25) {
      const f = single(c);
      if (f) {
        fit = { c, ...f };
        break;
      }
    }
  }
  if (fit) {
    return { ...base, cell: fit.c, layout: 'single', pages: [{ kind: 'single', head: HEAD_FIRST, place: fit.place, cw: fit.cw, ch: fit.ch, bodyH: bodyFirst }] };
  }

  // Several pages.
  const c = wanted || CELL_MULTI;
  const legH = legendHeight(n, W);
  const colsPer = Math.max(4, Math.floor((W - 2 * GUT) / c));
  const rowsPer = Math.max(4, Math.floor((bodyNext - 2 * GUT - GAP - legH) / c));
  const ov = Math.min(doc.overlap ?? 2, colsPer - 3, rowsPer - 3);
  const xs = windows(cols, colsPer, Math.max(0, ov));
  const ys = windows(rows, rowsPer, Math.max(0, ov));
  const pages = [];
  const keyBlock = below;
  const mapRoom = bodyFirst - keyBlock - GAP;
  if (mapRoom >= 52) pages.push({ kind: 'cover', head: HEAD_FIRST, mapH: mapRoom, bodyH: bodyFirst, withKey: true });
  else {
    pages.push({ kind: 'cover', head: HEAD_FIRST, mapH: bodyFirst, bodyH: bodyFirst, withKey: false });
    pages.push({ kind: 'key', head: HEAD_NEXT, bodyH: bodyNext });
  }
  ys.forEach((wy, j) =>
    xs.forEach((wx, i) => {
      pages.push({
        kind: 'chart',
        head: HEAD_NEXT,
        bodyH: bodyNext,
        label: letters(i) + (j + 1),
        band: [i, j],
        x0: wx.start,
        y0: wy.start,
        w: wx.size,
        h: wy.size,
        ovX: i > 0 ? ov : 0,
        ovY: j > 0 ? ov : 0,
      });
    }),
  );
  return { ...base, cell: c, layout: 'multi', xs, ys, overlap: ov, legH, pages };
}
