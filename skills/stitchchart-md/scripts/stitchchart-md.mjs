#!/usr/bin/env node
// stitchchart-md engine. Zero runtime dependencies. Node 20 or newer.
// The engine lives inside the skill folder, so a skill installed on its own
// (skills.sh or the plugin) carries the whole CLI.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { validate } from './lib/validate.mjs';
import { renderChart, renderPreview, planFor } from './lib/render.mjs';
import { decodeImage, imageToDoc } from './lib/image.mjs';
import { MODES } from './lib/pattern.mjs';
import { PAPERS, PAPER_IDS, DEFAULT_PAPER } from './lib/papers.mjs';
import { THEMES, THEME_IDS, DEFAULT_THEME } from './themes/index.mjs';

export const VERSION = '0.1.0';

const HELP = `stitchchart-md ${VERSION}: a pixel grid or text pattern to a printable stitch chart

Usage:
  stitchchart-md validate <pattern.json>
  stitchchart-md render   <pattern.json> [--theme <id>] [--paper a4|letter] [--out chart.html]
  stitchchart-md preview  <pattern.json> [--themes a,b] [--paper a4|letter] [--out previews.html]
  stitchchart-md import   <image.png|image.ppm> [--max-colors 16] [--mode cross-stitch|knitting] [--title "..."] [--out pattern.json]
  stitchchart-md pdf      <chart.html> [--out chart.pdf]      (needs Playwright)
  stitchchart-md themes
  stitchchart-md help | --version

Themes: ${THEME_IDS.join(', ')} (default ${DEFAULT_THEME})
Paper:  ${PAPER_IDS.join(', ')} (default ${DEFAULT_PAPER})
Options:
  --no-webfonts   Do not link Google Fonts; use local fonts only.

Exit codes: 0 ok, 1 invalid input or failed command, 2 usage error.
`;

const FLAGS = new Set(['help', 'version', 'no-webfonts', 'json']);

export function parseArgs(argv) {
  const out = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '-h') out.help = true;
    else if (a === '-v') out.version = true;
    else if (a.startsWith('--')) {
      const eq = a.indexOf('=');
      const key = eq === -1 ? a.slice(2) : a.slice(2, eq);
      if (eq !== -1) out[key] = a.slice(eq + 1);
      else if (!FLAGS.has(key) && argv[i + 1] !== undefined && !argv[i + 1].startsWith('--')) out[key] = argv[++i];
      else out[key] = true;
    } else out._.push(a);
  }
  return out;
}

class UsageError extends Error {}

function readDoc(file) {
  if (!file) throw new UsageError('Missing the pattern JSON file.');
  let text;
  try {
    text = fs.readFileSync(file, 'utf8');
  } catch (e) {
    throw new Error(`cannot read ${file}: ${e.code === 'ENOENT' ? 'no such file' : e.message}`);
  }
  try {
    return JSON.parse(text.charCodeAt(0) === 0xfeff ? text.slice(1) : text);
  } catch (e) {
    throw new Error(`${file} is not valid JSON: ${e.message}`);
  }
}

/** Validate and print warnings; throw with every error listed. */
function checked(file) {
  const doc = readDoc(file);
  const { errors, warnings } = validate(doc);
  for (const w of warnings) process.stderr.write(`warning: ${w}\n`);
  if (errors.length) {
    throw new Error(`${file}: ${errors.length} problem${errors.length > 1 ? 's' : ''}\n${errors.map((e) => `  - ${e}`).join('\n')}`);
  }
  return doc;
}

function write(out, content) {
  fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
  fs.writeFileSync(out, content);
}

/** JSON with one grid row per line, so the pattern stays readable and easy to edit. */
function formatDoc(doc) {
  const { grid, key, ...rest } = doc;
  const head = JSON.stringify(rest, null, 2).slice(0, -2);
  const keyLines = Object.entries(key).map(([k, v]) => `    ${JSON.stringify(k)}: ${JSON.stringify(v)}`);
  const rows = grid.map((r) => `    ${JSON.stringify(r)}`);
  return `${head},\n  "grid": [\n${rows.join(',\n')}\n  ],\n  "key": {\n${keyLines.join(',\n')}\n  }\n}\n`;
}

/** The output path next to the input: notes.json -> notes.html. */
const nextTo = (file, suffix) => path.join(path.dirname(file), path.basename(file).replace(/\.json$/i, '') + suffix);

function option(value, allowed, name) {
  if (value === undefined) return undefined;
  if (value === true || !allowed.includes(value)) throw new UsageError(`--${name} needs one of: ${allowed.join(', ')}`);
  return value;
}

