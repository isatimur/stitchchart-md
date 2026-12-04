// Render a pattern to one self-contained HTML file: a stack of print-ready sheets.
// The sheet size matches the paper (@page), and a small inline script shrinks any
// text block that overflows its box (data-fit="ok" on <html> when nothing does).

import { esc, langDir, notesToHtml } from './text.mjs';
import { PAPERS, DEFAULT_PAPER } from './papers.mjs';
import { THEMES, THEME_IDS, DEFAULT_THEME } from '../themes/index.mjs';
import { buildModel } from './pattern.mjs';
import { labelsFor, fill } from './labels.mjs';
import {
  planPattern, M, FOOT, GAP, KEY_TITLE, KEY_ROW, KEY_TOTAL, SIDE_KEY_W, LEG_TITLE, LEG_ROW,
  keyColumns, legendColumns, keyHeight, notesHeight, legendHeight, letters,
} from './layout.mjs';
import { chartSvg, overviewSvg, locatorSvg, swatch, symbolDefs, rowNumber, colNumber } from './chart.mjs';

const BASE_CSS = `
*{box-sizing:border-box;margin:0;padding:0}
html{-webkit-print-color-adjust:exact;print-color-adjust:exact;-webkit-text-size-adjust:100%}
body{background:#d9d8d3;min-height:100vh}
.sheets{display:flex;flex-direction:column;align-items:center;gap:28px;padding:32px 16px}
.sheet{position:relative;flex:none;width:var(--w);height:var(--h);padding:var(--m);overflow:hidden;display:flex;flex-direction:column;
  box-shadow:0 1px 2px rgba(0,0,0,.1),0 16px 40px rgba(0,0,0,.18);font-size:10pt;overflow-wrap:anywhere}
.sheet svg{display:block;direction:ltr}
.sheet svg.defs{position:absolute;width:0;height:0}
.fit{font-size:calc(var(--fs,1)*10pt)}
.sh-head{flex:none;height:var(--hd);display:flex;justify-content:space-between;align-items:stretch;gap:6mm}
.sh-titles{flex:1 1 auto;min-width:0;height:100%;overflow:hidden;display:flex;flex-direction:column;justify-content:flex-end}
.sh-body{flex:1 1 auto;min-height:0;display:flex;flex-direction:column;align-items:center;gap:${GAP}mm;overflow:hidden}
.sh-body.place-below{justify-content:center}
.sh-body.place-side{flex-direction:row;align-items:center;justify-content:center}
.sh-foot{flex:none;height:${FOOT}mm;display:flex;justify-content:space-between;align-items:flex-end;gap:6mm}
.sh-foot .foot-note{min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.sh-foot .foot-page{flex:none;white-space:nowrap}
.locator{flex:none;align-self:flex-end}
.chart-wrap{flex:none}
.chart text{font-family:inherit}
.chart .glyph{font-family:inherit;font-weight:700}
.key{flex:none;overflow:hidden}
.key-head{height:${KEY_TITLE}mm;display:flex;align-items:baseline;justify-content:space-between;gap:4mm}
.key-grid{list-style:none;display:grid;grid-template-columns:repeat(var(--kc),minmax(0,1fr));grid-auto-rows:${KEY_ROW}mm;column-gap:6mm}
.key-row{display:grid;grid-template-columns:6mm minmax(0,1fr) auto;column-gap:2.6mm;align-items:center;min-height:0}
.key-row .sw{width:6mm;height:6mm}
.key-text{min-width:0;display:flex;flex-direction:column;justify-content:center}
.key-name{max-height:2.3em;overflow:hidden;line-height:1.14;font-size:.88em}
.key-code{font-size:.7em;line-height:1.2;opacity:.75;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.key-count{font-size:.88em;font-variant-numeric:tabular-nums;white-space:nowrap}
.key-total{height:${KEY_TOTAL}mm;display:flex;align-items:flex-end;justify-content:space-between}
.notes{padding-top:2mm;font-size:.88em;line-height:1.45}
.notes p+p,.notes p+ul,.notes ul+p{margin-top:1.4mm}
.notes ul{list-style:none}
.notes li{padding-inline-start:1.2em;position:relative}
.notes li::before{content:"–";position:absolute;inset-inline-start:0}
.legend{flex:none;overflow:hidden}
.legend-title{height:${LEG_TITLE}mm;display:flex;align-items:flex-end}
.legend ul{list-style:none;display:grid;grid-template-columns:repeat(var(--lc),minmax(0,1fr));grid-auto-rows:${LEG_ROW}mm;column-gap:3mm}
.legend li{display:flex;align-items:center;gap:1.8mm;min-width:0;font-size:.78em;line-height:1.1}
.legend .sw{flex:none;width:4.2mm;height:4.2mm}
.legend li span{min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.map{flex:none;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2mm}
.map-caption{font-size:.78em;text-align:center;max-width:150mm;line-height:1.35}
.overlap rect{fill:url(#sc-hatch)}
.ov-tile2{fill:none;stroke:#fff;stroke-width:.16}
.place-cover{padding-top:4mm}
.sw{flex:none;overflow:visible}
.sw-edge{stroke:currentColor;stroke-opacity:.35;stroke-width:.04}
.preview{display:flex;flex-direction:column;align-items:center;gap:12px}
.previews{display:flex;flex-wrap:wrap;justify-content:center;gap:28px;padding:32px 16px}
.pv{flex:none;width:calc(var(--w)*.5);height:calc(var(--h)*.5);overflow:hidden;box-shadow:0 1px 2px rgba(0,0,0,.1),0 16px 40px rgba(0,0,0,.18)}
.pv .sheet{transform:scale(.5);transform-origin:0 0;box-shadow:none}
.preview figcaption{font:500 14px/1.3 system-ui,-apple-system,"Segoe UI",sans-serif;color:#26282c;text-align:center}
.preview figcaption span{color:#5f6368;font-weight:400}
@media screen and (max-width:820px){.sheets{zoom:.42;padding:16px 4px}}
@media print{
  html,body{background:none}
  .sheets,.previews{display:block;padding:0}
  .sheet{box-shadow:none;break-after:page;page-break-after:always;height:calc(var(--h) - .3mm)}
  .sheet:last-child{break-after:auto;page-break-after:auto}
}`;

