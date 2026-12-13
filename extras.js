// Lieux ouverts et vue satellite hors ligne
let open_ = [];
const SAT = 'https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless_3857/default/g/{z}/{y}/{x}.jpg';
const sat = L.tileLayer(SAT, { minZoom: 10, maxNativeZoom: 14, maxZoom: 19, crossOrigin: true,
  attribution: '<a href="https://s2maps.eu">Sentinel-2 cloudless</a> by <a href="https://eox.at">EOX</a> (Contains modified Copernicus Sentinel data 2016)' });
$('sat').onclick = () => {
  const on = map.hasLayer(sat);
  on ? sat.remove() : sat.addTo(map).bringToFront();
  $('sat').textContent = on ? 'Satellite' : 'Plan';
};
async function getSatellite() {
  const cache = await caches.open('satellite');
  const x = (lng, z) => Math.floor((lng + 180) / 360 * 2 ** z);
  const y = (lat, z) => { const r = lat * Math.PI / 180; return Math.floor((1 - Math.asinh(Math.tan(r)) / Math.PI) / 2 * 2 ** z); };
  let failed = 0;
  for (let z = 10; z <= 14; z++) for (let i = x(-8.15, z); i <= x(-7.85, z); i++) for (let j = y(12.75, z); j <= y(12.50, z); j++) {
    const url = SAT.replace('{z}', z).replace('{x}', i).replace('{y}', j);
    say(`Images satellite, niveau ${z} sur 14…`);
    if (!await cache.match(url)) await cache.add(url).catch(() => failed++);
  }
  say(failed ? `${failed} images manquantes. Relancez le téléchargement.` : 'Satellite disponible hors ligne.');
}
async function keepPlaces(list) { await idb('readwrite', s => s.put(list, 'osm')); open_ = list; draw(); }
async function getExtras() {
  try { const r = await fetch('lieux.json', { cache: 'no-store' }); if (!r.ok) throw 0; await keepPlaces(await r.json()); }
  catch { say('La liste des lieux n’a pas pu être téléchargée.'); }
  await getSatellite().catch(() => say('Satellite non téléchargé.'));
}
idb('readonly', s => s.get('osm')).then(d => { if (d) { open_ = d; draw(); } });
