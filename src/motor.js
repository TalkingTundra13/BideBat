// Motor de rutas: a pie y en bici por la red de calles, y en transporte por rondas (una por cada vehículo que se coge) sobre los horarios oficiales.
class Monton { constructor() { this.k = []; this.v = []; } get n() { return this.k.length; }
  mete(k, v) { const K = this.k, V = this.v; let i = K.length; K.push(k); V.push(v); while (i) { const p = (i - 1) >> 1; if (K[p] <= k) break; K[i] = K[p]; V[i] = V[p]; i = p; } K[i] = k; V[i] = v; }
  saca() { const K = this.k, V = this.v, r = [K[0], V[0]], k = K.pop(), v = V.pop(), n = K.length; if (n) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= n) break; if (c + 1 < n && K[c + 1] < K[c]) c++; if (K[c] >= k) break; K[i] = K[c]; V[i] = V[c]; i = c; } K[i] = k; V[i] = v; } return r; } }

export class Red {
  constructor(d, alto) { this.alto = alto;
    const n = this.n = d.n.length / 2; this.X = new Float32Array(n); this.Z = new Float32Array(n); this.H = new Float32Array(n); for (let i = 0; i < n; i++) { this.X[i] = d.n[2 * i]; this.Z[i] = d.n[2 * i + 1]; this.H[i] = alto(this.X[i], this.Z[i]); }
    this.E = d.e; this.calles = d.c; const g = new Int32Array(n + 1); for (const e of d.e) { g[e[0] + 1]++; g[e[1] + 1]++; } for (let i = 0; i < n; i++) g[i + 1] += g[i]; this.g = g; const p = g.slice(); this.A = new Int32Array(d.e.length * 2); d.e.forEach((e, i) => { this.A[p[e[0]]++] = i; this.A[p[e[1]]++] = i; });
    this.C = new Map(); d.e.forEach((e, i) => { const q = this.puntos(i); for (let k = 1; k < q.length; k++) { const [a, b] = [q[k - 1], q[k]], m = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 80)); for (let j = 0; j <= m; j++) { const c = this.celda(a[0] + (b[0] - a[0]) * j / m, a[1] + (b[1] - a[1]) * j / m); let s = this.C.get(c); if (!s) this.C.set(c, s = new Set()); s.add(i); } } });
  }
  celda(x, z) { return Math.floor(x / 80) * 8192 + Math.floor(z / 80); }
  puntos(i) { const e = this.E[i], r = [[this.X[e[0]], this.Z[e[0]]]]; let [x, z] = r[0]; for (let k = 6; k < e.length; k += 2) r.push([x += e[k], z += e[k + 1]]); r.push([this.X[e[1]], this.Z[e[1]]]); return r; }
  // el punto de la red más cercano por donde se puede ir (bit 1 a pie, 2 en bici)
  ancla(x, z, bit) {
    let m = null; for (let R = 1; R < 7 && (!m || m.d > (R - 1) * 80); R++) for (let i = -R; i <= R; i++) for (let j = -R; j <= R; j++) { if (R > 1 && Math.abs(i) < R && Math.abs(j) < R) continue; for (const e of this.C.get(this.celda(x + i * 80, z + j * 80)) || []) { if (!(this.E[e][4] & bit)) continue; const q = this.puntos(e); let l = 0; for (let k = 1; k < q.length; k++) { const [a, b] = [q[k - 1], q[k]], u = b[0] - a[0], w = b[1] - a[1], s = u * u + w * w || 1, t = Math.max(0, Math.min(1, ((x - a[0]) * u + (z - a[1]) * w) / s)), px = a[0] + u * t, pz = a[1] + w * t, d = Math.hypot(px - x, pz - z), L = Math.sqrt(s); if (!m || d < m.d) m = { d, e, l: l + L * t, x: px, z: pz, k }; l += L; } if (m?.e === e) m.L = l || 1; } }
    return m && m.d < 420 ? m : null;
  }
  // segundos que cuesta un tramo de a hacia b. o: { v, bit, sube, baja, k: [peso por tipo] }
  paso(e, ida, o, frac = 1) { const E = this.E[e], h = (this.H[E[1]] - this.H[E[0]]) * (ida ? 1 : -1) * frac, L = E[2] * frac; return L / o.v * o.k[E[3]] + (h > 0 ? h * o.sube : 0); }
  vale(e, ida, o) { const f = this.E[e][4]; return !!(f & o.bit) && (o.bit !== 2 || ida || !!(f & 4)); }
  busca(o, desde, tope = 1e9, inv = false, meta = null) {
    const D = new Float64Array(this.n).fill(1e9), P = new Int32Array(this.n).fill(-1), q = new Monton(), e0 = this.E[desde.e], f = desde.l / desde.L; if (this.vale(desde.e, inv, o)) { const c = this.paso(desde.e, inv, o, f); if (c < D[e0[0]]) { D[e0[0]] = c; q.mete(c, e0[0]); } } if (this.vale(desde.e, !inv, o)) { const c = this.paso(desde.e, !inv, o, 1 - f); if (c < D[e0[1]]) { D[e0[1]] = c; q.mete(c, e0[1]); } }
    const m = meta && this.E[meta.e]; let falta = m ? 2 : -1;
    while (q.n) { const [c, u] = q.saca(); if (c > D[u] || c > tope) continue; if (m && (u === m[0] || u === m[1]) && --falta === 0) break; for (let k = this.g[u]; k < this.g[u + 1]; k++) { const i = this.A[k], e = this.E[i], sale = e[0] === u, v = sale ? e[1] : e[0], ida = inv ? !sale : sale; if (!this.vale(i, ida, o)) continue; const d = c + this.paso(i, ida, o); if (d < D[v]) { D[v] = d; P[v] = i; q.mete(d, v); } } }
    return { D, P, o, desde, inv };
  }
  hasta(b, a) { // coste hasta un punto anclado
    const { D, o, inv, desde } = b, E = this.E[a.e], f = a.l / a.L; let c = 1e9, por = -1; if (this.vale(a.e, !inv, o)) { const x = D[E[0]] + this.paso(a.e, !inv, o, f); if (x < c) { c = x; por = 0; } } if (this.vale(a.e, inv, o)) { const x = D[E[1]] + this.paso(a.e, inv, o, 1 - f); if (x < c) { c = x; por = 1; } }
    if (a.e === desde.e) { const ida = a.l >= desde.l; if (this.vale(a.e, ida !== inv, o)) { const x = this.paso(a.e, ida !== inv, o, Math.abs(a.l - desde.l) / a.L); if (x < c) { c = x; por = 2; } } } return { c, por };
  }
  // dibuja el camino: puntos con el nombre y el tipo de cada tramo
  camino(b, a) {
    const { por } = this.hasta(b, a), T = []; if (por < 0) return null; const corta = (e, l0, l1) => { const q = this.puntos(e), r = []; let l = 0; const da = Math.min(l0, l1), db = Math.max(l0, l1); for (let k = 1; k < q.length; k++) { const s = Math.hypot(q[k][0] - q[k - 1][0], q[k][1] - q[k - 1][1]) || 1e-6, at = d => { const t = (d - l) / s; return [q[k - 1][0] + (q[k][0] - q[k - 1][0]) * t, q[k - 1][1] + (q[k][1] - q[k - 1][1]) * t]; }; if (l + s >= da && l <= db) { if (!r.length) r.push(at(Math.max(da, l))); r.push(at(Math.min(db, l + s))); } l += s; } if (l0 > l1) r.reverse(); return { e, p: r }; }, largo = e => { const q = this.puntos(e); let l = 0; for (let k = 1; k < q.length; k++) l += Math.hypot(q[k][0] - q[k - 1][0], q[k][1] - q[k - 1][1]); return l; };
    if (por === 2) T.push(corta(a.e, b.desde.l, a.l)); else { let u = this.E[a.e][por]; T.push(corta(a.e, por ? largo(a.e) : 0, a.l)); for (let n = 0; b.P[u] >= 0 && n < 20000; n++) { const i = b.P[u], e = this.E[i], p = this.puntos(i); if (e[0] === u) p.reverse(); T.push({ e: i, p }); u = e[0] === u ? e[1] : e[0]; } T.push(corta(b.desde.e, b.desde.l, this.E[b.desde.e][0] === u ? 0 : largo(b.desde.e))); T.reverse(); }
    if (b.inv) { T.reverse(); for (const t of T) t.p.reverse(); }
    const p = [], pasos = []; let d = 0, sube = 0, seg = 0; for (const t of T) { if (t.p.length < 2) continue; const E = this.E[t.e]; let l = 0; for (let k = 0; k < t.p.length; k++) { const q = t.p[k], u = p.at(-1); if (u) { const s = Math.hypot(q[0] - u[0], q[1] - u[1]); if (s < .05) continue; l += s; } p.push(q); } const w = E[5], esc = E[3] === 1, z = pasos.at(-1); if (z && z.w === w && z.esc === esc && (w || l < 60 || z.k === E[3])) z.d += l; else pasos.push({ w, nom: this.calles[w], esc, k: E[3], d: l, i: Math.max(0, p.length - t.p.length), en: d }); d += l; }
    for (let i = 1, h = this.cota(p[0]); i < p.length; i++) { if (i % 6 && i < p.length - 1) continue; const g = this.cota(p[i]); if (g > h) sube += g - h; h = g; } for (const s of pasos) seg += s.d;
    return { p, pasos, d, sube: Math.round(sube) };
  }
  cota(q) { return this.alto ? this.alto(q[0], q[1]) : 0; }
}

