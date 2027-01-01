// Anúnciate: las empresas envían un vídeo, el dueño lo revisa en su panel y, si lo acepta, sale en las pantallas del Kursaal.
import { cambia, estado, firmaDe, hayDueno, intento, objetoAnuncios, vale } from './control.js';
import { lee } from './bicis.js';
import { MAXBANNER, MAXIMO, TROZO, fechaDe, mueven, vivos } from './anuncios-guarda.js';
const di = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'Cache-Control': 'no-store', 'Content-Type': 'application/json; charset=utf-8', 'X-Content-Type-Options': 'nosniff' } }), mal = (t, s = 400) => di({ error: t }, s);
const azar = n => [...crypto.getRandomValues(new Uint8Array(n))].map(x => x.toString(16).padStart(2, '0')).join(''), ID = /^[0-9a-f]{16}$/;
// avisa por correo de que hay una solicitud nueva, sin datos de contacto: esos solo se ven en el panel. Necesita el secreto RESEND_KEY en Cloudflare
const BUZON = 'contacto.bidebat@gmail.com';
async function avisa(env, id, { empresa, desde, hasta, formato }) {
  if (!env.RESEND_KEY) return; try {
    const r = await fetch('https://api.resend.com/emails', { method: 'POST', signal: AbortSignal.timeout(15000), headers: { Authorization: 'Bearer ' + env.RESEND_KEY, 'Content-Type': 'application/json', 'Idempotency-Key': 'anuncio-' + id }, body: JSON.stringify({ from: 'BideBat <onboarding@resend.dev>', to: [BUZON], subject: `Nuevo anuncio por revisar: ${empresa.replace(/\s+/g, ' ')}`, text: `${empresa} ha enviado un ${formato === 'banner' ? 'banner' : 'vídeo'} para el Kursaal${desde ? `, del ${desde.split('-').reverse().join('/')} al ${hasta.split('-').reverse().join('/')}` : ''}.\n\nPara verlo y decidir, abre https://bidebat.pages.dev y entra en Mi cuenta, Panel de control, Anuncios de empresas.` }) });
    if (!r.ok) console.error('correo', r.status, (await r.text()).slice(0, 200)); } catch (x) { console.error('correo', x.message); }
}
// deja en el estado general lo que se emite y cuántas solicitudes esperan, para no preguntar dos veces
const apunta = (env, r, que) => cambia(env, { anuncios: r.emite, pendientes: r.pendientes }, que);

