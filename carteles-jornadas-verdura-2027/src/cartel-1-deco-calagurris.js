// CARTEL 1 — «Calagurris» · Art Déco
// Referencias: A. M. Cassandre y el cartel francés de entreguerras, carteles de la
// Fête de l'Asperge (Alsacia) y del Spargelfest de Schwetzingen (Alemania).
// Idea: los espárragos blancos son las columnas de un templo romano (Calagurris Iulia)
// y la coliflor es el sol que amanece sobre los surcos de la huerta.
const { W, H, T, rng, n, packCircles, svgDoc } = require('./lib');

function asparagus(x, yb, yt, w, id) {
  // Cuerpo ligeramente cónico + yema apuntada formada por escamas superpuestas
  const tipLen = w * 2.3;
  const yj = yt + tipLen; // unión cuerpo-yema
  const wb = w / 2, wt = (w * 0.9) / 2;
  let s = '';
  s += `<path d="M${n(x - wb)},${n(yb)} L${n(x - wt)},${n(yj + 30)} L${n(x + wt)},${n(yj + 30)} L${n(x + wb)},${n(yb)}Z" fill="url(#stem)"/>`;
  // estrías (fuste de columna)
  for (let k = -2; k <= 2; k++) {
    const fx = x + k * (w / 6.2);
    s += `<line x1="${n(fx)}" y1="${n(yb - 4)}" x2="${n(fx * 0.995 + x * 0.005)}" y2="${n(yj + 40)}" stroke="#B9A57E" stroke-opacity="0.32" stroke-width="1.3"/>`;
  }
  // brácteas del tallo: triángulos pegados al fuste
  let side = 1;
  for (let y = yb - 80; y > yj + 70; y -= 96) {
    const ex = x + side * (wb - 1);
    s += `<path d="M${n(ex)},${n(y)} Q${n(ex - side * 9)},${n(y - 4)} ${n(ex - side * 13)},${n(y + 3)} Q${n(ex - side * 6)},${n(y - 14)} ${n(ex + side * 0.5)},${n(y - 26)}Z" fill="#D5C29A"/>`;
    s += `<path d="M${n(ex - side * 13)},${n(y + 3)} Q${n(ex - side * 6)},${n(y - 14)} ${n(ex + side * 0.5)},${n(y - 26)}" stroke="#A48C62" stroke-width="1" fill="none"/>`;
    side = -side;
  }
  // yema: silueta maciza + escamas superpuestas
  const L = w * 2.3;
  const ytop = yj + 30 - L;
  const hw0 = w * 0.52;
  const bud = `M${n(x - wt)},${n(yj + 34)} C${n(x - hw0 - 2)},${n(yj + 30 - L * 0.35)} ${n(x - w * 0.3)},${n(ytop + L * 0.1)} ${n(x)},${n(ytop)} C${n(x + w * 0.3)},${n(ytop + L * 0.1)} ${n(x + hw0 + 2)},${n(yj + 30 - L * 0.35)} ${n(x + wt)},${n(yj + 34)}Z`;
  s += `<path d="${bud}" fill="url(#tip)"/>`;
  const halfAt = (y) => {
    const t = Math.max(0, Math.min(1, (yj + 34 - y) / L));
    return hw0 * Math.sin(Math.PI * (0.5 + 0.5 * t)) ** 0.7 + 1;
  };
  const rows = [];
  for (let i = 0; i < 6; i++) {
    const y = yj + 36 - i * L * 0.15;
    const hw = halfAt(y - L * 0.08);
    const sh = L * (0.3 - i * 0.025);
    const pos = i % 2 === 0 ? [-0.55, 0.55] : [-0.98, 0, 0.98];
    let row = '';
    for (const pp of pos) {
      const sx = x + pp * hw * 0.82;
      const sw = Math.max(hw * 1.05, 10);
      const k = i / 5;
      const tilt = pp * hw * 0.12;
      row += `<path d="M${n(sx - sw / 2)},${n(y)} Q${n(sx - sw * 0.42 + tilt)},${n(y - sh * 0.72)} ${n(sx + tilt)},${n(y - sh)} Q${n(sx + sw * 0.42 + tilt)},${n(y - sh * 0.72)} ${n(sx + sw / 2)},${n(y)} Q${n(sx)},${n(y - sh * 0.18)} ${n(sx - sw / 2)},${n(y)}Z" fill="url(#${pp < 0 ? 'scaleL' : 'scaleR'})" fill-opacity="${(0.75 + k * 0.25).toFixed(2)}" stroke="#6E4562" stroke-opacity="0.5" stroke-width="0.9"/>`;
    }
    rows.push(`<g clip-path="url(#bud-${id})">${row}</g>`);
  }
  s += `<clipPath id="bud-${id}"><path d="${bud}" transform="translate(${n(x)},${n(yj)}) scale(1.06,1.0) translate(${n(-x)},${n(-yj)})"/></clipPath>`;
  s += rows.reverse().join('');
  // anillo dorado (basa)
  s += `<rect x="${n(x - wb - 9)}" y="${n(yb - 26)}" width="${n(w + 18)}" height="16" rx="8" fill="url(#gold)"/>`;
  s += `<rect x="${n(x - wb - 14)}" y="${n(yb - 10)}" width="${n(w + 28)}" height="12" fill="url(#gold)"/>`;
  return `<g id="${id}">${s}</g>`;
}

