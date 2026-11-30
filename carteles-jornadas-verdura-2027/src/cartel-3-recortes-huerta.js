// CARTEL 3 — «Huerta recortada» · Papeles recortados
// Referencias: Henri Matisse, «Jazz» (1947) y los gouaches découpés de Niza;
// carteles de mercados provenzales y de la Sagra italiana de los años 50.
// Bodegón de la huerta calagurritana hecho con tijera: coliflor, pimiento,
// alcachofa, espárrago blanco y estrellas de flor de borraja.
const { W, H, T, rng, n, smoothClosed, svgDoc } = require('./lib');

const C = {
  paper: '#F1E8D5',
  blue: '#21409A',
  red: '#E1452E',
  yellow: '#F5BE1E',
  green: '#2C8A4A',
  green2: '#86BF55',
  violet: '#6E3B78',
  black: '#1A1A1A',
  cream: '#FBF6EA',
  pink: '#F2A7B5',
};

// Tijera: añade pequeñas irregularidades a un contorno
function cut(r, pts, j = 2.2) {
  return pts.map(([x, y]) => [x + r.range(-j, j), y + r.range(-j, j)]);
}

// Hoja lobulada «tipo alga» a lo largo de un eje
function lobedLeaf(r, x0, y0, ang, L, wMax, lobes, fill) {
  const a = (ang * Math.PI) / 180;
  const ux = Math.sin(a), uy = -Math.cos(a), px = -uy, py = ux;
  const N = lobes * 6;
  const left = [], right = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    const env = Math.sin(Math.PI * Math.min(1, t * 1.08)) ** 0.8;
    const lobe = 0.62 + 0.38 * Math.abs(Math.sin(t * lobes * Math.PI));
    const wl = wMax * env * lobe;
    const wr = wMax * env * (0.62 + 0.38 * Math.abs(Math.sin(t * lobes * Math.PI + 1.3)));
    const cx = x0 + ux * L * t, cy = y0 + uy * L * t;
    left.push([cx + px * wl, cy + py * wl]);
    right.push([cx - px * wr, cy - py * wr]);
  }
  const pts = cut(r, left.concat(right.reverse()), 1.6);
  return `<path d="${smoothClosed(pts, 0.9)}" fill="${fill}"/>`;
}

function star(cx, cy, R, r0, k, rot, fill, r) {
  const pts = [];
  for (let i = 0; i < k * 2; i++) {
    const a = rot + (i * Math.PI) / k;
    const rr = (i % 2 ? r0 : R) * (1 + (r ? r.range(-0.08, 0.08) : 0));
    pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]);
  }
  return `<path d="M${pts.map((p) => n(p[0]) + ',' + n(p[1])).join('L')}Z" fill="${fill}"/>`;
}

// Flor de borraja: 5 pétalos apuntados + centro oscuro
function borage(cx, cy, R, rot, fill, center) {
  let s = '';
  for (let i = 0; i < 5; i++) {
    const a = rot + (i * 2 * Math.PI) / 5;
    const tx = cx + Math.cos(a) * R, ty = cy + Math.sin(a) * R;
    const la = a - 0.5, ra = a + 0.5;
    const lx = cx + Math.cos(la) * R * 0.42, ly = cy + Math.sin(la) * R * 0.42;
    const rx = cx + Math.cos(ra) * R * 0.42, ry = cy + Math.sin(ra) * R * 0.42;
    s += `<path d="M${n(cx)},${n(cy)} Q${n(lx)},${n(ly)} ${n(tx)},${n(ty)} Q${n(rx)},${n(ry)} ${n(cx)},${n(cy)}Z" fill="${fill}"/>`;
  }
  s += star(cx, cy, R * 0.3, R * 0.14, 5, rot + 0.6, center);
  return s;
}

