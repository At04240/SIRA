const $ = id => document.getElementById(id);
const TYPES = ['Quartier ou village','Rue','Monument','Marché','École','Santé','Mosquée ou église','Commerce','Eau ou forage','Autre'];
let places = [];
const say = t => $('info').textContent = t;
TYPES.forEach(t => $('type').add(new Option(t)));
['Tout', ...TYPES].forEach(t => $('cat').add(new Option(t)));

document.querySelectorAll('.main-nav button').forEach(button => {
  button.addEventListener('click', () => {
    document.querySelectorAll('.main-nav button').forEach(item => item.classList.remove('is-active'));
    button.classList.add('is-active');
  });
});

const map = L.map('map').setView([12.6392, -8.0029], 12);
map.attributionControl.addAttribution('© OpenStreetMap');
const markers = L.layerGroup().addTo(map);
let me, target, line, picking = false, draft, layer;

// Carte hors ligne, conservée dans IndexedDB
const store = idb;
function show(blob) {
  const p = new pmtiles.PMTiles(new pmtiles.FileSource(new File([blob], 'mali.pmtiles')));
  if (layer) layer.remove();
  layer = protomapsL.leafletLayer({ url: p, flavor: 'light', lang: 'fr' }).addTo(map);
  $('dl').textContent = 'Mettre à jour la carte';
}
async function keep(blob) {
  await store('readwrite', s => s.put(blob, 'map'));
  navigator.storage?.persist?.();
  show(blob); say('Carte enregistrée. Elle fonctionne sans Internet.');
}
$('dl').onclick = async () => {
  try {
    const r = await fetch(MAP_URL, { cache: 'no-store' });
    if (!r.ok) throw 0;
    const total = +r.headers.get('content-length'), reader = r.body.getReader(), parts = [];
    let got = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      parts.push(value); got += value.length;
      say(total ? `Téléchargement : ${Math.round(100 * got / total)} %` : `${(got / 1e6).toFixed(1)} Mo reçus`);
    }
    await keep(new Blob(parts));
    await getRoutes();
    await getExtras();
  } catch { say('Téléchargement impossible. Vérifiez la connexion puis réessayez.'); }
};
async function keepRoutes(text) {
  const data = JSON.parse(text);
  await store('readwrite', s => s.put(data, 'routes'));
  setRoutes(data); say('Itinéraires enregistrés.');
}
async function getRoutes() {
  try {
    const r = await fetch('routes.json', { cache: 'no-store' });
    if (!r.ok) throw 0;
    say('Téléchargement des routes…'); await keepRoutes(await r.text());
  } catch { say('Carte enregistrée, mais les itinéraires n’ont pas pu être téléchargés.'); }
}
store('readonly', s => s.get('routes')).then(d => d && setRoutes(d));
$('imp').onclick = () => $('file').click();
$('file').onchange = e => { const f = e.target.files[0]; if (f) (f.name.endsWith('.json') ? f.text().then(keepRoutes) : keep(f)).catch(() => say('Ce fichier ne peut pas être enregistré.')); };
store('readonly', s => s.get('map')).then(b => b ? show(b) : say('Téléchargez la carte pour l’utiliser hors ligne.'));

// Lieux validés
function draw() {
  const q = $('q').value.trim().toLowerCase(), c = $('cat').value;
  const plain = s => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase(), wanted = plain(q);
  const all = q || c !== 'Tout' ? places.concat(open_) : places;
  const found = all.filter(p => (c === 'Tout' || p.type === c) && plain(p.name).includes(wanted));
  markers.clearLayers(); $('results').replaceChildren();
  found.slice(0, 300).forEach(p => {
    const el = document.createElement('div'); el.textContent = `${p.name} (${p.type}) ${p.note || ''}`;
    L.circleMarker([p.lat, p.lng], { radius: 8, color: '#c47a1e' }).bindPopup(el).on('click', () => go(p)).addTo(markers);
  });
  if (q || c !== 'Tout') {
    found.slice(0, 30).forEach(p => {
      const b = document.createElement('button'); b.textContent = `${p.name}, ${p.type}`;
        b.style.animationDelay = `${Math.min(found.indexOf(p), 12) * 35}ms`;
      b.onclick = () => { $('results').replaceChildren(); map.setView([p.lat, p.lng], 16); go(p); };
      $('results').append(b);
    });
    if (!found.length) $('results').textContent = 'Aucun lieu validé ne correspond. Vous pouvez le proposer.';
  }
  map.invalidateSize();
}
$('q').oninput = $('cat').onchange = draw;