// --- transporte
const RONDAS = 4;
export class Transporte {
  constructor(L) { // L: { bus: N, tren: N, lur: N }
    this.S = []; this.P = []; this.L = L; this.dias = new Map(); for (const m in L) { const N = L[m], b = this.S.length; for (const s of N.stops) this.S.push({ m, s, x: s.x, z: s.z, en: [] }); for (const p of N.pats) { if (p.stops.length < 2) continue; const i = this.P.length, st = p.stops.map(x => x + b); this.P.push({ m, N, p, st }); st.forEach((x, k) => this.S[x].en.push([i, k])); } }
    this.C = new Map(); this.S.forEach((s, i) => { if (!s.en.length) return; const c = this.celda(s.x, s.z); (this.C.get(c) || this.C.set(c, []).get(c)).push(i); }); this.V = new Map();
  }
  celda(x, z) { return Math.floor(x / 400) * 8192 + Math.floor(z / 400); }
  cerca(x, z, r) { const o = [], n = Math.ceil(r / 400); for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) for (const s of this.C.get(this.celda(x + i * 400, z + j * 400)) || []) { const d = Math.hypot(this.S[s].x - x, this.S[s].z - z); if (d <= r) o.push([s, d]); } return o; }
  vecinas(s, r) { const k = s * 1000 + r; let v = this.V.get(k); if (!v) this.V.set(k, v = this.cerca(this.S[s].x, this.S[s].z, r).filter(x => x[0] !== s).map(([i, d]) => [i, Math.max(20, d * 1.3)])); return v; }
  // las salidas de cada recorrido para los días que toca, con el retraso en directo si lo hay
  viajes(t, tarde) {
    const clave = Math.floor((t + 3600) / 86400) + '|' + (tarde?.v || 0); if (this.dias.has(clave)) return this.dias.get(clave); if (this.dias.size > 6) this.dias.clear(); const A = {}; for (const m in this.L) { const v = new Map(); for (const e of [t, t + 86400]) for (const [s, b] of this.L[m].active(e)) v.set(s + '|' + b, [s, b]); A[m] = [...v.values()]; }
    const R = this.P.map(({ m, p }) => { const l = []; for (const g of p.groups) for (const [s, b] of A[m]) if (g.s === s) for (const tr of g.trips) { const r = tarde?.get(m + tr.id); l.push({ t0: b + tr.start + (r && r.b === b ? r.s : 0), tr, r: r && r.b === b ? r.s : null }); } l.sort((x, y) => x.t0 - y.t0); if (!l.length) return null; const n = p.stops.length, mi = new Float64Array(n).fill(1e9), ma = new Float64Array(n).fill(-1e9); for (const x of l) for (let k = 0; k < n; k++) { const v = x.tr.times[k]; if (v < mi[k]) mi[k] = v; if (v > ma[k]) ma[k] = v; } return { l, mi, ma }; }); this.dias.set(clave, R); return R;
  }
  coge(r, k, t) { const l = r.l; let a = 0, b = l.length; while (a < b) { const m = (a + b) >> 1; l[m].t0 + r.ma[k] < t ? a = m + 1 : b = m; } let m = null, mt = 1e18; for (; a < l.length && l[a].t0 + r.mi[k] < mt; a++) { const d = l[a].t0 + l[a].tr.times[k]; if (d >= t && d < mt) { m = l[a]; mt = d; } } return m; }
  // entra y sale: listas [parada, segundos andando]. Devuelve la mejor llegada con cada número de vehículos
  corre(t0, entra, sale, { tarde, modos, vp, trasbordo = 400, margen = 60 }) {
    const n = this.S.length, best = new Float64Array(n).fill(1e18), R = this.viajes(t0, tarde), rondas = [], meta = new Map(sale); let marca = new Set(), prev = new Float64Array(n).fill(1e18), tope = 1e18; const pa = [new Map()]; for (const [s, w] of entra) { const a = t0 + w; if (a < prev[s]) { prev[s] = best[s] = a; marca.add(s); pa[0].set(s, { w }); } }
    for (let r = 1; r <= RONDAS && marca.size; r++) {
      const cur = new Float64Array(n).fill(1e18), Q = new Map(), pp = new Map(); pa.push(pp); for (const s of marca) for (const [p, k] of this.S[s].en) if (modos[this.P[p].m] && R[p] && k < this.P[p].st.length - 1 && (!Q.has(p) || Q.get(p) > k)) Q.set(p, k); const nuevas = new Set();
      for (const [p, k0] of Q) { const { st } = this.P[p]; let v = null, sube = 0; for (let k = k0; k < st.length; k++) { const s = st[k]; if (v) { const a = v.t0 + v.tr.arr[k]; if (a < best[s] && a < tope) { best[s] = cur[s] = a; pp.set(s, { p, v, a: sube, b: k }); nuevas.add(s); if (meta.has(s) && a + meta.get(s) < tope) tope = a + meta.get(s); } } if (k < st.length - 1 && prev[s] < 1e17) { const listo = prev[s] + (r > 1 ? margen : 0); if (!v || listo <= v.t0 + v.tr.times[k]) { const w = this.coge(R[p], k, listo); if (w && (!v || w.t0 + w.tr.times[k] < v.t0 + v.tr.times[k])) { v = w; sube = k; } } } } }
      marca = new Set(nuevas); for (const s of nuevas) if (pp.get(s).p !== undefined) for (const [o, d] of this.vecinas(s, trasbordo)) { const a = cur[s] + d / vp; if (a < best[o] && a < tope) { best[o] = cur[o] = a; pp.set(o, { de: s, d }); marca.add(o); } }
      let f = null; for (const [s, w] of sale) if (cur[s] + w < (f?.t ?? 1e18)) { const x = pp.get(s); if (x?.p !== undefined || x?.de !== undefined) f = { t: cur[s] + w, s, w }; } if (f && (!rondas.length || f.t < rondas.at(-1).llega - 30)) { const v = this.rehaz(pa, r, f, t0); if (v) rondas.push(v); } prev = cur;
    }
    return rondas;
  }
  rehaz(pa, r, f, t0) {
    const T = []; let s = f.s, k = r; for (let n = 0; n < 20; n++) { const x = pa[k].get(s); if (!x) return null; if (x.de !== undefined) { T.unshift({ t: 'pie', de: x.de, a: s, d: x.d }); s = x.de; continue; } if (x.p === undefined) { const uno = T.find(q => q.t !== 'pie'); return uno ? { T, entra: x.w, primera: T.length && this.S[s], s0: s, sale: f.w, s1: f.s, sal: uno.sal - x.w, llega: f.t } : null; } const { m, N, p, st } = this.P[x.p], v = x.v; T.unshift({ t: m, N, p, v, a: x.a, b: x.b, de: st[x.a], hasta: st[x.b], sal: v.t0 + v.tr.times[x.a], lle: v.t0 + v.tr.arr[x.b], r: v.r }); s = st[x.a]; k--; if (k === 0) { const y = pa[0].get(s); if (!y) return null; return { T, entra: y.w, s0: s, sale: f.w, s1: f.s, sal: T.find(q => q.t !== 'pie').sal - y.w, llega: f.t }; } } return null;
  }
}
