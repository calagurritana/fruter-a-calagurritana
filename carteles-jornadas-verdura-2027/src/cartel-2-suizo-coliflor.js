// CARTEL 2 — «Coliflor» · Estilo Tipográfico Internacional (Escuela Suiza)
// Referencias: Josef Müller-Brockmann (carteles de la Tonhalle de Zúrich),
// carteles de mercados y ferias agrícolas suizos y alemanes de los años 50-60.
// La Coliflor de Calahorra (IGP) construida solo con círculos sobre retícula.
const { W, H, T, rng, n, packCircles, polyDist, pointInPoly, svgDoc } = require('./lib');

function lens(x0, y0, angleDeg, L, w) {
  const a = (angleDeg * Math.PI) / 180;
  const x1 = x0 + Math.sin(a) * L;
  const y1 = y0 - Math.cos(a) * L;
  const s = w / 2;
  const R = (L * L) / 4 / (2 * s) + s / 2;
  return {
    d: `M${n(x0)},${n(y0)} A${n(R)},${n(R)} 0 0 1 ${n(x1)},${n(y1)} A${n(R)},${n(R)} 0 0 1 ${n(x0)},${n(y0)}Z`,
    rib: `M${n(x0)},${n(y0)} L${n(x0 + (x1 - x0) * 0.92)},${n(y0 + (y1 - y0) * 0.92)}`,
  };
}

function svg() {
  const r = rng(2027);
  const BG = '#0E0E0E';
  const CREAM = ['#F7F2E6', '#EDE5D1', '#DDD2B8', '#C9BC9E'];
  const G1 = '#1E7A3C';
  const G2 = '#43A55C';
  const G3 = '#9BCB6B';
  const M = 56; // margen

  // --- Cabeza de la coliflor (cúpula con borde ondulado) ---
  const cx = 465, base = 830, a = 322, bTop = 372, bBot = 78;
  const poly = [];
  for (let i = 0; i < 360; i++) {
    const t = (i / 360) * Math.PI * 2;
    const up = Math.sin(t) < 0; // mitad superior
    const lump = 1;
    const x = cx + Math.cos(t) * a * lump;
    const y = base + Math.sin(t) * (up ? bTop : bBot) * lump;
    poly.push([x, y]);
  }
  const inside = pointInPoly(poly);
  const dist = polyDist(poly);
  const bbox = [cx - a - 20, base - bTop - 20, cx + a + 20, base + bBot + 10];
  const florets = packCircles({ r, count: 140000, minR: 4.2, maxR: 70, gap: 2.6, inside, distToEdge: dist, bbox });

  // Tono según posición (luz desde arriba-izquierda)
  const tone = (c) => {
    const ly = (c.y - (base - bTop)) / (bTop + bBot);
    const lx = (c.x - (cx - a)) / (2 * a);
    const k = ly * 0.75 + lx * 0.35 + (r() - 0.5) * 0.12;
    return k < 0.42 ? 0 : k < 0.68 ? 1 : k < 0.86 ? 2 : 3;
  };

  let head = '';
  for (const c of florets) {
    const tn = tone(c);
    head += `<circle cx="${n(c.x)}" cy="${n(c.y)}" r="${n(c.r)}" fill="${CREAM[Math.min(tn + 1, 3)]}"/>`;
    if (c.r > 13) {
      const sub = packCircles({
        r, count: Math.floor(c.r * c.r * 0.9), minR: 1.8, maxR: c.r * 0.36, gap: 1.3,
        inside: (x, y) => Math.hypot(x - c.x, y - c.y) < c.r,
        distToEdge: (x, y) => c.r - Math.hypot(x - c.x, y - c.y),
        bbox: [c.x - c.r, c.y - c.r, c.x + c.r, c.y + c.r],
      });
      for (const s of sub) head += `<circle cx="${n(s.x)}" cy="${n(s.y)}" r="${n(s.r)}" fill="${CREAM[tn]}"/>`;
    }
  }

  // --- Hojas (lentes geométricas) ---
  const ox = cx, oy = 990;
  const back = [
    [-38, 560, 165, G1], [38, 560, 165, G1],
    [-58, 540, 175, G2], [58, 540, 175, G2],
    [-80, 470, 160, G1], [80, 470, 160, G1],
  ];
  const front = [
    [-98, 380, 120, G2], [98, 380, 120, G2],
    [-72, 400, 140, G3], [72, 400, 140, G3],
  ];
  const leafSvg = (list) => list.map(([ang, L, w, c]) => {
    const l = lens(ox, oy, ang, L, w);
    return `<path d="${l.d}" fill="${c}"/><path d="${l.rib}" stroke="${BG}" stroke-width="3" fill="none"/>`;
  }).join('');

  const F = "font-family:'Inter Display','Inter',sans-serif";

  const inner = `
  <!-- retícula de 6 columnas (guía invisible) -->
  <g>${leafSvg(back)}</g>
  <path d="M${poly.map((p) => n(p[0]) + ',' + n(p[1])).join('L')}Z" fill="#25221C"/>
  <g>${head}</g>
  <g>${leafSvg(front)}</g>

  <!-- tipografía -->
  <text x="${M - 6}" y="196" style="${F};font-weight:900;font-size:168px;letter-spacing:-7px" fill="${CREAM[0]}">${T.ciudad}</text>
  <rect x="${M}" y="232" width="${W - 2 * M}" height="3" fill="${CREAM[0]}"/>
  <g style="${F};font-weight:700;font-size:40px;letter-spacing:-0.8px" fill="${CREAM[0]}">
    <text x="${M}" y="290"><tspan fill="${G2}">${T.edicion}</tspan> ${T.jornadas}</text>
    <text x="${M}" y="336">${T.verdura}</text>
  </g>
  <g style="${F};font-weight:500;font-size:19px" fill="${G2}">
    <text x="${W - M}" y="276" text-anchor="end">Fiesta de Interés</text>
    <text x="${W - M}" y="300" text-anchor="end">Turístico Regional</text>
    <text x="${W - M}" y="324" text-anchor="end" fill="${CREAM[0]}">${T.region}</text>
  </g>

  <rect x="${M}" y="1102" width="${W - 2 * M}" height="3" fill="${CREAM[0]}"/>
  <text x="${M - 10}" y="1262" style="${F};font-weight:900;font-size:206px;letter-spacing:-10px" fill="${G2}">${T.anio}</text>
  <g style="${F};font-weight:500;font-size:19px" fill="${G2}">
    <text x="${W - M}" y="1140" text-anchor="end">Ciudad de la Verdura</text>
    <text x="${W - M}" y="1164" text-anchor="end">Huerta del Ebro y del Cidacos</text>
  </g>
  <text x="${W - M + 2}" y="1262" text-anchor="end" style="${F};font-weight:900;font-size:104px;letter-spacing:-4px" fill="${CREAM[0]}">${T.mes}</text>
  `;
  return svgDoc(inner, { bg: BG });
}

module.exports = { svg };
