// Draw the chart as SVG, in millimetres. Every user string goes through esc().
// Classes carry the look: a theme restyles .grid-minor, .grid-major, .num and the rest.

import { esc } from './text.mjs';
import { SYMBOLS } from './symbols.mjs';
import { GUT, letters } from './layout.mjs';
import { greyOf } from './pattern.mjs';

const f = (n) => String(Math.round(n * 1000) / 1000);

/** Hidden <defs> with every shape the pattern uses; <use href="#sc-disc"> draws one. */
export function symbolDefs(model) {
  const names = [...new Set(model.entries.map((e) => e.shape).filter(Boolean))];
  const body = names
    .map((n) => `<symbol id="sc-${n}" viewBox="0 0 1 1"><path d="${SYMBOLS[n].d}"${SYMBOLS[n].rule ? ` fill-rule="${SYMBOLS[n].rule}"` : ''}/></symbol>`)
    .join('');
  // A diagonal hatch for the rows and columns a page repeats from its neighbour. It reads on any colour.
  const hatch = '<pattern id="sc-hatch" width="1.5" height="1.5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width=".55" height="1.5" fill="#fff" fill-opacity=".6"/><rect x=".55" width=".22" height="1.5" fill="#000" fill-opacity=".5"/></pattern>';
  return `<svg class="defs" width="0" height="0" aria-hidden="true" focusable="false" style="position:absolute"><defs>${body}${hatch}</defs></svg>`;
}

/** One symbol (shape or letter) in a box at x, y of the given size. */
function mark(e, x, y, size) {
  if (e.shape) return `<use href="#sc-${e.shape}" x="${f(x)}" y="${f(y)}" width="${f(size)}" height="${f(size)}"/>`;
  if (e.glyph) {
    return `<text class="glyph" x="${f(x + size / 2)}" y="${f(y + size * 0.5)}" font-size="${f(size * 0.72)}" text-anchor="middle" dominant-baseline="central">${esc(e.glyph)}</text>`;
  }
  return '';
}

/** A small swatch for the key: the cell as the chart draws it. */
export function swatch(e, fills, size) {
  const fill = fills && e.color ? `<rect width="1" height="1" fill="${e.color}"/>` : '<rect class="sw-empty" width="1" height="1" fill="none"/>';
  const ink = fills && e.color ? e.ink : '#141414';
  const m = mark(e, 0, 0, 1);
  return `<svg class="sw" viewBox="0 0 1 1" width="${size}mm" height="${size}mm" aria-hidden="true">${fill}<g fill="${ink}" style="color:${ink}">${m}</g><rect class="sw-edge" width="1" height="1" fill="none"/></svg>`;
}

/** Row number shown for grid row j (0 = top). Knitting counts from the bottom. */
export const rowNumber = (model, j) => (model.mode === 'knitting' ? model.rows - j : j + 1);
/** Column number shown for grid column i (0 = left). Knitting counts from the right. */
export const colNumber = (model, i) => (model.mode === 'knitting' ? model.cols - i : i + 1);

/**
 * One window of the chart. win = { x0, y0, w, h, ovX, ovY }.
 * opts = { cell, fills }
 */