const FIT_SCRIPT = `(function(){function over(el){if(el.scrollHeight>el.clientHeight+1||el.scrollWidth>el.clientWidth+1)return true;var c=el.querySelectorAll('[data-clip]');for(var i=0;i<c.length;i++){if(c[i].scrollHeight>c[i].clientHeight+1)return true}return false}
function fit(){var bad=0,min=1;document.querySelectorAll('.fit').forEach(function(el){var s=1;el.style.setProperty('--fs','1');while(over(el)&&s>0.5){s=Math.round((s-0.04)*100)/100;el.style.setProperty('--fs',String(s))}el.setAttribute('data-scale',String(s));if(s<min)min=s;if(over(el))bad++});document.documentElement.setAttribute('data-min-scale',String(min));document.documentElement.setAttribute('data-fit',bad?'overflow':'ok')}
fit();if(document.fonts&&document.fonts.ready)document.fonts.ready.then(fit);addEventListener('load',fit);addEventListener('beforeprint',fit);})();`;

function pickTheme(id) {
  const theme = THEMES[id];
  if (!theme) throw new Error(`unknown theme "${id}"; use one of: ${THEME_IDS.join(', ')}`);
  return theme;
}

function pickPaper(id) {
  const paper = PAPERS[id];
  if (!paper) throw new Error(`unknown paper "${id}"; use one of: ${Object.keys(PAPERS).join(', ')}`);
  return paper;
}

function fontLink(themes) {
  const families = [...new Set(themes.flatMap((t) => t.fonts || []))];
  if (!families.length) return '';
  return `<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?${families.map((f) => `family=${f}`).join('&amp;')}&amp;display=swap">`;
}

const num = (n) => n.toLocaleString('en-US');
const kindName = (model, L) => (model.mode === 'knitting' ? L.knitting : L.crossStitch);
const colourCount = (n, L) => fill(n === 1 ? L.colour1 : L.colourN, { n: num(n) });

function metaLine(model, doc, L) {
  const parts = [kindName(model, L), fill(L.size, { cols: model.cols, rows: model.rows }), colourCount(model.used.length, L), fill(L.stitchesInAll, { n: num(model.total) })];
  if (doc.fabric) parts.push(doc.fabric);
  return parts.map(esc).join('<i> · </i>');
}

function range(a, b, L) {
  return a === b ? String(a) : fill(L.range, { a: Math.min(a, b), b: Math.max(a, b) });
}

