'use strict';
/* Grupo de cazadores: amigos en el mapa, avisos, walkie-talkie, mensajes y respuestas.
   Todo va cifrado (AES-GCM) con una clave que sale del código del grupo, y viaja por dos
   servidores MQTT públicos a la vez (si uno falla, sigue el otro). Sin el código, nadie
   puede leer ni oír nada. */
{
  const $ = (id) => document.getElementById(id);
  const C = window.coto;
  if (!C || !window.mqtt || !window.crypto || !crypto.subtle) {
    const b = $('btn-grupo');
    if (b) b.addEventListener('click', () => C && C.mensaje('Este navegador no permite el grupo (necesita HTTPS y un navegador actual).'));
    throw new Error('Grupo no disponible');
  }

  // ---------- Configuración ----------
  const parametro = new URLSearchParams(location.search).get('broker'); // para pruebas o servidor propio
  const SERVIDORES = parametro ? parametro.split(',') : ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt'];
  const RAIZ = 'cotomiralbueno/v1/';
  const ALFABETO = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // sin 0/O ni 1/I/L para dictarlo sin errores
  const COLORES = ['#ff6a00', '#00b3ff', '#ff2d95', '#8be000', '#ffd400', '#b26bff', '#00d6a8', '#ff4040'];
  const TIPOS = {
    abatida: 'Pieza abatida', perro: 'Perro suelto', venid: 'Venid aquí', todobien: '¿Todo bien?',
    mevoy: 'Me voy', ayuda: 'Necesito ayuda',
  };
  // Respuestas rápidas que se ofrecen según el aviso recibido
  const RESPUESTAS = {
    ayuda: ['Voy para allá'], todobien: ['Todo bien', 'Espera'], venid: ['Voy', 'No puedo'],
    mevoy: ['Recibido'], defecto: ['Recibido', 'Voy'],
  };
  const ENVIO = { MIN_MS: 3000, MAX_MS: 20000, METROS: 8 }; // posición: cada 3 s si te mueves
  const CADUCA_MS = 3 * 3600 * 1000; // posiciones de más de 3 horas se quitan
  const VOZ = { HZ: 8000, MAX_S: 10, MIN_S: 0.5 }; // walkie: 8 kHz, hasta 10 s (unos 80 KB)
  const MAX_HISTORIAL = 60;

  // ---------- Estado ----------
  const aleatorio = (n, alfabeto) => Array.from(crypto.getRandomValues(new Uint8Array(n)), (b) => alfabeto[b % alfabeto.length]).join('');
  let yo = C.guardado.leer('yo', null);
  if (!yo || !yo.id) { yo = { id: aleatorio(10, 'abcdefghijkmnpqrstuvwxyz23456789'), nombre: '' }; C.guardado.escribir('yo', yo); }
  let grupo = C.guardado.leer('grupo', null); // { codigo }
  let compartir = C.guardado.leer('compartir', true);
  let autoAudio = C.guardado.leer('autoAudio', true);
  let clave = null, tema = null, clientes = [];
  const miembros = new Map(); // id -> { nombre, lat, lon, acc, ts, parado, marcador }
  let vistos = new Set(), ultimoEnvio = null, sos = null, ultimoRecibido = null, sinLeer = 0;
  let historial = []; // mensajes del grupo (sin el audio, que solo se guarda en memoria)
  const audios = new Map(); // clave del mensaje -> bytes µ-law

  // ---------- Cifrado ----------
  const te = new TextEncoder(), td = new TextDecoder();
  const normalizar = (c) => String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  const formatear = (n) => n.match(/.{1,4}/g).join('-');
  async function prepararCripto(codigo) {
    const n = normalizar(codigo);
    const h = new Uint8Array(await crypto.subtle.digest('SHA-256', te.encode('tema|' + n)));
    tema = RAIZ + Array.from(h.slice(0, 12), (b) => b.toString(16).padStart(2, '0')).join('');
    const base = await crypto.subtle.importKey('raw', te.encode(n), 'PBKDF2', false, ['deriveKey']);
    clave = await crypto.subtle.deriveKey(
      { name: 'PBKDF2', salt: te.encode('cotomiralbueno-v1'), iterations: 150000, hash: 'SHA-256' },
      base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt'],
    );
  }
  async function cifrarBytes(bytes) {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, clave, bytes));
    const out = new Uint8Array(12 + c.length);
    out.set(iv); out.set(c, 12);
    return out;
  }
  const cifrar = (obj) => cifrarBytes(te.encode(JSON.stringify(obj)));
  // Mensaje con audio: 0x02 · longitud de la cabecera (4 bytes) · cabecera JSON · audio
  function empaquetarVoz(cabecera, audio) {
    const h = te.encode(JSON.stringify(cabecera));
    const out = new Uint8Array(5 + h.length + audio.length);
    out[0] = 2;
    new DataView(out.buffer).setUint32(1, h.length);
    out.set(h, 5); out.set(audio, 5 + h.length);
    return out;
  }
  async function descifrar(buf) {
    const u = new Uint8Array(buf);
    const claro = new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: u.slice(0, 12) }, clave, u.slice(12)));
    if (claro[0] === 2) {
      const lh = new DataView(claro.buffer).getUint32(1);
      const m = JSON.parse(td.decode(claro.subarray(5, 5 + lh)));
      m.audio = claro.slice(5 + lh);
      return m;
    }
    return JSON.parse(td.decode(claro));
  }

  // ---------- Conexión ----------
  function conectar() {
    desconectar();
    clientes = SERVIDORES.map((url) => {
      const cli = mqtt.connect(url, {
        clientId: 'coto_' + yo.id, clean: false, protocolVersion: 4,
        keepalive: 30, reconnectPeriod: 4000, connectTimeout: 15000,
      });
      cli.on('connect', () => {
        cli.subscribe(tema + '/#', { qos: 1 });
        pintarConexion();
        enviarPosicion(true);
      });
      cli.on('message', (topic, payload) => { recibir(topic, payload); });
      for (const ev of ['close', 'offline', 'reconnect']) cli.on(ev, pintarConexion);
      cli.on('error', () => {});
      return cli;
    });
    pintarConexion();
  }
  function desconectar() {
    for (const cli of clientes) { try { cli.end(true); } catch { /* nada */ } }
    clientes = [];
  }
  async function publicarBytes(subtema, bytes, opciones) {
    if (!clave) return;
    const datos = bytes == null ? new Uint8Array(0) : await cifrarBytes(bytes);
    for (const cli of clientes) cli.publish(tema + subtema, datos, { qos: 1, ...opciones });
  }
  const publicar = (subtema, obj, opciones) => publicarBytes(subtema, obj == null ? null : te.encode(JSON.stringify(obj)), opciones);
  const conectados = () => clientes.filter((c) => c.connected).length;
  function pintarConexion() {
    const n = conectados();
    $('g-conexion').textContent = !grupo ? '' : n ? `Conectado (${n} de ${clientes.length} servidores).` : 'Sin conexión: reintentando… (lo que mandes sale al volver la cobertura)';
    $('btn-grupo').dataset.estado = !grupo ? '' : n ? 'ok' : 'sin';
    $('ptt-mapa').hidden = !grupo;
  }
  // Al volver a la app, reconectar enseguida en vez de esperar al siguiente intento
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible' || !grupo) return;
    for (const cli of clientes) if (!cli.connected) { try { cli.reconnect(); } catch { /* nada */ } }
  });

  // ---------- Posición propia ----------
  function enviarPosicion(forzar, parado) {
    if (!grupo || !clave) return;
    const pos = C.posicion();
    if (!compartir || !pos) return;
    const ahora = Date.now();
    if (!forzar && ultimoEnvio) {
      const dt = ahora - ultimoEnvio.ts;
      if (dt < ENVIO.MIN_MS) return;
      const [x0, y0] = C.listo() ? C.aXY(ultimoEnvio.lat, ultimoEnvio.lon) : [0, 0];
      const [x1, y1] = C.listo() ? C.aXY(pos.lat, pos.lon) : [0, 0];
      if (Math.hypot(x1 - x0, y1 - y0) < ENVIO.METROS && dt < ENVIO.MAX_MS) return;
    }
    ultimoEnvio = { lat: pos.lat, lon: pos.lon, ts: ahora };
    publicar('/p/' + yo.id, {
      t: 'pos', id: yo.id, nombre: yo.nombre, ts: ahora,
      lat: +pos.lat.toFixed(6), lon: +pos.lon.toFixed(6), acc: Math.round(pos.acc || 0),
      parado: parado != null ? parado : !C.siguiendo(),
    }, { retain: true });
  }
  addEventListener('coto:posicion', () => enviarPosicion(false));
  addEventListener('coto:parado', () => enviarPosicion(true, true));
  setInterval(() => { if (C.siguiendo()) enviarPosicion(false); }, 5000);

  // ---------- Mensajes recibidos ----------
  const claveDe = (m) => `${m.id}|${m.ts}`;
  async function recibir(topic, payload) {
    if (!topic.startsWith(tema + '/')) return;
    if (!payload || !payload.length) { // posición borrada: alguien ha salido del grupo
      const partes = topic.split('/');
      if (partes[partes.length - 2] === 'p') quitarMiembro(partes[partes.length - 1]);
      return;
    }
    let m;
    try { m = await descifrar(payload); } catch { return; } // no es de nuestro grupo
    if (!m || typeof m.id !== 'string' || m.id === yo.id || !Number.isFinite(m.ts)) return;
    const k = `${m.id}|${m.t}|${m.ts}`;
    if (vistos.has(k)) return; // llega por los dos servidores
    vistos.add(k);
    if (vistos.size > 3000) vistos = new Set(Array.from(vistos).slice(-1500));
    if (m.t === 'pos') actualizarMiembro(m);
    else if (m.t === 'aviso' || m.t === 'voz') recibirAviso(m);
    else if (m.t === 'resp') recibirRespuesta(m);
    else if (m.t === 'rec') recibirConfirmacion(m);
  }

  const colorDe = (id) => COLORES[Array.from(id).reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) >>> 0, 7) % COLORES.length];
  const inicial = (n) => (n || '?').trim().charAt(0).toUpperCase() || '?';
  const nombreSeguro = (n) => String(n || 'Sin nombre').slice(0, 20);
  function iconoAmigo(m) {
    return L.divIcon({
      className: 'amigo' + (m.parado ? ' parado' : ''),
      html: `<span style="background:${colorDe(m.id)}">${C.escapar(inicial(m.nombre))}</span><b>${C.escapar(nombreSeguro(m.nombre))}</b>`,
      iconSize: [26, 26], iconAnchor: [13, 13],
    });
  }
  function actualizarMiembro(m) {
    if (!Number.isFinite(m.lat) || !Number.isFinite(m.lon)) return;
    if (Date.now() - m.ts > CADUCA_MS) return;
    const viejo = miembros.get(m.id);
    if (viejo && viejo.ts >= m.ts) return; // llegó una más reciente antes
    const datos = { id: m.id, nombre: nombreSeguro(m.nombre), lat: m.lat, lon: m.lon, acc: m.acc || 0, ts: m.ts, parado: !!m.parado };
    if (viejo) {
      datos.marcador = viejo.marcador;
      if (viejo.parado !== datos.parado || viejo.nombre !== datos.nombre) datos.marcador.setIcon(iconoAmigo(datos));
      C.moverSuave(datos.marcador, [m.lat, m.lon], 1200);
    } else {
      datos.marcador = L.marker([m.lat, m.lon], { icon: iconoAmigo(datos), zIndexOffset: 500 }).addTo(C.mapa);
      datos.marcador.on('click', () => datos.marcador.bindPopup(textoMiembro(miembros.get(m.id))).openPopup());
    }
    miembros.set(m.id, datos);
    pintarListaPronto();
  }
  function quitarMiembro(id) {
    const m = miembros.get(id);
    if (!m) return;
    C.mapa.removeLayer(m.marcador);
    miembros.delete(id);
    pintarListaPronto();
  }

  function haceCuanto(ts) {
    const s = Math.max(0, Math.round((Date.now() - ts) / 1000));
    return s < 60 ? 'ahora' : s < 3600 ? `hace ${Math.round(s / 60)} min` : `hace ${Math.floor(s / 3600)} h ${Math.round((s % 3600) / 60)} min`;
  }
  const hora = (ts) => new Date(ts).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
  function distanciaDesdeMi(lat, lon) {
    const yoPos = C.posicion();
    if (!yoPos || !C.listo() || !Number.isFinite(lat)) return null;
    const a = C.aXY(yoPos.lat, yoPos.lon), b = C.aXY(lat, lon);
    const g = C.rumbo(a, b);
    return { d: Math.hypot(b[0] - a[0], b[1] - a[1]), g, s: C.sector(g) };
  }
  const metrosVoz = (d) => (d >= 1000 ? `${(d / 1000).toFixed(1).replace('.', ',')} kilómetros` : `${Math.round(d)} metros`);
  function textoMiembro(m) {
    const r = distanciaDesdeMi(m.lat, m.lon);
    const partes = [`<b>${C.escapar(m.nombre)}</b>`];
    if (r) partes.push(`a ${C.metros(r.d)} al ${C.PUNTOS[r.s]}`);
    partes.push(haceCuanto(m.ts) + (m.parado ? ' · sin seguimiento' : ''));
    if (C.listo() && !C.dentroCoto(m.lat, m.lon)) partes.push('<span class="fuera-coto">fuera del coto</span>');
    return partes.join('<br>');
  }
  // La lista solo se repinta si la hoja del grupo está abierta, y como mucho una vez por segundo
  let listaPendiente = null;
  function pintarListaPronto() {
    if ($('grupo').hidden || listaPendiente) return;
    listaPendiente = setTimeout(() => { listaPendiente = null; pintarLista(); }, 1000);
  }
  function pintarLista() {
    const lista = $('g-lista');
    const filas = Array.from(miembros.values()).sort((a, b) => b.ts - a.ts).map((m) => {
      const r = distanciaDesdeMi(m.lat, m.lon);
      const fuera = C.listo() && !C.dentroCoto(m.lat, m.lon);
      return `<li data-id="${C.escapar(m.id)}"><span class="punto" style="background:${colorDe(m.id)}"></span>
        <span class="quien"><b>${C.escapar(m.nombre)}</b><small>${r ? `${C.metros(r.d)} · ${C.PUNTOS_CORTOS[r.s]} · ` : ''}${haceCuanto(m.ts)}${m.parado ? ' · sin seguimiento' : ''}${fuera ? ' · <span class="fuera-coto">fuera del coto</span>' : ''}</small></span></li>`;
    });
    lista.innerHTML = filas.length ? filas.join('') : '<li class="vacio">Todavía no hay nadie más. Invita a tus amigos con el código.</li>';
  }
  setInterval(() => {
    for (const m of Array.from(miembros.values())) if (Date.now() - m.ts > CADUCA_MS) quitarMiembro(m.id);
    if (!$('grupo').hidden) { pintarLista(); pintarHistorial(); }
  }, 30000);
  $('g-lista').addEventListener('click', (e) => {
    const li = e.target.closest('li[data-id]');
    const m = li && miembros.get(li.dataset.id);
    if (!m) return;
    $('grupo').hidden = true;
    C.mapa.setView([m.lat, m.lon], Math.max(C.mapa.getZoom(), 16));
    m.marcador.bindPopup(textoMiembro(m)).openPopup();
  });

  // ---------- Historial de mensajes ----------
  const claveHistorial = () => 'mensajes:' + normalizar(grupo && grupo.codigo);
  function cargarHistorial() { historial = grupo ? C.guardado.leer(claveHistorial(), []) : []; }
  let guardarPendiente = null;
  function guardarHistorial() {
    clearTimeout(guardarPendiente);
    guardarPendiente = setTimeout(() => C.guardado.escribir(claveHistorial(), historial.slice(-MAX_HISTORIAL)), 500);
  }
  function anotar(m, propio) {
    const e = {
      k: claveDe(m), id: m.id, nombre: nombreSeguro(m.nombre), ts: m.ts, t: m.t, tipo: m.tipo || '',
      texto: m.t === 'voz' ? `Mensaje de voz (${Math.max(1, Math.round(m.dur || 0))} s)` : String(m.texto || TIPOS[m.tipo] || 'Aviso').slice(0, 120),
      lat: Number.isFinite(m.lat) ? m.lat : null, lon: Number.isFinite(m.lon) ? m.lon : null,
      propio: !!propio, respuestas: [], recibido: [],
    };
    historial.push(e);
    if (historial.length > MAX_HISTORIAL) historial = historial.slice(-MAX_HISTORIAL);
    guardarHistorial();
    pintarHistorial();
    return e;
  }
  function pintarHistorial() {
    const ul = $('g-mensajes');
    if (!historial.length) { ul.innerHTML = '<li class="vacio">Aquí saldrán los avisos, audios y respuestas del grupo.</li>'; return; }
    ul.innerHTML = historial.slice().reverse().map((e) => {
      const r = !e.propio && e.lat != null ? distanciaDesdeMi(e.lat, e.lon) : null;
      const resp = e.respuestas.map((x) => `<span>${C.escapar(x.nombre)}: ${C.escapar(x.texto)}</span>`).join(' · ');
      const rec = e.propio && e.recibido.length ? `<small class="recibido">Recibido por ${C.escapar(e.recibido.join(', '))}</small>` : '';
      const botones = [
        audios.has(e.k) ? `<button type="button" data-oir="${C.escapar(e.k)}">Oír</button>` : '',
        e.lat != null ? `<button type="button" data-ver="${C.escapar(e.k)}">Ver</button>` : '',
        !e.propio ? (RESPUESTAS[e.tipo] || RESPUESTAS.defecto).map((t) => `<button type="button" data-resp="${C.escapar(t)}" data-a="${C.escapar(e.k)}">${C.escapar(t)}</button>`).join('') : '',
      ].join('');
      return `<li class="${e.propio ? 'propio' : ''}${e.tipo === 'ayuda' ? ' sos' : ''}">
        <div class="cab"><b style="color:${e.propio ? '#59605b' : colorDe(e.id)}">${e.propio ? 'Tú' : C.escapar(e.nombre)}</b>
        <small>${hora(e.ts)}${r ? ` · ${C.metros(r.d)} ${C.PUNTOS_CORTOS[r.s]}` : ''}</small></div>
        <p>${C.escapar(e.texto)}</p>${resp ? `<p class="resp">${resp}</p>` : ''}${rec}
        ${botones ? `<div class="acciones">${botones}</div>` : ''}</li>`;
    }).join('');
  }
  $('g-mensajes').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.oir) { encolarAudio(audios.get(b.dataset.oir)); return; }
    if (b.dataset.ver) {
      const x = historial.find((h) => h.k === b.dataset.ver);
      if (x && x.lat != null) { $('grupo').hidden = true; C.mapa.setView([x.lat, x.lon], Math.max(C.mapa.getZoom(), 16)); }
      return;
    }
    if (b.dataset.resp) responder(b.dataset.a, b.dataset.resp);
  });
  function marcarSinLeer(n) {
    sinLeer = n;
    if (n > 0) $('btn-grupo').dataset.sinleer = n > 9 ? '9+' : String(n);
    else delete $('btn-grupo').dataset.sinleer;
  }

  // ---------- Avisos, audios y respuestas ----------
  async function enviarAviso(tipo, texto) {
    if (!grupo) return;
    const pos = C.posicion();
    const m = { t: 'aviso', id: yo.id, nombre: yo.nombre, tipo, texto: String(texto || TIPOS[tipo] || '').slice(0, 120), ts: Date.now() };
    if (pos) { m.lat = +pos.lat.toFixed(6); m.lon = +pos.lon.toFixed(6); }
    anotar(m, true);
    await publicar('/a', m, { retain: false });
    C.mensaje(conectados() ? `Enviado: «${m.texto}».` : `Sin conexión: «${m.texto}» se mandará cuando vuelva la cobertura.`);
    if (tipo === 'ayuda') $('g-112').hidden = false;
  }
  function recibirAviso(m) {
    const e = anotar(m, false);
    if (m.t === 'voz' && m.audio && m.audio.length) audios.set(e.k, m.audio);
    // Confirmación de recibido para quien lo mandó
    publicar('/a', { t: 'rec', id: yo.id, nombre: yo.nombre, ts: Date.now(), a: e.k }, { retain: false });
    if ($('grupo').hidden) marcarSinLeer(sinLeer + 1);

    const texto = e.texto, nombre = e.nombre;
    const r = distanciaDesdeMi(m.lat, m.lon);
    const donde = r ? `, a ${metrosVoz(r.d)} al ${C.PUNTOS[r.s]}` : '';
    const viejo = Date.now() - m.ts > 60000;
    const antiguedad = viejo ? ` (${haceCuanto(m.ts)})` : '';
    const esSOS = m.tipo === 'ayuda';
    ultimoRecibido = e;
    $('ag-texto').textContent = `${nombre}: ${texto}${r ? ` · ${C.metros(r.d)} al ${C.PUNTOS_CORTOS[r.s]}` : ''}${antiguedad}`;
    $('aviso-grupo').classList.toggle('sos', esSOS);
    $('aviso-grupo').hidden = false;
    $('ag-ver').hidden = e.lat == null;
    $('ag-112').hidden = !esSOS;
    $('ag-repetir').hidden = !audios.has(e.k);
    $('ag-respuestas').innerHTML = (RESPUESTAS[m.tipo] || RESPUESTAS.defecto)
      .map((t) => `<button type="button" data-resp="${C.escapar(t)}">${C.escapar(t)}</button>`).join('');
    C.avisoBolsillo(`${nombre}: ${texto}${antiguedad}`);
    C.prepararAudio();
    if (m.t === 'voz') {
      // Walkie: un pitido corto y el audio (si está activado y no es antiguo)
      C.avisar('grupo', '');
      if (autoAudio && !viejo && !document.hidden) setTimeout(() => encolarAudio(m.audio), 700);
      else C.mensaje(`Mensaje de voz de ${nombre}: pulsa «Oír».`);
      return;
    }
    const voz = esSOS ? `Atención: ${nombre} necesita ayuda${donde}.${antiguedad}` : `Aviso de ${nombre}: ${texto}${donde}.${antiguedad}`;
    C.avisar(esSOS ? 'sos' : 'grupo', voz);
    if (esSOS) {
      clearInterval(sos);
      const inicio = Date.now();
      sos = setInterval(() => {
        if (Date.now() - inicio > 5 * 60000) { clearInterval(sos); sos = null; return; }
        C.avisar('sos', `${nombre} necesita ayuda${donde}.`);
      }, 15000);
      if (e.lat != null) marcarSOS(e);
    }
  }
  async function responder(aClave, texto) {
    if (!grupo || !aClave) return;
    const m = { t: 'resp', id: yo.id, nombre: yo.nombre, ts: Date.now(), a: aClave, texto: String(texto).slice(0, 40) };
    const pos = C.posicion();
    if (pos) { m.lat = +pos.lat.toFixed(6); m.lon = +pos.lon.toFixed(6); }
    const e = historial.find((h) => h.k === aClave);
    if (e) { e.respuestas.push({ nombre: 'Tú', texto: m.texto }); guardarHistorial(); pintarHistorial(); }
    await publicar('/a', m, { retain: false });
    C.mensaje(`Respondido: «${m.texto}».`);
    if (ultimoRecibido && ultimoRecibido.k === aClave) cerrarAviso();
  }
  function recibirRespuesta(m) {
    const e = historial.find((h) => h.k === m.a);
    const nombre = nombreSeguro(m.nombre), texto = String(m.texto || '').slice(0, 40);
    if (e) { e.respuestas.push({ nombre, texto }); guardarHistorial(); pintarHistorial(); }
    if (e && e.propio) {
      // Te contestan a ti: se oye
      const r = distanciaDesdeMi(m.lat, m.lon);
      C.mensaje(`${nombre}: ${texto}`);
      C.avisar('grupo', `${nombre}: ${texto}${r ? `, está a ${metrosVoz(r.d)} al ${C.PUNTOS[r.s]}` : ''}.`);
      if ($('grupo').hidden) marcarSinLeer(sinLeer + 1);
    }
  }
  function recibirConfirmacion(m) {
    const e = historial.find((h) => h.k === m.a && h.propio);
    if (!e) return;
    const nombre = nombreSeguro(m.nombre);
    if (!e.recibido.includes(nombre)) { e.recibido.push(nombre); guardarHistorial(); pintarHistorial(); }
  }

  let marcaSOS = null;
  function marcarSOS(e) {
    if (marcaSOS) C.mapa.removeLayer(marcaSOS);
    marcaSOS = L.circleMarker([e.lat, e.lon], { radius: 16, color: '#fff', weight: 3, fillColor: '#e00000', fillOpacity: 0.85, className: 'sos-marca' })
      .bindPopup(`<b>${C.escapar(e.nombre)} necesita ayuda</b><br>${haceCuanto(e.ts)}`).addTo(C.mapa);
  }
  function cerrarAviso() {
    $('aviso-grupo').hidden = true;
    clearInterval(sos); sos = null;
    C.avisoBolsillo('');
  }
  $('ag-vale').addEventListener('click', cerrarAviso);
  $('ag-ver').addEventListener('click', () => {
    const e = ultimoRecibido;
    if (e && e.lat != null) C.mapa.setView([e.lat, e.lon], Math.max(C.mapa.getZoom(), 16));
    clearInterval(sos); sos = null;
  });
  $('ag-repetir').addEventListener('click', () => { if (ultimoRecibido) encolarAudio(audios.get(ultimoRecibido.k)); });
  $('ag-respuestas').addEventListener('click', (e) => {
    const b = e.target.closest('[data-resp]');
    if (b && ultimoRecibido) responder(ultimoRecibido.k, b.dataset.resp);
  });
  // «Necesito ayuda» hay que pulsarlo dos veces, para no alarmar a todos por un toque sin querer
  let confirmarSOS = null;
  for (const b of document.querySelectorAll('[data-aviso]')) {
    b.addEventListener('click', () => {
      const tipo = b.dataset.aviso;
      if (tipo === 'ayuda' && !confirmarSOS) {
        b.textContent = '¿Seguro? Pulsa otra vez';
        confirmarSOS = setTimeout(() => { b.textContent = TIPOS.ayuda; confirmarSOS = null; }, 4000);
        return;
      }
      if (tipo === 'ayuda') { clearTimeout(confirmarSOS); confirmarSOS = null; b.textContent = TIPOS.ayuda; }
      enviarAviso(tipo);
    });
  }
  function enviarTexto() {
    const t = $('g-msg').value.trim();
    if (!t) return;
    enviarAviso('texto', t);
    $('g-msg').value = '';
  }
  $('g-enviar').addEventListener('click', enviarTexto);
  $('g-msg').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); enviarTexto(); } });

  // ---------- Walkie-talkie: mantener pulsado para hablar ----------
  // Se graba a 8 kHz con compresión µ-law (como el teléfono fijo) y se reproduce con Web Audio,
  // que funciona igual en iPhone y Android.
  const MU = 255, LOG_MU = Math.log1p(MU);
  const aMuLaw = (x) => { const v = Math.max(-1, Math.min(1, x)); return (v < 0 ? 0x80 : 0) | Math.round((Math.log1p(MU * Math.abs(v)) / LOG_MU) * 127); };
  const deMuLaw = (b) => ((b & 0x80) ? -1 : 1) * (Math.expm1(((b & 0x7f) / 127) * LOG_MU) / MU);
  function reducir(trozos, deHz) {
    const total = trozos.reduce((n, t) => n + t.length, 0);
    const todo = new Float32Array(total);
    let o = 0;
    for (const t of trozos) { todo.set(t, o); o += t.length; }
    const r = deHz / VOZ.HZ, n = Math.floor(total / r), y = new Float32Array(n);
    let pico = 0;
    for (let i = 0; i < n; i++) {
      const a = Math.floor(i * r), b = Math.min(total, Math.floor((i + 1) * r));
      let s = 0;
      for (let j = a; j < b; j++) s += todo[j];
      y[i] = s / Math.max(1, b - a);
      pico = Math.max(pico, Math.abs(y[i]));
    }
    const g = pico > 0 ? Math.min(8, 0.9 / pico) : 1; // sube el volumen de las voces bajas
    const out = new Uint8Array(n);
    for (let i = 0; i < n; i++) out[i] = aMuLaw(y[i] * g);
    return out;
  }
  let cola = Promise.resolve();
  function reproducir(bytes) {
    return new Promise((fin) => {
      try {
        const ctx = C.audioCtx();
        if (!ctx || !bytes || !bytes.length) { fin(); return; }
        const buf = ctx.createBuffer(1, bytes.length, VOZ.HZ);
        const ch = buf.getChannelData(0);
        for (let i = 0; i < bytes.length; i++) ch[i] = deMuLaw(bytes[i]);
        const src = ctx.createBufferSource();
        src.buffer = buf;
        src.connect(ctx.destination);
        src.onended = fin;
        src.start();
        setTimeout(fin, (bytes.length / VOZ.HZ) * 1000 + 500);
      } catch { fin(); }
    });
  }
  const encolarAudio = (bytes) => { cola = cola.then(() => reproducir(bytes)); };

  let grabacion = null, pulsando = false;
  async function empezarHablar(boton) {
    if (!grupo || grabacion) return;
    pulsando = true;
    const ctx = C.audioCtx();
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !ctx) { C.mensaje('Este móvil no deja grabar audio desde la web.'); return; }
    try { if (navigator.audioSession) navigator.audioSession.type = 'play-and-record'; } catch { /* nada */ }
    let micro;
    try {
      micro = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
    } catch {
      try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { /* nada */ }
      C.mensaje(C.esIOS ? 'Sin permiso del micrófono: Ajustes del iPhone › Apps › Safari › Micrófono › Permitir, y vuelve a probar.' : 'Sin permiso del micrófono: permítelo para esta web en los ajustes del navegador.');
      return;
    }
    if (!pulsando) { micro.getTracks().forEach((t) => t.stop()); C.mensaje('Mantén pulsado el botón mientras hablas.'); return; }
    const fuente = ctx.createMediaStreamSource(micro);
    const proc = ctx.createScriptProcessor(4096, 1, 1);
    const trozos = [];
    proc.onaudioprocess = (ev) => { trozos.push(new Float32Array(ev.inputBuffer.getChannelData(0))); };
    fuente.connect(proc);
    proc.connect(ctx.destination); // sale en silencio; hace falta para que grabe
    grabacion = { micro, fuente, proc, trozos, hz: ctx.sampleRate, t0: Date.now(), boton };
    for (const b of [$('ptt-mapa'), $('g-ptt')]) b.classList.add('grabando');
    const tic = () => {
      if (!grabacion) return;
      const s = (Date.now() - grabacion.t0) / 1000;
      $('g-ptt').textContent = `Hablando… ${Math.floor(s)} s (suelta para enviar)`;
      if (s >= VOZ.MAX_S) terminarHablar(true); else grabacion.tic = setTimeout(tic, 250);
    };
    tic();
  }
  async function terminarHablar(enviar) {
    pulsando = false;
    const g = grabacion;
    if (!g) return;
    grabacion = null;
    clearTimeout(g.tic);
    try { g.proc.disconnect(); g.fuente.disconnect(); } catch { /* nada */ }
    g.micro.getTracks().forEach((t) => t.stop());
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { /* nada */ }
    for (const b of [$('ptt-mapa'), $('g-ptt')]) b.classList.remove('grabando');
    $('g-ptt').textContent = 'Mantén pulsado para hablar';
    const dur = Math.min(VOZ.MAX_S, (Date.now() - g.t0) / 1000);
    if (!enviar) return;
    if (dur < VOZ.MIN_S) { C.mensaje('Mantén pulsado el botón mientras hablas.'); return; }
    const audio = reducir(g.trozos, g.hz);
    const pos = C.posicion();
    const cab = { t: 'voz', id: yo.id, nombre: yo.nombre, ts: Date.now(), dur: Math.round(dur * 10) / 10 };
    if (pos) { cab.lat = +pos.lat.toFixed(6); cab.lon = +pos.lon.toFixed(6); }
    const e = anotar(cab, true);
    audios.set(e.k, audio);
    pintarHistorial();
    await publicarBytes('/v', empaquetarVoz(cab, audio), { retain: false });
    C.mensaje(conectados() ? `Audio enviado (${Math.round(dur)} s).` : 'Sin conexión: el audio se mandará cuando vuelva la cobertura.');
  }
  for (const b of [$('ptt-mapa'), $('g-ptt')]) {
    b.addEventListener('pointerdown', (e) => { e.preventDefault(); b.setPointerCapture?.(e.pointerId); empezarHablar(b); });
    b.addEventListener('pointerup', () => terminarHablar(true));
    b.addEventListener('pointercancel', () => terminarHablar(false));
    b.addEventListener('contextmenu', (e) => e.preventDefault());
    b.addEventListener('keydown', (e) => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); empezarHablar(b); } });
    b.addEventListener('keyup', (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); terminarHablar(true); } });
  }

  // ---------- Crear, unirse, invitar y salir ----------
  function pedirNombre() {
    const n = $('g-nombre').value.trim().slice(0, 20);
    if (!n) { C.mensaje('Escribe tu nombre para que te reconozcan.'); $('g-nombre').focus(); return null; }
    yo.nombre = n; C.guardado.escribir('yo', yo);
    return n;
  }
  async function dejarGrupo() {
    if (!grupo) return;
    await publicar('/p/' + yo.id, null, { retain: true }); // borra tu posición del servidor
    await new Promise((r) => setTimeout(r, 800));
    desconectar();
    for (const id of Array.from(miembros.keys())) quitarMiembro(id);
    grupo = null; clave = null; tema = null; ultimoEnvio = null; historial = []; audios.clear();
    C.guardado.borrar('grupo');
    cerrarAviso();
    marcarSinLeer(0);
  }
  async function entrar(codigo) {
    await dejarGrupo();
    grupo = { codigo: formatear(normalizar(codigo)) };
    C.guardado.escribir('grupo', grupo);
    cargarHistorial();
    await prepararCripto(grupo.codigo);
    conectar();
    pintarHoja();
  }
  $('g-crear').addEventListener('click', async () => {
    if (!pedirNombre()) return;
    await entrar(formatear(aleatorio(12, ALFABETO)));
    C.mensaje('Grupo creado. Pulsa «Invitar» para mandar el código a tus amigos.');
  });
  $('g-unirme').addEventListener('click', async () => {
    if (!pedirNombre()) return;
    const n = normalizar($('g-codigo').value);
    if (n.length !== 12 || [...n].some((ch) => !ALFABETO.includes(ch))) { C.mensaje('El código tiene 12 letras y números, como ABCD-EFGH-JK23.'); return; }
    await entrar(n);
    C.mensaje('Te has unido al grupo.');
  });
  $('g-invitar').addEventListener('click', async () => {
    const enlace = `${location.origin}${location.pathname}#grupo=${grupo.codigo}`;
    const texto = `Únete a nuestro grupo en la app del coto Miralbueno. Código del grupo: ${grupo.codigo}`;
    try {
      if (navigator.share) { await navigator.share({ title: 'Grupo del coto', text: texto, url: enlace }); return; }
    } catch (e) { if (e && e.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(`${texto}\n${enlace}`); C.mensaje('Invitación copiada: pégala en WhatsApp.'); } catch { C.mensaje(`Código del grupo: ${grupo.codigo}`); }
  });
  $('g-salir').addEventListener('click', async () => {
    await dejarGrupo();
    pintarHoja();
    C.mensaje('Has salido del grupo.');
  });
  $('g-compartir').addEventListener('change', (e) => {
    compartir = e.target.checked;
    C.guardado.escribir('compartir', compartir);
    if (compartir) enviarPosicion(true);
    else publicar('/p/' + yo.id, null, { retain: true });
  });
  $('g-autoaudio').addEventListener('change', (e) => {
    autoAudio = e.target.checked;
    C.guardado.escribir('autoAudio', autoAudio);
  });

  function pintarHoja() {
    $('g-fuera').hidden = !!grupo;
    $('g-dentro').hidden = !grupo;
    $('g-nombre').value = yo.nombre || '';
    $('g-yo').textContent = yo.nombre || '';
    if (grupo) $('g-cod').textContent = grupo.codigo;
    $('g-compartir').checked = compartir;
    $('g-autoaudio').checked = autoAudio;
    pintarConexion();
    pintarLista();
    pintarHistorial();
  }
  $('btn-grupo').addEventListener('click', () => { pintarHoja(); C.abrirHoja('grupo'); marcarSinLeer(0); });
  $('cerrar-grupo').addEventListener('click', () => { $('grupo').hidden = true; });

  // Enlace de invitación: …/caza/#grupo=CODIGO
  const enHash = location.hash.match(/grupo=([A-Za-z0-9-]+)/);
  if (enHash) {
    history.replaceState(null, '', location.pathname + location.search);
    if (!grupo || normalizar(grupo.codigo) !== normalizar(enHash[1])) {
      $('g-codigo').value = formatear(normalizar(enHash[1]));
      pintarHoja();
      if (grupo) { $('g-fuera').hidden = false; } // ya estás en otro: puedes cambiar
      C.abrirHoja('grupo');
      C.mensaje('Escribe tu nombre y pulsa «Unirme».');
    }
  }

  if (grupo) { cargarHistorial(); prepararCripto(grupo.codigo).then(conectar); }
  pintarHoja();
}
