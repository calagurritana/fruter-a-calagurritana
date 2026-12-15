// Convierte un SVG en PNG con Playwright (Chromium).
// Uso: node svg2png.js entrada.svg salida.png [escala]
const { chromium } = require('playwright');
const path = require('path');

(async () => {
  const [, , svg, png, escala] = process.argv;
  const browser = await chromium.launch();
  const page = await browser.newPage({ deviceScaleFactor: Number(escala || 2) });
  await page.goto('file://' + path.resolve(svg));
  const el = await page.$('svg');
  await el.screenshot({ path: png });
  await browser.close();
})().catch((e) => { console.error(e.message); process.exit(1); });
