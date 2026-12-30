// Un viaje de Dbus o Euskotren y el lector mínimo de GTFS-RT que dice cuánto retraso lleva.
const txt = new TextDecoder();
function campos(b) {
  const l = {}, n = b.length; let p = 0;
  const entero = () => { let v = 0, k = 1; for (;;) { if (p >= n) throw new Error('formato'); const x = b[p++]; v += (x & 127) * k; k *= 128; if (x < 128) return v; } };
  while (p < n) { const k = entero(), c = Math.floor(k / 8), t = k & 7; let v; if (t === 0) v = entero(); else if (t === 1) { p += 8; continue; } else if (t === 5) { p += 4; continue; } else if (t === 2) { const m = entero(); if (m > n - p) throw new Error('formato'); v = b.subarray(p, p + m); p += m; } else throw new Error('formato'); (l[c] ??= []).push(v); }
  return l;
}
const dentro = (m, c) => m[c] ? campos(m[c][0]) : {}, signo = v => v > 2 ** 52 ? v - 2 ** 64 : v || 0, texto = (m, c) => m[c] ? txt.decode(m[c][0]) : '';
export class Viaje {
  constructor(d) { Object.assign(this, { id: d.viaje, linea: d.linea, hacia: d.hacia, paradas: d.paradas, previstas: d.horas, ids: d.ids || {}, retraso: d.retraso || 0, visto: d.visto || 0, tren: d.clave.startsWith('tren:') }); this.horas = d.ahora?.length === d.horas.length ? [...d.ahora] : d.horas.map(h => h + this.retraso); }
  get url() { return 'https://opendata.euskadi.eus/transport/moveuskadi/' + (this.tren ? 'euskotren/gtfsrt_euskotren_trip_updates.pb' : 'dbus/gtfsrt_dbus_trip_updates.pb'); }
  vivo(t = Date.now() / 1000) { return t - this.visto < 300; }
  /** La primera parada por la que aún no ha pasado, o -1 si ya ha terminado. */
  siguiente(t = Date.now() / 1000) { return this.horas.findIndex(h => h > t - 20); }
  lee(b) {
    const f = campos(b), at = dentro(f, 1)[3]?.[0] || 0;
    for (const e of f[2] || []) {
      const u = dentro(campos(e), 3); if (texto(dentro(u, 1), 1) !== this.id) continue; const l = (u[2] || []).map(campos); if (!l.length) return;
      if (!this.tren) { const h = l[0][3] ? dentro(l[0], 3) : dentro(l[0], 2); this.retraso = signo(h[1]?.[0]); this.horas = this.previstas.map(x => x + this.retraso); }
      else {
        let ya = false; for (const x of l) { const h = dentro(x, 2)[2]?.[0] || dentro(x, 3)[2]?.[0], k = this.ids[texto(x, 4)]; if (!h || k === undefined) continue; const mas = h - this.previstas[k]; if (!ya) { ya = true; this.retraso = mas; for (let i = 0; i < k; i++) this.horas[i] = this.previstas[i] + mas; } for (let i = k; i < this.horas.length; i++) this.horas[i] = this.previstas[i] + mas; }
        if (!ya) return;
      }
      this.visto = at || Date.now() / 1000; return;
    }
  }
}
/** Retraso de cada viaje según el aviso en directo: [id, { s: segundos, b: medianoche de su día }] */
export function retrasos(b, N, tren) {
  const o = [], f = campos(b), dias = new Map(N.active(Date.now() / 1000)); const base = [...N.active(Date.now() / 1000)][0]?.[1]; if (!base) return o; void dias;
  for (const e of f[2] || []) { const u = dentro(campos(e), 3), v = dentro(u, 1), id = texto(v, 1), t = N.byId.get(id), l = (u[2] || []).map(campos); if (!t || !l.length) continue; if (!tren) { const h = l[0][3] ? dentro(l[0], 3) : dentro(l[0], 2); if (h[1]) o.push([id, { s: signo(h[1][0]), b: base }]); continue; }
    for (const x of l) { const h = dentro(x, 2)[2]?.[0] || dentro(x, 3)[2]?.[0], k = t.pat.stops.indexOf(N.par[texto(x, 4)]); if (!h || k < 0) continue; const s = h - base - t.start - t.arr[k]; if (Math.abs(s) < 7200) o.push([id, { s, b: base }]); break; } } return o;
}
