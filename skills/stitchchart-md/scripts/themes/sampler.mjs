// Sampler: an heirloom needlework sampler. Woven linen, indigo ink, one madder-red
// accent, a ring of tiny cross stitches around the page, old-style type.

const LINEN = '#e7dec9';
const INK = '#232d58';
const MADDER = '#9c2f3e';
const X = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='24' height='24' viewBox='0 0 24 24'%3E%3Cpath d='M6.5 6.5L17.5 17.5M17.5 6.5L6.5 17.5' stroke='%239c2f3e' stroke-width='3.6' stroke-linecap='square' fill='none'/%3E%3C/svg%3E")`;

export default {
  id: 'sampler',
  label: 'Heirloom sampler',
  mood: 'Woven linen, indigo ink and a ring of tiny cross stitches. Old-style type, like a framed sampler.',
  fonts: ['IM+Fell+English:ital@0;1', 'IM+Fell+English+SC', 'Cormorant+Garamond:ital,wght@0,500;0,700;1,500;1,700'],
  fills: true,
  css: `
.theme-sampler{color:${INK};font-family:"Cormorant Garamond","Iowan Old Style",Georgia,"Noto Serif JP","Noto Naskh Arabic",serif;font-weight:500;
  background-color:${LINEN};
  background-image:repeating-linear-gradient(0deg,rgba(255,255,255,.22) 0 .22mm,transparent .22mm .44mm),repeating-linear-gradient(90deg,rgba(80,60,30,.07) 0 .22mm,transparent .22mm .44mm),radial-gradient(120% 90% at 50% 40%,rgba(255,255,255,.35),transparent 70%)}
.theme-sampler::before{content:"";position:absolute;inset:7.2mm;border:.32mm solid ${INK};pointer-events:none}
.theme-sampler::after{content:"";position:absolute;inset:3.4mm;padding:2.4mm;background:${X} 0 0/2.4mm 2.4mm;pointer-events:none;
  -webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask:linear-gradient(#000 0 0) content-box exclude,linear-gradient(#000 0 0)}
.theme-sampler .sh-head{position:relative}
.theme-sampler .sh-head::after{content:"";position:absolute;left:50%;bottom:-1.3mm;width:2.6mm;height:2.6mm;transform:translateX(-50%) rotate(45deg);background:${MADDER};box-shadow:0 0 0 1mm ${LINEN}}
.theme-sampler .sh-titles{align-items:center;text-align:center;justify-content:center;position:relative;padding-bottom:3.4mm;
  background:linear-gradient(90deg,transparent,${INK} 18%,${INK} 82%,transparent) bottom/100% .25mm no-repeat}
.theme-sampler .kicker{font-family:"IM Fell English SC",serif;font-size:1.02em;letter-spacing:.2em;color:${MADDER};margin-bottom:1.2mm}
.theme-sampler .title{font-family:"IM Fell English",Georgia,serif;font-style:italic;font-weight:400;font-size:3.1em;line-height:1.02;margin-bottom:1.6mm}
.theme-sampler .meta{font-size:1.02em;font-style:italic;font-weight:700;letter-spacing:.02em}
.theme-sampler .meta i{font-style:normal;color:${MADDER};padding:0 .15em}
.theme-sampler .compact .sh-titles{padding-bottom:2.6mm}
.theme-sampler .compact .title{font-size:1.75em;margin-bottom:.6mm}
.theme-sampler .compact .meta{font-size:.9em}
.theme-sampler .locator .loc-off{fill:none;stroke:${INK};stroke-width:.16}
.theme-sampler .locator .loc-on{fill:${MADDER};stroke:${INK};stroke-width:.16}
.theme-sampler .grid-minor{stroke:${INK};stroke-opacity:.3;stroke-width:.1;fill:none}
.theme-sampler .grid-major{stroke:${INK};stroke-opacity:.95;stroke-width:.36;fill:none}
.theme-sampler .frame{fill:none;stroke:${INK};stroke-width:.5}
.theme-sampler .seam{stroke:${MADDER};stroke-width:.34;stroke-dasharray:1.1 .8;fill:none}
.theme-sampler .num{fill:${INK};font-family:"Cormorant Garamond",serif;font-style:italic;font-weight:500}
.theme-sampler .num-10{font-weight:700;fill:${MADDER}}
.theme-sampler .centre{fill:${MADDER}}
.theme-sampler .key-title,.theme-sampler .legend-title{font-family:"IM Fell English SC",serif;font-size:1.5em;letter-spacing:.14em;font-weight:400}
.theme-sampler .legend-title{font-size:1.05em}
.theme-sampler .key-head{border-bottom:.3mm solid ${INK};margin-bottom:1mm}
.theme-sampler .key-sub{font-style:italic;font-size:.92em}
.theme-sampler .key-row{border-bottom:.22mm dotted ${INK}}
.theme-sampler .key-name{font-weight:700;font-size:1.02em}
.theme-sampler .key-code{font-style:italic;font-size:.82em;opacity:.8}
.theme-sampler .key-count{font-weight:700;font-size:1.05em;font-variant-numeric:oldstyle-nums tabular-nums;color:${MADDER}}
.theme-sampler .key-total{font-style:italic;font-size:1em}
.theme-sampler .key-total b{font-size:1.1em;color:${MADDER}}
.theme-sampler .notes{font-style:italic;font-size:1em;border-top:.22mm solid ${INK};margin-top:1mm}
.theme-sampler .sw-edge{stroke:${INK};stroke-opacity:.8;stroke-width:.07}
.theme-sampler .legend li{font-size:.92em;font-weight:700}
.theme-sampler .legend small{font-weight:500;font-style:italic;opacity:.8}
.theme-sampler .ov-frame{fill:none;stroke:${INK};stroke-width:.4}
.theme-sampler .ov-tile{fill:none;stroke:${MADDER};stroke-width:.6}
.theme-sampler .ov-label{fill:${INK};font-family:"IM Fell English",serif;font-style:italic;paint-order:stroke;stroke:${LINEN};stroke-width:1.1;stroke-linejoin:round}
.theme-sampler .map-caption{font-style:italic;font-size:1em}
.theme-sampler .sh-foot{font-style:italic;font-size:.95em;align-items:center;padding:0 6mm}
.theme-sampler .foot-page{font-family:"IM Fell English SC",serif;font-style:normal;letter-spacing:.12em}
`,
};
