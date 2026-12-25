'use strict';
/* Coto Miralbueno · aviso de límites.
   Sigue la posición GPS, calcula la distancia al límite del coto y avisa con
   pitidos, voz, vibración y notificación. Sin dependencias salvo Leaflet. */
{
  const $ = (id) => document.getElementById(id);
  const VERSION_APP = '9 (25-12-2026)';
  let recargaPendiente = false;
  const ES_IOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  // Dentro de la app de Android (Capacitor): GPS, voz y notificaciones nativas, que siguen con la pantalla apagada
  const NATIVO = !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
  const P = NATIVO ? (window.Capacitor.Plugins || {}) : {};
  const VERSION_NUM = 9;
  const URL_APK = 'https://github.com/calagurritana/fruter-a-calagurritana/releases/download/android/coto-miralbueno.apk';
  if (ES_IOS) {
    document.querySelectorAll('.consejo-iphone').forEach((e) => { e.hidden = false; });
    document.querySelectorAll('.consejo-otros').forEach((e) => { e.hidden = true; });
  }
  if (NATIVO) {
    document.querySelectorAll('.consejo-otros').forEach((e) => { e.hidden = true; });
    document.querySelectorAll('.consejo-app').forEach((e) => { e.hidden = false; });
  } else if (/Android/i.test(navigator.userAgent)) {
    document.querySelectorAll('.descarga-android').forEach((e) => { e.hidden = false; });
  }
  const AYUDA_EXACTA = ES_IOS
    ? 'Tu iPhone da una ubicación aproximada: activa «Ubicación exacta» en Ajustes › Privacidad y seguridad › Localización › Sitios web de Safari.'
    : 'El móvil da una ubicación aproximada: activa la ubicación precisa en sus ajustes.';
  const PREFIJO = 'cotoMiralbueno.v1.';

  // ---------- Preferencias (localStorage puede no estar disponible) ----------
  const guardado = {
    leer(k, def) { try { const v = localStorage.getItem(PREFIJO + k); return v == null ? def : JSON.parse(v); } catch { return def; } },
    escribir(k, v) { try { localStorage.setItem(PREFIJO + k, JSON.stringify(v)); } catch { /* sin almacenamiento */ } },
    borrar(k) { try { localStorage.removeItem(PREFIJO + k); } catch { /* nada */ } },
  };
  const cfg = Object.assign(
    { aviso: 100, peligro: 50, prudente: true, sonido: true, voz: true, vibrar: true, capa: 'pnoa', prueba: false },
    guardado.leer('cfg', {}),
  );
  const guardarCfg = () => guardado.escribir('cfg', cfg);

  // ---------- Geometría en metros (proyección local, error despreciable en 15 km) ----------
  let ref = null;
  function fijarReferencia(lat0, lon0) {
    const R = 6371008.8, d = Math.PI / 180;
    ref = { lat0, lon0, kx: R * d * Math.cos(lat0 * d), ky: R * d };
  }
  const aXY = (lat, lon) => [(lon - ref.lon0) * ref.kx, (lat - ref.lat0) * ref.ky];
  const aLL = (x, y) => [ref.lat0 + y / ref.ky, ref.lon0 + x / ref.kx];

  function dentroAnillo(p, anillo) {
    let dentro = false;
    for (let i = 0, j = anillo.length - 1; i < anillo.length; j = i++) {
      const [xi, yi] = anillo[i], [xj, yj] = anillo[j];
      if ((yi > p[1]) !== (yj > p[1]) && p[0] < ((xj - xi) * (p[1] - yi)) / (yj - yi) + xi) dentro = !dentro;
    }
    return dentro;
  }
  const dentroPoligono = (p, pol) => dentroAnillo(p, pol[0]) && !pol.slice(1).some((h) => dentroAnillo(p, h));

  function masCercano(p, pol) {
    let mejor = { d: Infinity, q: null };
    for (const anillo of pol) {
      for (let i = 0; i < anillo.length - 1; i++) {
        const a = anillo[i], b = anillo[i + 1];
        const dx = b[0] - a[0], dy = b[1] - a[1];
        const l2 = dx * dx + dy * dy;
        let t = l2 ? ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l2 : 0;
        t = Math.max(0, Math.min(1, t));
        const q = [a[0] + t * dx, a[1] + t * dy];
        const d = Math.hypot(p[0] - q[0], p[1] - q[1]);
        if (d < mejor.d) mejor = { d, q };
      }
    }
    return mejor;
  }
  const rumbo = (p, q) => ((Math.atan2(q[0] - p[0], q[1] - p[1]) * 180) / Math.PI + 360) % 360;
  const PUNTOS = ['norte', 'noreste', 'este', 'sureste', 'sur', 'suroeste', 'oeste', 'noroeste'];
  const PUNTOS_CORTOS = ['N', 'NE', 'E', 'SE', 'S', 'SO', 'O', 'NO'];
  const sector = (g) => Math.round(g / 45) % 8;
  const metros = (d) => (d >= 1000 ? (d / 1000).toFixed(1).replace('.', ',') + ' km' : Math.round(d) + ' m');

  // ---------- Lectura de límites: GeoJSON, KML, KMZ y GPX ----------
  function anilloCerrado(coords) {
    const c = coords.filter((p) => Number.isFinite(p[0]) && Number.isFinite(p[1])).map((p) => [p[0], p[1]]);
    if (c.length < 3) return null;
    const a = c[0], z = c[c.length - 1];
    if (a[0] !== z[0] || a[1] !== z[1]) { c.push([a[0], a[1]]); c.abierta = true; }
    return c;
  }
  // Tipo según el nombre (para KML y GPX de otras apps o exportados por esta)
  function tipoPorNombre(nombre, def) {
    if (/mancha|caza mayor/i.test(nombre)) return 'mancha_mayor';
    if (/aparcamiento|parking/i.test(nombre)) return 'aparcamiento';
    if (/puesto|zorzal|malviz/i.test(nombre)) return 'puesto_zorzal';
    return def;
  }
  const numeroAparc = (nombre) => (nombre.match(/\d+/) || [nombre])[0];
  function poligono(nombre, anillos, def) {
    const tipo = tipoPorNombre(nombre, def);
    return { tipo, nombre: tipo === 'mancha_mayor' ? nombre.replace(/^.*?(mancha( de)? caza mayor|caza mayor)\s*:?\s*/i, '') : nombre, anillos, cerrada: anillos.some((r) => r.abierta) };
  }
  function punto(nombre, lonlat) {
    const tipo = tipoPorNombre(nombre, 'punto');
    return { tipo, nombre: tipo === 'aparcamiento' ? numeroAparc(nombre) : nombre, punto: lonlat };
  }
  function desdeGeoJSON(obj) {
    const feats = [];
    const agregar = (g, props) => {
      if (!g) return;
      const p = props || {};
      if (g.type === 'Polygon') feats.push({ tipo: p.tipo || 'limite', nombre: p.nombre || p.name || '', anillos: g.coordinates.map(anilloCerrado).filter(Boolean) });
      else if (g.type === 'MultiPolygon') g.coordinates.forEach((c) => agregar({ type: 'Polygon', coordinates: c }, p));
      else if (g.type === 'LineString') { const r = anilloCerrado(g.coordinates); if (r) feats.push({ tipo: p.tipo || 'limite', nombre: p.nombre || p.name || '', anillos: [r], cerrada: !!r.abierta }); }
      else if (g.type === 'MultiLineString') g.coordinates.forEach((c) => agregar({ type: 'LineString', coordinates: c }, p));
      else if (g.type === 'Point') feats.push({ tipo: p.tipo || 'punto', nombre: p.nombre || p.name || '', punto: g.coordinates.slice(0, 2) });
      else if (g.type === 'GeometryCollection') g.geometries.forEach((x) => agregar(x, p));
    };
    if (obj.type === 'FeatureCollection') obj.features.forEach((f) => agregar(f.geometry, f.properties));
    else if (obj.type === 'Feature') agregar(obj.geometry, obj.properties);
    else agregar(obj, {});
    return feats.filter((f) => f.punto || f.anillos.length);
  }
  const porNombre = (raiz, nombre) => Array.from(raiz.getElementsByTagNameNS('*', nombre));
  const leerCoordsKML = (txt) => txt.trim().split(/\s+/).map((t) => t.split(',').map(Number)).filter((c) => c.length >= 2);
  function desdeKML(texto) {
    const doc = new DOMParser().parseFromString(texto, 'application/xml');
    if (doc.getElementsByTagName('parsererror').length) throw new Error('El KML no se puede leer');
    const feats = [];
    for (const pm of porNombre(doc, 'Placemark')) {
      const nombre = (porNombre(pm, 'name')[0]?.textContent || '').trim();
      for (const pg of porNombre(pm, 'Polygon')) {
        const exterior = porNombre(pg, 'outerBoundaryIs').flatMap((b) => porNombre(b, 'coordinates'));
        const interior = porNombre(pg, 'innerBoundaryIs').flatMap((b) => porNombre(b, 'coordinates'));
        const anillos = [...exterior, ...interior].map((c) => anilloCerrado(leerCoordsKML(c.textContent))).filter(Boolean);
        if (anillos.length) feats.push(poligono(nombre, anillos, 'limite'));
      }
      for (const ls of porNombre(pm, 'LineString')) {
        const c = porNombre(ls, 'coordinates')[0];
        const r = c && anilloCerrado(leerCoordsKML(c.textContent));
        if (r) feats.push(poligono(nombre, [r], 'limite'));
      }
      for (const pt of porNombre(pm, 'Point')) {
        const c = porNombre(pt, 'coordinates')[0];
        const v = c && leerCoordsKML(c.textContent)[0];
        if (v) feats.push(punto(nombre, [v[0], v[1]]));
      }
    }
    return feats;
  }
  function desdeGPX(texto) {
    const doc = new DOMParser().parseFromString(texto, 'application/xml');
    if (doc.getElementsByTagName('parsererror').length) throw new Error('El GPX no se puede leer');
    const feats = [];
    const pts = (els) => els.map((e) => [Number(e.getAttribute('lon')), Number(e.getAttribute('lat'))]);
    const nombreDe = (el) => (Array.from(el.children).find((c) => c.localName === 'name')?.textContent || '').trim();
    for (const trk of porNombre(doc, 'trk')) {
      for (const seg of porNombre(trk, 'trkseg')) {
        const r = anilloCerrado(pts(porNombre(seg, 'trkpt')));
        if (r) feats.push(poligono(nombreDe(trk), [r], 'limite'));
      }
    }
    for (const rte of porNombre(doc, 'rte')) {
      const r = anilloCerrado(pts(porNombre(rte, 'rtept')));
      if (r) feats.push(poligono(nombreDe(rte), [r], 'limite'));
    }
    for (const w of porNombre(doc, 'wpt')) {
      feats.push(punto(nombreDe(w), [Number(w.getAttribute('lon')), Number(w.getAttribute('lat'))]));
    }
    return feats;
  }
  async function kmlDeKMZ(buf) {
    const dv = new DataView(buf);
    let e = buf.byteLength - 22;
    while (e >= 0 && dv.getUint32(e, true) !== 0x06054b50) e--;
    if (e < 0) throw new Error('El KMZ no es válido');
    const n = dv.getUint16(e + 10, true);
    let off = dv.getUint32(e + 16, true);
    for (let i = 0; i < n; i++) {
      const metodo = dv.getUint16(off + 10, true), tam = dv.getUint32(off + 20, true);
      const ln = dv.getUint16(off + 28, true), lx = dv.getUint16(off + 30, true), lc = dv.getUint16(off + 32, true);
      const local = dv.getUint32(off + 42, true);
      const nombre = new TextDecoder().decode(new Uint8Array(buf, off + 46, ln));
      off += 46 + ln + lx + lc;
      if (!/\.kml$/i.test(nombre)) continue;
      const ini = local + 30 + dv.getUint16(local + 26, true) + dv.getUint16(local + 28, true);
      const datos = new Uint8Array(buf, ini, tam);
      if (metodo === 0) return new TextDecoder().decode(datos);
      if (metodo === 8 && 'DecompressionStream' in window) {
        const s = new Blob([datos]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
        return await new Response(s).text();
      }
      throw new Error('Este navegador no puede abrir el KMZ: expórtalo como KML');
    }
    throw new Error('El KMZ no contiene ningún KML');
  }
  async function leerArchivo(file) {
    const nombre = file.name.toLowerCase();
    if (nombre.endsWith('.kmz')) return desdeKML(await kmlDeKMZ(await file.arrayBuffer()));
    const texto = await file.text();
    if (nombre.endsWith('.kml') || texto.includes('<kml')) return desdeKML(texto);
    if (nombre.endsWith('.gpx') || texto.includes('<gpx')) return desdeGPX(texto);
    return desdeGeoJSON(JSON.parse(texto));
  }

  // ---------- Mapa ----------
  const mapa = L.map('mapa', { zoomControl: true, attributionControl: true }).setView([42.22, -1.9], 13);
  const WMTS = (capa, servicio, formato) =>
    `https://www.ign.es/wmts/${servicio}?service=WMTS&request=GetTile&version=1.0.0&format=${formato}&layer=${capa}&style=default&tilematrixset=GoogleMapsCompatible&tilematrix={z}&tilerow={y}&tilecol={x}`;
  const IGN = '© <a href="https://www.ign.es">Instituto Geográfico Nacional</a>';
  const fondos = {
    pnoa: L.tileLayer(WMTS('OI.OrthoimageCoverage', 'pnoa-ma', 'image/jpeg'), { maxZoom: 20, maxNativeZoom: 19, crossOrigin: true, updateWhenZooming: false, keepBuffer: 4, attribution: 'PNOA ' + IGN }),
    ign: L.tileLayer(WMTS('IGNBaseTodo', 'ign-base', 'image/png'), { maxZoom: 20, maxNativeZoom: 17, crossOrigin: true, updateWhenZooming: false, keepBuffer: 4, attribution: IGN }),
    osm: L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 20, maxNativeZoom: 19, crossOrigin: true, updateWhenZooming: false, keepBuffer: 4, attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' }),
  };
  let fondo = null;
  function ponerFondo(clave) {
    if (fondo) mapa.removeLayer(fondo);
    fondo = (fondos[clave] || fondos.pnoa).addTo(mapa);
    fondo.bringToBack();
  }
  ponerFondo(cfg.capa);

  const capaLimite = L.layerGroup().addTo(mapa);
  const capaManchas = L.layerGroup().addTo(mapa);
  const capaAparc = L.layerGroup().addTo(mapa);
  const capaPuestos = L.layerGroup().addTo(mapa);
  const capaPuntos = L.layerGroup().addTo(mapa);
  const capaOtros = L.layerGroup().addTo(mapa);
  L.control.layers(null, {
    'Límite del coto': capaLimite,
    'Otros cotos (contorno)': capaOtros,
    'Manchas de caza mayor': capaManchas,
    'Aparcamientos': capaAparc,
    'Puestos de zorzal': capaPuestos,
  }, { position: 'topright' }).addTo(mapa);
  L.control.scale({ imperial: false, position: 'bottomleft' }).addTo(mapa);
  // Con el mapa alejado se ocultan aparcamientos y puestos: se ve mejor y va más fluido
  const ajustarDetalle = () => $('mapa').classList.toggle('lejos', mapa.getZoom() < 13);
  mapa.on('zoomend', ajustarDetalle);
  ajustarDetalle();
  // El mapa cambia de alto cuando aparece la franja de mancha: Leaflet debe recalcular su tamaño.
  const vigilaTamano = new ResizeObserver(() => mapa.invalidateSize());
  vigilaTamano.observe($('mapa'));

  const iconoAparc = (num) => L.divIcon({
    className: 'aparc',
    html: `<svg viewBox="0 0 22 20"><path d="M11 1 L21 19 H1 Z" fill="#e3001b" stroke="#fff" stroke-width="1.5"/></svg>${num ? `<b>${escapar(num)}</b>` : ''}`,
    iconSize: [22, 20], iconAnchor: [11, 13],
  });
  function escapar(s) { return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }

  let limites = [], limitesLL = [], manchas = [], bboxCoto = null;
  function cargarEnMapa(feats) {
    [capaLimite, capaManchas, capaAparc, capaPuestos, capaPuntos].forEach((c) => c.clearLayers());
    limites = []; limitesLL = []; manchas = [];
    const pols = feats.filter((f) => f.anillos);
    if (!pols.length) throw new Error('El archivo no tiene ningún polígono ni línea de límite');
    // Referencia métrica en el centro de los límites.
    let latMin = 90, latMax = -90, lonMin = 180, lonMax = -180;
    for (const f of pols) for (const [lon, lat] of f.anillos[0]) {
      latMin = Math.min(latMin, lat); latMax = Math.max(latMax, lat);
      lonMin = Math.min(lonMin, lon); lonMax = Math.max(lonMax, lon);
    }
    fijarReferencia((latMin + latMax) / 2, (lonMin + lonMax) / 2);
    const conLimite = pols.some((f) => f.tipo === 'limite');
    for (const f of feats) {
      if (f.anillos) {
        const xy = f.anillos.map((r) => r.map(([lon, lat]) => aXY(lat, lon)));
        const ll = f.anillos.map((r) => r.map(([lon, lat]) => [lat, lon]));
        if (f.tipo === 'mancha_mayor') {
          manchas.push({ nombre: f.nombre, xy });
          L.polygon(ll, { color: '#111', weight: 3, dashArray: '10 6', fillColor: '#ffe600', fillOpacity: 0.18 })
            .bindPopup(`<b>Mancha de caza mayor${f.nombre ? ': ' + escapar(f.nombre) : ''}</b><br>La caza menor no está autorizada.`)
            .addTo(capaManchas);
        } else if (f.tipo === 'limite' || !conLimite) {
          limites.push({ nombre: f.nombre, xy });
          limitesLL.push(ll);
          L.polygon(ll, { color: '#1438ff', weight: 4, fill: false, interactive: false }).addTo(capaLimite);
        }
      } else if (f.punto) {
        const [lon, lat] = f.punto;
        const destino = `https://www.google.com/maps/dir/?api=1&destination=${lat.toFixed(6)},${lon.toFixed(6)}`;
        if (f.tipo === 'aparcamiento') {
          L.marker([lat, lon], { icon: iconoAparc(f.nombre) })
            .bindPopup(`<b>Aparcamiento ${escapar(f.nombre)}</b><br><a href="${destino}" target="_blank" rel="noopener">Cómo llegar</a>`)
            .addTo(capaAparc);
        } else if (f.tipo === 'puesto_zorzal') {
          L.circleMarker([lat, lon], { radius: 5, color: '#fff', weight: 1, fillColor: '#ff8a00', fillOpacity: 1, className: 'puesto' })
            .bindPopup('Puesto de zorzal (malviz)').addTo(capaPuestos);
        } else {
          L.circleMarker([lat, lon], { radius: 6, color: '#fff', weight: 2, fillColor: '#7a3cff', fillOpacity: 1 })
            .bindPopup(escapar(f.nombre || 'Punto')).addTo(capaPuntos);
        }
      }
    }
    bboxCoto = L.latLngBounds([latMin, lonMin], [latMax, lonMax]);
    if (!seguimiento) mapa.fitBounds(bboxCoto, { padding: [20, 20] });
    if (ultimaPos) evaluar(ultimaPos);
  }

  // ---------- Cotos: los incluidos (datos/cotos.json) y los que añades desde un archivo ----------
  let cotos = [], otros = [];
  const cotoActual = () => cotos.find((c) => c.id === cfg.coto) || cotos[0];
  async function cargarCatalogo() {
    let lista;
    try {
      const r = await fetch('datos/cotos.json', { cache: 'no-cache' });
      lista = (await r.json()).cotos;
    } catch {
      lista = [{ id: 'lr10222', nombre: 'Miralbueno · LR-10222 (Aldeanueva de Ebro)', corto: 'Miralbueno', archivo: 'coto-lr10222.geojson' }];
    }
    let propios = guardado.leer('cotosPropios', []);
    const viejo = guardado.leer('limitePropio', null); // versión anterior: un solo límite propio
    if (viejo) {
      const id = 'propio-' + Date.now();
      propios.push({ id, nombre: String(viejo.nombre).replace(/\.[^.]+$/, ''), feats: viejo.feats });
      guardado.escribir('cotosPropios', propios);
      guardado.borrar('limitePropio');
      cfg.coto = id; guardarCfg();
    }
    cotos = [...lista, ...propios.map((p) => ({ ...p, corto: p.nombre, propio: true }))];
  }
  async function featsDe(c) {
    if (c.feats) return c.feats;
    const r = await fetch('datos/' + c.archivo, { cache: 'no-cache' });
    if (!r.ok) throw new Error(`No se han podido cargar los límites de ${c.corto}`);
    const gj = await r.json();
    c.meta = gj.metadatos || {};
    c.feats = desdeGeoJSON(gj);
    return c.feats;
  }
  // Contorno de los demás cotos (de referencia) y para decirte en qué coto estás si sales del tuyo
  async function pintarOtros(actual) {
    capaOtros.clearLayers();
    otros = [];
    for (const c of cotos) {
      if (c.id === actual.id) continue;
      let feats;
      try { feats = await featsDe(c); } catch { continue; }
      for (const f of feats) {
        if (!f.anillos || (f.tipo !== 'limite' && feats.some((x) => x.tipo === 'limite'))) continue;
        otros.push({ nombre: c.corto, xy: f.anillos.map((r) => r.map(([lon, lat]) => aXY(lat, lon))) });
        L.polygon(f.anillos.map((r) => r.map(([lon, lat]) => [lat, lon])), { color: '#ffffff', weight: 2, dashArray: '6 6', fill: false, opacity: 0.9 })
          .bindTooltip(c.corto, { sticky: true }).addTo(capaOtros);
      }
    }
  }
  async function cargarDatos() {
    if (!cotos.length) await cargarCatalogo();
    const c = cotoActual();
    cfg.coto = c.id; guardarCfg();
    const feats = await featsDe(c);
    nivel = null; enMancha = null; // con otro coto, los avisos empiezan de cero
    cargarEnMapa(feats);
    const meta = c.meta || {};
    $('datos-origen').textContent = c.propio ? `«${c.nombre}»: límite cargado por ti desde un archivo.` : (meta.origen || 'Límite incluido con la app.');
    $('bienvenida-precision').textContent = meta.precision || '';
    pintarCotos();
    dispatchEvent(new CustomEvent('coto:cargado'));
    await pintarOtros(c);
  }
  function pintarCotos() {
    const c = cotoActual();
    $('chip-coto').textContent = c ? c.corto : 'Elegir coto';
    $('lista-cotos').innerHTML = cotos.map((x) => `
      <li><button type="button" class="elegir${x.id === c.id ? ' actual' : ''}" data-coto="${escapar(x.id)}" aria-pressed="${x.id === c.id}">
        <b>${escapar(x.nombre)}</b><small>${x.id === c.id ? 'En uso · ' : ''}${x.propio ? 'añadido por ti' : 'incluido en la app'}</small></button>
        ${x.propio ? `<button type="button" class="borrar" data-borrar="${escapar(x.id)}" aria-label="Quitar ${escapar(x.nombre)}">Quitar</button>` : ''}</li>`).join('');
  }
  async function elegirCoto(id) {
    if (id === cfg.coto) { $('cotos').hidden = true; return; }
    cfg.coto = id; guardarCfg();
    try {
      await cargarDatos();
      $('cotos').hidden = true;
      mensaje(`Coto elegido: ${cotoActual().corto}. Los avisos son con su límite.`);
    } catch (err) { mensaje(err.message); }
  }

  // ---------- Avisos: pitidos, voz, vibración y notificación ----------
  let audio = null;
  function prepararAudio() {
    // iPhone: que los pitidos suenen aunque el interruptor de silencio esté puesto (iOS 16.4+)
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { /* iOS antiguo */ }
    try {
      audio = audio || new (window.AudioContext || window.webkitAudioContext)();
      if (audio.state === 'suspended') audio.resume();
    } catch { audio = null; }
  }
  function pitidos(n, frec, dur) {
    if (!cfg.sonido || !audio) return;
    if (audio.state !== 'running') audio.resume().catch(() => {});
    const t0 = audio.currentTime + 0.05;
    for (let i = 0; i < n; i++) {
      const o = audio.createOscillator(), g = audio.createGain();
      o.type = 'square'; o.frequency.value = frec;
      const t = t0 + i * (dur + 0.12);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.5, t + 0.02);
      g.gain.setValueAtTime(0.5, t + dur - 0.03);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g).connect(audio.destination);
      o.start(t); o.stop(t + dur + 0.02);
    }
  }
  function hablar(texto) {
    if (!cfg.voz || !texto) return;
    if (NATIVO && P.TextToSpeech) {
      P.TextToSpeech.stop().catch(() => {});
      P.TextToSpeech.speak({ text: texto, lang: 'es-ES', rate: 1.0, volume: 1.0 }).catch(() => {});
      return;
    }
    if (!('speechSynthesis' in window)) return;
    try {
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(texto);
      u.lang = 'es-ES'; u.rate = 1.05; u.volume = 1;
      speechSynthesis.speak(u);
    } catch { /* sin voz */ }
  }
  function vibrar(patron) { if (cfg.vibrar && navigator.vibrate) navigator.vibrate(patron); }
  let idNotificacion = 1;
  async function notificar(titulo, cuerpo) {
    if (NATIVO && P.LocalNotifications) {
      if (!document.hidden || !cuerpo) return;
      P.LocalNotifications.schedule({ notifications: [{ id: idNotificacion++, title: titulo, body: cuerpo, channelId: 'avisos', smallIcon: 'ic_stat_coto' }] }).catch(() => {});
      return;
    }
    if (!document.hidden || !('Notification' in window) || Notification.permission !== 'granted') return;
    try {
      const reg = await navigator.serviceWorker?.getRegistration();
      if (reg) reg.showNotification(titulo, { body: cuerpo, tag: 'coto', renotify: true, icon: 'icono-192.png' });
      else new Notification(titulo, { body: cuerpo });
    } catch { /* sin notificación */ }
  }
  const AVISOS = {
    aviso: { pitidos: [2, 880, 0.18], vibra: [200, 100, 200] },
    peligro: { pitidos: [3, 1320, 0.22], vibra: [400, 150, 400, 150, 400] },
    fuera: { pitidos: [4, 1760, 0.35], vibra: [800, 200, 800, 200, 800] },
    mancha: { pitidos: [2, 660, 0.4], vibra: [600, 200, 600] },
    vuelta: { pitidos: [1, 700, 0.25], vibra: [150] },
    gps: { pitidos: [3, 440, 0.3], vibra: [300, 300, 300, 300, 300] },
    grupo: { pitidos: [2, 990, 0.15], vibra: [100, 80, 100, 80, 100] },
    sos: { pitidos: [6, 1500, 0.2], vibra: [1000, 300, 1000, 300, 1000] },
  };
  function avisar(tipo, texto) {
    const a = AVISOS[tipo];
    pitidos(...a.pitidos);
    vibrar(a.vibra);
    setTimeout(() => hablar(texto), cfg.sonido ? 900 : 0);
    notificar('Coto Miralbueno', texto);
  }

  // ---------- Estado en pantalla (barra superior y modo bolsillo) ----------
  let rumboLimite = null; // grados hacia el punto del límite más cercano
  const poner = (id, texto) => { const e = $(id); if (e.textContent !== texto) e.textContent = texto; };
  function pintarEstado(nivelVista, titulo, detalle) {
    if ($('estado').dataset.nivel !== nivelVista) { $('estado').dataset.nivel = nivelVista; $('bolsillo').dataset.nivel = nivelVista; }
    poner('est-titulo', titulo); poner('est-detalle', detalle);
    poner('bol-titulo', titulo); poner('bol-detalle', detalle);
  }
  function pintarFlecha() {
    const est = $('estado');
    if (rumboLimite == null) { est.classList.remove('con-flecha'); return; }
    est.classList.add('con-flecha');
    const conBrujula = brujula != null && Date.now() - brujulaHora < 3000;
    $('flecha').style.transform = `rotate(${conBrujula ? rumboLimite - brujula : rumboLimite}deg)`;
    $('flecha-modo').textContent = conBrujula ? 'brújula' : 'norte ↑';
  }

  // ---------- Brújula: la flecha apunta al límite según hacia dónde miras con el móvil ----------
  let brujula = null, brujulaHora = 0;
  function alOrientar(e) {
    let h = null;
    if (typeof e.webkitCompassHeading === 'number' && e.webkitCompassHeading >= 0) h = e.webkitCompassHeading; // iPhone
    else if (e.absolute && e.alpha != null) h = 360 - e.alpha; // Android
    if (h == null) return;
    h = (h + ((screen.orientation && screen.orientation.angle) || 0) + 360) % 360;
    if (brujula == null) brujula = h;
    else brujula = (brujula + 0.25 * ((((h - brujula) % 360) + 540) % 360 - 180) + 360) % 360;
    brujulaHora = Date.now();
    pintarFlecha();
  }
  async function activarBrujula() {
    try {
      // iPhone (y Chrome reciente) piden permiso; si no lo dan, simplemente no llegan datos
      if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') {
        await DeviceOrientationEvent.requestPermission().catch(() => {});
      }
    } catch { /* sin permiso */ }
    // Sin datos de brújula la flecha va con el norte arriba, como el mapa
    addEventListener('deviceorientationabsolute', alOrientar);
    addEventListener('deviceorientation', alOrientar);
  }

  // ---------- Evaluación de la posición ----------
  const GRAVEDAD = { ok: 0, aviso: 1, peligro: 2, fuera: 3 };
  const REPETIR_MS = { fuera: 15000, peligro: 30000 };
  const HISTERESIS = 10; // metros para no saltar de nivel con el ruido del GPS
  let nivel = null, ultimoAviso = 0, enMancha = null, ultimaPos = null, avisoRumboHora = 0;

  function calcularNivel(dentro, margen, d, anterior) {
    const h = anterior != null && GRAVEDAD[anterior] > 0 ? HISTERESIS : 0;
    if (!dentro) return 'fuera';
    if (anterior === 'fuera' && d < 5) return 'fuera';
    if (margen < cfg.peligro + (GRAVEDAD[anterior] >= 2 ? h : 0)) return 'peligro';
    if (margen < cfg.aviso + (GRAVEDAD[anterior] >= 1 ? h : 0)) return 'aviso';
    return 'ok';
  }
  // Distancia, siguiendo el rumbo de marcha, hasta cruzar el límite
  function distanciaHastaCruce(p, grados) {
    const r = (grados * Math.PI) / 180, dx = Math.sin(r), dy = Math.cos(r);
    let mejor = Infinity;
    for (const l of limites) for (const anillo of l.xy) {
      for (let i = 0; i < anillo.length - 1; i++) {
        const a = anillo[i], b = anillo[i + 1];
        const ex = b[0] - a[0], ey = b[1] - a[1];
        const den = dx * ey - dy * ex;
        if (Math.abs(den) < 1e-9) continue;
        const wx = a[0] - p[0], wy = a[1] - p[1];
        const t = (wx * ey - wy * ex) / den, u = (wx * dy - wy * dx) / den;
        if (t > 0 && u >= 0 && u <= 1 && t < mejor) mejor = t;
      }
    }
    return mejor;
  }
  const difAngulo = (a, b) => ((((b - a) % 360) + 540) % 360) - 180; // de a hacia b, -180..180
  function consejoVuelta(dif) {
    const a = Math.abs(dif);
    if (a < 45) return 'Vas bien, sigue recto.';
    if (a > 135) return 'Te estás alejando: date la vuelta.';
    return dif > 0 ? 'Gira a la derecha.' : 'Gira a la izquierda.';
  }

  function evaluar(pos) {
    if (!ref || !limites.length) return;
    const { lat, lon, acc } = pos;
    const p = aXY(lat, lon);
    let dentro = false, cerca = { d: Infinity, q: null };
    for (const l of limites) {
      if (dentroPoligono(p, l.xy)) dentro = true;
      const c = masCercano(p, l.xy);
      if (c.d < cerca.d) cerca = c;
    }
    const margen = cfg.prudente ? Math.max(0, cerca.d - (acc || 0)) : cerca.d;
    const nuevo = calcularNivel(dentro, margen, cerca.d, nivel);
    const g = rumbo(p, cerca.q), s = sector(g);
    rumboLimite = g;

    // Rumbo de marcha: hacia dónde vas y cuándo cruzarías el límite
    let consejo = '', cruce = Infinity;
    if (movimiento) {
      if (nuevo === 'fuera') consejo = consejoVuelta(difAngulo(movimiento.rumbo, g));
      else cruce = distanciaHastaCruce(p, movimiento.rumbo) / movimiento.v;
    }

    // Interfaz
    let detalle;
    const enOtro = nuevo === 'fuera' ? otros.find((o) => dentroPoligono(p, o.xy)) : null;
    if (nuevo === 'fuera') detalle = `${enOtro ? `Estás en el coto de ${enOtro.nombre}. ` : ''}Vuelve hacia el ${PUNTOS[s]}: el límite está a ${metros(cerca.d)}. ${consejo}`.trim();
    else {
      detalle = `Límite a ${metros(cerca.d)} hacia el ${PUNTOS_CORTOS[s]}`;
      if (cruce < 90) detalle += ` · vas hacia él: lo cruzas en ~${Math.max(1, Math.round(cruce))} s`;
    }
    pintarEstado(nuevo, nuevo === 'fuera' ? 'FUERA DEL COTO' : nuevo === 'ok' ? 'Dentro del coto' : nuevo === 'aviso' ? 'Cerca del límite' : 'Muy cerca del límite', detalle);
    pintarFlecha();
    $('est-gps').textContent = acc ? `GPS ±${Math.round(acc)} m` : '';
    lineaCerca.setLatLngs([[lat, lon], aLL(...cerca.q)]);
    if (!mapa.hasLayer(lineaCerca)) lineaCerca.addTo(mapa);

    // Avisos: al empezar, al empeorar, al volver al coto y repetidos mientras sigas fuera o muy cerca
    const ahora = Date.now();
    const txt = {
      fuera: `Atención: estás fuera del coto${enOtro ? `, en el de ${enOtro.nombre}` : ''}. Vuelve hacia el ${PUNTOS[s]}, a ${Math.round(cerca.d)} metros. ${consejo}`.trim(),
      peligro: `Cuidado: estás a ${Math.round(cerca.d)} metros del límite del coto, hacia el ${PUNTOS[s]}.`,
      aviso: `Aviso: límite del coto a ${Math.round(cerca.d)} metros, hacia el ${PUNTOS[s]}.`,
    };
    if (nivel == null || GRAVEDAD[nuevo] > GRAVEDAD[nivel]) {
      if (nuevo !== 'ok') { avisar(nuevo, txt[nuevo]); ultimoAviso = ahora; }
    } else if (nivel === 'fuera' && nuevo !== 'fuera') {
      avisar('vuelta', 'Has vuelto a entrar en el coto.');
      ultimoAviso = ahora;
    } else if (nuevo === nivel && REPETIR_MS[nuevo] && ahora - ultimoAviso > REPETIR_MS[nuevo]) {
      avisar(nuevo, nuevo === 'fuera' ? `Sigues fuera del coto. Vuelve hacia el ${PUNTOS[s]}, a ${Math.round(cerca.d)} metros. ${consejo}`.trim() : `Sigues a ${Math.round(cerca.d)} metros del límite.`);
      ultimoAviso = ahora;
    } else if (nuevo === 'ok' && cruce < 30 && ahora - avisoRumboHora > 60000) {
      // Vas deprisa (en coche o corriendo) hacia el límite: aviso antes de llegar a la franja de aviso
      avisar('aviso', `Vas hacia el límite del coto: lo cruzarás en unos ${Math.max(1, Math.round(cruce))} segundos.`);
      avisoRumboHora = ahora;
    }
    nivel = nuevo;

    // Manchas de caza mayor
    const m = manchas.find((x) => dentroPoligono(p, x.xy));
    const nombreM = m ? m.nombre || 'mancha de caza mayor' : null;
    if (nombreM && nombreM !== enMancha) avisar('mancha', `Has entrado en la mancha de caza mayor ${m.nombre || ''}. Aquí no está autorizada la caza menor.`);
    enMancha = nombreM;
    $('mancha').hidden = !nombreM;
    if (nombreM) $('mancha').textContent = `Mancha de caza mayor${m.nombre ? ' «' + m.nombre + '»' : ''}: la caza menor no está autorizada aquí`;
  }

  // ---------- GPS: filtrado de lecturas, rumbo de marcha y vigilancia de la señal ----------
  const GPS = {
    PRECISION_MAX: 100,   // m: lecturas peores (antenas de móvil, wifi) no cuentan para avisar
    VELOCIDAD_MAX: 60,    // m/s: saltos más rápidos que esto son errores del GPS
    SONDEO_MS: 15000,     // sin lecturas en este tiempo se pide una posición nueva
    SIN_SENAL_MS: 30000,  // sin lecturas buenas en este tiempo se avisa de que no hay GPS
    ARRANQUE_MS: 60000,   // margen para el primer arranque del GPS
  };
  const marcador = L.circleMarker([0, 0], { radius: 9, color: '#fff', weight: 3, fillColor: '#0a84ff', fillOpacity: 1 });
  const circuloPrecision = L.circle([0, 0], { radius: 1, color: '#0a84ff', weight: 1, fillOpacity: 0.12, interactive: false });
  const lineaCerca = L.polyline([], { color: '#fff', weight: 2, dashArray: '4 6', interactive: false });
  let seguimiento = null, seguir = true, bloqueo = null;
  let historial = [], movimiento = null, descartes = 0;
  let ultimoFix = 0, senalPerdida = false, sondeando = false, vigia = null;

  function calcularMovimiento(c, t) {
    if (Number.isFinite(c.speed) && Number.isFinite(c.heading) && c.speed > 0.7) return { v: c.speed, rumbo: c.heading };
    const act = historial[historial.length - 1];
    for (let i = historial.length - 2; i >= 0; i--) {
      const h = historial[i];
      const dt = (t - h.t) / 1000;
      if (dt > 30) break;
      const d = Math.hypot(act.x - h.x, act.y - h.y);
      if (d >= 15 && d > (act.acc + h.acc) / 2) {
        const v = d / dt;
        return v > 0.5 && v < GPS.VELOCIDAD_MAX ? { v, rumbo: rumbo([h.x, h.y], [act.x, act.y]) } : null;
      }
    }
    return null;
  }

  function alRecibirFix(fix) {
    const c = fix.coords, t = fix.timestamp || Date.now();
    const lat = c.latitude, lon = c.longitude, acc = c.accuracy || 0;
    if (acc > GPS.PRECISION_MAX) {
      // Posición aproximada: se dibuja, pero no se avisa con ella
      marcador.setLatLng([lat, lon]);
      circuloPrecision.setLatLng([lat, lon]).setRadius(acc);
      if (!mapa.hasLayer(marcador)) { circuloPrecision.addTo(mapa); marcador.addTo(mapa); }
      $('est-gps').textContent = `GPS ±${Math.round(acc)} m`;
      if (!ultimaPos || Date.now() - ultimoFix > GPS.SONDEO_MS) {
        pintarEstado('espera', 'GPS impreciso', acc > 1000 ? AYUDA_EXACTA : `Error de ±${Math.round(acc)} m: esperando mejor señal. Sal a cielo abierto.`);
      }
      return;
    }
    if (ref) {
      const q = aXY(lat, lon), prev = historial[historial.length - 1];
      if (prev) {
        const dt = Math.max(1, (t - prev.t) / 1000), d = Math.hypot(q[0] - prev.x, q[1] - prev.y);
        if (d / dt > GPS.VELOCIDAD_MAX && d > acc + prev.acc) {
          if (++descartes < 3) return; // salto imposible: se ignora
          historial = []; // tres seguidas: la posición nueva es buena; el rumbo se calcula desde aquí
        }
      }
      descartes = 0;
      historial.push({ x: q[0], y: q[1], t, acc });
      while (historial.length && t - historial[0].t > 60000) historial.shift();
      movimiento = calcularMovimiento(c, t);
    }
    ultimoFix = Date.now();
    if (senalPerdida) { senalPerdida = false; avisar('vuelta', 'Señal GPS recuperada.'); }
    nuevaPosicion(lat, lon, acc);
  }

  // Desliza un marcador hasta su nueva posición en vez de dar saltos (sin animación si lo pide el sistema)
  const SIN_ANIMACION = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function moverSuave(capa, destino, ms = 850) {
    const [la, lo] = destino;
    const ini = capa.getLatLng();
    cancelAnimationFrame(capa._animacion);
    if (SIN_ANIMACION || !ini || (!ini.lat && !ini.lng) || !capa._map || ini.distanceTo([la, lo]) > 1500) { capa.setLatLng([la, lo]); return; }
    const t0 = performance.now();
    const paso = (t) => {
      const k = Math.min(1, (t - t0) / ms), e = k * (2 - k); // frena al final
      capa.setLatLng([ini.lat + (la - ini.lat) * e, ini.lng + (lo - ini.lng) * e]);
      if (k < 1) capa._animacion = requestAnimationFrame(paso);
    };
    capa._animacion = requestAnimationFrame(paso);
  }
  let primeraVista = true;
  function nuevaPosicion(lat, lon, acc) {
    ultimaPos = { lat, lon, acc };
    if (!mapa.hasLayer(marcador)) { marcador.setLatLng([lat, lon]); circuloPrecision.setLatLng([lat, lon]); circuloPrecision.addTo(mapa); marcador.addTo(mapa); }
    moverSuave(marcador, [lat, lon]);
    moverSuave(circuloPrecision, [lat, lon]);
    circuloPrecision.setRadius(acc || 1);
    if (seguir) {
      if (primeraVista || mapa.getZoom() < 15) mapa.setView([lat, lon], Math.max(mapa.getZoom(), 15), { animate: false });
      else mapa.panTo([lat, lon], { animate: !SIN_ANIMACION, duration: 0.85, easeLinearity: 0.9, noMoveStart: true });
      primeraVista = false;
    }
    evaluar(ultimaPos);
    dispatchEvent(new CustomEvent('coto:posicion', { detail: ultimaPos }));
  }

  function pedirPosicion() {
    if (sondeando || typeof seguimiento !== 'number') return;
    sondeando = true;
    navigator.geolocation.getCurrentPosition(
      (f) => { sondeando = false; if (typeof seguimiento === 'number') alRecibirFix(f); },
      () => { sondeando = false; },
      { enableHighAccuracy: true, maximumAge: 0, timeout: 20000 },
    );
  }
  function vigilar() {
    if (!seguimiento || seguimiento === 'prueba' || document.hidden) return;
    const sin = Date.now() - ultimoFix;
    if (sin > GPS.SONDEO_MS) pedirPosicion();
    if (sin > GPS.SIN_SENAL_MS) {
      $('est-gps').textContent = `Sin GPS ${Math.round(sin / 1000)} s`;
      pintarEstado('espera', 'Sin señal GPS', `Última posición hace ${Math.round(sin / 1000)} s. Los avisos no funcionan hasta que vuelva: sal a cielo abierto.`);
      if (!senalPerdida) {
        senalPerdida = true;
        avisar('gps', 'Atención: se ha perdido la señal GPS. Los avisos del límite no funcionan hasta que vuelva.');
      }
    }
  }

  // Pantalla encendida: Wake Lock y, en iPhone o sin Wake Lock, además un vídeo negro mudo en bucle
  const VIDEO_DESPIERTO = ES_IOS || !('wakeLock' in navigator);
  function videoDespierto(encender) {
    const v = $('despierto');
    try { if (encender && VIDEO_DESPIERTO) v.play()?.catch(() => {}); else v.pause(); } catch { /* sin vídeo */ }
  }
  async function mantenerPantalla() {
    if (NATIVO) return;
    videoDespierto(true);
    try { if ('wakeLock' in navigator && !bloqueo && document.visibilityState === 'visible') { bloqueo = await navigator.wakeLock.request('screen'); bloqueo.addEventListener('release', () => { bloqueo = null; }); } } catch { bloqueo = null; }
  }
  function empezar() {
    activarBrujula(); // primero: en iPhone el permiso de la brújula tiene que pedirse justo al pulsar
    primeraVista = true;
    prepararAudio();
    if ('speechSynthesis' in window) { try { speechSynthesis.speak(new SpeechSynthesisUtterance('')); } catch { /* nada */ } }
    // En iPhone la web se para en segundo plano, así que la notificación no aporta: no se pide
    if (!ES_IOS && 'Notification' in window && Notification.permission === 'default') Notification.requestPermission().catch(() => {});
    seguir = true;
    nivel = null; enMancha = null; historial = []; movimiento = null; senalPerdida = false; descartes = 0; ultimaPos = null;
    $('btn-seguir').textContent = 'Parar';
    $('btn-seguir').classList.add('activo');
    mantenerPantalla();
    if (cfg.prueba) {
      seguimiento = 'prueba';
      pintarEstado('parado', 'Modo prueba', 'Toca el mapa para simular tu posición.');
      return;
    }
    if (NATIVO && P.BackgroundGeolocation) { empezarNativo(); return; }
    if (!('geolocation' in navigator)) { mensaje('Este navegador no da la posición GPS.'); parar(); return; }
    pintarEstado('espera', 'Buscando GPS…', 'Sal a cielo abierto si tarda. La primera vez puede tardar un minuto.');
    ultimoFix = Date.now() + GPS.ARRANQUE_MS - GPS.SIN_SENAL_MS;
    seguimiento = navigator.geolocation.watchPosition(
      alRecibirFix,
      (e) => {
        if (e.code === 1) { parar(); $('sin-permiso').hidden = false; return; }
        if (ultimaPos) return;
        if (e.code === 2) pintarEstado('espera', 'Ubicación no disponible', 'Activa la Localización del móvil y sal a cielo abierto.');
        else pintarEstado('espera', 'Buscando GPS…', 'Tarda más de lo normal: sal a cielo abierto y espera un poco.');
      },
      { enableHighAccuracy: true, maximumAge: 1000, timeout: 30000 },
    );
    vigia = setInterval(vigilar, 5000);
  }
  // App de Android: el GPS va en un servicio con notificación fija y sigue con la pantalla apagada
  let idNativo = null;
  function empezarNativo() {
    if (P.LocalNotifications) P.LocalNotifications.requestPermissions().catch(() => {});
    pintarEstado('espera', 'Buscando GPS…', 'Sal a cielo abierto si tarda. La primera vez puede tardar un minuto.');
    ultimoFix = Date.now() + GPS.ARRANQUE_MS - GPS.SIN_SENAL_MS;
    seguimiento = 'nativo';
    P.BackgroundGeolocation.addWatcher({
      backgroundTitle: 'Coto: vigilando el límite',
      backgroundMessage: 'Te avisa aunque tengas la pantalla apagada. Toca para abrir.',
      requestPermissions: true, stale: false, distanceFilter: 0,
    }, (loc, err) => {
      if (err) {
        if (err.code === 'NOT_AUTHORIZED') { parar(); $('sin-permiso').hidden = false; }
        return;
      }
      if (!loc || seguimiento !== 'nativo') return;
      alRecibirFix({ coords: { latitude: loc.latitude, longitude: loc.longitude, accuracy: loc.accuracy, speed: loc.speed, heading: loc.bearing }, timestamp: loc.time || Date.now() });
    }).then((id) => {
      if (seguimiento === 'nativo') idNativo = id;
      else P.BackgroundGeolocation.removeWatcher({ id }).catch(() => {});
    }).catch(() => { parar(); mensaje('No se ha podido arrancar el GPS del móvil.'); });
    vigia = setInterval(vigilar, 5000);
  }
  function parar() {
    if (typeof seguimiento === 'number') navigator.geolocation.clearWatch(seguimiento);
    if (idNativo && P.BackgroundGeolocation) P.BackgroundGeolocation.removeWatcher({ id: idNativo }).catch(() => {});
    idNativo = null;
    clearInterval(vigia); vigia = null;
    seguimiento = null; nivel = null; enMancha = null; rumboLimite = null; movimiento = null;
    if (bloqueo) { bloqueo.release().catch(() => {}); bloqueo = null; }
    videoDespierto(false);
    $('btn-seguir').textContent = 'Empezar';
    $('btn-seguir').classList.remove('activo');
    pintarEstado('parado', 'Seguimiento parado', 'Pulsa «Empezar» para que el mapa siga tu posición y te avise.');
    pintarFlecha();
    $('est-gps').textContent = '';
    $('mancha').hidden = true;
    salirBolsillo();
    mapa.removeLayer(lineaCerca);
    dispatchEvent(new CustomEvent('coto:parado'));
    if (recargaPendiente) setTimeout(() => location.reload(), 1500);
  }
  document.addEventListener('visibilitychange', () => {
    if (!seguimiento) return;
    if (document.visibilityState === 'visible') {
      mantenerPantalla();
      if (typeof seguimiento === 'number') { ultimoFix = Math.max(ultimoFix, Date.now() - GPS.SONDEO_MS); pedirPosicion(); }
    } else if (typeof seguimiento === 'number') {
      notificar('Coto Miralbueno', 'Con la pantalla apagada o la app en segundo plano, el aviso de límites queda en pausa. Vuelve a abrirla.');
    }
  });
  mapa.on('dragstart', () => { seguir = false; });
  mapa.on('click', (e) => {
    if (seguimiento !== 'prueba') return;
    seguir = false;
    alRecibirFix({ coords: { latitude: e.latlng.lat, longitude: e.latlng.lng, accuracy: 8, speed: null, heading: null }, timestamp: Date.now() });
  });

  // ---------- Modo bolsillo: pantalla negra (ahorra batería) sin dejar de avisar ----------
  let pulsacion = null;
  function entrarBolsillo() {
    if (!seguimiento) { mensaje('Pulsa «Empezar» antes de pasar al modo bolsillo.'); return; }
    $('bolsillo').hidden = false;
    mantenerPantalla();
    if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(() => {});
  }
  function salirBolsillo() {
    $('bolsillo').hidden = true;
    if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(() => {});
  }
  $('btn-bolsillo').addEventListener('click', entrarBolsillo);
  $('bolsillo').addEventListener('pointerdown', () => { clearTimeout(pulsacion); pulsacion = setTimeout(salirBolsillo, 1500); });
  for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) $('bolsillo').addEventListener(ev, () => clearTimeout(pulsacion));

  // ---------- Mapa sin cobertura: guarda las teselas del coto en caché ----------
  const CACHE_TESELAS = 'teselas-v1';
  function teselasCoto(zMin, zMax) {
    const b = bboxCoto.pad(0.08), lista = [];
    for (let z = zMin; z <= zMax; z++) {
      const a = mapa.project(b.getNorthWest(), z).divideBy(256).floor();
      const c = mapa.project(b.getSouthEast(), z).divideBy(256).floor();
      for (let x = a.x; x <= c.x; x++) for (let y = a.y; y <= c.y; y++) {
        lista.push(L.Util.template(fondo._url, L.extend({ s: 'a', r: '', x, y, z }, fondo.options)));
      }
    }
    return lista;
  }
  async function guardarSinCobertura() {
    if (!('caches' in window) || !bboxCoto) { mensaje('Este navegador no permite guardar el mapa.'); return; }
    if (fondo === fondos.osm) { mensaje('OpenStreetMap no permite descargas masivas: elige el fondo del IGN.'); return; }
    const urls = teselasCoto(11, 16), cache = await caches.open(CACHE_TESELAS);
    let hechas = 0, fallos = 0, i = 0;
    const est = $('offline-estado');
    const trabajador = async () => {
      while (i < urls.length) {
        const u = urls[i++];
        try {
          if (!(await cache.match(u))) {
            const r = await fetch(u, { mode: 'cors' });
            if (r.ok) await cache.put(u, r); else fallos++;
          }
        } catch { fallos++; }
        hechas++;
        if (hechas % 10 === 0 || hechas === urls.length) est.textContent = `Guardando: ${hechas} de ${urls.length} trozos de mapa…`;
      }
    };
    $('btn-offline').disabled = true;
    await Promise.all(Array.from({ length: 6 }, trabajador));
    $('btn-offline').disabled = false;
    est.textContent = fallos ? `Guardado con ${fallos} fallos de ${urls.length}. Vuelve a pulsar con mejor cobertura.` : `Mapa del coto guardado (${urls.length} trozos, zoom hasta 16).`;
  }

  // ---------- Interfaz ----------
  let temporizador = null;
  function mensaje(t) {
    const m = $('mensaje');
    m.textContent = t; m.hidden = false;
    clearTimeout(temporizador);
    temporizador = setTimeout(() => { m.hidden = true; }, 5000);
  }
  function pintarAjustes() {
    $('cfg-aviso').value = cfg.aviso;
    $('cfg-peligro').value = cfg.peligro;
    for (const k of ['prudente', 'sonido', 'voz', 'vibrar', 'prueba']) $('cfg-' + k).checked = cfg[k];
    $('cfg-capa').value = cfg.capa;
  }
  $('btn-seguir').addEventListener('click', () => (seguimiento ? parar() : empezar()));
  function centrar() {
    seguir = true;
    if (ultimaPos) mapa.setView([ultimaPos.lat, ultimaPos.lon], Math.max(mapa.getZoom(), 15));
    else if (bboxCoto) mapa.fitBounds(bboxCoto, { padding: [20, 20] });
  }
  const ControlCentrar = L.Control.extend({
    options: { position: 'topleft' },
    onAdd() {
      const b = L.DomUtil.create('button', 'boton-centrar');
      b.type = 'button'; b.title = 'Centrar en mi posición'; b.setAttribute('aria-label', 'Centrar en mi posición');
      b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 1v5M12 18v5M1 12h5M18 12h5" stroke-width="2.4"/><circle cx="12" cy="12" r="8" fill="none" stroke-width="2"/></svg>';
      L.DomEvent.disableClickPropagation(b);
      L.DomEvent.on(b, 'click', centrar);
      return b;
    },
  });
  new ControlCentrar().addTo(mapa);
  function abrirHoja(id) {
    for (const h of document.querySelectorAll('.hoja-abajo')) h.hidden = h.id !== id;
  }
  $('btn-ajustes').addEventListener('click', () => { pintarAjustes(); abrirHoja('ajustes'); });
  $('cerrar-ajustes').addEventListener('click', () => { $('ajustes').hidden = true; });
  $('cfg-aviso').addEventListener('change', (e) => {
    cfg.aviso = Math.max(10, Number(e.target.value) || 100);
    if (cfg.peligro >= cfg.aviso) cfg.peligro = Math.max(5, Math.round(cfg.aviso / 2));
    guardarCfg(); pintarAjustes(); if (ultimaPos && seguimiento) evaluar(ultimaPos);
  });
  $('cfg-peligro').addEventListener('change', (e) => {
    cfg.peligro = Math.min(cfg.aviso - 5, Math.max(5, Number(e.target.value) || 50));
    guardarCfg(); pintarAjustes(); if (ultimaPos && seguimiento) evaluar(ultimaPos);
  });
  for (const k of ['prudente', 'sonido', 'voz', 'vibrar']) {
    $('cfg-' + k).addEventListener('change', (e) => { cfg[k] = e.target.checked; guardarCfg(); });
  }
  $('cfg-prueba').addEventListener('change', (e) => {
    cfg.prueba = e.target.checked; guardarCfg();
    if (seguimiento) { parar(); empezar(); }
    mensaje(cfg.prueba ? 'Modo prueba: pulsa «Empezar» y toca el mapa.' : 'Modo prueba desactivado: se usa el GPS.');
  });
  $('cfg-capa').addEventListener('change', (e) => { cfg.capa = e.target.value; guardarCfg(); ponerFondo(cfg.capa); });
  $('btn-probar').addEventListener('click', () => { prepararAudio(); avisar('peligro', 'Prueba de aviso: estás a 40 metros del límite del coto.'); });
  $('btn-offline').addEventListener('click', guardarSinCobertura);
  $('archivo').addEventListener('change', async (e) => {
    const f = e.target.files[0];
    if (!f) return;
    try {
      const feats = await leerArchivo(f);
      if (!feats.some((x) => x.anillos)) throw new Error('no tiene ningún polígono ni línea de límite');
      const nombre = ($('nuevo-nombre').value.trim() || f.name.replace(/\.[^.]+$/, '')).slice(0, 40);
      const nuevo = { id: 'propio-' + Date.now(), nombre, feats };
      const propios = guardado.leer('cotosPropios', []);
      propios.push(nuevo);
      guardado.escribir('cotosPropios', propios);
      cotos.push({ ...nuevo, corto: nombre, propio: true });
      $('nuevo-nombre').value = '';
      await elegirCoto(nuevo.id);
      if (feats.some((x) => x.cerrada)) mensaje('Coto añadido. Había líneas abiertas y se han cerrado solas: revisa el dibujo.');
    } catch (err) {
      mensaje('No se ha podido usar el archivo: ' + err.message);
    }
    e.target.value = '';
  });
  $('lista-cotos').addEventListener('click', async (e) => {
    const borrar = e.target.closest('[data-borrar]');
    if (borrar) {
      const id = borrar.dataset.borrar;
      guardado.escribir('cotosPropios', guardado.leer('cotosPropios', []).filter((x) => x.id !== id));
      cotos = cotos.filter((x) => x.id !== id);
      if (cfg.coto === id) cfg.coto = cotos[0].id;
      await cargarDatos();
      mensaje('Coto quitado.');
      return;
    }
    const b = e.target.closest('[data-coto]');
    if (b) elegirCoto(b.dataset.coto);
  });
  const ControlCoto = L.Control.extend({
    options: { position: 'topright' },
    onAdd() {
      const b = L.DomUtil.create('button', 'chip-coto');
      b.type = 'button'; b.id = 'chip-coto'; b.title = 'Elegir coto';
      b.textContent = 'Coto';
      L.DomEvent.disableClickPropagation(b);
      L.DomEvent.on(b, 'click', () => { pintarCotos(); abrirHoja('cotos'); });
      return b;
    },
  });
  new ControlCoto().addTo(mapa);
  $('btn-elegir-coto').addEventListener('click', () => { pintarCotos(); abrirHoja('cotos'); });
  $('cerrar-cotos').addEventListener('click', () => { $('cotos').hidden = true; });
  $('btn-entendido').addEventListener('click', () => { $('bienvenida').hidden = true; guardado.escribir('bienvenida', true); });
  $('btn-permiso-ok').addEventListener('click', () => { $('sin-permiso').hidden = true; });

  // Comprobación de la ubicación (para saber qué falla)
  const PERMISOS = { granted: 'concedido', denied: 'denegado', prompt: 'sin decidir todavía' };
  const ERRORES_GPS = { 1: 'sin permiso', 2: 'ubicación no disponible', 3: 'tiempo agotado' };
  async function permisoUbicacion() {
    try { return (await navigator.permissions.query({ name: 'geolocation' })).state; } catch { return 'desconocido'; }
  }
  $('btn-diag').addEventListener('click', async () => {
    const out = $('diag');
    if (!('geolocation' in navigator)) { out.textContent = 'Este navegador no da la ubicación.'; return; }
    if (!window.isSecureContext) { out.textContent = 'Abre la app con la dirección https://, si no el móvil no da la ubicación.'; return; }
    out.textContent = 'Comprobando… (si te pregunta, elige Permitir)';
    const permiso = await permisoUbicacion();
    navigator.geolocation.getCurrentPosition(
      (p) => {
        const a = Math.round(p.coords.accuracy);
        out.textContent = `Permiso: ${PERMISOS[permiso] || permiso}. Ubicación recibida, con error de ±${a} m.` + (a > 1000 ? ' ' + AYUDA_EXACTA : a > 100 ? ' Es poco precisa: sal a cielo abierto.' : ' Todo bien: pulsa «Empezar».');
      },
      (e) => {
        out.textContent = `Permiso: ${PERMISOS[permiso] || permiso}. Error ${e.code}: ${ERRORES_GPS[e.code] || e.message}.`;
        if (e.code === 1) $('sin-permiso').hidden = false;
      },
      { enableHighAccuracy: true, timeout: 20000, maximumAge: 0 },
    );
  });

  // Lo que usa grupo.js (amigos en el mapa y avisos al grupo)
  window.coto = {
    mapa, guardado, mensaje, escapar, avisar, hablar, prepararAudio, abrirHoja, metros, rumbo, sector, PUNTOS, PUNTOS_CORTOS,
    listo: () => !!ref,
    aXY: (lat, lon) => aXY(lat, lon),
    dentroCoto: (lat, lon) => !!ref && limites.some((l) => dentroPoligono(aXY(lat, lon), l.xy)),
    posicion: () => ultimaPos,
    siguiendo: () => !!seguimiento,
    avisoBolsillo: (texto) => { $('bol-grupo').textContent = texto || ''; },
    audioCtx: () => { prepararAudio(); return audio; },
    moverSuave, esIOS: ES_IOS,
    cotoActual: () => { const c = cotoActual(); return c ? { id: c.id, corto: c.corto, veda: c.veda || null, limites: limitesLL } : null; },
  };

  function mostrarDondeEstoy() {
    permisoUbicacion().then((st) => {
      if (st !== 'granted') return;
      navigator.geolocation.getCurrentPosition((p) => {
        if (seguimiento) return;
        const { latitude: lat, longitude: lon, accuracy: acc } = p.coords;
        marcador.setLatLng([lat, lon]);
        circuloPrecision.setLatLng([lat, lon]).setRadius(acc || 1);
        if (!mapa.hasLayer(marcador)) { circuloPrecision.addTo(mapa); marcador.addTo(mapa); }
      }, () => {}, { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 });
    });
  }
  cargarDatos()
    .then(() => { if (!guardado.leer('bienvenida', false)) $('bienvenida').hidden = false; mostrarDondeEstoy(); })
    .catch((err) => mensaje(err.message));

  // Actualizaciones: al instalarse una versión nueva, la app se recarga sola
  // (si estás siguiendo el GPS, espera a que pulses «Parar» para no cortarte).
  $('version').textContent = VERSION_APP + (NATIVO ? ' · app Android' : '');
  if (NATIVO) {
    if (P.LocalNotifications) {
      P.LocalNotifications.createChannel({ id: 'avisos', name: 'Avisos del coto', description: 'Límite del coto, grupo y veda', importance: 5, visibility: 1, vibration: true }).catch(() => {});
    }
    fetch('https://calagurritana.github.io/fruter-a-calagurritana/caza/version.json', { cache: 'no-store' })
      .then((r) => r.json())
      .then((v) => {
        if (!(Number(v.version) > VERSION_NUM)) return;
        $('nueva-version').hidden = false;
        $('nueva-version').href = v.apk || URL_APK;
        mensaje('Hay una versión nueva de la app: Ajustes › Versión › Descargar.');
      })
      .catch(() => {});
  }
  if ('serviceWorker' in navigator && !NATIVO) {
    const habiaVersion = !!navigator.serviceWorker.controller;
    let recargando = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!habiaVersion || recargando) return;
      if (seguimiento) { recargaPendiente = true; mensaje('Hay una versión nueva de la app: se cargará al pulsar «Parar».'); return; }
      recargando = true;
      location.reload();
    });
    addEventListener('load', () => {
      navigator.serviceWorker.register('sw.js').then((reg) => {
        document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') reg.update().catch(() => {}); });
      }).catch(() => {});
    });
  }
}
