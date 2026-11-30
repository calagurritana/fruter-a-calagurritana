// CARTEL 4 — «Capas de huerta» · Risografía contemporánea
// Referencias: el cartel de festival actual de estudios risográficos de Ámsterdam,
// Berlín, Copenhague o Milán (tintas planas fluorescentes que se sobreimprimen,
// tramas de semitono, registro imperfecto) y los carteles de mercados de productores
// de los Países Bajos y Escandinavia.
// Cada tinta es una verdura: amarillo = coliflor, rosa = pimiento,
// verde = alcachofa y espárrago, azul = flor de borraja, el dibujo y el texto.
const { W, H, T, rng, n, smoothClosed, svgDoc } = require('./lib');

const INK = {
  yellow: '#FFE800',
  pink: '#FF48B0',
  green: '#00A95C',
  blue: '#0078BF',
  paper: '#F4F0E6',
};

function halftone({ x0, y0, x1, y1, step, ang = 0.26, radius }) {
  // rejilla girada de puntos; radius(x,y) -> radio (0 = sin punto)
  let s = '';
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  const R = Math.hypot(x1 - x0, y1 - y0) / 2 + step;
  const ca = Math.cos(ang), sa = Math.sin(ang);
  for (let u = -R; u <= R; u += step) {
    for (let v = -R; v <= R; v += step) {
      const x = cx + u * ca - v * sa;
      const y = cy + u * sa + v * ca;
      if (x < x0 || x > x1 || y < y0 || y > y1) continue;
      const rr = radius(x, y);
      if (rr > 0.4) s += `<circle cx="${n(x)}" cy="${n(y)}" r="${n(rr)}"/>`;
    }
  }
  return s;
}

// Pimiento morrón (centrado en 0,0; ~320 x 400)
const PEPPER = 'M0,-170 C60,-205 150,-205 156,-120 C168,-40 166,82 130,150 C110,196 70,206 45,180 C25,212 -25,212 -45,180 C-70,206 -110,196 -130,150 C-166,82 -168,-40 -156,-120 C-150,-205 -60,-205 0,-170Z';

