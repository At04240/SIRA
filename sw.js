importScripts('config.js', 'shared.js');
const V = 'sira-v4';
const F = ['./','extras.js','shared.js','voice.js','voix.html','index.html','admin.html','style.css','app.js','route.js','config.js','manifest.json','icon-192.png','icon.png','lib/leaflet.js','lib/leaflet.css','lib/pmtiles.js','lib/protomaps-leaflet.js'];
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(F).then(() => Promise.allSettled(['depart','droite_bientot','gauche_bientot','droite','gauche','arrive'].map(k => c.add(`audio/bm/${k}.webm`))))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('sira-') && x !== V).map(x => caches.delete(x)))).then(() => clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (u.hostname === 'tiles.maps.eox.at') return e.respondWith(caches.match(e.request.url).then(r => r || fetch(e.request)));
  if (e.request.method !== 'GET' || u.origin !== location.origin || /\.pmtiles$|routes\.json$|lieux\.json$/.test(u.pathname)) return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(r => r || fetch(e.request)));
});
self.addEventListener('sync', e => { if (e.tag === 'envoi') e.waitUntil(sendQueue().then(pullPlaces)); });
self.addEventListener('periodicsync', e => { if (e.tag === 'lieux') e.waitUntil(sendQueue().then(pullPlaces)); });
