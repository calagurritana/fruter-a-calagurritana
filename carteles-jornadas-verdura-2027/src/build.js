// Genera los carteles: SVG (fuente editable), PNG de vista previa, y con --print
// PDF vectorial a tamaño real (46,5 x 65 cm) + PNG a 300 ppp.
// Uso: node src/build.js [1 2 3 4] [--print]
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { W, H } = require('./lib');

const POSTERS = {
  1: 'cartel-1-deco-calagurris',
  2: 'cartel-2-suizo-coliflor',
  3: 'cartel-3-recortes-huerta',
  4: 'cartel-4-riso-capas',
};

const args = process.argv.slice(2);
const print = args.includes('--print');
const ids = args.filter((a) => POSTERS[a]);
const which = ids.length ? ids : Object.keys(POSTERS);
const OUT = path.join(__dirname, '..', 'output');
fs.mkdirSync(OUT, { recursive: true });

(async () => {
  const browser = await chromium.launch();
  for (const id of which) {
    const name = POSTERS[id];
    const mod = require(`./${name}`);
    const t0 = Date.now();
    const svg = mod.svg();
    fs.writeFileSync(path.join(OUT, `${name}.svg`), svg);
    const html = (wCss, hCss) => `<!doctype html><html><head><meta charset="utf-8"><style>
      @page{size:${wCss} ${hCss};margin:0}
      html,body{margin:0;padding:0;background:#fff}
      svg{display:block;width:${wCss};height:${hCss}}
    </style></head><body>${svg}</body></html>`;

    // Vista previa (1860 x 2600 px)
    const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 2 });
    await page.setContent(html(`${W}px`, `${H}px`), { waitUntil: 'load' });
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: path.join(OUT, `${name}.png`), fullPage: false });
    await page.close();

    if (print) {
      // PDF vectorial a tamaño real
      const p2 = await browser.newPage();
      await p2.setContent(html('465mm', '650mm'), { waitUntil: 'load' });
      await p2.evaluate(() => document.fonts.ready);
      await p2.pdf({ path: path.join(OUT, `${name}_46,5x65cm.pdf`), width: '465mm', height: '650mm', printBackground: true, pageRanges: '1' });
      await p2.close();
      // PNG 300 ppp (5492 x 7677 px aprox.)
      const scale = 5492 / W;
      const p3 = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: scale });
      await p3.setContent(html(`${W}px`, `${H}px`), { waitUntil: 'load' });
      await p3.evaluate(() => document.fonts.ready);
      await p3.screenshot({ path: path.join(OUT, `${name}_300ppp.png`) });
      await p3.close();
    }
    console.log(`${name}: ${((Date.now() - t0) / 1000).toFixed(1)} s`);
  }
  await browser.close();
})();
