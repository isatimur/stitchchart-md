// Read a small image with no dependencies and turn it into a pattern document.
// Formats: PPM (P3 text, P6 binary) and PNG (not interlaced) via node:zlib.
// A pixel becomes one stitch. Colours are merged until at most maxColors remain.

import zlib from 'node:zlib';
import { MAX_SIDE } from './pattern.mjs';

/** { width, height, data } with data as RGBA bytes. */
export function decodeImage(buf, name = 'image') {
  if (buf.length > 8 && buf.readUInt32BE(0) === 0x89504e47) return decodePng(buf, name);
  if (buf.length > 2 && buf[0] === 0x50 && (buf[1] === 0x33 || buf[1] === 0x36)) return decodePpm(buf, name);
  throw new Error(`${name}: not a PNG or PPM file. Save the image as PNG, or as PPM (P3 or P6)`);
}

function decodePpm(buf, name) {
  const binary = buf[1] === 0x36;
  let pos = 2;
  const token = () => {
    for (;;) {
      while (pos < buf.length && /\s/.test(String.fromCharCode(buf[pos]))) pos++;
      if (buf[pos] === 0x23) while (pos < buf.length && buf[pos] !== 0x0a) pos++;
      else break;
    }
    let s = '';
    while (pos < buf.length && !/\s/.test(String.fromCharCode(buf[pos]))) s += String.fromCharCode(buf[pos++]);
    return s;
  };
  const width = Number(token());
  const height = Number(token());
  const max = Number(token());
  if (!(width > 0 && height > 0 && max > 0 && max < 65536)) throw new Error(`${name}: the PPM header is not valid`);
  checkSize(width, height, name);
  const wide = max > 255;
  const data = new Uint8Array(width * height * 4);
  const scale = (v) => Math.round((v * 255) / max);
  if (binary) {
    pos++; // one whitespace byte after the header
    const need = width * height * 3 * (wide ? 2 : 1);
    if (buf.length - pos < need) throw new Error(`${name}: the PPM file is cut short`);
    for (let i = 0; i < width * height * 3; i++) {
      const v = wide ? buf.readUInt16BE(pos + i * 2) : buf[pos + i];
      data[Math.floor(i / 3) * 4 + (i % 3)] = scale(v);
    }
  } else {
    for (let i = 0; i < width * height * 3; i++) {
      const t = token();
      if (t === '') throw new Error(`${name}: the PPM file is cut short`);
      data[Math.floor(i / 3) * 4 + (i % 3)] = scale(Number(t));
    }
  }
  for (let i = 3; i < data.length; i += 4) data[i] = 255;
  return { width, height, data };
}

function checkSize(width, height, name) {
  if (width > MAX_SIDE || height > MAX_SIDE) {
    throw new Error(`${name}: ${width} by ${height} pixels is too big for a chart (limit ${MAX_SIDE} by ${MAX_SIDE}). Shrink the image so one pixel is one stitch`);
  }
}

