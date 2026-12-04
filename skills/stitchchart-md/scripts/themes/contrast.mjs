// Contrast: built for low vision and black-and-white printing. No colour fills at all:
// every colour is a bold symbol. Black on white, thick lines, large numbers, Atkinson Hyperlegible.

const INK = '#000000';

export default {
  id: 'contrast',
  label: 'High contrast, symbols only',
  mood: 'No colour fills: bold black symbols on white, thick lines and large numbers. Easy to read and to photocopy.',
  fonts: ['Atkinson+Hyperlegible:ital,wght@0,400;0,700;1,400;1,700'],
  fills: false,
  css: `
.theme-contrast{background:#fff;color:${INK};font-family:"Atkinson Hyperlegible","Verdana","Noto Sans JP","Noto Sans Arabic",sans-serif;font-weight:400}
.theme-contrast .sh-head{border-bottom:1.1mm solid ${INK};padding-bottom:2.4mm}
.theme-contrast .sh-titles{justify-content:flex-end}
.theme-contrast .kicker{font-size:.95em;font-weight:700;margin-bottom:1mm;text-decoration:underline;text-decoration-thickness:.5mm;text-underline-offset:.9mm}
.theme-contrast .title{font-size:3.1em;font-weight:700;line-height:1.04;margin-bottom:1.6mm}
.theme-contrast .meta{font-size:1em;font-weight:700}
.theme-contrast .meta i{font-style:normal;padding:0 .2em}
.theme-contrast .compact{padding-bottom:1.6mm}
.theme-contrast .compact .title{font-size:1.7em;margin-bottom:.6mm}
.theme-contrast .compact .meta{font-size:.95em}
.theme-contrast .locator .loc-off{fill:#fff;stroke:${INK};stroke-width:.3}
.theme-contrast .locator .loc-on{fill:${INK};stroke:${INK};stroke-width:.3}
.theme-contrast .grid-minor{stroke:${INK};stroke-opacity:.55;stroke-width:.14;fill:none}
.theme-contrast .grid-major{stroke:${INK};stroke-width:.62;fill:none}
.theme-contrast .frame{fill:none;stroke:${INK};stroke-width:.8}
.theme-contrast .seam{stroke:${INK};stroke-width:.5;stroke-dasharray:1.6 1.1;fill:none}
.theme-contrast .nums{font-size:2.9px}
.theme-contrast .num{fill:${INK};font-weight:700}
.theme-contrast .centre{fill:${INK}}
.theme-contrast .sym{fill:${INK}!important}
.theme-contrast .key-head{border-bottom:.6mm solid ${INK}}
.theme-contrast .key-title,.theme-contrast .legend-title{font-size:1.45em;font-weight:700}
.theme-contrast .legend-title{font-size:1.05em}
.theme-contrast .key-sub{font-size:.9em;font-weight:700}
.theme-contrast .key-row{border-bottom:.3mm solid ${INK}}
.theme-contrast .key-name{font-size:1.02em;font-weight:700}
.theme-contrast .key-code{font-size:.82em;opacity:1}
.theme-contrast .key-count{font-size:1.08em;font-weight:700}
.theme-contrast .key-total{font-size:1.05em;font-weight:700;border-top:.6mm solid ${INK};height:7mm;align-items:center}
.theme-contrast .notes{font-size:1em;line-height:1.5}
.theme-contrast .sw{color:${INK}}
.theme-contrast .sw-edge{stroke:${INK};stroke-opacity:1;stroke-width:.09}
.theme-contrast .sw-empty{fill:#fff}
.theme-contrast .legend{border-top:.6mm solid ${INK}}
.theme-contrast .legend li{font-size:.9em;font-weight:700}
.theme-contrast .legend small{font-weight:400;font-size:.9em}
.theme-contrast .ov-frame{fill:none;stroke:${INK};stroke-width:.5}
.theme-contrast .ov-tile{fill:none;stroke:${INK};stroke-width:.7}
.theme-contrast .ov-label{fill:${INK};font-weight:700;paint-order:stroke;stroke:#fff;stroke-width:1.4;stroke-linejoin:round}
.theme-contrast .map-caption{font-size:.95em;font-weight:700}
.theme-contrast .sh-foot{border-top:.6mm solid ${INK};font-size:.9em;font-weight:700;align-items:center}
`,
};
