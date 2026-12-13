// Itinéraire hors ligne (A*). Données : {nodes:[[lat,lng]], edges:[[a,b,sensUnique]]}
function meters(a, b) {
  const r = Math.PI / 180, x = (b[1] - a[1]) * r * Math.cos((a[0] + b[0]) * r / 2), y = (b[0] - a[0]) * r;
  return Math.hypot(x, y) * 6371000;
}
function buildGraph({ nodes, edges }) {
  const adj = nodes.map(() => []);
  for (const [a, b, one] of edges) { const d = meters(nodes[a], nodes[b]); adj[a].push([b, d]); if (!one) adj[b].push([a, d]); }
  return { nodes, adj };
}
function findRoute({ nodes, adj }, from, to) {
  const near = p => { let best, min = 1000; nodes.forEach((n, i) => { const d = meters(p, n); if (d < min) { min = d; best = i; } }); return best; };
  const s = near(from), t = near(to);
  if (s === undefined || t === undefined) return null;
  const g = new Map([[s, 0]]), prev = new Map(), heap = [[0, s, 0]];
  const push = x => { let i = heap.push(x) - 1; while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= x[0]) break; heap[i] = heap[p]; i = p; } heap[i] = x; };
  const pop = () => {
    const top = heap[0], x = heap.pop();
    if (heap.length) {
      let i = 0;
      for (;;) { let c = 2 * i + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[c][0] >= x[0]) break; heap[i] = heap[c]; i = c; }
      heap[i] = x;
    }
    return top;
  };
  while (heap.length) {
    const [, u, cost] = pop();
    if (u === t) {
      const path = [nodes[t]]; for (let k = t; prev.has(k);) { k = prev.get(k); path.push(nodes[k]); }
      return { path: path.reverse(), distance: cost };
    }
    if (cost > g.get(u)) continue;
    for (const [v, d] of adj[u]) {
      const c = cost + d;
      if (c < (g.get(v) ?? Infinity)) { g.set(v, c); prev.set(v, u); push([c + meters(nodes[v], nodes[t]), v, c]); }
    }
  }
  return null;
}
if (typeof module !== 'undefined') module.exports = { buildGraph, findRoute };
