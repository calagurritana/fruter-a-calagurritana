/* Service worker: guarda la app y los límites para abrirla sin cobertura,
   y guarda los trozos de mapa (teselas) que se ven o se descargan. */
const VERSION = 'coto-v4';
const APP = [
  './', 'index.html', 'app.js', 'app.css', 'manifest.webmanifest',
  'icono-192.png', 'icono-512.png',
  'grupo.js', 'vendor/mqtt.min.js',
  'vendor/leaflet.js', 'vendor/leaflet.css', 'vendor/images/layers.png', 'vendor/images/layers-2x.png',
  'datos/coto-lr10222.geojson',
];
const TESELAS = 'teselas-v1';
const HOSTS_TESELAS = ['www.ign.es', 'tile.openstreetmap.org'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(APP)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((ks) => Promise.all(ks.filter((k) => k.startsWith('coto-') && k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  const u = new URL(e.request.url);
  if (HOSTS_TESELAS.includes(u.hostname)) {
    // Primero la copia guardada; si no hay, la red (y se guarda).
    e.respondWith(caches.open(TESELAS).then(async (c) => {
      const guardada = await c.match(e.request.url);
      if (guardada) return guardada;
      try {
        const r = await fetch(e.request);
        if (r.ok) c.put(e.request.url, r.clone());
        return r;
      } catch (err) {
        return Response.error();
      }
    }));
    return;
  }
  if (u.origin === self.location.origin) {
    // La copia guardada al momento y se actualiza por detrás para la próxima vez.
    e.respondWith(caches.open(VERSION).then(async (c) => {
      const guardada = await c.match(e.request, { ignoreSearch: true });
      const red = fetch(e.request).then((r) => { if (r.ok) c.put(e.request, r.clone()); return r; }).catch(() => guardada);
      return guardada || red;
    }));
  }
});