function svg() {
  const r = rng(1947);
  const P = { x: 44, y: 44, w: W - 88, h: 812 }; // panel azul

  // ---------- COLIFLOR ----------
  // pella hecha de ramilletes recortados (círculos festoneados) con el corte en azul
  const ccx = 470, cby = 668;
  // ramilletes dispuestos en abanico (anillos concéntricos), como una pella real
  const lumpsDef = [];
  const ring = (R, a0, a1, k, rr) => {
    for (let i = 0; i < k; i++) {
      const t = a0 + ((a1 - a0) * (i + 0.5)) / k;
      const a = (t * Math.PI) / 180;
      lumpsDef.push([Math.cos(a) * R * 1.12, Math.sin(a) * R + 30, rr * r.range(0.92, 1.08)]);
    }
  };
  ring(210, 186, 354, 8, 58);
  ring(132, 196, 344, 6, 56);
  ring(52, 215, 325, 3, 50);
  let cauliLumps = '';
  lumpsDef.forEach(([dx, dy, rr], i) => {
    const pts = [];
    const k = 7 + (i % 3);
    const ph = r.range(0, 6.28);
    for (let j = 0; j < 40; j++) {
      const t = (j / 40) * Math.PI * 2;
      const rad = rr * (1 + 0.1 * Math.abs(Math.sin(t * k / 2 + ph)));
      pts.push([ccx + dx + Math.cos(t) * rad, cby + dy + Math.sin(t) * rad]);
    }
    cauliLumps += `<path d="${smoothClosed(cut(r, pts, 1.2), 0.9)}" fill="${i % 2 ? C.cream : '#EFE4CA'}" stroke="${C.blue}" stroke-width="7" paint-order="stroke"/>`;
  });

  // ---------- HOJAS DE COLIFLOR ----------
  const leavesBack = [
    lobedLeaf(r, ccx - 40, cby + 60, -60, 360, 66, 5, C.green),
    lobedLeaf(r, ccx + 40, cby + 60, 60, 360, 66, 5, C.green),
    lobedLeaf(r, ccx - 20, cby + 70, -30, 340, 58, 4, C.green2),
    lobedLeaf(r, ccx + 20, cby + 70, 32, 340, 58, 4, C.green2),
  ].join('');
  const leavesFront = [
    lobedLeaf(r, ccx - 10, cby + 110, -80, 330, 58, 4, C.green2),
    lobedLeaf(r, ccx + 10, cby + 110, 82, 320, 58, 4, C.green),
  ].join('');

  // ---------- PIMIENTO ROJO ----------
  const pep = (() => {
    // eje curvo de un pimiento alargado (tipo «del cristal»)
    const spine = [];
    for (let i = 0; i <= 30; i++) {
      const t = i / 30;
      spine.push([118 + 150 * t + 46 * Math.sin(t * Math.PI * 0.9), 268 + 360 * t]);
    }
    const left = [], right = [];
    for (let i = 0; i < spine.length; i++) {
      const t = i / (spine.length - 1);
      const [x, y] = spine[i];
      const [x2, y2] = spine[Math.min(i + 1, spine.length - 1)];
      const [x0, y0] = spine[Math.max(i - 1, 0)];
      const dx = x2 - x0, dy = y2 - y0, l = Math.hypot(dx, dy);
      const px = -dy / l, py = dx / l;
      const wv = 76 * Math.pow(Math.sin(Math.PI * (0.18 + 0.82 * t)), 0.55) * (1 - 0.55 * t) + 6;
      left.push([x + px * wv, y + py * wv]);
      right.push([x - px * wv * 0.92, y - py * wv * 0.92]);
    }
    const body = smoothClosed(cut(r, left.concat(right.reverse()), 1.5), 0.9);
    // brillo recortado
    const sh = spine.slice(4, 22).map(([x, y], i) => [x - 30 + i * 0.6, y]);
    const shine = `<path d="${smoothClosed(sh.concat(sh.slice().reverse().map(([x, y]) => [x + 10, y])), 0.9)}" fill="#F37A5F"/>`;
    // cáliz y rabo
    const [sx, sy] = spine[0];
    const calyx = star(sx + 4, sy + 6, 52, 22, 5, -1.2, C.green, r);
    const stem = `<path d="M${n(sx)},${n(sy)} C${n(sx - 4)},${n(sy - 40)} ${n(sx + 20)},${n(sy - 64)} ${n(sx + 46)},${n(sy - 72)} L${n(sx + 50)},${n(sy - 60)} C${n(sx + 28)},${n(sy - 52)} ${n(sx + 12)},${n(sy - 36)} ${n(sx + 14)},${n(sy)}Z" fill="${C.green}"/>`;
    return `<path d="${body}" fill="${C.red}"/>${shine}${calyx}${stem}`;
  })();

  // ---------- ALCACHOFA ----------
  const arti = (() => {
    const ax = 738, ay = 322; // centro
    let s = '';
    // tallo
    s += `<path d="M${ax - 12},${ay + 70} C${ax - 10},${ay + 130} ${ax + 20},${ay + 180} ${ax + 64},${ay + 205} L${ax + 80},${ay + 188} C${ax + 40},${ay + 166} ${ax + 16},${ay + 120} ${ax + 14},${ay + 70}Z" fill="${C.green}"/>`;
    const rows = [
      { y: 92, n: 4, w: 64, h: 92, c: C.green },
      { y: 58, n: 5, w: 56, h: 90, c: C.green2 },
      { y: 20, n: 4, w: 54, h: 86, c: C.green },
      { y: -16, n: 3, w: 50, h: 82, c: C.violet },
      { y: -50, n: 2, w: 46, h: 74, c: C.green2 },
      { y: -78, n: 1, w: 44, h: 64, c: C.violet },
    ].reverse();
    for (const row of rows) {
      const span = (row.n - 1) * row.w * 0.82;
      for (let i = 0; i < row.n; i++) {
        const px = ax - span / 2 + i * row.w * 0.82;
        const py = ay + row.y;
        const tilt = (px - ax) * 0.25;
        const pts = cut(r, [
          [px - row.w / 2, py], [px - row.w * 0.42 + tilt * 0.4, py - row.h * 0.55],
          [px + tilt, py - row.h], [px + row.w * 0.42 + tilt * 0.4, py - row.h * 0.55],
          [px + row.w / 2, py], [px, py + 10],
        ], 1.2);
        s += `<path d="${smoothClosed(pts, 0.55)}" fill="${row.c}"/>`;
      }
    }
    return s;
  })();

  // ---------- ESPÁRRAGOS BLANCOS ----------
  const aspar = (x0, y0, ang, L, w) => {
    const a = (ang * Math.PI) / 180;
    const ux = Math.sin(a), uy = -Math.cos(a), px = -uy, py = ux;
    const p = (t, o) => [x0 + ux * L * t + px * o, y0 + uy * L * t + py * o];
    const body = cut(r, [p(0, -w / 2), p(0.8, -w * 0.46), p(0.9, -w * 0.5), p(1, 0), p(0.9, w * 0.5), p(0.8, w * 0.46), p(0, w / 2)], 1);
    const tip = cut(r, [p(0.79, -w * 0.5), p(0.9, -w * 0.52), p(1, 0), p(0.9, w * 0.52), p(0.79, w * 0.5), p(0.82, 0)], 0.8);
    return `<path d="${smoothClosed(body, 0.45)}" fill="${C.cream}"/><path d="${smoothClosed(tip, 0.5)}" fill="${C.pink}"/>`;
  };
  const asparagus = [
    aspar(560, 860, 28, 430, 30),
    aspar(610, 860, 36, 380, 28),
    aspar(660, 860, 44, 330, 26),
  ].join('');

  // ---------- ESTRELLAS / BORRAJAS ----------
  const stars = [
    star(110, 815, 30, 11, 6, 0.3, C.yellow, r),
    star(845, 585, 34, 12, 6, 0.1, C.yellow, r),
    star(560, 262, 24, 9, 6, 0.5, C.yellow, r),
    star(388, 318, 16, 6, 5, 0.2, C.yellow, r),
    star(850, 120, 20, 7, 5, 0.9, C.yellow, r),
    star(640, 170, 13, 5, 5, 0.4, C.yellow, r),
  ].join('');
  const borages = [
    borage(100, 600, 42, -0.2, C.cream, C.black),
    borage(830, 800, 32, 0.4, C.cream, C.black),
    borage(285, 836, 24, 0.9, C.cream, C.black),
    borage(500, 232, 20, 0.2, C.cream, C.black),
  ].join('');

  const F = "font-family:'Fraunces',serif";
  const soft = "font-variation-settings:'SOFT' 100,'WONK' 1,'opsz' 144";

  const defs = `
  <filter id="paper" x="0" y="0" width="100%" height="100%">
    <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="7" result="n"/>
    <feColorMatrix in="n" type="matrix" values="0 0 0 0 0.45  0 0 0 0 0.38  0 0 0 0 0.25  0 0 0 0.09 0"/>
  </filter>
  <filter id="lift" x="-10%" y="-10%" width="120%" height="120%">
    <feDropShadow dx="2" dy="3" stdDeviation="2.2" flood-color="#0A1640" flood-opacity="0.35"/>
  </filter>
  <clipPath id="panel"><rect x="${P.x}" y="${P.y}" width="${P.w}" height="${P.h}"/></clipPath>
  `;

  const inner = `
  <rect x="${P.x}" y="${P.y}" width="${P.w}" height="${P.h}" fill="${C.blue}"/>
  <g clip-path="url(#panel)" filter="url(#lift)">
    ${stars}
    ${leavesBack}
    ${asparagus}
    ${cauliLumps}
    ${leavesFront}
    ${pep}
    ${arti}
    ${borages}
  </g>

  <!-- título dentro del panel -->
  <g style="${F};${soft};font-weight:600" fill="${C.cream}">
    <text x="${P.x + 40}" y="${P.y + 78}" style="font-size:40px">${T.edicion} ${T.jornadas}</text>
    <text x="${P.x + 40}" y="${P.y + 128}" style="font-size:40px;font-style:italic">${T.verdura}</text>
  </g>

  <!-- pie -->
  <text x="${P.x - 4}" y="1052" style="${F};${soft};font-weight:900;font-size:184px;letter-spacing:-5px" fill="${C.blue}">${T.ciudad}</text>
  <rect x="${P.x}" y="1094" width="380" height="162" fill="${C.red}" filter="url(#lift)"/>
  <text x="${P.x + 190}" y="1166" text-anchor="middle" style="${F};${soft};font-weight:800;font-size:58px" fill="${C.cream}">${T.mes}</text>
  <text x="${P.x + 190}" y="1230" text-anchor="middle" style="${F};${soft};font-weight:800;font-size:58px" fill="${C.cream}">${T.anio}</text>
  <rect x="${P.x + 400}" y="1094" width="${P.w - 400}" height="162" fill="${C.yellow}" filter="url(#lift)"/>
  <g style="${F};${soft}" fill="${C.black}">
    <text x="${P.x + 424}" y="1148" style="font-weight:700;font-size:27px">${T.fitr.replace(' Regional', '')}</text>
    <text x="${P.x + 424}" y="1182" style="font-weight:700;font-size:27px">Regional</text>
    <text x="${P.x + 424}" y="1232" style="font-weight:500;font-style:italic;font-size:25px">${T.region}</text>
  </g>
  <g>${borage(W - P.x - 58, 1200, 34, 0.3, C.blue, C.black)}</g>

  <rect width="${W}" height="${H}" filter="url(#paper)"/>
  `;
  return svgDoc(inner, { bg: C.paper, fonts: ['fraunces'], defs });
}

module.exports = { svg };
