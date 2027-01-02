// La flota de Dbus según Fotobus (https://fotobus.msk.ru/depot/23799), que mantienen aficionados: número, matrícula, modelo exacto, chasis y fechas.
// Se lee una vez al día; si no responde, vale la última copia y, si no la hay, la web usa /flota.json, que va con ella.
const PAGINA = 'https://fotobus.msk.ru/depot/23799', CLAVE = 'https://bidebat.pages.dev/r/_flota/', DIA = 86400;
const limpio = s => s.replace(/<[^>]+>/g, '').replace(/&#0?39;|&apos;|&rsquo;/g, '’').replace(/&quot;/g, '"').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&[a-z#0-9]+;/g, '').replace(/\s+/g, ' ').trim();
/** de la página a filas: [número, matrícula, modelo, chasis, fabricado, en servicio, en activo, foto] */
export function lee(html) {
  const o = []; for (const [, clase, fila] of html.matchAll(/<tr class="s(\d+)">([\s\S]*?)<\/tr>/g)) {
    if (!fila.includes('/vehicle/')) continue; const d = [...fila.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map(x => x[1]), t = d.map(limpio), fecha = x => /^(\d\d\.)?\d{4}$/.test(x) ? x : ''; if (!/^\d{1,3}$/.test(t[0]) || !t[2]) continue;
    o.push([t[0], /^[A-Z0-9 -]{4,11}$/.test(t[1]) ? t[1] : '', t[2].replace('(прочие модели)', '').slice(0, 70), (t[3] || '').slice(0, 70), fecha(t[5]), fecha(t[6]), clase === '1' || clase === '11' ? 1 : 0, /https:\/\/flic\.kr\/p\/[A-Za-z0-9]+/.exec(d.at(-1))?.[0] || '']);
  } return o;
}
const da = (b, s, edad) => new Response(b, { status: s, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': edad ? `public, max-age=${edad}` : 'no-store', 'X-Content-Type-Options': 'nosniff' } });
export async function flota(ctx) {
  const c = caches.default, ya = await c.match(CLAVE + 'hoy'); if (ya) return da(await ya.text(), 200, 3600);
  try {
    const r = await fetch(PAGINA, { headers: { Accept: 'text/html', 'User-Agent': 'BideBat/1.0' }, signal: AbortSignal.timeout(12000) }); if (!r.ok) throw new Error('estado ' + r.status); const b = lee(await r.text()); if (b.filter(x => x[6]).length < 60) throw new Error('la página ha cambiado: ' + b.length);
    const j = JSON.stringify({ t: Date.now(), b }); ctx.waitUntil(Promise.all([c.put(CLAVE + 'hoy', da(j, 200, DIA)), c.put(CLAVE + 'ultima', da(j, 200, DIA * 60))])); return da(j, 200, 3600);
  } catch (x) { console.error('flota', x.message); const v = await c.match(CLAVE + 'ultima'); if (!v) return da('{"error":"Sin datos"}', 502); const j = await v.text(); ctx.waitUntil(c.put(CLAVE + 'hoy', da(j, 200, 3600))); return da(j, 200, 600); } // se reintenta en una hora
}
