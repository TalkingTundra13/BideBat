// Reserva para cuando el Worker se publica sin sus archivos (npm run deploy:ligero): los toma del repositorio público,
// siempre de una versión exacta (REPO_VERSION), así que nunca se mezclan archivos de dos versiones.
const TIPOS = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8', png: 'image/png', json: 'application/json', webmanifest: 'application/manifest+json' };
const FIJOS = new Set(['index.html', 'mugi.html', 'app.js', 'extras.js', 'ciudad.js', 'plan.js', 'tiempo.js', 'rutas.json', 'tiendas.json', 'web.js', 'web.css', 'lector.js', 'trenes.js', 'sw.js', 'manifest.webmanifest', 'icono-180.png', 'icono-192.png', 'icono-512.png', 'icono-recortable.png']);
export async function estaticos(pide, env) {
  if (pide.method !== 'GET' && pide.method !== 'HEAD') return new Response('Solo GET', { status: 405 });
  const f = new URL(pide.url).pathname.slice(1) || 'index.html', v = env.REPO_VERSION; if (!FIJOS.has(f)) return new Response('No existe', { status: 404 }); if (!/^[0-9a-f]{40}$/.test(v || '')) return new Response('Falta REPO_VERSION', { status: 500 });
  const etag = `"${v.slice(0, 16)}"`, h = { 'Content-Type': TIPOS[f.split('.').pop()], ETag: etag, 'Cache-Control': 'public, max-age=0, must-revalidate', 'X-Content-Type-Options': 'nosniff' }; if (pide.headers.get('If-None-Match')?.includes(etag)) return new Response(null, { status: 304, headers: h });
  for (const u of [`https://cdn.jsdelivr.net/gh/TalkingTundra13/BideBat@${v}/public/${f}`, `https://raw.githubusercontent.com/TalkingTundra13/BideBat/${v}/public/${f}`]) try { const r = await fetch(u, { cf: { cacheEverything: true, cacheTtlByStatus: { '200-299': 2592000, '300-599': 0 } }, signal: AbortSignal.timeout(20000) }); if (r.ok) return new Response(pide.method === 'HEAD' ? null : r.body, { headers: h }); } catch { }
  return new Response('Ahora no se puede abrir BideBat. Prueba en un minuto.', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Retry-After': '60' } });
}
