// Cuenta y desbloqueo de bicis. Solo funciona si en Cloudflare existe el secreto BICIS_KEY.
// La primera cuenta que entra se queda como dueña: las demás se rechazan sin enviar su contraseña a ningún sitio.
// La sesión viaja en una cookie HttpOnly: ni la página ni el repositorio ven la clave del servicio o el token.
const AGENTE = 'bikes/5.50.0.2984 Mozilla/5.0 (Linux; Android 17; SM-S928B Build/CP2A.260605.016; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/159.0.8154.107 Mobile Safari/537.36';
const LIBERA = '/ube/mobile/v2/member/unlock-bike';
const SES = '__Host-bb', DISP = '__Host-bbd', cab = { 'Cache-Control': 'no-store', 'Content-Type': 'application/json; charset=utf-8', 'X-Content-Type-Options': 'nosniff' };
const di = (o, status = 200, cookies = []) => { const h = new Headers(cab); for (const c of cookies) h.append('Set-Cookie', c); return new Response(JSON.stringify(o), { status, headers: h }); };
const mal = (t, status = 400, cookies) => di({ error: t }, status, cookies);
const galleta = (n, v, s) => `${n}=${encodeURIComponent(v)}; Path=/; Max-Age=${s}; HttpOnly; Secure; SameSite=Strict`;
const lee = (p, n) => { const m = (p.headers.get('Cookie') || '').split(/;\s*/).find(c => c.startsWith(n + '=')); try { return m ? decodeURIComponent(m.slice(n.length + 1)) : ''; } catch { return ''; } };
const huella = async s => new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));
const deCuenta = async (env, correo) => [...await huella(env.BICIS_KEY + '\n' + correo.toLowerCase())].map(b => b.toString(16).padStart(2, '0')).join('');
const dueno = env => env.DUENO.get(env.DUENO.idFromName('dueno-' + (env.DUENO_SERIE || '1'))); // cambiar DUENO_SERIE deja elegir dueño otra vez
export const activo = env => !!env.BICIS_KEY && !!env.DUENO;

