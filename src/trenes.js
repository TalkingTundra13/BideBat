// Corre aparte (Web Worker): convierte el GTFS completo de Euskotren, con tranvías y funicular, en lo que usa horarios.js.
import { unzipSync, strFromU8 } from 'fflate';
function* filas(t) { // CSV con comillas; devuelve objetos
  let cab = null, f = [], c = '', q = false; const n = t.length; for (let i = t.charCodeAt(0) === 0xfeff ? 1 : 0; i <= n; i++) {
    const x = i < n ? t[i] : '\n'; if (q) { if (x === '"') { if (t[i + 1] === '"') { c += '"'; i++; } else q = false; } else c += x; continue; }
    if (x === '"') q = true; else if (x === ',') { f.push(c); c = ''; } else if (x === '\n') { f.push(c.replace(/\r$/, '')); c = ''; if (f.length > 1 || f[0]) { if (!cab) cab = f.map(s => s.trim()); else yield Object.fromEntries(cab.map((k, j) => [k, f[j] ?? ''])); } f = []; } else c += x;
  }
}
const limpia = s => s.replace('-Donostia', '').replace('Donostia-', '').replace(/donostia(\s*\/\s*san sebasti[aá]n)?/gi, 'San Sebastián').trim(), mas = (k, d) => { const t = new Date(`${k.slice(0, 4)}-${k.slice(4, 6)}-${k.slice(6)}T12:00:00Z`); t.setUTCDate(t.getUTCDate() + d); return t.toISOString().slice(0, 10).replaceAll('-', ''); };
export function convierte(zip) {
  const z = unzipSync(zip, { filter: f => /^(stops|routes|trips|stop_times|calendar|calendar_dates)\.txt$/.test(f.name) }), lee = n => z[n + '.txt'] ? filas(strFromU8(z[n + '.txt'])) : [];
  const E = [...lee('stops')], por = new Map(E.map(e => [e.stop_id, e])), idx = new Map(), stops = [], parada = id => { const e = por.get(id); if (!e) return -1; const m = por.get(e.parent_station) || e; let i = idx.get(m.stop_id); if (i === undefined) { idx.set(m.stop_id, i = stops.length); stops.push([m.stop_id.split(':')[3] || m.stop_id, limpia(m.stop_name)]); } return i; };
  const routes = [], ri = new Map(), TIPO = { 0: 'Tranvía', 7: 'Funicular' }; for (const r of lee('routes')) { ri.set(r.route_id, routes.length); const t = TIPO[r.route_type], n = limpia(r.route_long_name); routes.push([r.route_id, r.route_short_name, t && !n.startsWith(t) ? `${t} ${n}` : n, r.route_color ? '#' + r.route_color : '', r.route_text_color ? '#' + r.route_text_color : '']); }
  const T = new Map(); for (const t of lee('trips')) if (ri.has(t.route_id)) T.set(t.trip_id, { r: ri.get(t.route_id), s: t.service_id, h: limpia(t.trip_headsign || ''), l: [] });
  const seg = h => { const [a, b, c] = h.split(':'); return a * 3600 + b * 60 + +(c || 0); }; for (const x of lee('stop_times')) { const t = T.get(x.trip_id), h = x.departure_time || x.arrival_time; if (t && h) t.l.push([+x.stop_sequence, x.stop_id, seg(h)]); }
  const dias = {}, SEM = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'], si = new Map(), serv = s => { let i = si.get(s); if (i === undefined) si.set(s, i = si.size); return i; }, D = new Map(), dia = k => D.get(k) || (D.set(k, new Set()), D.get(k));
  for (const c of lee('calendar')) for (let k = c.start_date; k <= c.end_date; k = mas(k, 1)) if (c[SEM[new Date(`${k.slice(0, 4)}-${k.slice(4, 6)}-${k.slice(6)}T12:00:00Z`).getUTCDay()]] === '1') dia(k).add(c.service_id);
  for (const c of lee('calendar_dates')) c.exception_type === '1' ? dia(c.date).add(c.service_id) : dia(c.date).delete(c.service_id); for (const k of [...D.keys()].sort()) dias[k] = [...D.get(k)].map(serv);
  const P = new Map(); for (const t of T.values()) { if (t.l.length < 2) continue; t.l.sort((a, b) => a[0] - b[0]); const q = t.l.map(x => parada(x[1])); if (q.includes(-1)) continue; const h = t.h || stops[q.at(-1)][1], k = `${t.r}|${h}|${q}`; let p = P.get(k); if (!p) P.set(k, p = [t.r, h, q, {}]); const a = t.l[0][2]; (p[3][serv(t.s)] ??= []).push([a, t.l.map(x => x[2] - a)]); }
  return { stops, routes, dias, pats: [...P.values()] };
}
if (typeof WorkerGlobalScope !== 'undefined') self.onmessage = e => { try { postMessage({ d: convierte(new Uint8Array(e.data)) }); } catch (x) { postMessage({ error: String(x.message || x) }); } };
