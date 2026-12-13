const PHRASES = {
  depart: 'Itinéraire trouvé. Suivez la ligne bleue.',
  droite_bientot: 'Bientôt, tournez à droite.', gauche_bientot: 'Bientôt, tournez à gauche.',
  droite: 'Tournez à droite.', gauche: 'Tournez à gauche.',
  arrive: 'Vous êtes arrivé.'
};
let lastSaid = '';
function speak(key, id) {
  const lang = document.getElementById('voice').value;
  if (!lang || lastSaid === id) return;
  lastSaid = id;
  if (lang === 'bm') return new Audio(`audio/bm/${key}.webm`).play().catch(() => say('Audio bambara absent pour : ' + PHRASES[key]));
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(PHRASES[key]); u.lang = 'fr-FR'; speechSynthesis.speak(u);
}
// Premier virage de plus de 45° sur le trajet
function nextTurn(path) {
  const heading = (a, b) => Math.atan2((b[1] - a[1]) * Math.cos(a[0] * Math.PI / 180), b[0] - a[0]) * 180 / Math.PI;
  let dist = 0;
  for (let i = 1; i < path.length - 1; i++) {
    dist += meters(path[i - 1], path[i]);
    const turn = (heading(path[i], path[i + 1]) - heading(path[i - 1], path[i]) + 540) % 360 - 180;
    if (Math.abs(turn) > 45) return { side: turn > 0 ? 'droite' : 'gauche', dist, at: path[i].join() };
  }
}
function announce(r, here, there) {
  if (meters(here, there) < 30) return speak('arrive', 'arrive' + there);
  const t = nextTurn([here, ...r.path]);
  if (t && t.dist < 40) speak(t.side, 'now' + t.at);
  else if (t && t.dist < 200) speak(t.side + '_bientot', 'soon' + t.at);
  else if (!lastSaid) speak('depart', 'depart');
}