function decodePng(buf, name) {
  let pos = 8;
  let ihdr = null;
  let plte = null;
  let trns = null;
  const idat = [];
  while (pos + 8 <= buf.length) {
    const len = buf.readUInt32BE(pos);
    const type = buf.toString('latin1', pos + 4, pos + 8);
    const chunk = buf.subarray(pos + 8, pos + 8 + len);
    if (type === 'IHDR') ihdr = chunk;
    else if (type === 'PLTE') plte = chunk;
    else if (type === 'tRNS') trns = chunk;
    else if (type === 'IDAT') idat.push(chunk);
    else if (type === 'IEND') break;
    pos += 12 + len;
  }
  if (!ihdr || !idat.length) throw new Error(`${name}: the PNG file is damaged`);
  const width = ihdr.readUInt32BE(0);
  const height = ihdr.readUInt32BE(4);
  const depth = ihdr[8];
  const ctype = ihdr[9];
  if (ihdr[12] !== 0) throw new Error(`${name}: interlaced PNG is not supported. Re-save the image without interlacing`);
  checkSize(width, height, name);
  const channels = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 }[ctype];
  if (!channels || ![1, 2, 4, 8, 16].includes(depth)) throw new Error(`${name}: this PNG type is not supported (colour type ${ctype}, depth ${depth})`);
  if (ctype === 3 && !plte) throw new Error(`${name}: the PNG palette is missing`);
  const bits = channels * depth;
  const bpp = Math.max(1, bits >> 3);
  const stride = Math.ceil((width * bits) / 8);
  let raw;
  try {
    raw = zlib.inflateSync(Buffer.concat(idat));
  } catch {
    throw new Error(`${name}: the PNG data is damaged`);
  }
  if (raw.length < (stride + 1) * height) throw new Error(`${name}: the PNG data is cut short`);

  // Undo the row filters.
  const px = Buffer.alloc(stride * height);
  for (let y = 0; y < height; y++) {
    const ft = raw[y * (stride + 1)];
    const src = y * (stride + 1) + 1;
    const dst = y * stride;
    for (let x = 0; x < stride; x++) {
      const a = x >= bpp ? px[dst + x - bpp] : 0;
      const b = y > 0 ? px[dst - stride + x] : 0;
      const c = x >= bpp && y > 0 ? px[dst - stride + x - bpp] : 0;
      let v = raw[src + x];
      if (ft === 1) v += a;
      else if (ft === 2) v += b;
      else if (ft === 3) v += (a + b) >> 1;
      else if (ft === 4) {
        const p = a + b - c;
        const pa = Math.abs(p - a);
        const pb = Math.abs(p - b);
        const pc = Math.abs(p - c);
        v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
      } else if (ft !== 0) throw new Error(`${name}: the PNG uses an unknown row filter`);
      px[dst + x] = v & 255;
    }
  }

  // Read one sample (any depth) and return it on a 0..255 scale, or the raw index for a palette.
  const sample = (y, idx) => {
    const rowStart = y * stride;
    if (depth === 8) return px[rowStart + idx];
    if (depth === 16) return px[rowStart + idx * 2];
    const bitPos = idx * depth;
    const byte = px[rowStart + (bitPos >> 3)];
    return (byte >> (8 - depth - (bitPos & 7))) & ((1 << depth) - 1);
  };
  const maxv = (1 << Math.min(depth, 8)) - 1;
  const data = new Uint8Array(width * height * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const o = (y * width + x) * 4;
      if (ctype === 3) {
        const i = sample(y, x);
        data[o] = plte[i * 3];
        data[o + 1] = plte[i * 3 + 1];
        data[o + 2] = plte[i * 3 + 2];
        data[o + 3] = trns && i < trns.length ? trns[i] : 255;
      } else if (ctype === 0 || ctype === 4) {
        const g = Math.round((sample(y, x * channels) * 255) / maxv);
        data[o] = data[o + 1] = data[o + 2] = g;
        data[o + 3] = ctype === 4 ? sample(y, x * channels + 1) : 255;
      } else {
        data[o] = sample(y, x * channels);
        data[o + 1] = sample(y, x * channels + 1);
        data[o + 2] = sample(y, x * channels + 2);
        data[o + 3] = ctype === 6 ? sample(y, x * channels + 3) : 255;
      }
    }
  }
  return { width, height, data };
}

