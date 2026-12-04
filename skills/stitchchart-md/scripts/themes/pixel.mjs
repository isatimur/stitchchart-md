// Pixel: neon pixel art. A night-sky page, glowing grid lines, arcade type.
// Made for bright floss on dark cloth patterns, and for fun.

const BG = '#0b0a1f';
const TEXT = '#e9e6ff';
const CYAN = '#22f0ff';
const PINK = '#ff2bd1';
const LIME = '#b8ff3d';
const DIM = '#8d89c9';

export default {
  id: 'pixel',
  label: 'Neon pixel art',
  mood: 'A dark page with glowing cyan and magenta lines and arcade type. Bright colours pop.',
  fonts: ['Press+Start+2P', 'Space+Mono:ital,wght@0,400;0,700;1,400'],
  fills: true,
  css: `
.theme-pixel{background-color:${BG};color:${TEXT};font-family:"Space Mono","Courier New","Noto Sans JP","Noto Sans Arabic",monospace;
  background-image:linear-gradient(180deg,rgba(255,43,209,.1),transparent 22%),linear-gradient(0deg,rgba(34,240,255,.09),transparent 20%)}
.theme-pixel::before{content:"";position:absolute;inset:4.6mm;border:.5mm solid ${CYAN};box-shadow:0 0 2.4mm ${CYAN},inset 0 0 2.4mm rgba(34,240,255,.45);pointer-events:none}
.theme-pixel::after{content:"";position:absolute;inset:0;pointer-events:none;background:repeating-linear-gradient(0deg,rgba(255,255,255,.035) 0 .25mm,transparent .25mm .9mm)}
.theme-pixel .sh-titles{justify-content:flex-end;padding-bottom:2mm}
.theme-pixel .kicker{font-family:"Press Start 2P",monospace;font-size:.62em;color:${LIME};letter-spacing:.06em;margin-bottom:2.4mm;line-height:1.4}
.theme-pixel .title{font-family:"Press Start 2P",monospace;font-size:1.78em;line-height:1.3;color:#fff;text-shadow:.45mm .45mm 0 ${PINK},-.3mm -.3mm 0 ${CYAN};margin-bottom:2.6mm}
.theme-pixel .meta{font-size:.78em;color:${DIM}}
.theme-pixel .meta i{font-style:normal;color:${PINK};padding:0 .1em}
.theme-pixel .compact .title{font-size:.95em;margin-bottom:2mm;text-shadow:.3mm .3mm 0 ${PINK}}
.theme-pixel .locator .loc-off{fill:none;stroke:${DIM};stroke-width:.2}
.theme-pixel .locator .loc-on{fill:${LIME};stroke:${LIME};stroke-width:.2}
.theme-pixel .grid-minor{stroke:#8f8cff;stroke-opacity:.34;stroke-width:.08;fill:none}
.theme-pixel .grid-major{stroke:${CYAN};stroke-opacity:.95;stroke-width:.3;fill:none}
.theme-pixel .frame{fill:none;stroke:${PINK};stroke-width:.5}
.theme-pixel .seam{stroke:${LIME};stroke-width:.3;stroke-dasharray:1 .8;fill:none}
.theme-pixel .num{fill:${DIM};font-family:"Space Mono",monospace;font-weight:400}
.theme-pixel .num-10{fill:${CYAN};font-weight:700}
.theme-pixel .centre{fill:${LIME}}
.theme-pixel .key-head{border-bottom:.4mm solid ${PINK}}
.theme-pixel .key-title,.theme-pixel .legend-title{font-family:"Press Start 2P",monospace;font-size:.82em;color:${LIME};letter-spacing:.04em}
.theme-pixel .key-sub{font-size:.74em;color:${DIM}}
.theme-pixel .key-row{border-bottom:.25mm dotted rgba(34,240,255,.5)}
.theme-pixel .key-name{font-weight:700;font-size:.92em;color:#fff}
.theme-pixel .key-code{font-size:.7em;color:${DIM};opacity:1}
.theme-pixel .key-count{font-weight:700;color:${CYAN};font-size:.92em}
.theme-pixel .key-total{font-size:.8em;color:${DIM};border-top:.4mm solid ${PINK};height:7mm;align-items:center}
.theme-pixel .key-total b{color:${LIME};font-size:1.15em}
.theme-pixel .notes{font-size:.82em;line-height:1.55;color:#cfcbff}
.theme-pixel .sw{color:${CYAN}}
.theme-pixel .sw-edge{stroke:${CYAN};stroke-opacity:.7;stroke-width:.06}
.theme-pixel .legend{border-top:.3mm solid ${PINK}}
.theme-pixel .legend li{font-size:.72em;color:#fff}
.theme-pixel .legend small{color:${DIM};font-size:.9em}
.theme-pixel .ov-frame{fill:none;stroke:${PINK};stroke-width:.4}
.theme-pixel .ov-tile{fill:none;stroke:${PINK};stroke-width:.6}
.theme-pixel .ov-label{fill:#fff;font-family:"Press Start 2P",monospace;paint-order:stroke;stroke:${BG};stroke-width:1.3;stroke-linejoin:round}
.theme-pixel .map-caption{font-size:.76em;color:${DIM}}
.theme-pixel .sh-foot{font-size:.72em;color:${DIM};align-items:center;padding:0 3mm}
.theme-pixel .foot-page{font-family:"Press Start 2P",monospace;font-size:.82em;color:${LIME}}
`,
};
