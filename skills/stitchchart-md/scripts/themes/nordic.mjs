// Nordic: modern minimal. White paper, hairlines, one pine green, light geometric type,
// a lot of air. The chart does the talking.

const INK = '#1a1f1e';
const PINE = '#1f5f57';
const MIST = '#7a8583';

export default {
  id: 'nordic',
  label: 'Nordic minimal',
  mood: 'White paper, hairline grid, one pine green. Light geometric type and plenty of air.',
  fonts: ['Jost:wght@300;400;500;600', 'DM+Mono:wght@400;500'],
  fills: true,
  css: `
.theme-nordic{background:#fdfdfc;color:${INK};font-family:"Jost","Avenir Next","Helvetica Neue","Noto Sans JP","Noto Sans Arabic",sans-serif;font-weight:400}
.theme-nordic .sh-titles{justify-content:flex-end;position:relative;padding-top:6mm}
.theme-nordic .sh-titles::before{content:"";position:absolute;left:0;top:0;width:14mm;height:1.1mm;background:${PINE}}
.theme-nordic .kicker{font-size:.78em;font-weight:500;letter-spacing:.26em;text-transform:uppercase;color:${PINE};margin-bottom:1.6mm}
.theme-nordic .title{font-size:3.3em;font-weight:300;line-height:1.02;letter-spacing:-.018em;margin-bottom:2.2mm}
.theme-nordic .meta{font-family:"DM Mono",ui-monospace,monospace;font-size:.72em;letter-spacing:.02em;color:${MIST}}
.theme-nordic .meta i{font-style:normal;color:${PINE};padding:0 .1em}
.theme-nordic .compact .sh-titles{padding-top:5mm}
.theme-nordic .compact .title{font-size:1.5em;font-weight:400;margin-bottom:1mm;letter-spacing:-.005em}
.theme-nordic .locator .loc-off{fill:none;stroke:${MIST};stroke-width:.14}
.theme-nordic .locator .loc-on{fill:${PINE};stroke:${PINE};stroke-width:.14}
.theme-nordic .grid-minor{stroke:${INK};stroke-opacity:.2;stroke-width:.07;fill:none}
.theme-nordic .grid-major{stroke:${INK};stroke-opacity:.85;stroke-width:.2;fill:none}
.theme-nordic .frame{fill:none;stroke:${INK};stroke-width:.2}
.theme-nordic .seam{stroke:${PINE};stroke-width:.25;stroke-dasharray:.8 .8;fill:none}
.theme-nordic .num{fill:${MIST};font-family:"DM Mono",ui-monospace,monospace;font-weight:400}
.theme-nordic .num-10{fill:${INK};font-weight:500}
.theme-nordic .centre{fill:${PINE}}
.theme-nordic .key-head{border-bottom:.2mm solid ${INK};align-items:flex-end;padding-bottom:1.6mm}
.theme-nordic .key-title,.theme-nordic .legend-title{font-size:.78em;font-weight:500;letter-spacing:.26em;text-transform:uppercase;color:${PINE}}
.theme-nordic .key-sub{font-family:"DM Mono",ui-monospace,monospace;font-size:.66em;color:${MIST}}
.theme-nordic .key-grid{margin-top:1.4mm}
.theme-nordic .key-name{font-weight:500;font-size:.9em}
.theme-nordic .key-code{font-family:"DM Mono",ui-monospace,monospace;font-size:.62em;color:${MIST};opacity:1}
.theme-nordic .key-count{font-family:"DM Mono",ui-monospace,monospace;font-size:.82em;font-weight:500}
.theme-nordic .key-total{font-family:"DM Mono",ui-monospace,monospace;font-size:.72em;color:${MIST};border-top:.2mm solid ${INK};margin-top:1mm;padding-top:1.6mm;align-items:flex-start;height:6.4mm}
.theme-nordic .key-total b{font-weight:500;color:${INK}}
.theme-nordic .notes{font-size:.82em;line-height:1.55;color:#3d4745;font-weight:400}
.theme-nordic .sw-edge{stroke:${INK};stroke-opacity:.5;stroke-width:.05}
.theme-nordic .legend{border-top:.2mm solid ${INK}}
.theme-nordic .legend li{font-size:.78em;font-weight:500}
.theme-nordic .legend small{font-family:"DM Mono",ui-monospace,monospace;font-size:.82em;color:${MIST};font-weight:400}
.theme-nordic .ov-frame{fill:none;stroke:${INK};stroke-width:.25}
.theme-nordic .ov-tile{fill:none;stroke:${PINE};stroke-width:.55}
.theme-nordic .ov-label{fill:${INK};font-family:"Jost",sans-serif;font-weight:500;paint-order:stroke;stroke:#fff;stroke-width:1.1;stroke-linejoin:round}
.theme-nordic .map-caption{font-size:.78em;color:${MIST}}
.theme-nordic .sh-foot{font-size:.7em;color:${MIST};font-family:"DM Mono",ui-monospace,monospace;border-top:.2mm solid #d9dedd;align-items:center;letter-spacing:.04em}
.theme-nordic .foot-page{color:${INK}}
`,
};