// A small set of plain colour names. Our own list: not a thread or yarn range.
const NAMES = [
  ['Black', 20, 20, 24], ['Charcoal', 70, 72, 78], ['Grey', 138, 140, 146], ['Silver', 200, 202, 206], ['White', 250, 250, 248], ['Ivory', 240, 232, 210],
  ['Red', 200, 40, 44], ['Dark red', 130, 24, 36], ['Rose', 232, 130, 150], ['Pink', 244, 190, 204], ['Coral', 240, 110, 90], ['Orange', 240, 140, 30],
  ['Gold', 232, 184, 40], ['Yellow', 248, 224, 70], ['Lime', 160, 205, 60], ['Green', 50, 150, 70], ['Dark green', 20, 80, 50], ['Teal', 30, 140, 140],
  ['Sky blue', 120, 190, 235], ['Blue', 40, 100, 200], ['Navy', 24, 40, 100], ['Purple', 120, 60, 160], ['Lilac', 190, 160, 220], ['Brown', 120, 76, 44],
  ['Tan', 205, 165, 115], ['Sand', 228, 208, 170], ['Skin', 240, 200, 170],
];
const CHARS = [...'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz0123456789'];
const hex = (r, g, b) => '#' + [r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('');
const dist = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;

function nameFor(c) {
  let best = NAMES[0];
  for (const n of NAMES) if (dist(c, n.slice(1)) < dist(c, best.slice(1))) best = n;
  return best[0];
}

/**
 * Turn an image into a pattern document.
 * Pixels with alpha under 128 become blank cells (".").
 */
export function imageToDoc(img, { maxColors = 16, title = 'Untitled chart', mode = 'cross-stitch' } = {}) {
  const { width, height, data } = img;
  const counts = new Map();
  const coarse = new Set();
  for (let i = 0; i < width * height; i++) if (data[i * 4 + 3] >= 128) coarse.add((data[i * 4] << 16) | (data[i * 4 + 1] << 8) | data[i * 4 + 2]);
  const bucket = coarse.size > 256 ? (v) => (v & 0xf8) | 4 : (v) => v;
  for (let i = 0; i < width * height; i++) {
    if (data[i * 4 + 3] < 128) continue;
    const k = (bucket(data[i * 4]) << 16) | (bucket(data[i * 4 + 1]) << 8) | bucket(data[i * 4 + 2]);
    counts.set(k, (counts.get(k) || 0) + 1);
  }
  const rgbOf = (k) => [(k >> 16) & 255, (k >> 8) & 255, k & 255];
  const limit = Math.max(1, Math.min(maxColors, CHARS.length));
  const merged = new Map(); // original colour -> colour it became
  while (counts.size > limit) {
    let rare = null;
    for (const [k, n] of counts) if (rare === null || n < counts.get(rare)) rare = k;
    let near = null;
    let nd = Infinity;
    for (const k of counts.keys()) {
      if (k === rare) continue;
      const d = dist(rgbOf(rare), rgbOf(k));
      if (d < nd) [near, nd] = [k, d];
    }
    counts.set(near, counts.get(near) + counts.get(rare));
    counts.delete(rare);
    for (const [from, to] of merged) if (to === rare) merged.set(from, near);
    merged.set(rare, near);
  }
  const ordered = [...counts.entries()].sort((a, b) => b[1] - a[1]);
  const idFor = new Map(ordered.map(([k], i) => [k, CHARS[i]]));
  const key = {};
  const used = new Map();
  ordered.forEach(([k], i) => {
    const c = rgbOf(k);
    let name = nameFor(c);
    const n = (used.get(name) || 0) + 1;
    used.set(name, n);
    if (n > 1) name += ` ${n}`;
    key[CHARS[i]] = { name, code: 'C' + String(i + 1).padStart(2, '0'), color: hex(...c) };
  });
  let hasBlank = false;
  const grid = [];
  for (let y = 0; y < height; y++) {
    let row = '';
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      if (data[i + 3] < 128) {
        row += '.';
        hasBlank = true;
        continue;
      }
      let k = (bucket(data[i]) << 16) | (bucket(data[i + 1]) << 8) | bucket(data[i + 2]);
      if (merged.has(k)) k = merged.get(k);
      row += idFor.get(k);
    }
    grid.push(row);
  }
  if (hasBlank) key['.'] = { blank: true };
  return { title, mode, grid, key };
}