// Position et direction à vol d'oiseau
function go(p) { target = p; goal = null; lastSaid = ''; guide(); }
let graph, from, goal;
function setRoutes(data) { graph = buildGraph(data); from = null; guide(); }
const km = d => d < 1000 ? Math.round(d) + ' m' : (d / 1000).toFixed(1) + ' km';
function guide() {
  if (!target) return;
  if (!me) return say(`${target.name} : activez « Ma position » pour voir l’itinéraire.`);
  const a = me.getLatLng(), here = [a.lat, a.lng], there = [target.lat, target.lng];
  if (goal === target && from && meters(from, here) < 10) return;
  from = here; goal = target; line?.remove();
  const r = graph && findRoute(graph, here, there);
  line = L.polyline(r ? [here, ...r.path, there] : [here, there], { color: '#1565c0', weight: 5, dashArray: r ? null : '6 8' }).addTo(map);
  if (r) announce(r, here, there);
  say(r ? `${target.name} : ${km(r.distance)} par la route.` : `${target.name} : ${km(meters(here, there))} à vol d’oiseau (pas d’itinéraire disponible).`);
}
$('locate').onclick = () => {
  say('Recherche du signal GPS…'); awake();
  let first = true;
  map.locate({ watch: true, enableHighAccuracy: true });
  map.off('locationfound').on('locationfound', e => {
    me ? me.setLatLng(e.latlng) : me = L.circleMarker(e.latlng, { radius: 9, color: '#fff', fillColor: '#1565c0', fillOpacity: 1 }).addTo(map);
    if (first) { map.setView(e.latlng, 16); first = false; say('Position trouvée.'); }
    guide();
  });
};
map.on('locationerror', () => say('Position indisponible. Activez le GPS et autorisez la localisation.'));

// Propositions, mises en attente si hors ligne
$('add').onclick = () => { picking = true; say('Touchez la carte à l’endroit exact du lieu.'); };
map.on('click', e => { if (!picking) return; picking = false; draft = e.latlng; $('form').showModal(); });
$('cancel').onclick = () => $('form').close();
$('send').onclick = async () => {
  const name = $('name').value.trim();
  if (name.length < 2) return $('name').focus();
  const p = { id: crypto.randomUUID(), name, type: $('type').value, note: $('note').value.trim(), lat: draft.lat, lng: draft.lng };
  await editList('queue', q => [...q, p]);
  $('name').value = $('note').value = ''; $('form').close();
  say('Proposition gardée. Elle sera envoyée dès que la connexion est disponible.');
  sync();
};
let busy = false;
async function refreshPlaces() { places = await getList('places'); draw(); }
async function sync() {
  if (busy) return;
  busy = true;
  try {
    if (await sendQueue()) say('Proposition envoyée à l’administrateur.');
    await pullPlaces(); await refreshPlaces();
  } catch {
    // Hors ligne ou serveur indisponible : le navigateur réessaiera
    (await navigator.serviceWorker?.ready)?.sync?.register('envoi').catch(() => {});
  } finally { busy = false; }
}
addEventListener('online', sync);
(async () => {
  const old = JSON.parse(localStorage.getItem('queue') || '[]');
  if (old.length) { await editList('queue', q => [...q, ...old]); localStorage.removeItem('queue'); }
  await refreshPlaces(); sync();
})();
document.addEventListener('visibilitychange', () => { if (!document.hidden) { sync(); if (me) awake(); } });
navigator.serviceWorker?.ready.then(r => r.periodicSync?.register('lieux', { minInterval: 43200000 })).catch(() => {});
const awake = () => navigator.wakeLock?.request('screen').catch(() => {});
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');

// Installation
let prompt_;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); prompt_ = e; $('install').hidden = false; });
$('install').onclick = async () => { await prompt_.prompt(); $('install').hidden = true; };
if (/iphone|ipad/i.test(navigator.userAgent) && !navigator.standalone) say('Pour installer : Partager, puis « Sur l’écran d’accueil ».');