function keyBlock(model, theme, doc, plan, widthMm, side = false) {
  const L = labelsFor(doc.lang, doc.labels);
  const n = model.used.length;
  const kc = side ? 1 : keyColumns(widthMm);
  const notes = plan.notes;
  const nh = notesHeight(notes, widthMm);
  const h = (side ? KEY_TITLE + n * KEY_ROW + KEY_TOTAL : keyHeight(n, widthMm)) + nh;
  const rows = model.used
    .map((e) => {
      const sub = [e.code, e.stitch ? e.stitch : ''].filter(Boolean).join(' · ');
      return `<li class="key-row">${swatch(e, theme.fills, 6)}<span class="key-text"><span class="key-name" dir="auto" data-clip>${esc(e.name)}</span><span class="key-code" dir="auto">${esc(sub)}</span></span><span class="key-count">${num(e.count)}</span></li>`;
    })
    .join('');
  const noteHtml = notes.length ? `<div class="notes">${notes.map((t) => notesToHtml(t)).join('')}</div>` : '';
  return `<section class="key fit" style="--kc:${kc};width:${widthMm}mm;height:${h}mm" aria-label="${esc(L.key)}">
<div class="key-head"><h2 class="key-title">${esc(L.key)}</h2><p class="key-sub">${esc(colourCount(n, L))} · ${esc(L.perColour)}</p></div>
<ul class="key-grid">${rows}</ul>
<p class="key-total"><span>${esc(L.total)}</span><b>${num(model.total)}</b></p>
${noteHtml}
</section>`;
}

function legend(model, theme, win, plan, L) {
  const present = new Set();
  for (let j = 0; j < win.h; j++) for (let i = 0; i < win.w; i++) present.add(model.cells[win.y0 + j][win.x0 + i]);
  const list = model.used.filter((e) => present.has(e.id));
  const lc = legendColumns(plan.bodyW);
  const items = list
    .map((e) => `<li>${swatch(e, theme.fills, 4.2)}<span dir="auto">${esc(e.name)} <small>${esc(e.code)}</small></span></li>`)
    .join('');
  return `<div class="legend" style="--lc:${lc};width:${plan.bodyW}mm;height:${plan.legH}mm"><p class="legend-title">${esc(L.legendTitle)}</p><ul>${items}</ul></div>`;
}

function head(model, doc, plan, page, index) {
  const L = labelsFor(doc.lang, doc.labels);
  const first = page.head > 20;
  const loc = page.kind === 'chart' ? locatorSvg(plan, page) : '';
  let titles;
  if (first) {
    titles = `${doc.kicker ? `<p class="kicker" dir="auto">${esc(doc.kicker)}</p>` : ''}<h1 class="title" dir="auto">${esc(doc.title)}</h1><p class="meta">${metaLine(model, doc, L)}</p>`;
  } else {
    const sub =
      page.kind === 'chart'
        ? `${esc(fill(L.part, { label: page.label, total: `${letters(plan.xs.length - 1)}${plan.ys.length}` }))}<i> · </i>${esc(fill(L.rows, { range: range(rowNumber(model, page.y0), rowNumber(model, page.y0 + page.h - 1), L) }))}<i> · </i>${esc(fill(L.stitches, { range: range(colNumber(model, page.x0), colNumber(model, page.x0 + page.w - 1), L) }))}`
        : `${esc(kindName(model, L))}<i> · </i>${esc(L.keyShort)}`;
    titles = `<p class="title" dir="auto">${esc(doc.title)}</p><p class="meta">${sub}</p>`;
  }
  return `<header class="sh-head${first ? '' : ' compact'}"><div class="sh-titles fit">${titles}</div>${loc}</header>`;
}

function body(model, theme, doc, plan, page) {
  const fills = theme.fills;
  if (page.kind === 'single') {
    const svg = chartSvg(model, { x0: 0, y0: 0, w: model.cols, h: model.rows }, { cell: plan.cell, fills });
    if (page.place === 'side') {
      return `<div class="sh-body place-side"><div class="chart-wrap">${svg}</div>${keyBlock(model, theme, doc, plan, SIDE_KEY_W, true)}</div>`;
    }
    return `<div class="sh-body place-below"><div class="chart-wrap">${svg}</div>${keyBlock(model, theme, doc, plan, plan.bodyW)}</div>`;
  }
  if (page.kind === 'cover') {
    const keyH = page.withKey ? keyHeight(model.used.length, plan.bodyW) + notesHeight(plan.notes, plan.bodyW) : 0;
    const capH = 12;
    const mapH = page.mapH - capH - 4;
    const map = overviewSvg(model, plan, { maxW: plan.bodyW, maxH: Math.max(20, mapH), fills });
    const L = labelsFor(doc.lang, doc.labels);
    const cap = fill(L.mapCaption, {
      parts: plan.pages.filter((p) => p.kind === 'chart').length,
      overlap: fill(plan.overlap === 1 ? L.overlap1 : L.overlapN, { n: plan.overlap }),
    });
    return `<div class="sh-body place-cover"><div class="map">${map}<p class="map-caption">${esc(cap)}</p></div>${page.withKey ? keyBlock(model, theme, doc, plan, plan.bodyW) : ''}</div>`;
  }
  if (page.kind === 'key') {
    return `<div class="sh-body place-key">${keyBlock(model, theme, doc, plan, plan.bodyW)}</div>`;
  }
  const win = { x0: page.x0, y0: page.y0, w: page.w, h: page.h, ovX: page.ovX, ovY: page.ovY };
  return `<div class="sh-body place-chart"><div class="chart-wrap">${chartSvg(model, win, { cell: plan.cell, fills })}</div>${legend(model, theme, win, plan, labelsFor(doc.lang, doc.labels))}</div>`;
}

