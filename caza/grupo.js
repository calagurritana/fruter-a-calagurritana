'use strict';
/* Grupo de cazadores: ver a los amigos en el mapa y mandar avisos a todos.
   Los mensajes van cifrados (AES-GCM) con una clave que sale del código del grupo, y viajan
   por dos servidores MQTT públicos a la vez (si uno falla, sigue el otro). Sin el código,
   nadie puede leer ni las posiciones ni los avisos. */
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
  const TIPOS = { abatida: 'Pieza abatida', perro: 'Perro suelto', mevoy: 'Me voy', ayuda: 'Necesito ayuda' };
  const ENVIO = { MIN_MS: 5000, MAX_MS: 30000, METROS: 15 };
  const CADUCA_MS = 3 * 3600 * 1000; // posiciones de más de 3 horas se quitan

  // ---------- Estado ----------
  const aleatorio = (n, alfabeto) => Array.from(crypto.getRandomValues(new Uint8Array(n)), (b) => alfabeto[b % alfabeto.length]).join('');
  let yo = C.guardado.leer('yo', null);
  if (!yo || !yo.id) { yo = { id: aleatorio(10, 'abcdefghijkmnpqrstuvwxyz23456789'), nombre: '' }; C.guardado.escribir('yo', yo); }
  let grupo = C.guardado.leer('grupo', null); // { codigo }
  let compartir = C.guardado.leer('compartir', true);
  let clave = null, tema = null, clientes = [];
  const miembros = new Map(); // id -> { nombre, lat, lon, acc, ts, parado, marcador }
  let vistos = new Set(), ultimoEnvio = null, sos = null, ultimoAvisoRecibido = null;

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
  async function cifrar(obj) {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, clave, te.encode(JSON.stringify(obj))));
    const out = new Uint8Array(12 + c.length);
    out.set(iv); out.set(c, 12);
    return out;
  }
  async function descifrar(buf) {
    const u = new Uint8Array(buf);
    const claro = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: u.slice(0, 12) }, clave, u.slice(12));
    return JSON.parse(td.decode(claro));
  }

  // ---------- Conexión ----------
  function conectar() {
    desconectar();
    clientes = SERVIDORES.map((url) => {
      const cli = mqtt.connect(url, {
        clientId: 'coto_' + yo.id, clean: false, protocolVersion: 4,
        keepalive: 30, reconnectPeriod: 5000, connectTimeout: 15000,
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
  async function publicar(subtema, obj, opciones) {
    if (!clave) return;
    const datos = obj == null ? new Uint8Array(0) : await cifrar(obj);
    for (const cli of clientes) cli.publish(tema + subtema, datos, { qos: 1, ...opciones });
  }
  const conectados = () => clientes.filter((c) => c.connected).length;
  function pintarConexion() {
    const n = conectados();
    $('g-conexion').textContent = !grupo ? '' : n ? `Conectado (${n} de ${clientes.length} servidores).` : 'Sin conexión: reintentando… (los avisos se mandan al volver la cobertura)';
    $('btn-grupo').dataset.estado = !grupo ? '' : n ? 'ok' : 'sin';
  }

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
  setInterval(() => { if (C.siguiendo()) enviarPosicion(false); }, 10000);

  // ---------- Mensajes recibidos ----------
  async function recibir(topic, payload) {
    if (!topic.startsWith(tema + '/')) return;
    if (!payload || !payload.length) { // posición borrada: alguien ha salido del grupo
      const partes = topic.split('/');
      if (partes[partes.length - 2] === 'p') quitarMiembro(partes[partes.length - 1]);
      return;
    }
    let m;
    try { m = await descifrar(payload); } catch { return; } // no es de nuestro grupo
    if (!m || typeof m.id !== 'string' || m.id === yo.id) return;
    const k = `${m.id}|${m.t}|${m.ts}`;
    if (vistos.has(k)) return; // llega por los dos servidores
    vistos.add(k);
    if (vistos.size > 3000) vistos = new Set(Array.from(vistos).slice(-1500));
    if (m.t === 'pos') actualizarMiembro(m);
    else if (m.t === 'aviso') recibirAviso(m);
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
    if (!Number.isFinite(m.lat) || !Number.isFinite(m.lon) || !Number.isFinite(m.ts)) return;
    if (Date.now() - m.ts > CADUCA_MS) return;
    const viejo = miembros.get(m.id);
    if (viejo && viejo.ts >= m.ts) return; // llegó una más reciente antes
    const datos = { id: m.id, nombre: nombreSeguro(m.nombre), lat: m.lat, lon: m.lon, acc: m.acc || 0, ts: m.ts, parado: !!m.parado };
    if (viejo) {
      datos.marcador = viejo.marcador;
      datos.marcador.setLatLng([m.lat, m.lon]).setIcon(iconoAmigo(datos));
    } else {
      datos.marcador = L.marker([m.lat, m.lon], { icon: iconoAmigo(datos), zIndexOffset: 500 }).addTo(C.mapa);
      datos.marcador.on('click', () => datos.marcador.bindPopup(textoMiembro(miembros.get(m.id))).openPopup());
    }
    miembros.set(m.id, datos);
    pintarLista();
  }
  function quitarMiembro(id) {
    const m = miembros.get(id);
    if (!m) return;
    C.mapa.removeLayer(m.marcador);
    miembros.delete(id);
    pintarLista();
  }

  function haceCuanto(ts) {
    const s = Math.max(0, Math.round((Date.now() - ts) / 1000));
    return s < 60 ? 'ahora' : s < 3600 ? `hace ${Math.round(s / 60)} min` : `hace ${Math.floor(s / 3600)} h ${Math.round((s % 3600) / 60)} min`;
  }
  function distanciaDesdeMi(lat, lon) {
    const yoPos = C.posicion();
    if (!yoPos || !C.listo()) return null;
    const a = C.aXY(yoPos.lat, yoPos.lon), b = C.aXY(lat, lon);
    const g = C.rumbo(a, b);
    return { d: Math.hypot(b[0] - a[0], b[1] - a[1]), g, s: C.sector(g) };
  }
  function textoMiembro(m) {
    const r = distanciaDesdeMi(m.lat, m.lon);
    const partes = [`<b>${C.escapar(m.nombre)}</b>`];
    if (r) partes.push(`a ${C.metros(r.d)} al ${C.PUNTOS[r.s]}`);
    partes.push(haceCuanto(m.ts) + (m.parado ? ' · sin seguimiento' : ''));
    if (C.listo() && !C.dentroCoto(m.lat, m.lon)) partes.push('<span class="fuera-coto">fuera del coto</span>');
    return partes.join('<br>');
  }
  function pintarLista() {
    const lista = $('g-lista');
    if (!lista) return;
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
    pintarLista();
  }, 30000);
  $('g-lista').addEventListener('click', (e) => {
    const li = e.target.closest('li[data-id]');
    const m = li && miembros.get(li.dataset.id);
    if (!m) return;
    $('grupo').hidden = true;
    C.mapa.setView([m.lat, m.lon], Math.max(C.mapa.getZoom(), 16));
    m.marcador.bindPopup(textoMiembro(m)).openPopup();
  });

  // ---------- Avisos al grupo ----------
  async function enviarAviso(tipo, texto) {
    if (!grupo) return;
    const pos = C.posicion();
    const m = { t: 'aviso', id: yo.id, nombre: yo.nombre, tipo, texto: String(texto || TIPOS[tipo] || '').slice(0, 120), ts: Date.now() };
    if (pos) { m.lat = +pos.lat.toFixed(6); m.lon = +pos.lon.toFixed(6); }
    await publicar('/a', m, { retain: false });
    C.mensaje(conectados() ? `Aviso enviado: «${m.texto}».` : `Sin conexión: «${m.texto}» se mandará cuando vuelva la cobertura.`);
    if (tipo === 'ayuda') $('g-112').hidden = false;
  }
  function recibirAviso(m) {
    const texto = String(m.texto || TIPOS[m.tipo] || 'Aviso').slice(0, 120);
    const nombre = nombreSeguro(m.nombre);
    const r = Number.isFinite(m.lat) ? distanciaDesdeMi(m.lat, m.lon) : null;
    const metrosVoz = (d) => (d >= 1000 ? `${(d / 1000).toFixed(1).replace('.', ',')} kilómetros` : `${Math.round(d)} metros`);
    const donde = r ? `, a ${metrosVoz(r.d)} al ${C.PUNTOS[r.s]}` : '';
    const antiguedad = Date.now() - m.ts > 60000 ? ` (${haceCuanto(m.ts)})` : '';
    const esSOS = m.tipo === 'ayuda';
    ultimoAvisoRecibido = m;
    $('ag-texto').textContent = `${nombre}: ${texto}${r ? ` · ${C.metros(r.d)} al ${C.PUNTOS_CORTOS[r.s]}` : ''}${antiguedad}`;
    $('aviso-grupo').classList.toggle('sos', esSOS);
    $('aviso-grupo').hidden = false;
    $('ag-ver').hidden = !Number.isFinite(m.lat);
    $('ag-112').hidden = !esSOS;
    C.avisoBolsillo(`${nombre}: ${texto}${antiguedad}`);
    C.prepararAudio();
    const voz = esSOS ? `Atención: ${nombre} necesita ayuda${donde}.${antiguedad}` : `Aviso de ${nombre}: ${texto}${donde}.${antiguedad}`;
    C.avisar(esSOS ? 'sos' : 'grupo', voz);
    if (esSOS) {
      clearInterval(sos);
      const inicio = Date.now();
      sos = setInterval(() => {
        if (Date.now() - inicio > 5 * 60000) { clearInterval(sos); sos = null; return; }
        C.avisar('sos', `${nombre} necesita ayuda${donde}.`);
      }, 15000);
      if (Number.isFinite(m.lat)) marcarSOS(m);
    }
  }
  let marcaSOS = null;
  function marcarSOS(m) {
    if (marcaSOS) C.mapa.removeLayer(marcaSOS);
    marcaSOS = L.circleMarker([m.lat, m.lon], { radius: 16, color: '#fff', weight: 3, fillColor: '#e00000', fillOpacity: 0.85, className: 'sos-marca' })
      .bindPopup(`<b>${C.escapar(nombreSeguro(m.nombre))} necesita ayuda</b><br>${haceCuanto(m.ts)}`).addTo(C.mapa);
  }
  function cerrarAviso() {
    $('aviso-grupo').hidden = true;
    clearInterval(sos); sos = null;
    C.avisoBolsillo('');
  }
  $('ag-vale').addEventListener('click', cerrarAviso);
  $('ag-ver').addEventListener('click', () => {
    const m = ultimoAvisoRecibido;
    if (m && Number.isFinite(m.lat)) C.mapa.setView([m.lat, m.lon], Math.max(C.mapa.getZoom(), 16));
    clearInterval(sos); sos = null;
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
  $('g-enviar').addEventListener('click', () => {
    const t = $('g-msg').value.trim();
    if (!t) return;
    enviarAviso('texto', t);
    $('g-msg').value = '';
  });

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
    grupo = null; clave = null; tema = null; ultimoEnvio = null;
    C.guardado.borrar('grupo');
    cerrarAviso();
  }
  async function entrar(codigo) {
    await dejarGrupo();
    grupo = { codigo: formatear(normalizar(codigo)) };
    C.guardado.escribir('grupo', grupo);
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

  function pintarHoja() {
    $('g-fuera').hidden = !!grupo;
    $('g-dentro').hidden = !grupo;
    $('g-nombre').value = yo.nombre || '';
    $('g-yo').textContent = yo.nombre || '';
    if (grupo) $('g-cod').textContent = grupo.codigo;
    $('g-compartir').checked = compartir;
    pintarConexion();
    pintarLista();
  }
  $('btn-grupo').addEventListener('click', () => { pintarHoja(); C.abrirHoja('grupo'); });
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

  if (grupo) prepararCripto(grupo.codigo).then(conectar);
  pintarHoja();
}
