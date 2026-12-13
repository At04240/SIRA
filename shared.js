// Utilisé par l'application et par le service worker
function idb(mode, fn) {
  return new Promise((ok, ko) => {
    const o = indexedDB.open('sira', 1);
    o.onupgradeneeded = () => o.result.createObjectStore('f');
    o.onerror = () => ko(o.error);
    o.onsuccess = () => {
      const tx = o.result.transaction('f', mode), r = fn(tx.objectStore('f'));
      tx.oncomplete = () => { o.result.close(); ok(r?.result); };
      tx.onerror = tx.onabort = () => ko(tx.error);
    };
  });
}
const getList = async k => (await idb('readonly', s => s.get(k))) || [];
const editList = (k, fn) => idb('readwrite', s => { const g = s.get(k); g.onsuccess = () => s.put(fn(g.result || []), k); });
const sbHead = () => ({ apikey: SB_KEY, 'Content-Type': 'application/json', Prefer: 'return=minimal' });
async function sendQueue() {
  if (!SB_URL) return 0;
  let sent = 0;
  for (const p of await getList('queue')) {
    const r = await fetch(SB_URL + '/rest/v1/places', { method: 'POST', headers: sbHead(), body: JSON.stringify(p) });
    if (!r.ok && r.status !== 409) throw new Error('envoi refusé');
    await editList('queue', q => q.filter(x => x.id !== p.id)); sent++;
  }
  return sent;
}
async function pullPlaces() {
  if (!SB_URL) return;
  const all = [];
  for (let from = 0; ; from += 1000) {
    const r = await fetch(`${SB_URL}/rest/v1/places?status=eq.approved&order=id&limit=1000&offset=${from}`, { headers: sbHead() });
    if (!r.ok) throw new Error('lecture refusée');
    const page = await r.json(); all.push(...page);
    if (page.length < 1000) break;
  }
  await idb('readwrite', s => s.put(all, 'places'));
}
