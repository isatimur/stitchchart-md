// Chart symbols. Each one is a filled path inside a 0..1 box, so it scales to
// any cell size and prints sharp. Fill only: no strokes to scale.

const circle = (cx, cy, r) => `M${cx + r} ${cy}A${r} ${r} 0 1 1 ${cx - r} ${cy}A${r} ${r} 0 1 1 ${cx + r} ${cy}Z`;
const holeCircle = (cx, cy, r) => `M${cx + r} ${cy}A${r} ${r} 0 1 0 ${cx - r} ${cy}A${r} ${r} 0 1 0 ${cx + r} ${cy}Z`;

export const SYMBOLS = {
  disc: { d: circle(0.5, 0.5, 0.33) },
  cross: { d: 'M.18 .3L.3 .18L.5 .38L.7 .18L.82 .3L.62 .5L.82 .7L.7 .82L.5 .62L.3 .82L.18 .7L.38 .5Z' },
  ring: { d: circle(0.5, 0.5, 0.35) + holeCircle(0.5, 0.5, 0.19), rule: 'evenodd' },
  square: { d: 'M.2 .2H.8V.8H.2Z' },
  up: { d: 'M.5 .15L.86 .8H.14Z' },
  plus: { d: 'M.42 .14H.58V.42H.86V.58H.58V.86H.42V.58H.14V.42H.42Z' },
  diamond: { d: 'M.5 .1L.9 .5L.5 .9L.1 .5Z' },
  down: { d: 'M.14 .2H.86L.5 .85Z' },
  frame: { d: 'M.18 .18H.82V.82H.18Z M.34 .34V.66H.66V.34Z', rule: 'evenodd' },
  star: { d: 'M.5 .12L.6 .4L.9 .41L.67 .6L.74 .88L.5 .72L.26 .88L.33 .6L.1 .41L.4 .4Z' },
  slash: { d: 'M.72 .14L.86 .28L.28 .86L.14 .72Z' },
  backslash: { d: 'M.28 .14L.14 .28L.72 .86L.86 .72Z' },
  dash: { d: 'M.12 .41H.88V.59H.12Z' },
  bar: { d: 'M.41 .12H.59V.88H.41Z' },
  chevron: { d: 'M.12 .66L.5 .26L.88 .66L.76 .78L.5 .52L.24 .78Z' },
  half: { d: 'M.5 .17A.33 .33 0 0 0 .5 .83Z' },
  hash: { d: 'M.34 .12H.46V.88H.34Z M.54 .12H.66V.88H.54Z M.12 .34H.88V.46H.12Z M.12 .54H.88V.66H.12Z' },
  bowtie: { d: 'M.12 .22L.5 .5L.12 .78Z M.88 .22L.5 .5L.88 .78Z' },
  dot: { d: circle(0.5, 0.5, 0.15) },
};
export const SYMBOL_IDS = Object.keys(SYMBOLS);

/** The order in which automatic symbols are handed out: the most legible first. */
export const POOL = ['disc', 'cross', 'ring', 'square', 'up', 'plus', 'diamond', 'down', 'frame', 'star', 'chevron', 'half', 'hash', 'bowtie', 'dash', 'bar', 'slash', 'backslash', 'dot'];
/** After the shapes run out: letters, then digits, drawn as text. */
export const LETTERS = [...'ABCDEFGHJKLMNPQRSTUVWXYZ', ...'0123456789'];

/** Knitting stitch types. "knit" is an empty cell, as in most written charts. */
export const STITCHES = {
  knit: { symbol: null, label: 'knit' },
  purl: { symbol: 'dot', label: 'purl' },
  yo: { symbol: 'ring', label: 'yarn over' },
  k2tog: { symbol: 'slash', label: 'knit 2 together' },
  ssk: { symbol: 'backslash', label: 'slip, slip, knit' },
};
export const STITCH_IDS = Object.keys(STITCHES);
export const STITCH_SHAPES = new Set(['dot', 'ring', 'slash', 'backslash']);

/** True for a name from the library or a single character to draw as text. */
export function isSymbol(value) {
  return typeof value === 'string' && (value in SYMBOLS || [...value].length === 1);
}
