// Partido de la Real: el que se está jugando, el próximo y el último. Viene de la web pública de resultados de ESPN; se guarda unos segundos para no cargarla.
const E = 'https://site.api.espn.com/apis/site/v2/sports/soccer/', REAL = '89';
const trae = async (u, s) => { const r = await fetch(E + u, { headers: { Accept: 'application/json' }, cf: { cacheEverything: true, cacheTtlByStatus: { '200-299': s, '300-599': 0 } }, signal: AbortSignal.timeout(9000) }); if (!r.ok) throw new Error('fútbol ' + r.status); return r.json(); };
const num = x => { const v = x && typeof x === 'object' ? x.value ?? x.displayValue : x; return v === undefined || v === null || v === '' ? null : Number(v); };
/** lo justo para el marcador */
export function resume(ev, liga) {
  const c = ev?.competitions?.[0]; if (!c) return null; const q = l => c.competitors?.find(x => x.homeAway === l), L = q('home'), V = q('away'); if (!L || !V) return null; const s = ev.status || c.status || {}, n = x => String(x.team?.shortDisplayName || x.team?.displayName || '').slice(0, 30);
  return { id: String(ev.id), fecha: ev.date, liga: String(liga || ev.league?.slug || '').slice(0, 30), local: n(L), visita: n(V), gl: num(L.score), gv: num(V.score), real: String(L.team?.id ?? L.id) === REAL ? 'l' : 'v', estado: s.type?.state || 'pre', minuto: String(s.displayClock || '').slice(0, 8), descanso: s.type?.name === 'STATUS_HALFTIME', casa: String(L.team?.id ?? L.id) === REAL };
}
export async function partido(ahora = Date.now()) {
  const [eq, ca] = await Promise.all([trae('all/teams/' + REAL, 60), trae(`all/teams/${REAL}/schedule`, 600).catch(() => null)]), nx = eq?.team?.nextEvent?.[0], slug = nx?.league?.slug; let p = resume(nx, slug);
  const t = p ? Date.parse(p.fecha) : 0; if (p && /^[a-z0-9._]+$/i.test(slug || '') && ahora > t - 9e5 && ahora < t + 144e5) { try { const d = new Date(t).toISOString().slice(0, 10).replaceAll('-', ''), m = await trae(`${slug}/scoreboard?dates=${d}`, 12), x = m.events?.find(y => String(y.id) === p.id); if (x) p = resume(x, slug); } catch (e) { console.warn(e.message); } }
  const u = (ca?.events || []).filter(x => x.competitions?.[0]?.status?.type?.state === 'post').sort((a, b) => Date.parse(b.date) - Date.parse(a.date))[0]; return { partido: p, ultimo: resume(u), t: ahora };
}
export async function futbol(u, ctx) {
  const k = new Request(u.origin + '/f/real'), C = caches.default, ya = await C.match(k); if (ya) return ya; let d; try { d = await partido(); } catch (e) { console.warn(e.message); return new Response('{"error":"Sin resultados ahora"}', { status: 503, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } }); }
  const r = new Response(JSON.stringify(d), { headers: { 'Content-Type': 'application/json', 'Cache-Control': `public, max-age=${d.partido?.estado === 'in' ? 12 : 60}`, 'X-Content-Type-Options': 'nosniff' } }); ctx.waitUntil(C.put(k, r.clone())); return r;
}
