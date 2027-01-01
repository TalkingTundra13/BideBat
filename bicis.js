// Cuenta y desbloqueo de bicis. Solo funciona si en Cloudflare existe el secreto BICIS_KEY.
// La sesión viaja en una cookie HttpOnly: ni la página ni el repositorio ven la clave del servicio o el token.
const AGENTE = 'bikes/5.50.0.2984 Mozilla/5.0 (Linux; Android 17; SM-S928B Build/CP2A.260605.016; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/159.0.8154.107 Mobile Safari/537.36';
import { revisa } from './anuncios.js';
import { mueven, vivos } from './anuncios-guarda.js';
import { activa, cambia, esCorreoDueno, intento, pruebaClave, estado, pase, vale } from './control.js';
const LIBERA = '/ube/mobile/v2/member/unlock-bike';
const MES = 2592000, SES = '__Host-bb', DISP = '__Host-bbd', DUENO = '__Host-bbo', LLAVE = '__Host-bbl', CERRADA = 'BideBat está en mantenimiento. Vuelve en un rato.', cab = { 'Cache-Control': 'no-store', 'Content-Type': 'application/json; charset=utf-8', 'X-Content-Type-Options': 'nosniff' };
const di = (o, status = 200, cookies = []) => { const h = new Headers(cab); for (const c of cookies) h.append('Set-Cookie', c); return new Response(JSON.stringify(o), { status, headers: h }); };
const mal = (t, status = 400, cookies) => di({ error: t }, status, cookies);
const galleta = (n, v, s) => `${n}=${encodeURIComponent(v)}; Path=/; Max-Age=${s}; HttpOnly; Secure; SameSite=Strict`;
export const lee = (p, n) => { const m = (p.headers.get('Cookie') || '').split(/;\s*/).find(c => c.startsWith(n + '=')); try { return m ? decodeURIComponent(m.slice(n.length + 1)) : ''; } catch { return ''; } };
const huella = async s => new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));
// la cookie lleva cuándo se inició la sesión, para poder cerrarlas todas; las antiguas cuentan como del principio
const sesion = v => { const m = /^1~(\d+)~(.+)$/.exec(v); return m ? [+m[1], m[2]] : [0, v]; };
export const activo = env => !!env.BICIS_KEY;

// Panel: hace falta el pase de dueño y haber escrito la contraseña en la última media hora
async function panel(pide, env, e, dueno, d, s) {
  if (!dueno) return mal('Solo para el dueño.', 403); if (!await vale(env, 'llave', lee(pide, LLAVE), e)) return di({ error: 'Vuelve a escribir tu contraseña.', llave: true }, 403);
  const ver = x => ({ mantenimiento: x.m, mensaje: x.mensaje, pausa: x.pausa, anuncio: x.anuncio !== false, anuncios: vivos(x.anuncios), banners: vivos(x.anuncios, 'banner'), mueven: mueven(x.anuncios), casamueve: !x.casaquieta, pendientes: x.pendientes, registro: x.registro }), cookies = []; let n = e;
  if (d.ads && typeof d.ads === 'object') { const r = await revisa(env, d.ads); return di(r, r.error ? 409 : 200); }
  if (typeof d.mantenimiento === 'boolean') { const t = s('mensaje', 300); n = await cambia(env, { m: d.mantenimiento, mensaje: t }, d.mantenimiento ? 'Mantenimiento activado' : 'Mantenimiento desactivado'); }
  if (typeof d.pausa === 'boolean') n = await cambia(env, { pausa: d.pausa }, d.pausa ? 'Desbloqueo en pausa' : 'Desbloqueo reanudado');
  if (typeof d.anuncio === 'boolean') n = await cambia(env, { anuncio: d.anuncio }, d.anuncio ? 'Anuncio del Kursaal encendido' : 'Anuncio del Kursaal apagado');
  if (d.cerrar === true) { const t = Date.now(), tk = sesion(lee(pide, SES))[1]; n = await cambia(env, { desde: t }, 'Todas las sesiones cerradas'); cookies.push(galleta(DUENO, await pase(env, 'dueno', MES, t + 1), MES), galleta(LLAVE, await pase(env, 'llave', 1800, t + 1), 1800)); if (tk) cookies.push(galleta(SES, `1~${t + 1}~${tk}`, MES)); }
  return di(ver(n), 200, cookies);
}