function sheets(doc, model, theme, plan) {
  const { paper } = plan;
  const total = plan.pages.length;
  const L = labelsFor(doc.lang, doc.labels);
  return plan.pages
    .map((page, i) => {
      const foot = doc.footer ? `<span class="foot-note" dir="auto">${esc(doc.footer)}</span>` : '<span class="foot-note"></span>';
      return `<section class="sheet theme-${theme.id} kind-${page.kind}" style="--w:${paper.w}mm;--h:${paper.h}mm;--m:${M}mm;--hd:${page.head}mm" data-page="${i + 1}">
${head(model, doc, plan, page, i)}
${body(model, theme, doc, plan, page)}
<footer class="sh-foot">${foot}<span class="foot-page">${total > 1 ? esc(fill(L.page, { n: i + 1, total })) : ''}</span></footer>
</section>`;
    })
    .join('\n');
}

function page({ doc, themes, paper, main, model, webfonts, previews }) {
  const lang = doc.lang || 'en';
  return `<!doctype html>
<html lang="${esc(lang)}" dir="${langDir(lang)}" data-fit="pending">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(doc.title)}</title>
${webfonts ? fontLink(themes) : ''}
<style>
@page{size:${paper.w}mm ${paper.h}mm;margin:0}
:root{--page-w:${paper.w}mm;--page-h:${paper.h}mm}
${BASE_CSS}
${themes.map((t) => t.css).join('\n')}
</style>
</head>
<body>
${symbolDefs(model)}
<main class="${previews ? 'previews' : 'sheets'}">
${main}
</main>
<script>${FIT_SCRIPT}</script>
</body>
</html>
`;
}

/** The page plan for a document, for the CLI and the print check. */
export function planFor(doc, paper) {
  const model = buildModel(doc);
  return planPattern(model, doc, paper || doc.paper || DEFAULT_PAPER);
}

/** Render the whole pattern. Options override the document's theme and paper. */
export function renderChart(doc, { theme, paper, webfonts = true } = {}) {
  const t = pickTheme(theme || doc.theme || DEFAULT_THEME);
  const p = pickPaper(paper || doc.paper || DEFAULT_PAPER);
  const model = buildModel(doc);
  const plan = planPattern(model, doc, paper || doc.paper || DEFAULT_PAPER);
  return page({ doc, themes: [t], paper: p, main: sheets(doc, model, t, plan), model, webfonts });
}

/** The first sheet in several themes, side by side, for the user to pick one. */
export function renderPreview(doc, { themes = THEME_IDS, paper, webfonts = true } = {}) {
  const list = themes.map(pickTheme);
  const p = pickPaper(paper || doc.paper || DEFAULT_PAPER);
  const model = buildModel(doc);
  const plan = planPattern(model, doc, paper || doc.paper || DEFAULT_PAPER);
  const first = { ...plan, pages: plan.pages.slice(0, 1) };
  const L = labelsFor(doc.lang, doc.labels);
  const main = list
    .map((t) => `<figure class="preview"><div class="pv" style="--w:${p.w}mm;--h:${p.h}mm">${sheets(doc, model, t, first).replace(esc(fill(L.page, { n: 1, total: 1 })), esc(fill(L.pageOnly, { n: 1 })))}</div><figcaption>${esc(t.id)} <span>· ${esc(t.label)}</span></figcaption></figure>`)
    .join('\n');
  return page({ doc, themes: list, paper: p, main, model, webfonts, previews: true });
}