function svg() {
  const r = rng(404);
  const mis = () => `translate(${n(r.range(-3, 3))},${n(r.range(-3, 3))})`;

  // ---------- AMARILLO: sol de semitono + coliflor ----------
  const sun = halftone({
    x0: 0, y0: 300, x1: W, y1: 1080, step: 11,
    radius: (x, y) => {
      const d = Math.hypot(x - 480, y - 700) / 430;
      return d > 1 ? 0 : 5.2 * (1 - d) ** 0.9;
    },
  });
  const ccx = 520, cby = 790;
  let cauli = `<ellipse cx="${ccx}" cy="${cby - 90}" rx="205" ry="185"/>`;
  const florets = [];
  for (let i = 0; i < 7; i++) {
    const a = Math.PI + (i / 6) * Math.PI;
    florets.push([ccx + Math.cos(a) * 170, cby - 90 + Math.sin(a) * 170, 62]);
  }
  for (let i = 0; i < 4; i++) {
    const a = Math.PI * 1.15 + (i / 3) * Math.PI * 0.7;
    florets.push([ccx + Math.cos(a) * 90, cby - 90 + Math.sin(a) * 88, 56]);
  }
  for (const [x, y, rr] of florets) cauli += `<circle cx="${n(x)}" cy="${n(y)}" r="${rr}"/>`;
  // ramilletes marcados en blanco (papel)
  let cauliCuts = '';
  for (const [x, y, rr] of florets) {
    cauliCuts += `<path d="M${n(x - rr * 0.8)},${n(y + rr * 0.15)} A${rr * 0.85},${rr * 0.85} 0 0 1 ${n(x + rr * 0.8)},${n(y + rr * 0.15)}" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/>`;
  }

  // ---------- ROSA: pimiento + Calahorra ----------
  const pepperT = 'translate(300,770) rotate(-14) scale(1.02)';
  const pepper = `<g transform="${pepperT}"><path d="${PEPPER}"/>
    <path d="M-118,-90 C-130,-20 -120,60 -96,110" fill="none" stroke="#fff" stroke-width="16" stroke-linecap="round"/>
    <path d="M-112,-128 L-110,-116" stroke="#fff" stroke-width="16" stroke-linecap="round"/></g>`;
  const pepperDots = `<g clip-path="url(#pepClip)">${halftone({
    x0: 120, y0: 560, x1: 500, y1: 1000, step: 9, ang: 0.8,
    radius: (x, y) => { const t = (x - 260) / 240 + (y - 760) / 500; return t < 0 ? 0 : Math.min(4.6, t * 4.8); },
  })}</g>`;

  // ---------- VERDE: alcachofa, espárragos, hojas, rabo ----------
  let green = '';
  // hojas de coliflor
  const leaf = (x0, y0, ang, L, w) => {
    const a = (ang * Math.PI) / 180;
    const ux = Math.sin(a), uy = -Math.cos(a), px = -uy, py = ux;
    const pts = [];
    const N = 24;
    for (let i = 0; i <= N; i++) {
      const t = i / N;
      const wv = w * Math.sin(Math.PI * t) ** 0.7 * (0.85 + 0.15 * Math.sin(t * 22));
      pts.push([x0 + ux * L * t + px * wv, y0 + uy * L * t + py * wv]);
    }
    for (let i = N; i >= 0; i--) {
      const t = i / N;
      const wv = w * Math.sin(Math.PI * t) ** 0.7 * (0.85 + 0.15 * Math.sin(t * 22 + 1));
      pts.push([x0 + ux * L * t - px * wv, y0 + uy * L * t - py * wv]);
    }
    return `<path d="${smoothClosed(pts, 0.9)}"/><path d="M${n(x0)},${n(y0)} L${n(x0 + ux * L * 0.85)},${n(y0 + uy * L * 0.85)}" stroke="#fff" stroke-width="4"/>`;
  };
  green += leaf(540, 905, 58, 240, 52) + leaf(560, 910, 92, 210, 46);
  // rabo del pimiento
  green += `<g transform="${pepperT}"><path d="M-62,-178 C-30,-206 30,-206 62,-178 C40,-160 -40,-160 -62,-178Z"/><path d="M-10,-186 C-14,-230 4,-262 40,-280 L52,-262 C22,-248 10,-224 12,-186Z"/></g>`;
  // espárragos
  const aspar = (x0, y0, x1, y1, w) => {
    const ang = Math.atan2(y1 - y0, x1 - x0);
    const L = Math.hypot(x1 - x0, y1 - y0);
    const deg = (ang * 180) / Math.PI;
    return `<g transform="translate(${n(x0)},${n(y0)}) rotate(${n(deg)})">
      <rect x="0" y="${-w / 2}" width="${n(L - w * 1.6)}" height="${w}"/>
      <path d="M${n(L - w * 1.7)},${-w / 2} C${n(L - w * 0.8)},${-w * 0.58} ${n(L - w * 0.2)},${-w * 0.25} ${n(L)},0 C${n(L - w * 0.2)},${w * 0.25} ${n(L - w * 0.8)},${w * 0.58} ${n(L - w * 1.7)},${w / 2}Z"/>
      <path d="M${n(L - w * 1.55)},${-w * 0.42} L${n(L - w * 0.9)},${-w * 0.05} M${n(L - w * 1.05)},${-w * 0.4} L${n(L - w * 0.45)},${-w * 0.05}" stroke="#fff" stroke-width="3.5"/>
      ${[0.25, 0.48, 0.68].map((f) => `<path d="M${n(L * f)},${n(-w / 2 + 2)} l14,-9" stroke="#fff" stroke-width="3"/>`).join('')}
    </g>`;
  };
  green += aspar(800, 1062, 742, 700, 32) + aspar(816, 1066, 814, 656, 34) + aspar(832, 1062, 884, 704, 30);
  // alcachofa
  const ax = 700, ay = 512;
  let arti = `<path d="M${ax - 14},${ay + 90} L${ax - 12},${ay + 150} L${ax + 12},${ay + 150} L${ax + 14},${ay + 90}Z"/>`;
  const rowsA = [
    { y: 96, k: 4, w: 64, h: 96 }, { y: 54, k: 5, w: 58, h: 92 }, { y: 10, k: 4, w: 56, h: 88 },
    { y: -30, k: 3, w: 52, h: 82 }, { y: -66, k: 2, w: 48, h: 72 }, { y: -92, k: 1, w: 44, h: 60 },
  ].reverse();
  for (const row of rowsA) {
    const span = (row.k - 1) * row.w * 0.8;
    for (let i = 0; i < row.k; i++) {
      const px = ax - span / 2 + i * row.w * 0.8, py = ay + row.y, tilt = (px - ax) * 0.25;
      arti += `<path d="M${n(px - row.w / 2)},${n(py)} Q${n(px - row.w * 0.45 + tilt * 0.4)},${n(py - row.h * 0.6)} ${n(px + tilt)},${n(py - row.h)} Q${n(px + row.w * 0.45 + tilt * 0.4)},${n(py - row.h * 0.6)} ${n(px + row.w / 2)},${n(py)} Q${n(px)},${n(py + 12)} ${n(px - row.w / 2)},${n(py)}Z" stroke="#fff" stroke-width="4.5" paint-order="stroke"/>`;
    }
  }
  green += arti;

  // ---------- AZUL: borrajas, línea de dibujo desregistrada y textos ----------
  const borage = (cx, cy, R, rot) => {
    let s = '';
    for (let i = 0; i < 5; i++) {
      const a = rot + (i * 2 * Math.PI) / 5;
      const tx = cx + Math.cos(a) * R, ty = cy + Math.sin(a) * R;
      const lx = cx + Math.cos(a - 0.55) * R * 0.5, ly = cy + Math.sin(a - 0.55) * R * 0.5;
      const rx = cx + Math.cos(a + 0.55) * R * 0.5, ry = cy + Math.sin(a + 0.55) * R * 0.5;
      s += `<path d="M${n(cx)},${n(cy)} Q${n(lx)},${n(ly)} ${n(tx)},${n(ty)} Q${n(rx)},${n(ry)} ${n(cx)},${n(cy)}Z"/>`;
    }
    s += `<circle cx="${n(cx)}" cy="${n(cy)}" r="${n(R * 0.16)}" fill="#fff"/>`;
    return s;
  };
  const borages = [
    [110, 470, 44, 0.1], [600, 440, 26, 0.7], [140, 1010, 30, 0.3], [430, 420, 20, 0.9], [640, 1010, 24, 0.5],
  ].filter((b) => b[2] > 0).map((b) => borage(...b)).join('');
  // línea de dibujo (contornos desplazados respecto a las manchas)
  let key = '';
  key += `<g transform="translate(9,-7) ${pepperT}"><path d="${PEPPER}" fill="none" stroke-width="3.2"/>
    <path d="M-45,180 C-36,90 -40,-60 -60,-150 M45,180 C40,90 44,-60 62,-150" fill="none" stroke-width="3.2"/></g>`;
  for (const [x, y, rr] of florets.slice(0, 7)) key += `<path d="M${n(x - rr + 8)},${n(y + 6)} A${rr},${rr} 0 0 1 ${n(x + rr + 8)},${n(y + 6)}" transform="translate(-6,8)" fill="none" stroke-width="3"/>`;

  const BG = "font-family:'Bricolage Grotesque',sans-serif";
  const MO = "font-family:'DM Mono',monospace";

  const defs = `
  <filter id="grain" x="0" y="0" width="100%" height="100%" filterUnits="userSpaceOnUse">
    <feTurbulence type="fractalNoise" baseFrequency="0.95" numOctaves="2" seed="11" result="noise"/>
    <feColorMatrix in="noise" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -2.4 2.05" result="mask"/>
    <feComposite in="SourceGraphic" in2="mask" operator="in"/>
  </filter>
  <filter id="paperTex" x="0" y="0" width="100%" height="100%">
    <feTurbulence type="fractalNoise" baseFrequency="0.6" numOctaves="3" seed="3"/>
    <feColorMatrix type="matrix" values="0 0 0 0 0.5  0 0 0 0 0.45  0 0 0 0 0.35  0 0 0 0.07 0"/>
  </filter>
  <clipPath id="pepClip"><path d="${PEPPER}" transform="${pepperT}"/></clipPath>
  `;

  const layer = (fill, body, extra = '') => `<g style="mix-blend-mode:multiply" ${extra}><g filter="url(#grain)" fill="${fill}" stroke="${fill}" stroke-width="0">${body}</g></g>`;

  const inner = `
  ${layer(INK.yellow, `<g fill="${INK.yellow}">${sun}</g><g transform="${mis()}">${cauli}${cauliCuts}</g>`)}
  ${layer(INK.pink, `<g transform="${mis()}">${pepper}${pepperDots}</g>
     <text x="${W / 2}" y="1196" text-anchor="middle" style="${BG};font-weight:800;font-size:184px;letter-spacing:-8px">${T.ciudad}</text>
     <circle cx="808" cy="150" r="82"/>
     <rect x="762" y="968" width="110" height="20" rx="4" transform="rotate(-3 817 978)"/>`)}
  ${layer(INK.green, `<g transform="${mis()}">${green}</g>
     <rect x="40" y="1218" width="${W - 80}" height="4"/>
     <text x="${W - 42}" y="352" text-anchor="end" style="${BG};font-weight:800;font-size:54px;letter-spacing:-2px">${T.fechas}</text>`)}
  ${layer(INK.blue, `<g transform="${mis()}">${borages}</g>
     <g fill="none" stroke="${INK.blue}" stroke-linecap="round">${key}</g>
     <g style="${BG};font-weight:800;font-size:84px;letter-spacing:-3px">
       <text x="42" y="118">Jornadas</text>
       <text x="42" y="196">Gastronómicas</text>
       <text x="42" y="274">de la Verdura</text>
     </g>
     <g style="${MO};font-weight:500;font-size:17px;letter-spacing:1px">
       <text x="42" y="1254">${T.fitr.toUpperCase()}</text>
       <text x="${W - 42}" y="1254" text-anchor="end">${T.region.toUpperCase()}</text>
       <text x="42" y="1278" fill="${INK.blue}" fill-opacity="0.75">COLIFLOR · PIMIENTO · ALCACHOFA · ESPÁRRAGO · BORRAJA</text>
       <text x="${W - 42}" y="1278" text-anchor="end">${T.anio}</text>
     </g>`)}
  <g style="${BG};font-weight:800;font-size:58px;letter-spacing:-2px" fill="${INK.paper}" text-anchor="middle">
    <text x="808" y="148">${T.edicion}</text>
  </g>
  <text x="808" y="182" text-anchor="middle" style="${MO};font-weight:500;font-size:15px;letter-spacing:2px" fill="${INK.paper}">EDICIÓN</text>
  <rect width="${W}" height="${H}" filter="url(#paperTex)"/>
  `;
  return svgDoc(inner, { bg: INK.paper, fonts: ['bricolage', 'dmmono'], defs });
}

module.exports = { svg };