export function chartSvg(model, win, { cell: c, fills = true }) {
  const { x0, y0, w, h, ovX = 0, ovY = 0 } = win;
  const knit = model.mode === 'knitting';
  const W = w * c + 2 * GUT;
  const H = h * c + 2 * GUT;
  const out = [];
  out.push(`<svg class="chart" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${f(W)} ${f(H)}" width="${f(W)}mm" height="${f(H)}mm" role="img" aria-label="${esc(`${model.mode} chart, ${w} by ${h} stitches`)}">`);
  out.push(`<g transform="translate(${GUT} ${GUT})">`);

  // Fills: one path per colour.
  const paths = new Map();
  const marks = new Map();
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) {
      const e = model.byId.get(model.cells[y0 + j][x0 + i]);
      if (!e || e.blank) continue;
      if (fills && e.color) paths.set(e.id, `${paths.get(e.id) || ''}M${f(i * c)} ${f(j * c)}h${f(c)}v${f(c)}h${f(-c)}z`);
      const m = mark(e, i * c, j * c, c);
      if (m) marks.set(e.id, `${marks.get(e.id) || ''}${m}`);
    }
  }
  if (fills) {
    out.push('<g class="fills">');
    for (const [id, d] of paths) out.push(`<path d="${d}" fill="${model.byId.get(id).color}"/>`);
    out.push('</g>');
  }

  // Overlap with the previous page, shaded.
  if (ovX || ovY) {
    out.push('<g class="overlap">');
    if (ovX) out.push(`<rect x="0" y="0" width="${f(ovX * c)}" height="${f(h * c)}"/>`);
    if (ovY) out.push(`<rect x="${f(ovX * c)}" y="0" width="${f((w - ovX) * c)}" height="${f(ovY * c)}"/>`);
    out.push('</g>');
  }

  // Symbols, grouped by ink so the file stays small.
  out.push('<g class="symbols">');
  for (const [id, m] of marks) {
    const e = model.byId.get(id);
    out.push(`<g fill="${fills && e.color ? e.ink : '#141414'}" class="sym">${m}</g>`);
  }
  out.push('</g>');

  // Grid: a thin line for every cell, a bold line for every ten stitches.
  const major = (k) => k > 0 && k < 1e9;
  let minor = '';
  let bold = '';
  for (let i = 1; i < w; i++) {
    const n = knit ? model.cols - (x0 + i) : x0 + i; // stitches between this line and the chart's start edge
    const d = `M${f(i * c)} 0V${f(h * c)}`;
    if (n % 10 === 0 && major(n)) bold += d;
    else minor += d;
  }
  for (let j = 1; j < h; j++) {
    const n = knit ? model.rows - (y0 + j) : y0 + j;
    const d = `M0 ${f(j * c)}H${f(w * c)}`;
    if (n % 10 === 0 && major(n)) bold += d;
    else minor += d;
  }
  out.push(`<path class="grid-minor" d="${minor}"/><path class="grid-major" d="${bold}"/>`);
  out.push(`<rect class="frame" x="0" y="0" width="${f(w * c)}" height="${f(h * c)}"/>`);
  if (ovX) out.push(`<path class="seam" d="M${f(ovX * c)} 0V${f(h * c)}"/>`);
  if (ovY) out.push(`<path class="seam" d="M0 ${f(ovY * c)}H${f(w * c)}"/>`);

  // Numbers.
  const fs = Math.min(2.5, c * 0.68);
  const txt = [];
  const colStep = knit ? 5 : 10;
  for (let i = 0; i < w; i++) {
    const n = colNumber(model, x0 + i);
    if (n % colStep !== 0) continue;
    const x = (i + 0.5) * c;
    const cls = n % 10 === 0 ? 'num num-10' : 'num';
    txt.push(`<text class="${cls}" x="${f(x)}" y="${f(-3)}" text-anchor="middle">${n}</text>`);
    txt.push(`<text class="${cls}" x="${f(x)}" y="${f(h * c + 3 + fs * 0.78)}" text-anchor="middle">${n}</text>`);
  }
  for (let j = 0; j < h; j++) {
    const n = rowNumber(model, y0 + j);
    const y = (j + 0.5) * c + fs * 0.36;
    if (knit) {
      const rightSide = model.working === 'round' || n % 2 === 1;
      // Rows that start on the right carry their number on the right; the others on the left.
      const side = rightSide ? 'right' : 'left';
      const cls = `num row-${side}${n % 10 === 0 ? ' num-10' : ''}`;
      if (side === 'right') txt.push(`<text class="${cls}" x="${f(w * c + 3)}" y="${f(y)}" text-anchor="start">${n}</text>`);
      else txt.push(`<text class="${cls}" x="${f(-3)}" y="${f(y)}" text-anchor="end">${n}</text>`);
    } else if (n % 10 === 0) {
      txt.push(`<text class="num num-10" x="${f(-3)}" y="${f(y)}" text-anchor="end">${n}</text>`);
      txt.push(`<text class="num num-10" x="${f(w * c + 3)}" y="${f(y)}" text-anchor="start">${n}</text>`);
    }
  }
  out.push(`<g class="nums" font-size="${f(fs)}">${txt.join('')}</g>`);

  // Centre arrows: only on the window that holds the centre line.
  const cx = model.cols / 2 - x0;
  const cy = model.rows / 2 - y0;
  const a = [];
  const T = 2.2;
  if (cx >= 0 && cx <= w) {
    const x = cx * c;
    a.push(`M${f(x - 1.1)} ${f(-T - 0.4)}L${f(x + 1.1)} ${f(-T - 0.4)}L${f(x)} -0.5Z`);
    a.push(`M${f(x - 1.1)} ${f(h * c + T + 0.4)}L${f(x + 1.1)} ${f(h * c + T + 0.4)}L${f(x)} ${f(h * c + 0.5)}Z`);
  }
  if (cy >= 0 && cy <= h) {
    const y = cy * c;
    a.push(`M${f(-T - 0.4)} ${f(y - 1.1)}L${f(-T - 0.4)} ${f(y + 1.1)}L-0.5 ${f(y)}Z`);
    a.push(`M${f(w * c + T + 0.4)} ${f(y - 1.1)}L${f(w * c + T + 0.4)} ${f(y + 1.1)}L${f(w * c + 0.5)} ${f(y)}Z`);
  }
  if (a.length) out.push(`<path class="centre" d="${a.join('')}"/>`);

  out.push('</g></svg>');
  return out.join('');
}

