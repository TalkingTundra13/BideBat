import { bicis } from './bicis.js';
import { estaticos } from './estaticos.js';

// Sirve la web y hace de intermediario con las fuentes que no aceptan llamadas de un navegador.
// Solo deja pasar GET a las direcciones de esta lista, y guarda cada respuesta unos segundos para no cargarlas.
const REGLAS = [
  [/^opendata\.euskadi\.eus\/transport\/moveuskadi\/(dbus|euskotren|lurraldebus\/[a-z_]+)\/gtfsrt_[a-z_]+\.pb$/, 10],
  [/^opendata\.euskadi\.eus\/transport\/moveuskadi\/(dbus|euskotren|lurraldebus\/[a-z_]+)\/gtfs_[a-z_]+\.zip$/, 3600],
  [/^opendata\.adsb\.fi\/api\/v2\/hex\/[0-9a-f]{6}$/i, 5],
  [/^opendata\.adsb\.fi\/api\/v3\/lat\/-?[\d.]+\/lon\/-?[\d.]+\/dist\/\d{1,3}$/, 5],
  [/^api\.adsb\.lol\/v2\/point\/-?[\d.]+\/-?[\d.]+\/\d{1,3}$/, 5],
  [/^opensky-network\.org\/api\/states\/all$/, 120],
];
export default {
  async fetch(pide, env, ctx) {
    const u = new URL(pide.url); if (u.pathname.startsWith('/b/')) return bicis(pide, env, u.pathname.slice(3)); if (!u.pathname.startsWith('/r/')) return env.ASSETS ? env.ASSETS.fetch(pide) : estaticos(pide, env);
    const destino = u.pathname.slice(3), regla = REGLAS.find(r => r[0].test(destino));
    if (pide.method !== 'GET') return new Response('Solo GET', { status: 405 }); if (!regla) return new Response('No permitido', { status: 403 });
    if (pide.headers.get('Sec-Fetch-Site') && pide.headers.get('Sec-Fetch-Site') !== 'same-origin') return new Response('No permitido', { status: 403 });
    const clave = new Request(`${u.origin}/r/${destino}`), cache = caches.default, ya = await cache.match(clave); if (ya) return ya;
    let r; try { r = await fetch('https://' + destino, { headers: { Accept: '*/*' }, cf: { cacheEverything: true, cacheTtlByStatus: { '200-299': regla[1], '300-599': 0 } }, signal: AbortSignal.timeout(30000) }); } catch { return new Response('La fuente no responde', { status: 504 }); }
    const h = new Headers({ 'Cache-Control': r.ok ? `public, max-age=${regla[1]}` : 'no-store', 'X-Content-Type-Options': 'nosniff' }); for (const k of ['Content-Type', 'Last-Modified', 'Retry-After']) if (r.headers.has(k)) h.set(k, r.headers.get(k));
    const s = new Response(r.body, { status: r.status, headers: h }); if (r.ok) ctx.waitUntil(cache.put(clave, s.clone())); return s;
  },
};
