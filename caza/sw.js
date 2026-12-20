/* Service worker: guarda la app y los límites para abrirla sin cobertura,
   y guarda los trozos de mapa (teselas) que se ven o se descargan.
   Con cobertura carga siempre la versión más nueva; sin ella, la guardada. */
const VERSION = 'coto-v7';
const APP = [
  './', 'index.html', 'app.js', 'app.css', 'grupo.js', 'manifest.webmanifest',
  'icono-192.png', 'icono-512.png', 'datos/cotos.json', 'datos/coto-lr10222.geojson',
  'vendor/leaflet.js', 'vendor/leaflet.css', 'vendor/mqtt.min.js',
  'vendor/images/layers.png', 'vendor/images/layers-2x.png',
];
const TESELAS = 'teselas-v1';
const HOSTS_TESELAS = ['www.ign.es', 'tile.openstreetmap.org'];
const ESPERA_RED_MS = 3500;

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
// Primero la red (comprobando si hay versión nueva); si tarda o no hay cobertura, la copia guardada.
async function redPrimero(req) {
  const c = await caches.open(VERSION);
  const red = fetch(new Request(req.url, { cache: 'no-cache' })).then((r) => {
    if (r.ok) c.put(req.url.split('#')[0], r.clone());
    return r;
  });
  red.catch(() => {}); // si gana la copia guardada, el fallo de red no importa
  try {
    return await Promise.race([red, new Promise((_, no) => setTimeout(() => no(new Error('lenta')), ESPERA_RED_MS))]);
  } catch (err) {
    const guardada = await c.match(req, { ignoreSearch: true });
    if (guardada) return guardada;
    try { return await red; } catch (e2) { return Response.error(); }
  }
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
  e.respondWith(u.pathname.includes('/vendor/') ? guardadaPrimero(e.request) : redPrimero(e.request));
});
