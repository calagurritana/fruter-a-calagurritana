// Utilidades compartidas por los 4 carteles.
// Lienzo: 930 x 1300 unidades = 46,5 x 65 cm (1 unidad = 0,5 mm), vertical.

const fs = require('fs');
const path = require('path');

const W = 930;
const H = 1300;

// ---- TEXTOS (cámbialos aquí cuando salgan las bases oficiales de 2027) ----
const T = {
  edicion: 'XXXI',
  jornadas: 'Jornadas Gastronómicas',
  verdura: 'de la Verdura',
  ciudad: 'Calahorra',
  fechas: 'Abril 2027', // sustituir por las fechas oficiales, p. ej. "Del 16 al 25 de abril de 2027"
  anio: '2027',
  mes: 'Abril',
  fitr: 'Fiesta de Interés Turístico Regional',
  region: 'La Rioja',
};

// Generador pseudoaleatorio con semilla (resultados reproducibles)
function rng(seed) {
  let a = seed >>> 0;
  const f = () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  f.range = (lo, hi) => lo + (hi - lo) * f();
  f.pick = (arr) => arr[Math.floor(f() * arr.length)];
  return f;
}

const n = (v) => (Math.round(v * 100) / 100).toString();

// Curva suave cerrada (Catmull-Rom -> Bézier) a partir de puntos
function smoothClosed(pts, tension = 1) {
  const p = pts;
  const len = p.length;
  let d = `M${n(p[0][0])},${n(p[0][1])}`;
  for (let i = 0; i < len; i++) {
    const p0 = p[(i - 1 + len) % len];
    const p1 = p[i];
    const p2 = p[(i + 1) % len];
    const p3 = p[(i + 2) % len];
    const c1x = p1[0] + ((p2[0] - p0[0]) / 6) * tension;
    const c1y = p1[1] + ((p2[1] - p0[1]) / 6) * tension;
    const c2x = p2[0] - ((p3[0] - p1[0]) / 6) * tension;
    const c2y = p2[1] - ((p3[1] - p1[1]) / 6) * tension;
    d += `C${n(c1x)},${n(c1y)} ${n(c2x)},${n(c2y)} ${n(p2[0])},${n(p2[1])}`;
  }
  return d + 'Z';
}

function smoothOpen(p, tension = 1) {
  let d = `M${n(p[0][0])},${n(p[0][1])}`;
  for (let i = 0; i < p.length - 1; i++) {
    const p0 = p[Math.max(i - 1, 0)];
    const p1 = p[i];
    const p2 = p[i + 1];
    const p3 = p[Math.min(i + 2, p.length - 1)];
    const c1x = p1[0] + ((p2[0] - p0[0]) / 6) * tension;
    const c1y = p1[1] + ((p2[1] - p0[1]) / 6) * tension;
    const c2x = p2[0] - ((p3[0] - p1[0]) / 6) * tension;
    const c2y = p2[1] - ((p3[1] - p1[1]) / 6) * tension;
    d += `C${n(c1x)},${n(c1y)} ${n(c2x)},${n(c2y)} ${n(p2[0])},${n(p2[1])}`;
  }
  return d;
}

// Empaquetado de círculos dentro de una región (función inside + distancia al borde)
function packCircles({ r, count = 20000, minR, maxR, gap = 2, inside, distToEdge, bbox, existing = [] }) {
  const circles = existing.slice();
  const [x0, y0, x1, y1] = bbox;
  for (let i = 0; i < count; i++) {
    const x = r.range(x0, x1);
    const y = r.range(y0, y1);
    if (!inside(x, y)) continue;
    let d = distToEdge(x, y) - gap;
    if (d < minR) continue;
    for (const c of circles) {
      const dd = Math.hypot(c.x - x, c.y - y) - c.r - gap;
      if (dd < d) { d = dd; if (d < minR) break; }
    }
    if (d < minR) continue;
    const cap = maxR * (0.55 + 0.45 * r());
    circles.push({ x, y, r: Math.min(d, cap) });
  }
  return circles.slice(existing.length);
}

// Polilínea -> distancia mínima de un punto
function polyDist(poly) {
  return (x, y) => {
    let best = Infinity;
    for (let i = 0; i < poly.length; i++) {
      const [ax, ay] = poly[i];
      const [bx, by] = poly[(i + 1) % poly.length];
      const dx = bx - ax, dy = by - ay;
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
      const d = Math.hypot(x - (ax + t * dx), y - (ay + t * dy));
      if (d < best) best = d;
    }
    return best;
  };
}

function pointInPoly(poly) {
  return (x, y) => {
    let c = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const [xi, yi] = poly[i];
      const [xj, yj] = poly[j];
      if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
    }
    return c;
  };
}

// Tipografías empaquetadas en base64 (el cartel no depende de internet)
const FM = path.join(__dirname, '..', 'node_modules');
function fontFace(family, file, weight = '400', extra = '') {
  const data = fs.readFileSync(path.join(FM, file)).toString('base64');
  return `@font-face{font-family:'${family}';src:url(data:font/woff2;base64,${data}) format('woff2');font-weight:${weight};font-style:normal;${extra}}`;
}

const FONTS = {
  josefin: () => ['400', '600', '700'].map((w) => fontFace('Josefin Sans', `@fontsource/josefin-sans/files/josefin-sans-latin-${w}-normal.woff2`, w)).join(''),
  limelight: () => fontFace('Limelight', '@fontsource/limelight/files/limelight-latin-400-normal.woff2'),
  cinzel: () => ['400', '700', '900'].map((w) => fontFace('Cinzel', `@fontsource/cinzel/files/cinzel-latin-${w}-normal.woff2`, w)).join(''),
  poiret: () => fontFace('Poiret One', '@fontsource/poiret-one/files/poiret-one-latin-400-normal.woff2'),
  federo: () => fontFace('Federo', '@fontsource/federo/files/federo-latin-400-normal.woff2'),
  fraunces: () => fontFace('Fraunces', '@fontsource-variable/fraunces/files/fraunces-latin-full-normal.woff2', '100 900'),
  bricolage: () => fontFace('Bricolage Grotesque', '@fontsource-variable/bricolage-grotesque/files/bricolage-grotesque-latin-standard-normal.woff2', '200 800'),
  dmmono: () => ['400', '500'].map((w) => fontFace('DM Mono', `@fontsource/dm-mono/files/dm-mono-latin-${w}-normal.woff2`, w)).join(''),
  abril: () => fontFace('Abril Fatface', '@fontsource/abril-fatface/files/abril-fatface-latin-400-normal.woff2'),
};

function svgDoc(inner, { bg = '#fff', fonts = [], defs = '', css = '' } = {}) {
  const fontCss = fonts.map((f) => FONTS[f]()).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<style>${fontCss}${css}</style>
<defs>${defs}</defs>
<rect width="${W}" height="${H}" fill="${bg}"/>
${inner}
</svg>`;
}

module.exports = { W, H, T, rng, n, smoothClosed, smoothOpen, packCircles, polyDist, pointInPoly, svgDoc };
