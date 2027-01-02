// Junta los vértices repetidos de una pieza y devuelve su índice: la gráfica calcula cada uno una sola vez. Con las personas y los árboles, entre la mitad y la cuarta parte.
export function suelda(P, N, K) {
  const ya = new Map(), p = [], n = [], k = [], I = [], r = x => Math.round(x * 2e3); for (let i = 0; i < K.length; i++) { const a = i * 3, c = `${r(P[a])},${r(P[a + 1])},${r(P[a + 2])},${r(N[a])},${r(N[a + 1])},${r(N[a + 2])},${r(K[i])}`; let j = ya.get(c); if (j === undefined) { j = k.length; ya.set(c, j); p.push(P[a], P[a + 1], P[a + 2]); n.push(N[a], N[a + 1], N[a + 2]); k.push(K[i]); } I.push(j); }
  return { P: p, N: n, K: k, I };
}