export async function bicis(pide, env, ruta) {
  const e = await estado(env), dueno = await vale(env, 'dueno', lee(pide, DUENO), e), [dada, pasada] = sesion(lee(pide, SES)), abierta = dada >= e.desde ? pasada : '';
  if (ruta === 'estado' && pide.method === 'GET') { // la app lo pide al abrirse: cada visita vuelve a contar los 30 días desde cero
    const t = activo(env) && abierta, q = lee(pide, DISP), c = t ? [galleta(SES, `1~${dada}~${t}`, MES), ...(q ? [galleta(DISP, q, 31536000)] : [])] : []; if (dueno) c.push(galleta(DUENO, await pase(env, 'dueno', MES, dueno), MES));
    return di({ activo: activo(env), dentro: !!t, dueno: !!dueno, mantenimiento: e.m && !dueno, cerrada: e.m, anuncio: e.anuncio !== false, anuncios: vivos(e.anuncios), banners: vivos(e.anuncios, 'banner'), mueven: mueven(e.anuncios), casamueve: !e.casaquieta, ...(dueno ? { pendientes: e.pendientes } : {}) }, 200, c);
  }
  if (!activo(env)) return mal('El desbloqueo no está activado en este servidor.', 404);
  if (pide.method !== 'POST' || pide.headers.get('Origin') !== new URL(pide.url).origin || !(pide.headers.get('Content-Type') || '').startsWith('application/json')) return mal('No permitido', 403);
  if (e.m && !dueno && ruta !== 'entra' && ruta !== 'activa') return mal(CERRADA, 503);
  if (+(pide.headers.get('Content-Length') || 0) > 4000) return mal('Demasiado largo', 413);
  let d; try { d = await pide.json(); } catch { return mal('Datos no válidos'); } const s = (k, n = 200) => typeof d?.[k] === 'string' ? d[k].trim().slice(0, n) : '';
  const base = env.BICIS_URL || 'https://sansebastian.publicbikesystem.net', token = abierta; let disp = lee(pide, DISP); const nuevas = [];
  if (!/^[0-9a-f]{16}$/.test(disp)) { disp = crypto.randomUUID().replaceAll('-', '').slice(0, 16); nuevas.push(galleta(DISP, disp, 31536000)); }
  const llama = async (camino, { metodo = 'GET', cuerpo, extra = {} } = {}) => { const r = await fetch(base + camino, { method: metodo, redirect: 'manual', signal: AbortSignal.timeout(20000), body: cuerpo && JSON.stringify(cuerpo), headers: { 'x-api-key': env.BICIS_KEY, Accept: 'application/json', 'Accept-Language': 'es', 'User-Agent': AGENTE, 'Device-Id': disp, ...(cuerpo ? { 'Content-Type': 'application/json' } : {}), ...(token ? { 'x-auth-token': token } : {}), ...extra } }); const t = await r.text(); let j = null; try { j = JSON.parse(t); } catch { } return { ok: r.ok, n: r.status, j, t, h: r.headers }; };
  const caduca = () => mal('La sesión ha caducado. Vuelve a entrar.', 401, [galleta(SES, '', 0)]);
  try {
    if ((ruta === 'entra' || ruta === 'activa') && !await intento(env, pide.headers.get('CF-Connecting-IP') || '')) return mal('Demasiados intentos. Espera un minuto.', 429);
    if (ruta === 'activa') { const m = await activa(env, s('codigo'), s('correo'), typeof d.clave === 'string' ? d.clave.slice(0, 200) : ''); return m ? mal(m, 403) : di({ ok: true }); }
    if (ruta === 'entra') {
      const clave = typeof d.clave === 'string' ? d.clave.slice(0, 200) : ''; if (!s('correo') || !clave) return mal('Faltan el correo o la contraseña.');
      if (await esCorreoDueno(env, s('correo'))) { // cuenta propia de BideBat: no sale de aquí
        const v = await pruebaClave(env, clave); if (v === 'bloqueo') return mal('Demasiados intentos. Espera 15 minutos.', 429); if (v !== 'bien') return mal('Correo o contraseña incorrectos.', 401);
        return di({ dentro: !!token, dueno: true }, 200, [galleta(DUENO, await pase(env, 'dueno', MES), MES), galleta(LLAVE, await pase(env, 'llave', 1800), 1800)]);
      }
      if (e.m && !dueno) return mal(CERRADA, 503); // en mantenimiento no se envía la contraseña de nadie más
      const b = btoa(String.fromCharCode(...new TextEncoder().encode(`${s('correo')}:${clave}`))), r = await llama('/ube/mobile/v1/authenticate', { extra: { Authorization: 'Basic ' + b } });
      if (!r.ok) return mal(r.n === 401 ? 'Correo o contraseña incorrectos.' : `El servicio ha respondido con el error ${r.n}.`, r.n === 401 ? 401 : 502);
      const t = r.j?.token || r.j?.data?.token || r.h.get('x-auth-token'); return t ? di({ dentro: true, dueno: !!dueno }, 200, [...nuevas, galleta(SES, `1~${Date.now()}~${t}`, MES)]) : mal('El servicio no ha abierto la sesión.', 502);
    }
    if (ruta === 'sale') return di({ dentro: false }, 200, [SES, DUENO, LLAVE].map(n => galleta(n, '', 0)));
    if (ruta === 'panel') return panel(pide, env, e, dueno, d, s);
    if (!token) return mal('Entra primero con tu cuenta.', 401);
    if (e.pausa && !dueno && (ruta === 'libera' || ruta === 'codigo')) return mal('El desbloqueo está en pausa. Usa la app oficial mientras tanto.', 503);
    if (ruta === 'libera') { // nunca se reintenta: cada llamada puede empezar un alquiler de pago
      const c = s('codigo', 100); if (!/^[\w.:-]{3,100}$/.test(c)) return mal('Ese código no parece de una bici.'); if (d.confirmado !== true) return mal('Falta confirmar el alquiler.');
      let r; try { r = await llama(env.BICIS_LIBERA || LIBERA, { metodo: 'POST', cuerpo: { qrCode: c, bluetoothMacList: [] } }); } catch { return mal('No se sabe si se ha desbloqueado. Mira la bici y tu cuenta antes de volver a intentarlo.', 504); }
      return r.ok ? di({ ok: true }) : r.n === 401 ? caduca() : mal(`El servicio no la ha desbloqueado (error ${r.n}). ${String(r.j?.message || '').slice(0, 200)}`.trim(), 502);
    }
    if (ruta === 'viaje') {
      const pocos = v => v && { id: String(v.tripId ?? ''), de: v.startStationName, a: v.endStationName, sale: v.startTime, llega: v.endTime }, lista = r => Array.isArray(r.j) ? r.j : r.j?.trips || r.j?.data?.trips || [];
      const a = await llama('/customer/v3/profile/trips?open=true'); if (a.n === 401) return caduca(); if (!a.ok) return mal(`Error ${a.n} al consultar el viaje.`, 502); const abierto = lista(a)[0]; if (abierto && d.historial !== true) return di({ abierto: pocos(abierto) });
      const c = await llama('/customer/v3/profile/trips?open=false'); if (d.historial === true) { if (c.n === 401) return caduca(); if (!c.ok) return mal(`Error ${c.n} al consultar los viajes.`, 502); return di({ abierto: pocos(abierto) || null, historial: lista(c).slice(0, 1000).map(pocos) }); } // todos los que da el servicio
      return di({ abierto: null, ultimo: pocos(lista(c)[0]) || null });
    }
    if (ruta === 'codigo') {
      const e = s('estacion', 60); if (!/^[\w-]+$/.test(e)) return mal('Estación no válida.'); const m = await llama('/ube/mobile/v2/member'); if (m.n === 401) return caduca(); if (!m.ok || !m.j?.id) return mal('No se encuentra tu cuenta.', 502);
      const r = await llama(`/ube/mobile/v1/members/${encodeURIComponent(m.j.id)}/ride-codes`, { metodo: 'POST', cuerpo: { count: 1, stationId: e } }), c = r.j?.codes?.[0]; return r.ok && c ? di({ codigo: String(c.code ?? ''), caduca: c.expiresAt }) : mal(`Error ${r.n} al pedir el código.`, 502);
    }
    return mal('No existe', 404);
  } catch { return mal('El servicio de bicis no responde.', 504); }
}