export async function anuncios(pide, env, ctx, u) {
  if (!hayDueno(env)) return mal('No disponible.', 404); const ruta = u.pathname.slice(3), op = (...a) => objetoAnuncios(env).anuncio(...a), e = await estado(env);
  if (ruta.startsWith('video/')) return video(pide, env, ctx, ruta.slice(6), e, op);
  if (pide.method !== 'POST' || pide.headers.get('Origin') !== u.origin) return mal('No permitido', 403); if (e.m) return mal('BideBat está en mantenimiento. Vuelve en un rato.', 503);
  if (ruta === 'parte') {
    const id = u.searchParams.get('id') || '', n = +u.searchParams.get('n'); if (!ID.test(id) || !Number.isInteger(n) || +(pide.headers.get('Content-Length') || TROZO + 1) > TROZO) return mal('No permitido', 400);
    const b = new Uint8Array(await pide.arrayBuffer()); return b.byteLength <= TROZO && await op('parte', id, await firmaDe(env, 'ad:' + (pide.headers.get('X-Clave') || '')), n, b) ? di({ bien: true }) : mal('No se ha podido guardar el vídeo. Vuelve a enviarlo.', 409);
  }
  if (!(pide.headers.get('Content-Type') || '').startsWith('application/json') || +(pide.headers.get('Content-Length') || 9e9) > 6000) return mal('No permitido', 403); let d; try { d = await pide.json(); } catch { } if (!d || typeof d !== 'object') return mal('Petición mal formada.');
  const s = (k, n) => typeof d[k] === 'string' ? d[k].replace(/[\u0000-\u0009\u000b-\u001f\u202a-\u202e\u2066-\u2069]/g, ' ').trim().slice(0, n) : '', ip = pide.headers.get('CF-Connecting-IP') || '';
  if (ruta === 'nuevo') {
    if (d.apellido) return mal('No permitido', 403); // casilla trampa: las personas no la ven
    const a = { empresa: s('empresa', 80), nombre: s('nombre', 80), correo: s('correo', 120), web: s('web', 200), texto: s('texto', 600), formato: d.formato === 'banner' ? 'banner' : 'video', mueve: d.formato === 'banner' && d.mueve === true }; if (!a.empresa || !a.nombre) return mal('Escribe el nombre de la empresa y el tuyo.'); if (!/^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/.test(a.correo)) return mal('Escribe un correo válido.');
    if (a.web && !/^https?:\/\//i.test(a.web)) a.web = 'https://' + a.web; if (a.web) try { a.web = new URL(a.web).href; } catch { return mal('La web no es válida.'); }
    a.desde = s('desde', 10); a.hasta = s('hasta', 10); const bien = x => /^20\d\d-\d\d-\d\d$/.test(x) && !isNaN(Date.parse(x)) && new Date(x).toISOString().startsWith(x), hoy = fechaDe(); if (!bien(a.desde) || !bien(a.hasta)) return mal('Elige desde qué día y hasta qué día.'); if (a.hasta < a.desde) return mal('El último día no puede ser anterior al primero.'); if (a.desde < hoy) return mal('El primer día ya ha pasado.'); if (a.hasta > fechaDe(Date.now() + 366 * 864e5)) return mal('Elige fechas dentro del próximo año.');
    if (d.derechos !== true) return mal('Tienes que aceptar las condiciones.'); if (a.formato === 'banner' && d.tam > MAXBANNER) return mal('La imagen pesa demasiado.', 413); if (!Number.isInteger(d.tam) || d.tam < 1000 || d.tam > MAXIMO) return mal('El vídeo pesa demasiado. El máximo son 30 MB.', 413);
    if (!await intento(env, 'ad:' + ip)) return mal('Demasiados intentos. Espera un minuto.', 429); const id = azar(8), clave = azar(16), r = await op('crea', { id, ...a, tam: d.tam, clave: await firmaDe(env, 'ad:' + clave), ip: (await firmaDe(env, 'ip:' + ip)).slice(0, 24) });
    return r === 'muchos' ? mal('Ya tienes 3 solicitudes en espera. Te contestaremos pronto.', 429) : r ? mal('Ahora mismo hay demasiadas solicitudes. Prueba mañana.', 503) : di({ id, clave, trozo: TROZO });
  }
  const id = s('id', 16), clave = await firmaDe(env, 'ad:' + s('clave', 64)); if (!ID.test(id)) return mal('No existe.', 404);
  if (ruta === 'listo') { const r = await op('listo', id, clave); if (r.error) return mal(r.error); await apunta(env, r); if (r.nueva) ctx.waitUntil(avisa(env, id, r.nueva)); return di({ estado: 'espera' }); }
  if (ruta === 'mira') { const r = await op('mira', id, clave); return r ? di(r) : mal('No existe.', 404); }
  if (ruta === 'retira') { const r = await op('retira', id, clave); if (!r) return mal('No existe.', 404); await apunta(env, r); return di({ bien: true }); }
  return mal('No existe', 404);
}
// lo que se está emitiendo lo ve cualquiera; lo demás, solo el dueño
async function video(pide, env, ctx, id, e, op) {
  const sitio = pide.headers.get('Sec-Fetch-Site'); if (pide.method !== 'GET' || !ID.test(id) || (sitio && sitio !== 'same-origin' && sitio !== 'none')) return mal('No permitido', 403);
  const publico = [...vivos(e.anuncios), ...vivos(e.anuncios, 'banner')].includes(id); if (!publico && !await vale(env, 'dueno', lee(pide, '__Host-bbo'), e)) return mal('No existe', 404);
  const clave = `https://bidebat.pages.dev/a/video/${id}`, rango = pide.headers.get('Range'); if (publico) { const ya = await caches.default.match(new Request(clave, rango ? { headers: { Range: rango } } : {})); if (ya) return ya; }
  const f = await op('ficha', id); if (!f) return mal('No existe', 404); const h = { 'Content-Type': f.tipo, 'Accept-Ranges': 'bytes', 'X-Content-Type-Options': 'nosniff', 'Content-Security-Policy': "default-src 'none'; sandbox", 'Cache-Control': publico ? 'public, max-age=86400' : 'private, no-store' };
  const cuerpo = (a, b) => { const { readable, writable } = new FixedLengthStream(b - a + 1), w = writable.getWriter(); ctx.waitUntil((async () => { try { for (let n = Math.floor(a / TROZO); n * TROZO <= b; n++) { const t = await op('trozo', id, n); if (!t) throw new Error('falta un trozo'); await w.write(t.subarray(Math.max(0, a - n * TROZO), Math.min(t.byteLength, b + 1 - n * TROZO))); } await w.close(); } catch (x) { await w.abort(x).catch(() => { }); } })()); return readable; };
  if (publico) ctx.waitUntil(caches.default.put(clave, new Response(cuerpo(0, f.tam - 1), { headers: { ...h, 'Content-Length': String(f.tam) } })).catch(x => console.error('copia', x.message)));
  const m = /^bytes=(\d*)-(\d*)$/.exec(rango || ''); if (!m || (!m[1] && !m[2])) return new Response(cuerpo(0, f.tam - 1), { headers: h });
  const a = m[1] ? +m[1] : Math.max(0, f.tam - +m[2]), b = m[1] && m[2] ? Math.min(+m[2], f.tam - 1) : f.tam - 1; if (a > b) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${f.tam}` } });
  return new Response(cuerpo(a, b), { status: 206, headers: { ...h, 'Content-Range': `bytes ${a}-${b}/${f.tam}` } });
}
// desde el panel del dueño, con su contraseña ya comprobada
export async function revisa(env, d) {
  const o = objetoAnuncios(env), QUE = { si: 'aceptado', no: 'rechazado', fin: 'retirado' }; if (QUE[d.que]) { if (!ID.test(d.id)) return { error: 'No existe.' }; const r = await o.anuncio('decide', d.id, d.que, typeof d.motivo === 'string' ? d.motivo.trim().slice(0, 300) : ''); if (r.error) return r; await apunta(env, r, `Anuncio de ${r.empresa} ${QUE[d.que]}`); }
  if (d.que === 'mueve') { if (!ID.test(d.id)) return { error: 'No existe.' }; const r = await o.anuncio('mueve', d.id); if (r.error) return r; await apunta(env, r); }
  if (d.que === 'casa') await cambia(env, { casaquieta: !(await estado(env)).casaquieta });
  return { lista: await o.anuncio('lista'), ...(e => ({ anuncios: vivos(e.anuncios), banners: vivos(e.anuncios, 'banner'), mueven: mueven(e.anuncios), casamueve: !e.casaquieta, hoy: fechaDe(), encendido: e.anuncio !== false }))(await estado(env)) };
}