export async function bicis(pide, env, ruta) {
  if (ruta === 'estado' && pide.method === 'GET') return di({ activo: activo(env), dentro: activo(env) && !!lee(pide, SES) });
  if (!activo(env)) return mal('El desbloqueo no está activado en este servidor.', 404);
  if (pide.method !== 'POST' || pide.headers.get('Origin') !== new URL(pide.url).origin || !(pide.headers.get('Content-Type') || '').startsWith('application/json')) return mal('No permitido', 403);
  if (+(pide.headers.get('Content-Length') || 0) > 4000) return mal('Demasiado largo', 413);
  let d; try { d = await pide.json(); } catch { return mal('Datos no válidos'); } const s = (k, n = 200) => typeof d?.[k] === 'string' ? d[k].trim().slice(0, n) : '';
  const base = env.BICIS_URL || 'https://sansebastian.publicbikesystem.net', token = lee(pide, SES); let disp = lee(pide, DISP); const nuevas = [];
  if (!/^[0-9a-f]{16}$/.test(disp)) { disp = crypto.randomUUID().replaceAll('-', '').slice(0, 16); nuevas.push(galleta(DISP, disp, 31536000)); }
  const llama = async (camino, { metodo = 'GET', cuerpo, extra = {} } = {}) => { const r = await fetch(base + camino, { method: metodo, redirect: 'manual', signal: AbortSignal.timeout(20000), body: cuerpo && JSON.stringify(cuerpo), headers: { 'x-api-key': env.BICIS_KEY, Accept: 'application/json', 'Accept-Language': 'es', 'User-Agent': AGENTE, 'Device-Id': disp, ...(cuerpo ? { 'Content-Type': 'application/json' } : {}), ...(token ? { 'x-auth-token': token } : {}), ...extra } }); const t = await r.text(); let j = null; try { j = JSON.parse(t); } catch { } return { ok: r.ok, n: r.status, j, t, h: r.headers }; };
  const caduca = () => mal('La sesión ha caducado. Vuelve a entrar.', 401, [galleta(SES, '', 0)]);
  try {
    if (ruta === 'entra') {
      if (env.LIMITE && !(await env.LIMITE.limit({ key: 'entra:' + (pide.headers.get('CF-Connecting-IP') || '') })).success) return mal('Demasiados intentos. Espera un minuto.', 429);
      const clave = typeof d.clave === 'string' ? d.clave.slice(0, 200) : ''; if (!s('correo') || !clave) return mal('Faltan el correo o la contraseña.');
      const quien = await deCuenta(env, s('correo')), d1 = await dueno(env).quien(); if (d1 && d1 !== quien) return mal('Esta BideBat es de otra cuenta.', 403);
      const b = btoa(String.fromCharCode(...new TextEncoder().encode(`${s('correo')}:${clave}`))), r = await llama('/ube/mobile/v1/authenticate', { extra: { Authorization: 'Basic ' + b } });
      if (!r.ok) return mal(r.n === 401 ? 'Correo o contraseña incorrectos.' : `El servicio ha respondido con el error ${r.n}.`, r.n === 401 ? 401 : 502);
      const t = r.j?.token || r.j?.data?.token || r.h.get('x-auth-token'); if (t && !await dueno(env).reclama(quien)) return mal('Esta BideBat es de otra cuenta.', 403); return t ? di({ dentro: true }, 200, [...nuevas, galleta(SES, t, 2592000)]) : mal('El servicio no ha abierto la sesión.', 502);
    }
    if (ruta === 'sale') return di({ dentro: false }, 200, [galleta(SES, '', 0)]);
    if (!token) return mal('Entra primero con tu cuenta.', 401);
    if (ruta === 'libera') { // nunca se reintenta: cada llamada puede empezar un alquiler de pago
      const c = s('codigo', 100); if (!/^[\w.:-]{3,100}$/.test(c)) return mal('Ese código no parece de una bici.'); if (d.confirmado !== true) return mal('Falta confirmar el alquiler.');
      let r; try { r = await llama(env.BICIS_LIBERA || LIBERA, { metodo: 'POST', cuerpo: { qrCode: c, bluetoothMacList: [] } }); } catch { return mal('No se sabe si se ha desbloqueado. Mira la bici y tu cuenta antes de volver a intentarlo.', 504); }
      return r.ok ? di({ ok: true }) : r.n === 401 ? caduca() : mal(`El servicio no la ha desbloqueado (error ${r.n}). ${String(r.j?.message || '').slice(0, 200)}`.trim(), 502);
    }
    if (ruta === 'viaje') {
      const pocos = v => v && { id: String(v.tripId ?? ''), de: v.startStationName, a: v.endStationName, sale: v.startTime, llega: v.endTime }, lista = r => Array.isArray(r.j) ? r.j : r.j?.trips || r.j?.data?.trips || [];
      const a = await llama('/customer/v3/profile/trips?open=true'); if (a.n === 401) return caduca(); if (!a.ok) return mal(`Error ${a.n} al consultar el viaje.`, 502); const abierto = lista(a)[0]; if (abierto) return di({ abierto: pocos(abierto) });
      const c = await llama('/customer/v3/profile/trips?open=false'); return di({ abierto: null, ultimo: pocos(lista(c)[0]) || null });
    }
    if (ruta === 'codigo') {
      const e = s('estacion', 60); if (!/^[\w-]+$/.test(e)) return mal('Estación no válida.'); const m = await llama('/ube/mobile/v2/member'); if (m.n === 401) return caduca(); if (!m.ok || !m.j?.id) return mal('No se encuentra tu cuenta.', 502);
      const r = await llama(`/ube/mobile/v1/members/${encodeURIComponent(m.j.id)}/ride-codes`, { metodo: 'POST', cuerpo: { count: 1, stationId: e } }), c = r.j?.codes?.[0]; return r.ok && c ? di({ codigo: String(c.code ?? ''), caduca: c.expiresAt }) : mal(`Error ${r.n} al pedir el código.`, 502);
    }
    return mal('No existe', 404);
  } catch { return mal('El servicio de bicis no responde.', 504); }
}
