/* Service worker: guarda la app y los límites para abrirla sin cobertura,
   y guarda los trozos de mapa (teselas) que se ven o se descargan.
   Abre al instante con lo guardado; las versiones nuevas se instalan solas. */
const VERSION = 'coto-v8';
const APP = [
  './', 'index.html', 'app.js', 'app.css', 'veda.js', 'grupo.js', 'manifest.webmanifest',
  'icono-192.png', 'icono-512.png', 'datos/cotos.json', 'datos/coto-lr10222.geojson', 'datos/veda-lr10222-2026-2027.json',
  'vendor/leaflet.js', 'vendor/leaflet.css', 'vendor/mqtt.min.js',
  'vendor/images/layers.png', 'vendor/images/layers-2x.png',
];
const TESELAS = 'teselas-v1';
const HOSTS_TESELAS = ['www.ign.es', 'tile.openstreetmap.org'];

self.addEventListener('install', (e) => {
  // cache: 'reload' para no guardar copias viejas de la caché del navegador
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(APP.map((u) => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((ks) => Promise.all(ks.filter((k) => k.startsWith('coto-') && k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

async function teselas(req) {
  const c = await caches.open(TESELAS);
  const guardada = await c.match(req.url);
  if (guardada) return guardada;
  try {
    const r = await fetch(req);
    if (r.ok) c.put(req.url, r.clone());
    return r;
  } catch (err) {
    return Response.error();
  }
}
// Al instante la copia guardada y, por detrás, se descarga la nueva para la próxima vez.
// Las versiones nuevas de la app llegan con un sw.js nuevo: se instala solo y la página
// se recarga sola (ver app.js), así que no hace falta esperar a la red al abrir.
async function rapido(req) {
  const c = await caches.open(VERSION);
  const clave = req.url.split('#')[0];
  const red = fetch(new Request(req.url, { cache: 'no-cache' })).then((r) => {
    if (r.ok) c.put(clave, r.clone());
    return r;
  });
  red.catch(() => {});
  const guardada = await c.match(req, { ignoreSearch: true });
  if (guardada) return guardada;
  try { return await red; } catch (e) { return Response.error(); }
}
// Librerías (no cambian): primero la copia guardada.
async function guardadaPrimero(req) {
  const c = await caches.open(VERSION);
  const guardada = await c.match(req, { ignoreSearch: true });
  if (guardada) return guardada;
  const r = await fetch(req);
  if (r.ok) c.put(req, r.clone());
  return r;
}

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  const u = new URL(e.request.url);
  if (HOSTS_TESELAS.includes(u.hostname)) { e.respondWith(teselas(e.request)); return; }
  if (u.origin !== self.location.origin) return;
  e.respondWith(u.pathname.includes('/vendor/') ? guardadaPrimero(e.request) : rapido(e.request));
});
