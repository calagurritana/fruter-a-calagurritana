'use strict';
/* Veda del coto: si hoy (y ahora) se puede cazar.
   Pinta el coto de rojo cuando no se puede cazar, de ámbar cuando solo se puede en algunas
   zonas, avisa del final de la jornada y deja consultar cualquier día de la temporada.
   Las reglas salen de datos/veda-*.json (la veda que publica cada sociedad). */
{
  const $ = (id) => document.getElementById(id);
  const C = window.coto;
  if (!C) throw new Error('Veda no disponible');

  const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
  const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const deIso = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  const hhmm = (d) => d.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
  const nombreDia = (d) => `${DIAS[d.getDay()]} ${d.getDate()} de ${MESES[d.getMonth()]}`;
  const mayus = (t) => t.charAt(0).toUpperCase() + t.slice(1);

  let veda = null, coto = null, centro = null, pane = null, capa = null, chip = null;

  // ---------- Sol: salida y puesta (ecuación del amanecer; ~1 min de diferencia con efemérides) ----------
  function sol(fecha) {
    const [lat, lon] = centro;
    const rad = Math.PI / 180;
    const jd0 = Date.UTC(fecha.getFullYear(), fecha.getMonth(), fecha.getDate()) / 86400000 + 2440587.5;
    const n = Math.ceil(jd0 - 2451545.0 + 0.0008);
    const Jm = n - lon / 360;
    const M = (357.5291 + 0.98560028 * Jm) % 360;
    const Cc = 1.9148 * Math.sin(M * rad) + 0.02 * Math.sin(2 * M * rad) + 0.0003 * Math.sin(3 * M * rad);
    const Lm = (M + Cc + 180 + 102.9372) % 360;
    const Jt = 2451545.0 + Jm + 0.0053 * Math.sin(M * rad) - 0.0069 * Math.sin(2 * Lm * rad);
    const sd = Math.sin(Lm * rad) * Math.sin(23.4397 * rad), cd = Math.cos(Math.asin(sd));
    const cw = (Math.sin(-0.833 * rad) - Math.sin(lat * rad) * sd) / (Math.cos(lat * rad) * cd);
    const w = Math.acos(Math.max(-1, Math.min(1, cw))) / rad;
    const aFecha = (j) => new Date((j - 2440587.5) * 86400000);
    return { salida: aFecha(Jt - w / 360), puesta: aFecha(Jt + w / 360) };
  }
  // Hora de una regla ('08:00', 'amanecer', 'anochecer') como Date de ese día
  function momento(fecha, txt, s) {
    if (txt === 'amanecer') return s.salida;
    if (txt === 'anochecer') return s.puesta;
    const [h, m] = txt.split(':').map(Number);
    return new Date(fecha.getFullYear(), fecha.getMonth(), fecha.getDate(), h, m);
  }
  const textoHora = (txt, s) => (txt === 'amanecer' ? `el amanecer (sale el sol a las ${hhmm(s.salida)})` : txt === 'anochecer' ? `el anochecer (se pone el sol a las ${hhmm(s.puesta)})` : `las ${txt}`);

  // ---------- Qué se puede hacer un día ----------
  function dia(fecha) {
    const f = iso(fecha), w = fecha.getDay(), festivo = veda.festivos[f] || null;
    if (f < veda.inicio || f > veda.fin) return { estado: 'cerrada', fecha, festivo };
    let regla = null, especies = null;
    for (const r of veda.reglas) {
      if (r.fechas) { if (r.fechas[f]) { regla = r; especies = r.fechas[f]; break; } continue; }
      if (f >= r.desde && f <= r.hasta && (r.dias.includes(w) || (r.extra || []).includes(f) || (r.festivos && festivo))) { regla = r; especies = r.especies; break; }
    }
    const p = veda.puestos;
    let puesto = null;
    if (p && f >= p.desde && f <= p.hasta) {
      if (p.dias.includes(w) || (p.festivos && festivo)) puesto = { inicio: p.inicio, fin: p.fin };
      else if (p.martes && w === 2) puesto = { inicio: p.martes.inicio, fin: p.martes.fin, nota: p.martes.nota };
    }
    return { estado: regla ? (regla.zona === 'todo' ? 'si' : 'zonas') : 'no', fecha, regla, especies, puesto, festivo, s: sol(fecha) };
  }
  // Lo mismo, teniendo en cuenta la hora de ahora
  function ahora() {
    const t = new Date(), d = dia(t);
    if (d.estado === 'si' || d.estado === 'zonas') {
      const ini = momento(t, d.regla.inicio, d.s), fin = momento(t, d.regla.fin, d.s);
      if (d.regla.inicio !== 'amanecer' && t < ini) d.ahora = 'antes';
      else if (t >= fin) d.ahora = 'terminada';
    }
    if (d.puesto) d.puestoAbierto = t < momento(t, d.puesto.fin, d.s);
    return d;
  }
  function resumen(d) {
    // Texto corto y color para el botón del mapa y el filtro del coto
    const puesto = d.puestoAbierto !== false && d.puesto;
    if (d.estado === 'cerrada') return { color: 'rojo', corto: 'Veda cerrada' };
    if (d.ahora === 'antes') return { color: 'rojo', corto: `Hoy desde las ${d.regla.inicio}` };
    if (d.ahora === 'terminada') return { color: 'rojo', corto: puesto ? 'Jornada acabada · zorzal en puesto sí' : 'Jornada acabada (15:00)' };
    if (d.estado === 'si') return { color: 'verde', corto: 'Hoy se caza' };
    if (d.estado === 'zonas') return { color: 'ambar', corto: 'Hoy: solo algunas zonas' };
    return { color: 'rojo', corto: puesto ? 'Hoy solo zorzal en puesto' : 'Hoy no se caza' };
  }

  // ---------- Mapa: filtro de color sobre el coto y botón «Hoy» ----------
  const COLOR = { rojo: '#e00000', ambar: '#ffb000' };
  function pintarMapa() {
    if (!veda || !coto) { if (capa) capa.clearLayers(); if (chip) chip.hidden = true; return; }
    const d = ahora(), r = resumen(d);
    chip.hidden = false;
    chip.textContent = r.corto;
    chip.dataset.color = r.color;
    capa.clearLayers();
    if (COLOR[r.color]) {
      for (const ll of coto.limites) L.polygon(ll, { pane: 'veda', stroke: false, fillColor: COLOR[r.color], fillOpacity: r.color === 'rojo' ? 0.3 : 0.22, interactive: false }).addTo(capa);
    }
  }
  function prepararMapa() {
    pane = C.mapa.createPane('veda');
    pane.style.zIndex = 390; // debajo de las líneas del límite y de los marcadores
    pane.style.pointerEvents = 'none';
    capa = L.layerGroup().addTo(C.mapa);
    const Control = L.Control.extend({
      options: { position: 'topright' },
      onAdd() {
        const b = L.DomUtil.create('button', 'chip-veda');
        b.type = 'button'; b.id = 'chip-veda'; b.hidden = true; b.title = 'Veda: qué se puede cazar hoy';
        L.DomEvent.disableClickPropagation(b);
        L.DomEvent.on(b, 'click', abrir);
        return b;
      },
    });
    new Control().addTo(C.mapa);
    chip = $('chip-veda');
  }

  // ---------- Hoja «Veda»: el detalle de un día ----------
  function htmlDia(d) {
    const esc = C.escapar;
    const titulo = d.estado === 'cerrada' ? 'Veda cerrada: fuera de la temporada de caza'
      : d.estado === 'si' ? 'Se caza en todo el coto'
        : d.estado === 'zonas' ? 'Se caza solo en algunas zonas'
          : d.puesto ? 'No se caza (solo zorzal en puesto fijo)' : 'No se caza';
    const clase = d.estado === 'si' ? 'verde' : d.estado === 'zonas' ? 'ambar' : 'rojo';
    const filas = [];
    if (d.regla) {
      filas.push(['Dónde', d.estado === 'si' ? esc(veda.todoElCoto) : `<ul>${veda.zonas.map((z) => `<li>${esc(z)}</li>`).join('')}</ul><small>Estas zonas no están dibujadas en el mapa.</small>`]);
      filas.push(['Qué', esc(d.especies)]);
      filas.push(['Horario', `Desde ${esc(textoHora(d.regla.inicio, d.s))} hasta ${esc(textoHora(d.regla.fin, d.s))}.`]);
    }
    if (d.estado !== 'cerrada') {
      filas.push(['Zorzal en puesto fijo', d.puesto ? `Sí: desde ${esc(textoHora(d.puesto.inicio, d.s))} hasta ${esc(textoHora(d.puesto.fin, d.s))}.${d.puesto.nota ? ' ' + esc(d.puesto.nota) : ''}` : 'No.']);
      if (d.regla) filas.push(['Cupos', esc(veda.cupos)]);
    }
    return `<div class="veredicto ${clase}"><b>${esc(titulo)}</b><span>${esc(mayus(nombreDia(d.fecha)))}${d.festivo ? ` · ${esc(d.festivo)} (festivo)` : ''}${d.regla ? ` · ${esc(d.regla.nombre)}` : ''}</span></div>
      <dl>${filas.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl>`;
  }
  function pintarHoja() {
    const f = $('veda-fecha').value ? deIso($('veda-fecha').value) : new Date();
    const hoy = iso(f) === iso(new Date());
    let html = htmlDia(hoy ? ahora() : dia(f));
    if (hoy) {
      const a = ahora();
      if (a.ahora === 'terminada') html = `<p class="aviso-hora">La jornada de hoy ya ha terminado (${C.escapar(a.regla.fin)}).${a.puesto && a.puestoAbierto ? ' El zorzal en puesto fijo sigue abierto.' : ''}</p>` + html;
      if (a.ahora === 'antes') html = `<p class="aviso-hora">Todavía no: hoy se empieza a las ${C.escapar(a.regla.inicio)}.</p>` + html;
    }
    // Próximos 7 días
    const proximos = [];
    for (let i = 1; i <= 7; i++) {
      const x = new Date(f.getFullYear(), f.getMonth(), f.getDate() + i), d = dia(x);
      const t = d.estado === 'si' ? 'Se caza en todo el coto' : d.estado === 'zonas' ? 'Solo en algunas zonas' : d.estado === 'cerrada' ? 'Veda cerrada' : d.puesto ? 'Solo zorzal en puesto' : 'No se caza';
      const c = d.estado === 'si' ? 'verde' : d.estado === 'zonas' ? 'ambar' : 'rojo';
      proximos.push(`<li><button type="button" data-fecha="${iso(x)}"><span class="punto ${c}"></span><b>${C.escapar(mayus(DIAS[x.getDay()]))} ${x.getDate()}</b> · ${C.escapar(t)}${d.festivo ? ' · festivo' : ''}</button></li>`);
    }
    $('veda-dia').innerHTML = html;
    $('veda-proximos').innerHTML = proximos.join('');
    $('veda-recordatorios').innerHTML = veda.recordatorios.map((r) => `<li>${C.escapar(r)}</li>`).join('');
    $('veda-fuente').textContent = `${veda.fuente} ${veda.notaFestivos}`;
  }
  function abrir() {
    if (!veda) return;
    $('veda-fecha').value = iso(new Date());
    $('veda-fecha').min = veda.inicio; $('veda-fecha').max = veda.fin;
    $('veda-titulo').textContent = `Veda ${veda.temporada} · ${coto.corto}`;
    pintarHoja();
    C.abrirHoja('veda');
  }
  $('veda-fecha').addEventListener('change', pintarHoja);
  $('veda-hoy').addEventListener('click', () => { $('veda-fecha').value = iso(new Date()); pintarHoja(); });
  $('veda-proximos').addEventListener('click', (e) => {
    const b = e.target.closest('[data-fecha]');
    if (b) { $('veda-fecha').value = b.dataset.fecha; pintarHoja(); $('veda').scrollTop = 0; }
  });
  $('cerrar-veda').addEventListener('click', () => { $('veda').hidden = true; });

  // ---------- Avisos de la jornada mientras sigues el GPS ----------
  let avisados = {}, avisoDelDia = false;
  addEventListener('coto:posicion', () => {
    if (!veda || avisoDelDia) return;
    avisoDelDia = true;
    const d = ahora(), r = resumen(d);
    if (r.color === 'verde') return;
    const extra = d.puesto && d.puestoAbierto ? ' El zorzal en puesto fijo sí está permitido.' : '';
    if (r.color === 'ambar') C.avisar('aviso', `Ojo: hoy en ${coto.corto} solo se caza en algunas zonas. Míralo en «Hoy».`);
    else C.avisar('aviso', `Ojo: ahora no se puede cazar en ${coto.corto}: ${r.corto.toLowerCase()}.${extra}`);
  });
  addEventListener('coto:parado', () => { avisoDelDia = false; });
  setInterval(() => {
    pintarMapa();
    if (!veda || !C.siguiendo()) return;
    const t = new Date(), d = dia(t), f = iso(t);
    if (!d.regla) return;
    const fin = momento(t, d.regla.fin, d.s), falta = (fin - t) / 60000;
    if (falta <= 15 && falta > 0 && !avisados[f + 'q']) {
      avisados[f + 'q'] = true;
      C.avisar('aviso', `Quedan ${Math.ceil(falta)} minutos para el final de la jornada de caza, a las ${d.regla.fin}.`);
    }
    if (falta <= 0 && falta > -30 && !avisados[f + 'f']) {
      avisados[f + 'f'] = true;
      C.avisar('peligro', `Se ha acabado la jornada de caza de hoy.${d.puesto && t < momento(t, d.puesto.fin, d.s) ? ' El zorzal en puesto fijo sigue hasta ' + (d.puesto.fin === 'anochecer' ? 'el anochecer' : 'las ' + d.puesto.fin) + '.' : ''}`);
    }
  }, 30000);

  // ---------- Carga de la veda del coto elegido ----------
  async function cargar() {
    coto = C.cotoActual();
    veda = null;
    if (coto && coto.veda && coto.limites.length) {
      const b = L.latLngBounds(coto.limites.flat(2));
      centro = [b.getCenter().lat, b.getCenter().lng];
      try {
        const r = await fetch('datos/' + coto.veda, { cache: 'no-cache' });
        if (r.ok) veda = await r.json();
      } catch { veda = null; }
    }
    pintarMapa();
  }
  prepararMapa();
  addEventListener('coto:cargado', cargar);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') pintarMapa(); });

  // Para pruebas: ?hoy=AAAA-MM-DDTHH:MM simula la fecha y la hora
  const simulada = new URLSearchParams(location.search).get('hoy');
  if (simulada) {
    const real = Date, fija = new real(simulada).getTime(), inicioReal = real.now();
    // eslint-disable-next-line no-global-assign
    Date = class extends real { constructor(...a) { if (a.length) super(...a); else super(fija + (real.now() - inicioReal)); } static now() { return fija + (real.now() - inicioReal); } };
  }
}
