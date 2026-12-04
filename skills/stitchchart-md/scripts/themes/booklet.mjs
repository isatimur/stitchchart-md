// Booklet: a mid-century pattern leaflet. Two inks on pale mint stock: bottle green and
// vermilion. A fat didone title, a slab serif, a halftone band along the top.

const STOCK = '#dfeadf';
const INK = '#15362f';
const SPOT = '#d9432b';

export default {
  id: 'booklet',
  label: 'Vintage pattern booklet',
  mood: 'A 1950s leaflet printed in two inks on mint paper. Fat headline, slab serif, halftone band.',
  fonts: ['Abril+Fatface', 'Bitter:ital,wght@0,400;0,600;0,800;1,500', 'Special+Elite'],
  fills: true,
  css: `
.theme-booklet{background-color:${STOCK};color:${INK};font-family:"Bitter","Rockwell",Georgia,"Noto Serif JP","Noto Naskh Arabic",serif;font-weight:400;
  background-image:radial-gradient(rgba(21,54,47,.045) .3mm,transparent .32mm);background-size:1.6mm 1.6mm}
.theme-booklet::before{content:"";position:absolute;left:50mm;right:12mm;top:4.6mm;height:4.4mm;
  background:radial-gradient(circle,${SPOT} .34mm,transparent .38mm) 0 0/1.3mm 1.3mm repeat}
.theme-booklet::after{content:"PATTERN LEAFLET";position:absolute;left:12mm;top:4.2mm;line-height:5.6mm;font-family:"Special Elite","Courier New",monospace;font-size:8.4pt;letter-spacing:.28em;color:${SPOT}}
.theme-booklet .sh-head{border-bottom:none}
.theme-booklet .sh-titles{justify-content:flex-end;padding-bottom:3.2mm;background:linear-gradient(${INK},${INK}) bottom/100% .9mm no-repeat,linear-gradient(${SPOT},${SPOT}) 0 calc(100% - 1.7mm)/100% .35mm no-repeat}
.theme-booklet .kicker{font-family:"Special Elite","Courier New",monospace;font-size:.92em;letter-spacing:.14em;text-transform:uppercase;color:${SPOT};margin-bottom:.8mm}
.theme-booklet .title{font-family:"Abril Fatface","Playfair Display",Georgia,serif;font-weight:400;font-size:3.35em;line-height:1;margin-bottom:1.8mm;letter-spacing:.005em}
.theme-booklet .meta{font-size:.84em;font-style:italic;font-weight:500}
.theme-booklet .meta i{font-style:normal;color:${SPOT};font-weight:800;padding:0 .08em}
.theme-booklet .compact .sh-titles{padding-bottom:2.4mm}
.theme-booklet .compact .title{font-size:1.9em;margin-bottom:.8mm}
.theme-booklet .compact .meta{font-size:.8em}
.theme-booklet .locator .loc-off{fill:none;stroke:${INK};stroke-width:.18}
.theme-booklet .locator .loc-on{fill:${SPOT};stroke:${INK};stroke-width:.18}
.theme-booklet .grid-minor{stroke:${INK};stroke-opacity:.42;stroke-width:.1;fill:none}
.theme-booklet .grid-major{stroke:${SPOT};stroke-width:.36;fill:none}
.theme-booklet .frame{fill:none;stroke:${INK};stroke-width:.6}
.theme-booklet .seam{stroke:${INK};stroke-width:.34;stroke-dasharray:1.2 .8;fill:none}
.theme-booklet .num{fill:${INK};font-family:"Bitter",serif;font-weight:600}
.theme-booklet .num-10{fill:${SPOT};font-weight:800}
.theme-booklet .centre{fill:${SPOT}}
.theme-booklet .key{border:.5mm solid ${INK};padding:0 3mm;background:rgba(255,255,255,.35)}
.theme-booklet .key-head{background:${INK};color:${STOCK};margin:0 -3mm 1.4mm;padding:0 3mm;align-items:center}
.theme-booklet .key-title,.theme-booklet .legend-title{font-family:"Abril Fatface",Georgia,serif;font-weight:400;font-size:1.35em;letter-spacing:.04em}
.theme-booklet .key-sub{font-family:"Special Elite","Courier New",monospace;font-size:.78em}
.theme-booklet .key-row{border-bottom:.25mm dashed ${INK}}
.theme-booklet .key-name{font-weight:800;font-size:.95em}
.theme-booklet .key-code{font-family:"Special Elite","Courier New",monospace;font-size:.74em;color:${SPOT};opacity:1}
.theme-booklet .key-count{font-weight:800;font-size:.98em}
.theme-booklet .key-total{font-size:.95em;font-style:italic;border-top:.5mm solid ${INK};height:7mm;align-items:center}
.theme-booklet .key-total b{font-style:normal;font-weight:800;color:${SPOT};font-size:1.1em}
.theme-booklet .notes{font-size:.9em;font-style:italic;line-height:1.5}
.theme-booklet .sw-edge{stroke:${INK};stroke-opacity:.85;stroke-width:.07}
.theme-booklet .legend{border-top:.5mm solid ${INK}}
.theme-booklet .legend-title{color:${SPOT};font-size:1.05em}
.theme-booklet .legend li{font-size:.84em;font-weight:600}
.theme-booklet .legend small{font-family:"Special Elite","Courier New",monospace;color:${SPOT};font-size:.85em;font-weight:400}
.theme-booklet .ov-frame{fill:none;stroke:${INK};stroke-width:.5}
.theme-booklet .ov-tile{fill:none;stroke:${SPOT};stroke-width:.6}
.theme-booklet .ov-label{fill:${INK};font-family:"Abril Fatface",serif;paint-order:stroke;stroke:${STOCK};stroke-width:1.2;stroke-linejoin:round}
.theme-booklet .map-caption{font-style:italic;font-size:.88em}
.theme-booklet .sh-foot{font-size:.85em;font-style:italic;align-items:center;border-top:.9mm solid ${INK};padding-top:1mm;transform:translateY(2.4mm)}
.theme-booklet .foot-page{font-style:normal;font-weight:800;color:${SPOT}}
`,
};