function svg() {
  const r = rng(31);
  const cx = 465, hz = 772; // centro del sol / línea del horizonte
  const R = 246; // radio de la coliflor-sol

  const defs = `
  <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#0B1A13"/><stop offset="0.55" stop-color="#14301F"/><stop offset="1" stop-color="#2D5A36"/>
  </linearGradient>
  <radialGradient id="halo" cx="${cx}" cy="${hz}" r="520" gradientUnits="userSpaceOnUse">
    <stop offset="0" stop-color="#F3D98C" stop-opacity="0.55"/><stop offset="0.45" stop-color="#C9A04A" stop-opacity="0.18"/><stop offset="1" stop-color="#C9A04A" stop-opacity="0"/>
  </radialGradient>
  <radialGradient id="floret" cx="0.38" cy="0.32" r="0.75">
    <stop offset="0" stop-color="#FFFDF6"/><stop offset="0.55" stop-color="#F0E6CE"/><stop offset="1" stop-color="#C2AE84"/>
  </radialGradient>
  <linearGradient id="stem" x1="0" y1="0" x2="1" y2="0">
    <stop offset="0" stop-color="#A8956D"/><stop offset="0.22" stop-color="#E9DEC4"/><stop offset="0.42" stop-color="#FFFBF1"/><stop offset="0.75" stop-color="#E2D4B3"/><stop offset="1" stop-color="#9C8962"/>
  </linearGradient>
  <linearGradient id="tip" x1="0" y1="0" x2="1" y2="0">
    <stop offset="0" stop-color="#9F7F86"/><stop offset="0.35" stop-color="#F4E7DA"/><stop offset="0.6" stop-color="#E6D2C6"/><stop offset="1" stop-color="#8E6A78"/>
  </linearGradient>
  <linearGradient id="scaleL" x1="0" y1="1" x2="0.6" y2="0">
    <stop offset="0" stop-color="#EADFC8"/><stop offset="0.55" stop-color="#D8BFC4"/><stop offset="1" stop-color="#9C6A88"/>
  </linearGradient>
  <linearGradient id="scaleR" x1="0" y1="1" x2="0.6" y2="0">
    <stop offset="0" stop-color="#CDBB98"/><stop offset="0.55" stop-color="#BB98A6"/><stop offset="1" stop-color="#7E4E6E"/>
  </linearGradient>
  <linearGradient id="gold" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#F6E3A2"/><stop offset="0.5" stop-color="#D2A645"/><stop offset="1" stop-color="#8E6A24"/>
  </linearGradient>
  <linearGradient id="goldH" x1="0" y1="0" x2="1" y2="0">
    <stop offset="0" stop-color="#9A7628"/><stop offset="0.5" stop-color="#F1D88C"/><stop offset="1" stop-color="#9A7628"/>
  </linearGradient>
  <linearGradient id="stone" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#EFE4CB"/><stop offset="1" stop-color="#CDBB93"/>
  </linearGradient>
  <linearGradient id="leafA" x1="0" y1="0" x2="1" y2="0">
    <stop offset="0" stop-color="#2E5A33"/><stop offset="0.5" stop-color="#5E8F47"/><stop offset="1" stop-color="#2E5A33"/>
  </linearGradient>
  <linearGradient id="leafB" x1="0" y1="0" x2="1" y2="0">
    <stop offset="0" stop-color="#46743C"/><stop offset="0.5" stop-color="#8DB565"/><stop offset="1" stop-color="#46743C"/>
  </linearGradient>
  <linearGradient id="field" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#1D3B27"/><stop offset="1" stop-color="#0D1C14"/>
  </linearGradient>
  <clipPath id="aboveHz"><rect x="0" y="0" width="${W}" height="${hz}"/></clipPath>
  <clipPath id="sunClip"><circle cx="${cx}" cy="${hz}" r="${R}"/></clipPath>
  `;

  // --- Rayos art déco ---
  let rays = '';
  const NR = 44;
  for (let i = 0; i < NR; i++) {
    if (i % 2) continue;
    const a0 = Math.PI + (i / NR) * Math.PI;
    const a1 = Math.PI + ((i + 1) / NR) * Math.PI;
    const L = 1400;
    rays += `<path d="M${cx},${hz} L${n(cx + Math.cos(a0) * L)},${n(hz + Math.sin(a0) * L)} L${n(cx + Math.cos(a1) * L)},${n(hz + Math.sin(a1) * L)}Z"/>`;
  }

  // --- Corona de hojas de coliflor ---
  const leaf = (ang, r0, r1, wd, fill) => {
    const a = ang * Math.PI / 180;
    const ux = Math.cos(a), uy = Math.sin(a), px = -uy, py = ux;
    const p0 = [cx + ux * r0, hz + uy * r0];
    const p1 = [cx + ux * r1, hz + uy * r1];
    const m = (r0 + r1) / 2;
    const c1 = [cx + ux * m + px * wd, hz + uy * m + py * wd];
    const c2 = [cx + ux * m - px * wd, hz + uy * m - py * wd];
    const d = `M${n(p0[0])},${n(p0[1])} Q${n(c1[0])},${n(c1[1])} ${n(p1[0])},${n(p1[1])} Q${n(c2[0])},${n(c2[1])} ${n(p0[0])},${n(p0[1])}Z`;
    return `<path d="${d}" fill="${fill}"/><path d="M${n(p0[0])},${n(p0[1])} L${n(p0[0] + (p1[0] - p0[0]) * 0.9)},${n(p0[1] + (p1[1] - p0[1]) * 0.9)}" stroke="#F1E7C8" stroke-width="3" stroke-opacity="0.9"/>`;
  };
  let crownBack = '', crownFront = '';
  for (let i = 0; i <= 10; i++) crownBack += leaf(180 + (i / 10) * 180, R * 0.55, R + 140, 52, 'url(#leafA)');
  for (let i = 0; i < 10; i++) crownFront += leaf(180 + ((i + 0.5) / 10) * 180, R * 0.55, R + 84, 42, 'url(#leafB)');

  // --- Cabeza de coliflor (empaquetado de círculos) ---
  const inside = (x, y) => y < hz && Math.hypot(x - cx, y - hz) < R;
  const dist = (x, y) => Math.min(R - Math.hypot(x - cx, y - hz), (hz + 30) - y);
  const flor = packCircles({ r, count: 90000, minR: 3.2, maxR: 40, gap: 2, inside, distToEdge: dist, bbox: [cx - R, hz - R, cx + R, hz] });
  let head = `<circle cx="${cx}" cy="${hz}" r="${R}" fill="#8F7D58"/>`;
  for (const c of flor) {
    head += `<circle cx="${n(c.x)}" cy="${n(c.y)}" r="${n(c.r)}" fill="url(#floret)"/>`;
    if (c.r > 14) {
      const sub = packCircles({
        r, count: Math.floor(c.r * c.r * 0.7), minR: 1.6, maxR: c.r * 0.33, gap: 1.2,
        inside: (x, y) => Math.hypot(x - c.x, y - c.y) < c.r * 0.92,
        distToEdge: (x, y) => c.r * 0.92 - Math.hypot(x - c.x, y - c.y),
        bbox: [c.x - c.r, c.y - c.r, c.x + c.r, c.y + c.r],
      });
      for (const q of sub) head += `<circle cx="${n(q.x)}" cy="${n(q.y)}" r="${n(q.r)}" fill="#FFFDF6" fill-opacity="0.35"/>`;
    }
  }

  // --- Surcos de la huerta en perspectiva ---
  let furrows = '';
  const NF = 22;
  for (let i = 0; i < NF; i++) {
    if (i % 2) continue;
    const x0 = -900 + (i / NF) * (W + 1800);
    const x1 = -900 + ((i + 1) / NF) * (W + 1800);
    furrows += `<path d="M${cx},${hz} L${n(x0)},${H} L${n(x1)},${H}Z"/>`;
  }
  // Río Ebro: franjas horizontales doradas (líneas de velocidad déco)
  let river = '';
  [[800, 3], [816, 2], [830, 1.2]].forEach(([y, sw]) => {
    river += `<line x1="0" y1="${y}" x2="${W}" y2="${y}" stroke="url(#goldH)" stroke-width="${sw}" stroke-opacity="0.7"/>`;
  });

  // --- Columnas-espárrago ---
  const yb = 1046;
  const cols = [
    asparagus(130, yb, 560, 74, 'c1'),
    asparagus(800, yb, 560, 74, 'c4'),
    asparagus(352, yb, 465, 80, 'c2'),
    asparagus(578, yb, 465, 80, 'c3'),
  ].join('');

  const JS = "font-family:'Josefin Sans',sans-serif";
  const LL = "font-family:'Limelight',serif";
  const CZ = "font-family:'Cinzel',serif";

  const inner = `
  <rect width="${W}" height="${H}" fill="url(#sky)"/>
  <g fill="#D9B65A" fill-opacity="0.07" clip-path="url(#aboveHz)">${rays}</g>
  <rect width="${W}" height="${hz}" fill="url(#halo)"/>

  <!-- huerta -->
  <rect y="${hz}" width="${W}" height="${H - hz}" fill="url(#field)"/>
  <g fill="#3E6B3A" fill-opacity="0.55">${furrows}</g>
  ${river}

  <!-- sol de coliflor -->
  <g clip-path="url(#aboveHz)">
    ${crownBack}
    ${crownFront}
    <g clip-path="url(#sunClip)">${head}</g>
    <circle cx="${cx}" cy="${hz}" r="${R + 4}" fill="none" stroke="url(#goldH)" stroke-width="3"/>
  </g>
  <rect x="0" y="${hz - 2}" width="${W}" height="4" fill="url(#goldH)"/>

  <!-- columnas -->
  ${cols}

  <!-- estilóbato (gradas) -->
  <rect x="40" y="${yb}" width="${W - 80}" height="16" fill="url(#stone)"/>
  <rect x="24" y="${yb + 16}" width="${W - 48}" height="16" fill="#D8C8A3"/>
  <rect x="0" y="${yb + 32}" width="${W}" height="122" fill="url(#stone)"/>
  <rect x="0" y="${yb + 32}" width="${W}" height="3" fill="#B39E70"/>
  <text x="${cx}" y="${yb + 128}" text-anchor="middle" style="${CZ};font-weight:900;font-size:92px;letter-spacing:15px" fill="#1E3D2A">${T.ciudad.toUpperCase()}</text>
  <rect x="0" y="${yb + 151}" width="${W}" height="3" fill="#B39E70"/>

  <!-- banda inferior -->
  <rect x="0" y="${yb + 154}" width="${W}" height="${H - yb - 154}" fill="#0B1A13"/>
  <text x="${cx}" y="${yb + 213}" text-anchor="middle" style="${JS};font-weight:700;font-size:38px;letter-spacing:14px" fill="#E8CB78">${T.fechas.toUpperCase()}</text>
  <text x="${cx}" y="${yb + 240}" text-anchor="middle" style="${JS};font-weight:400;font-size:14.5px;letter-spacing:5px" fill="#CDBB93">${T.fitr.toUpperCase()} · ${T.region.toUpperCase()}</text>

  <!-- cabecera -->
  <g text-anchor="middle">
    <text x="${cx}" y="96" style="${JS};font-weight:700;font-size:25px;letter-spacing:10px" fill="#E8CB78">${T.edicion} · ${T.jornadas.toUpperCase()}</text>
    <line x1="120" y1="122" x2="${W - 120}" y2="122" stroke="url(#goldH)" stroke-width="1.5"/>
    <line x1="120" y1="128" x2="${W - 120}" y2="128" stroke="url(#goldH)" stroke-width="0.8"/>
    <text x="${cx}" y="232" style="${LL};font-size:104px;letter-spacing:2px" fill="#F3E9D2">${T.verdura.toUpperCase()}</text>
    <line x1="120" y1="268" x2="${W - 120}" y2="268" stroke="url(#goldH)" stroke-width="0.8"/>
    <line x1="120" y1="274" x2="${W - 120}" y2="274" stroke="url(#goldH)" stroke-width="1.5"/>
  </g>
  `;
  return svgDoc(inner, { bg: '#0B1A13', fonts: ['josefin', 'limelight', 'cinzel'], defs });
}

module.exports = { svg };