/** The whole chart as a small map, with the page tiles drawn and labelled. */
export function overviewSvg(model, plan, { maxW, maxH, fills = true }) {
  const oc = Math.min(maxW / model.cols, maxH / model.rows, 3.2);
  const W = model.cols * oc;
  const H = model.rows * oc;
  const out = [`<svg class="overview" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${f(W)} ${f(H)}" width="${f(W)}mm" height="${f(H)}mm" role="img" aria-label="${esc(`Map of the whole chart, ${model.cols} by ${model.rows} stitches`)}">`];
  const paths = new Map();
  for (let j = 0; j < model.rows; j++) {
    // Merge runs of one colour in a row.
    let i = 0;
    while (i < model.cols) {
      const id = model.cells[j][i];
      let k = i + 1;
      while (k < model.cols && model.cells[j][k] === id) k++;
      const e = model.byId.get(id);
      if (e && !e.blank) paths.set(id, `${paths.get(id) || ''}M${f(i * oc)} ${f(j * oc)}h${f((k - i) * oc)}v${f(oc)}h${f(-(k - i) * oc)}z`);
      i = k;
    }
  }
  out.push('<g class="ov-fills">');
  for (const [id, d] of paths) {
    const e = model.byId.get(id);
    out.push(`<path d="${d}" fill="${fills ? e.color : greyOf(e.color)}"/>`);
  }
  out.push('</g>');
  out.push(`<rect class="ov-frame" x="0" y="0" width="${f(W)}" height="${f(H)}"/>`);
  if (plan.layout === 'multi') {
    const tiles = plan.pages.filter((p) => p.kind === 'chart');
    for (const t of tiles) {
      const x = t.x0 * oc;
      const y = t.y0 * oc;
      const r = `x="${f(x)}" y="${f(y)}" width="${f(t.w * oc)}" height="${f(t.h * oc)}"`;
      out.push(`<rect class="ov-tile" ${r}/><rect class="ov-tile2" ${r}/>`);
    }
    const size = Math.max(3, Math.min(8, oc * Math.min(plan.xs[0].size, plan.ys[0].size) * 0.3));
    for (const t of tiles) {
      const cx = (t.x0 + t.w / 2) * oc;
      const cy = (t.y0 + t.h / 2) * oc;
      out.push(`<text class="ov-label" x="${f(cx)}" y="${f(cy)}" font-size="${f(size)}" text-anchor="middle" dominant-baseline="central">${esc(t.label)}</text>`);
    }
  }
  out.push('</svg>');
  return out.join('');
}

/** A tiny page locator for the header: the tile grid with the current page filled. */
export function locatorSvg(plan, current) {
  const nx = plan.xs.length;
  const ny = plan.ys.length;
  const cell = Math.min(5, 26 / nx, 12 / ny);
  const W = nx * cell;
  const H = ny * cell;
  const [ci, cj] = current.band;
  let tiles = '';
  for (let j = 0; j < ny; j++) {
    for (let i = 0; i < nx; i++) tiles += `<rect class="${i === ci && j === cj ? 'loc-on' : 'loc-off'}" x="${f(i * cell)}" y="${f(j * cell)}" width="${f(cell)}" height="${f(cell)}"/>`;
  }
  return `<svg class="locator" viewBox="0 0 ${f(W)} ${f(H)}" width="${f(W)}mm" height="${f(H)}mm" role="img" aria-label="${esc(`Part ${current.label} of ${letters(nx - 1)}${ny}`)}">${tiles}</svg>`;
}
