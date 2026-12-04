// CLI tests: run the real entry point as a user would and check exit codes and files.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { VERSION } from '../skills/stitchchart-md/scripts/stitchchart-md.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CLI = path.join(root, 'cli', 'stitchchart-md.mjs');
const ENGINE = path.join(root, 'skills', 'stitchchart-md', 'scripts', 'stitchchart-md.mjs');
const example = path.join(root, 'examples', 'strawberry-sampler.json');
const big = path.join(root, 'examples', 'quilt-stars.json');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'stitchchart-md-cli-'));
const run = (args, bin = CLI) => spawnSync(process.execPath, [bin, ...args], { encoding: 'utf8', cwd: tmp });
const write = (name, value) => {
  const p = path.join(tmp, name);
  fs.writeFileSync(p, typeof value === 'string' || Buffer.isBuffer(value) ? value : JSON.stringify(value));
  return p;
};
const small = { title: 'T', grid: ['.R', 'R.'], key: { '.': { blank: true }, R: { name: 'Red', color: '#c23' } } };

test('help and version', () => {
  const r = run(['help']);
  assert.equal(r.status, 0);
  assert.match(r.stdout, /Usage:/);
  assert.match(r.stdout, /import/);
  assert.equal(run([]).status, 0);
  assert.equal(run(['--version']).stdout.trim(), VERSION);
});

test('the wrapper and the engine inside the skill give the same result', () => {
  assert.equal(run(['themes'], ENGINE).stdout, run(['themes']).stdout);
  const list = JSON.parse(run(['themes', '--json']).stdout);
  assert.equal(list.length, 5);
  assert.ok(list.every((t) => t.id && t.label && t.mood));
});

test('validate: ok exits 0; a bad file exits 1 and lists every problem', () => {
  const ok = run(['validate', example]);
  assert.equal(ok.status, 0, ok.stderr);
  assert.match(ok.stdout, /is valid/);
  const bad = run(['validate', write('bad.json', { title: '', grid: ['xy'], key: { x: { name: 'X', color: '#fff' } }, theme: 'neon', extra: 1 })]);
  assert.equal(bad.status, 1);
  assert.match(bad.stderr, /4 problems/);
  assert.match(bad.stderr, /grid row 1, column 2: "y" is not in the key/);
  const broken = run(['validate', write('broken.json', '{ "title": ')]);
  assert.equal(broken.status, 1);
  assert.match(broken.stderr, /not valid JSON/);
  assert.match(run(['validate', 'missing.json']).stderr, /no such file/);
  const bom = run(['validate', write('bom.json', String.fromCharCode(0xfeff) + JSON.stringify(small))]);
  assert.equal(bom.status, 0, bom.stderr);
});

test('render writes the HTML file; theme and paper flags apply; the page count is reported', () => {
  const out = path.join(tmp, 'out', 'chart.html');
  const r = run(['render', example, '--theme', 'nordic', '--paper', 'letter', '--out', out]);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /theme nordic, paper US Letter, 1 page, cells/);
  const html = fs.readFileSync(out, 'utf8');
  assert.match(html, /class="sheet theme-nordic/);
  assert.match(html, /@page\{size:215.9mm 279.4mm/);
  const multi = run(['render', big, '--out', path.join(tmp, 'big.html')]);
  assert.match(multi.stdout, /5 pages/);
});

test('render defaults the output next to the input file', () => {
  const input = write('pattern.json', small);
  assert.equal(run(['render', input]).status, 0);
  assert.ok(fs.existsSync(path.join(tmp, 'pattern.html')));
  assert.ok(fs.existsSync(input), 'keeps the input');
});

test('render refuses an invalid pattern with exit 1', () => {
  const r = run(['render', write('badgrid.json', { ...small, grid: ['.R', 'Rz'] })]);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /"z" is not in the key/);
});

test('preview renders the chosen themes', () => {
  const out = path.join(tmp, 'prev.html');
  const r = run(['preview', example, '--themes', 'sampler,pixel', '--out', out]);
  assert.equal(r.status, 0, r.stderr);
  assert.equal((fs.readFileSync(out, 'utf8').match(/<figure/g) || []).length, 2);
  assert.equal(run(['preview', example, '--themes', 'sampler,neon']).status, 2);
});

test('import turns a PPM image into a pattern that validates and renders', () => {
  const ppm = write('dot.ppm', Buffer.concat([Buffer.from('P6\n3 2\n255\n'), Buffer.from([255, 0, 0, 0, 0, 255, 255, 0, 0, 0, 0, 255, 255, 0, 0, 255, 255, 255])]));
  const out = path.join(tmp, 'dot-pattern.json');
  const r = run(['import', ppm, '--title', 'Dots', '--out', out, '--max-colors', '3']);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /3 by 2 stitches, 3 colours/);
  const doc = JSON.parse(fs.readFileSync(out, 'utf8'));
  assert.equal(doc.title, 'Dots');
  assert.equal(doc.grid.length, 2);
  assert.equal(run(['validate', out]).status, 0);
  assert.equal(run(['render', out]).status, 0);
  const knit = run(['import', ppm, '--mode', 'knitting', '--out', path.join(tmp, 'k.json')]);
  assert.equal(JSON.parse(fs.readFileSync(path.join(tmp, 'k.json'), 'utf8')).mode, knit.status === 0 ? 'knitting' : '');
});

test('import errors: wrong file, missing file, bad flags', () => {
  const r = run(['import', write('notimage.png', 'hello')]);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /not a PNG or PPM/);
  assert.match(run(['import', 'nope.png']).stderr, /no such file/);
  assert.equal(run(['import']).status, 2);
  assert.equal(run(['import', 'x.png', '--max-colors', '99']).status, 2);
  assert.equal(run(['import', 'x.png', '--mode', 'weaving']).status, 2);
});

test('usage errors exit 2', () => {
  assert.equal(run(['bogus']).status, 2);
  assert.equal(run(['render']).status, 2);
  assert.equal(run(['render', example, '--theme', 'neon']).status, 2);
  assert.equal(run(['render', example, '--paper']).status, 2);
  assert.equal(run(['render', example, '--paper', 'a6']).status, 2);
  assert.equal(run(['pdf']).status, 2);
});

test('pdf of a missing file exits 1 with a clear message', () => {
  const r = run(['pdf', 'nope.html']);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /no such file/);
});
