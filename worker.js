import { bicis, lee as galletaDe } from './bicis.js';
import { Control, estado, pagina, paginaActiva, vale } from './control.js';
import { gasta, puerta } from './dev.js';
import { anuncios } from './anuncios.js';
import { estaticos } from './estaticos.js';
import { futbol } from './futbol.js';
import { partido } from './partido.js';
import { flota } from './flota.js';
import { ficha } from './ficha.js';

// Sirve la web y hace de intermediario con las fuentes que no aceptan llamadas de un navegador.
// Solo deja pasar GET a las direcciones de esta lista, y guarda cada respuesta unos segundos para no cargarlas.
const REGLAS = [
  [/^opendata\.euskadi\.eus\/transport\/moveuskadi\/(dbus|euskotren|lurraldebus\/[a-z_]+)\/gtfsrt_[a-z_]+\.pb$/, 10],
  [/^opendata\.euskadi\.eus\/transport\/moveuskadi\/(dbus|euskotren|lurraldebus\/[a-z_]+)\/gtfs_[a-z_]+\.zip$/, 3600],
];
// La beta (rama «beta») no tiene secretos propios: la cuenta y las bicis pasan por la web principal, que es quien los guarda.
// Aquí se comprueba el origen, porque la principal ya solo ve el suyo.
const PRINCIPAL = 'https://bidebat.pages.dev', BETA = 'beta.bidebat.pages.dev', DEV = 'dev.bidebat.pages.dev', RAMA = typeof __RAMA__ === 'undefined' ? '' : __RAMA__;
async function porLaPrincipal(pide, u) {
  const sitio = pide.headers.get('Sec-Fetch-Site'); if ((sitio && sitio !== 'same-origin' && sitio !== 'none') || (pide.method !== 'GET' && (pide.method !== 'POST' || pide.headers.get('Origin') !== u.origin))) return new Response('{"error":"No permitido"}', { status: 403, headers: { 'Content-Type': 'application/json' } });
  if (+(pide.headers.get('Content-Length') || 0) > (u.pathname === '/a/parte' ? 1572864 : 6000)) return new Response('{"error":"Demasiado largo"}', { status: 413, headers: { 'Content-Type': 'application/json' } });
  const h = new Headers({ Accept: 'application/json' }); for (const k of ['Cookie', 'Content-Type', 'Range', 'X-Clave']) if (pide.headers.has(k)) h.set(k, pide.headers.get(k)); if (pide.method === 'POST') h.set('Origin', PRINCIPAL);
  try { const r = await fetch(PRINCIPAL + u.pathname + u.search, { method: pide.method, headers: h, redirect: 'manual', body: pide.method === 'POST' ? await pide.arrayBuffer() : undefined, signal: u.pathname.startsWith('/a/video/') ? undefined : AbortSignal.timeout(28000) }), s = new Headers({ 'Cache-Control': 'no-store', 'Content-Type': r.headers.get('Content-Type') || 'application/json', 'X-Content-Type-Options': 'nosniff' }); for (const k of ['Accept-Ranges', 'Content-Range', 'Content-Security-Policy', 'Cache-Control']) if (r.headers.has(k)) s.set(k, r.headers.get(k)); for (const c of r.headers.getSetCookie()) s.append('Set-Cookie', c); return new Response(r.body, { status: r.status, headers: s }); }
  catch { return new Response('{"error":"No hay respuesta. Mira tu cuenta antes de volver a intentarlo."}', { status: 504, headers: { 'Content-Type': 'application/json' } }); }
}
// en mantenimiento, la principal dice si quien pregunta es el dueño; la beta no puede comprobar el pase
async function cerradaEnBeta(pide, u) { if (u.pathname !== '/' && u.pathname !== '/index.html' && !/^\/anunciate\b/.test(u.pathname) && !u.pathname.startsWith('/r/')) return false; try { const r = await fetch(PRINCIPAL + '/b/estado', { headers: { Accept: 'application/json', Cookie: pide.headers.get('Cookie') || '' }, signal: AbortSignal.timeout(8000) }); return (await r.json()).mantenimiento !== false; } catch { return true; } }
export { Control };
export default {
  async fetch(pide, env, ctx) {
    const u = new URL(pide.url);
    const dev = RAMA === 'dev' || u.hostname === DEV; if (dev) { const no = await puerta(pide, env, u); if (no) return no; if (env.ASSETS && !/^\/([abfr]\/|activar)/.test(u.pathname)) { const e = await estado(env); if (!e.m) return gasta(pide, await env.ASSETS.fetch(pide)); } } // primero, el código
    const beta = dev || u.hostname === BETA; if (beta && /^\/[ab]\//.test(u.pathname)) return porLaPrincipal(pide, u);
    if (u.pathname.startsWith('/a/')) return anuncios(pide, env, ctx, u);
    if (u.pathname.startsWith('/b/')) return bicis(pide, env, u.pathname.slice(3)); if (u.pathname === '/activar') return paginaActiva(); const e = await estado(env), cerrada = beta ? e.m && await cerradaEnBeta(pide, u) : e.m && !await vale(env, 'dueno', galletaDe(pide, '__Host-bbo'), e);
    if (cerrada && (/^\/anunciate\b/.test(u.pathname) || u.pathname === '/' || u.pathname === '/index.html')) return pagina(e); if (cerrada && u.pathname.startsWith('/r/')) return new Response('En mantenimiento', { status: 503 });
    if (u.pathname === '/f/real') { const s = pide.headers.get('Sec-Fetch-Site'); return pide.method !== 'GET' || (s && s !== 'same-origin') ? new Response('No permitido', { status: 403 }) : futbol(u, ctx); }
    if (!u.pathname.startsWith('/r/')) return env.ASSETS ? env.ASSETS.fetch(pide) : estaticos(pide, env);
    if (u.pathname === '/r/real') { const s = pide.headers.get('Sec-Fetch-Site'); if (pide.method !== 'GET' || (s && s !== 'same-origin' && s !== 'none')) return new Response('No permitido', { status: 403 }); try { return new Response(JSON.stringify(await partido(ctx)), { headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' } }); } catch { return new Response('{"error":"Sin marcador"}', { status: 502, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } }); } }
    if (u.pathname === '/r/mapbox') { const s = pide.headers.get('Sec-Fetch-Site'); return !dev || pide.method !== 'GET' || (s && s !== 'same-origin') ? new Response('No permitido', { status: 403 }) : ficha(env); }
    if (u.pathname === '/r/flota') { const s = pide.headers.get('Sec-Fetch-Site'); return pide.method !== 'GET' || (s && s !== 'same-origin' && s !== 'none') ? new Response('No permitido', { status: 403 }) : flota(ctx); }
    const destino = u.pathname.slice(3), regla = REGLAS.find(r => r[0].test(destino));
    if (pide.method !== 'GET') return new Response('Solo GET', { status: 405 }); if (!regla) return new Response('No permitido', { status: 403 });
    if (pide.headers.get('Sec-Fetch-Site') && pide.headers.get('Sec-Fetch-Site') !== 'same-origin') return new Response('No permitido', { status: 403 });
    const clave = new Request(`${u.origin}/r/${destino}`), cache = caches.default, ya = await cache.match(clave); if (ya) return ya;
    let r; try { r = await fetch('https://' + destino, { headers: { Accept: '*/*', 'User-Agent': 'BideBat/1.0' }, cf: { cacheEverything: true, cacheTtlByStatus: { '200-299': regla[1], '300-599': 0 } }, signal: AbortSignal.timeout(30000) }); } catch { return new Response('La fuente no responde', { status: 504 }); }
    const h = new Headers({ 'Cache-Control': r.ok ? `public, max-age=${regla[1]}` : 'no-store', 'X-Content-Type-Options': 'nosniff' }); for (const k of ['Content-Type', 'Last-Modified', 'Retry-After']) if (r.headers.has(k)) h.set(k, r.headers.get(k));
    const s = new Response(r.body, { status: r.status, headers: h }); if (r.ok) ctx.waitUntil(cache.put(clave, s.clone())); return s;
  },
};