export async function run(argv = process.argv.slice(2)) {
  const args = parseArgs(argv);
  const [cmd, file] = args._;
  if (args.version || cmd === 'version') return void process.stdout.write(`${VERSION}\n`);
  if (!cmd || args.help || cmd === 'help') return void process.stdout.write(HELP);
  const webfonts = !args['no-webfonts'];
  switch (cmd) {
    case 'validate': {
      checked(file);
      process.stdout.write(`ok: ${file} is valid\n`);
      return;
    }
    case 'render': {
      const doc = checked(file);
      const theme = option(args.theme, THEME_IDS, 'theme') || doc.theme || DEFAULT_THEME;
      const paper = option(args.paper, PAPER_IDS, 'paper') || doc.paper || DEFAULT_PAPER;
      const out = typeof args.out === 'string' ? args.out : nextTo(file, '.html');
      write(out, renderChart(doc, { theme, paper, webfonts }));
      const plan = planFor(doc, paper);
      const pages = plan.pages.length;
      process.stdout.write(`wrote ${out}: theme ${theme}, paper ${PAPERS[paper].label}, ${pages} page${pages === 1 ? '' : 's'}, cells ${plan.cell} mm\n`);
      return;
    }
    case 'import': {
      if (!file) throw new UsageError('Missing the image file (PNG or PPM).');
      const maxColors = args['max-colors'] === undefined ? 16 : Number(args['max-colors']);
      if (!Number.isInteger(maxColors) || maxColors < 1 || maxColors > 48) throw new UsageError('--max-colors needs a whole number from 1 to 48.');
      const mode = option(args.mode, MODES, 'mode') || 'cross-stitch';
      let buf;
      try {
        buf = fs.readFileSync(file);
      } catch (e) {
        throw new Error(`cannot read ${file}: ${e.code === 'ENOENT' ? 'no such file' : e.message}`);
      }
      const title = typeof args.title === 'string' ? args.title : path.basename(file).replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ');
      const doc = imageToDoc(decodeImage(buf, file), { maxColors, title, mode });
      const out = typeof args.out === 'string' ? args.out : file.replace(/\.[^.\\/]+$/, '') + '.json';
      const { errors } = validate(doc);
      if (errors.length) throw new Error(`the converted pattern is not valid:\n${errors.map((e) => `  - ${e}`).join('\n')}`);
      write(out, formatDoc(doc));
      const rows = doc.grid.length;
      process.stdout.write(`wrote ${out}: ${doc.grid[0].length} by ${rows} stitches, ${Object.keys(doc.key).filter((k) => !doc.key[k].blank).length} colours. Rename the colours in "key" before you render.\n`);
      return;
    }
    case 'preview': {
      const doc = checked(file);
      const themes = typeof args.themes === 'string' ? args.themes.split(',').map((s) => s.trim()).filter(Boolean) : THEME_IDS;
      for (const t of themes) option(t, THEME_IDS, 'themes');
      const paper = option(args.paper, PAPER_IDS, 'paper');
      const out = typeof args.out === 'string' ? args.out : nextTo(file, '-previews.html');
      write(out, renderPreview(doc, { themes, paper, webfonts }));
      process.stdout.write(`wrote ${out}: ${themes.length} theme preview${themes.length === 1 ? '' : 's'} (${themes.join(', ')})\n`);
      return;
    }
    case 'pdf': {
      if (!file) throw new UsageError('Missing the HTML file.');
      if (!fs.existsSync(file)) throw new Error(`cannot read ${file}: no such file`);
      const { htmlToPdf } = await import('./lib/pdf.mjs');
      const out = typeof args.out === 'string' ? args.out : file.replace(/\.html?$/i, '') + '.pdf';
      const { pages } = await htmlToPdf(file, out);
      process.stdout.write(`wrote ${out}: ${pages} page${pages === 1 ? '' : 's'}\n`);
      return;
    }
    case 'themes': {
      if (args.json) {
        const list = THEME_IDS.map((id) => ({ id, label: THEMES[id].label, mood: THEMES[id].mood }));
        process.stdout.write(JSON.stringify(list, null, 2) + '\n');
      } else {
        for (const id of THEME_IDS) process.stdout.write(`${id.padEnd(10)} ${THEMES[id].label}: ${THEMES[id].mood}\n`);
      }
      return;
    }
    default:
      throw new UsageError(`Unknown command "${cmd}".`);
  }
}

/** Run the CLI and turn errors into exit codes. */
export async function main(argv) {
  process.stdout.on('error', (e) => {
    if (e.code === 'EPIPE') process.exit(0);
    throw e;
  });
  try {
    await run(argv);
  } catch (e) {
    if (e instanceof UsageError) {
      process.stderr.write(`${e.message}\n\n${HELP}`);
      process.exitCode = 2;
    } else {
      process.stderr.write(`error: ${e.message}\n`);
      process.exitCode = 1;
    }
  }
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main();
}
