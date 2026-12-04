// Build the website assets from the real engine. Never hand-draw a sample.
//   site/examples/<example>-<theme>.html  every example in every theme
//   site/shots/theme-<theme>.jpg           the showcase example in each theme
//   site/shots/ex-<example>.jpg            every example in its own theme (first sheet)
//   site/sitemap.xml                       the home page plus every example page
// Run: npm run site            (shots need Playwright; skip them with --no-shots)
import { readdirSync, readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderChart } from '../skills/stitchchart-md/scripts/lib/render.mjs';
import { validate } from '../skills/stitchchart-md/scripts/lib/validate.mjs';
import { THEME_IDS } from '../skills/stitchchart-md/scripts/themes/index.mjs';

const SITE_URL = 'https://isatimur.github.io/stitchchart-md/';
const SHOWCASE = 'strawberry-sampler';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const site = path.join(root, 'site');
const exDir = path.join(site, 'examples');
const shotDir = path.join(site, 'shots');
rmSync(exDir, { recursive: true, force: true });
for (const d of [exDir, shotDir]) mkdirSync(d, { recursive: true });

const examples = readdirSync(path.join(root, 'examples')).filter((f) => f.endsWith('.json')).sort();
const pages = [];
const docs = {};
for (const file of examples) {
  const name = path.basename(file, '.json');
  const doc = JSON.parse(readFileSync(path.join(root, 'examples', file), 'utf8'));
  const { errors } = validate(doc);
  if (errors.length) throw new Error(`${file}: ${errors.join('; ')}`);
  docs[name] = doc;
  for (const theme of THEME_IDS) {
    const out = path.join(exDir, `${name}-${theme}.html`);
    writeFileSync(out, renderChart(doc, { theme }));
    pages.push({ out, name, theme });
  }
}
console.log(`rendered ${pages.length} pages into site/examples/`);

const today = new Date().toISOString().slice(0, 10);
const urls = [`  <url><loc>${SITE_URL}</loc><lastmod>${today}</lastmod></url>`]
  .concat(pages.map((p) => `  <url><loc>${SITE_URL}examples/${path.basename(p.out)}</loc></url>`));
writeFileSync(
  path.join(site, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`,
);
console.log(`wrote site/sitemap.xml: ${urls.length} URLs`);

if (!process.argv.includes('--no-shots')) {
  const { loadPlaywright, openCard } = await import('./load-playwright.mjs');
  const { chromium } = loadPlaywright();
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 900, height: 1200 }, deviceScaleFactor: 1.5 });
  const jobs = [
    ...THEME_IDS.map((t) => ({ name: SHOWCASE, theme: t, target: `theme-${t}.jpg` })),
    ...Object.keys(docs).map((n) => ({ name: n, theme: docs[n].theme || 'sampler', target: `ex-${n}.jpg` })),
  ];
  for (const j of jobs) {
    const file = path.join(exDir, `${j.name}-${j.theme}.html`);
    await openCard(page, file);
    const fit = await page.evaluate(() => document.documentElement.dataset.fit);
    if (fit !== 'ok') throw new Error(`${file}: a text block does not fit its box`);
    await (await page.$('.sheet')).screenshot({ path: path.join(shotDir, j.target), type: 'jpeg', quality: 84 });
    console.log(`shot site/shots/${j.target}`);
  }
  await browser.close();
}
