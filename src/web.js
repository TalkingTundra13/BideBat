// Lo que hace que la web sea una app: intermediario para los datos, instalación, y seguimiento con notificación.
import { Viaje } from './viaje.js';
import './bicis.js';

const ua = navigator.userAgent, ios = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1), movil = ios || /Android/i.test(ua);

// --- datos: estas fuentes no dejan que las llame un navegador, así que pasan por /r/ (worker.js)
const HOSTS = ['opendata.euskadi.eus', 'api.adsb.lol'], directo = window.fetch.bind(window);
window.fetch = (q, o) => { const u = String(q?.url || q); for (const h of HOSTS) if (u.startsWith(`https://${h}/`)) return directo('/r/' + u.slice(8), o); return directo(q, o); };

// --- seguimiento: la notificación se va actualizando mientras el móvil deje viva la app
const guarda = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch { } };
const num = n => Math.round(n).toLocaleString('es-ES', { useGrouping: 'always' }), hora = new Intl.DateTimeFormat('es-ES', { timeZone: 'Europe/Madrid', hour: '2-digit', minute: '2-digit' });
const km = (a, b, c, d) => { const r = Math.PI / 180, h = Math.sin((c - a) * r / 2) ** 2 + Math.cos(a * r) * Math.cos(c * r) * Math.sin((d - b) * r / 2) ** 2; return 12742 * Math.asin(Math.min(1, Math.sqrt(h))); };
let clave = '', pendiente = '', datos = null, viaje = null, reloj, turno = 0, avion = null, visto = 0, volaba = false, leido = 0, previa = '';
const titulo = () => viaje ? `${viaje.linea} · Hacia ${viaje.hacia}` : [datos.vuelo || 'Avión ' + clave.slice(6).toUpperCase(), datos.cia].filter(Boolean).join(' · ');
async function avisa(t, cuerpo, fin) {
  if (!('Notification' in window) || Notification.permission !== 'granted') return; const s = t + '\n' + cuerpo; if (s === previa && !fin) return; previa = s;
  const r = await navigator.serviceWorker?.ready; await r?.showNotification(t, { body: cuerpo, tag: fin ? 'directo-fin' : 'directo', silent: !fin, renotify: false, icon: '/icono-192.png', data: { clave }, ...(fin ? {} : { actions: [{ action: 'deja', title: 'Dejar de seguir' }] }) });
}
const limpia = async () => { const r = await navigator.serviceWorker?.ready; for (const n of await r?.getNotifications?.({ tag: 'directo' }) || []) n.close(); };
function cuentaViaje() {
  const t = Date.now() / 1000, k = viaje.siguiente(t), n = viaje.paradas.length - 1, m = Math.round((viaje.horas[k] - t) / 60), r = Math.trunc(viaje.retraso / 60);
  const cuando = !viaje.vivo(t) ? 'Según el horario' : r >= 1 ? `${r} min de retraso` : r <= -1 ? `${-r} min de adelanto` : 'En hora';
  return `${k === 0 ? 'Sale de' : k === n ? 'Última parada:' : 'Próxima parada:'} ${viaje.paradas[k]}, ${m < 1 ? 'ahora' : `en ${m} min`}\n${k === n ? '' : `Llega a ${viaje.paradas[n]} a las ${hora.format(viaje.horas[n] * 1000)} · `}${cuando}`;
}
function cuentaAvion() {
  if (!avion) return 'Buscando el avión…'; const a = avion, callado = Date.now() - visto; let s = callado > 120e3 ? `Sin señal desde hace ${Math.round(callado / 60e3)} min` : a.suelo ? 'En tierra' : `${num(a.m)} m · ${num(a.kmh)} km/h · ${a.vs > 1 ? 'subiendo' : a.vs < -1 ? 'bajando' : 'en crucero'}`;
  if (datos.de && datos.a) { s += `\n${datos.de} → ${datos.a}`; if (!a.suelo && a.kmh > 200) { const m = Math.round(km(a.la, a.lo, datos.aLat, datos.aLon) / a.kmh * 60); s += `, quedan unos ${m >= 60 ? `${Math.floor(m / 60)} h ${m % 60} min` : m + ' min'}`; } } return s;
}
async function vuelta() {
  clearTimeout(reloj); const mio = turno; if (!clave) return; const espera = viaje ? 10e3 : 25e3;
  try {
    if (viaje) {
      if (Date.now() - leido > (viaje.tren ? 59e3 : 29e3)) { leido = Date.now(); const v = viaje, r = await fetch(v.url + '?t=' + leido, { signal: AbortSignal.timeout(15e3) }); if (!r.ok) throw new Error(r.status); const b = new Uint8Array(await r.arrayBuffer()); if (mio !== turno) return; viaje.lee(b); }
    } else {
      const r = await fetch('https://api.adsb.lol/v2/hex/' + clave.slice(6).replace('~', ''), { signal: AbortSignal.timeout(12e3) }); if (!r.ok && r.status !== 404) throw new Error(r.status); const d = r.ok ? (await r.json()).ac?.[0] : null; if (mio !== turno) return;
      if (typeof d?.lat === 'number') { const suelo = d.alt_baro === 'ground'; avion = { la: d.lat, lo: d.lon, suelo, m: suelo ? 0 : Math.max(0, (+d.alt_baro || d.alt_geom || 0) * .3048), kmh: (d.gs || 0) * 1.852, vs: (d.baro_rate ?? d.geom_rate ?? 0) * .00508 }; visto = Date.now(); if (!suelo) volaba = true; }
    }
  } catch (e) { console.warn('Seguimiento', e.message); }
  if (mio !== turno) return;
  if (viaje && viaje.siguiente() < 0) return acaba('Ha llegado al final: ' + viaje.paradas.at(-1));
  if (!viaje && avion?.suelo && volaba && avion.kmh < 150) return acaba('Ha aterrizado' + (datos.a ? ' en ' + datos.a : ''));
  if (!viaje && Date.now() - visto > 3 * 3600e3) return acaba('Se ha perdido su señal');
  avisa(titulo(), viaje ? cuentaViaje() : cuentaAvion()).catch(e => console.warn('Notificación', e.message)); reloj = setTimeout(vuelta, espera);
}
function acaba(que) { const t = titulo(); avisa(t, que, true).catch(() => { }); deja(); }
function empieza(s) {
  let d; try { d = JSON.parse(s); } catch { return; } if (!/^(avion:~?[0-9a-f]{6}|(bus|tren):.+)$/i.test(d?.clave || '')) return;
  const otro = d.clave !== clave; datos = d; clave = d.clave; if (otro) { viaje = clave.startsWith('avion:') ? null : new Viaje(d); avion = null; volaba = false; leido = 0; previa = ''; visto = Date.now(); } turno++; guarda('directo', JSON.stringify({ s, t: Date.now() })); vuelta();
}
function deja() { turno++; clearTimeout(reloj); clave = ''; datos = viaje = avion = null; previa = ''; guarda('directo', null); limpia().catch(() => { }); }
if ('serviceWorker' in navigator && 'Notification' in window) {
  window.DirectoNativo = {
    sigue(s) { if (Notification.permission === 'default') Notification.requestPermission().then(() => { previa = ''; vuelta(); }); empieza(s); if (Notification.permission === 'denied') setTimeout(() => window.oficial?.mapa?.nota('Tienes las notificaciones bloqueadas'), 50); },
    deja, siguiendo: () => clave, pendiente: () => { const p = pendiente; pendiente = ''; return p; },
  };
  try { const g = JSON.parse(guarda('directo') || 'null'); if (g && Date.now() - g.t < 6 * 3600e3) empieza(g.s); } catch { }
  navigator.serviceWorker.addEventListener('message', e => { if (e.data?.abre) pendiente = e.data.abre; if (e.data?.deja) deja(); });
  const h = new URLSearchParams(location.search).get('abre'); if (h) { pendiente = h; history.replaceState(null, '', '/'); }
  document.addEventListener('visibilitychange', () => { if (clave && !document.hidden) vuelta(); });
}
if ('serviceWorker' in navigator && location.protocol !== 'file:') { // con una versión nueva se vuelve a cargar sola, salvo que haya algo a medias; en el iPhone, al abrirla otra vez, porque recargar volvería a pedir la ubicación
  if (navigator.serviceWorker.controller) navigator.serviceWorker.addEventListener('controllerchange', () => { if (!ios && !document.querySelector('.hoja')) location.reload(); }, { once: true });
  navigator.serviceWorker.register('/sw.js').catch(e => console.warn('sw', e.message));
}

// --- instalación: en el móvil, lo primero es instalarla
const instalada = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
let ofrece = null, puerta = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); ofrece = e; puerta?.pinta(); });
addEventListener('appinstalled', () => puerta?.pinta(true));
const guardaSes = v => { try { if (v) sessionStorage.setItem('navegador', v); return sessionStorage.getItem('navegador'); } catch { return null; } };
if (movil && !instalada && guardaSes() !== '1') addEventListener('DOMContentLoaded', () => {
  const d = document.createElement('section'); d.id = 'instala'; d.setAttribute('aria-label', 'Instalar BideBat');
  const pasos = l => `<ol>${l.map((t, i) => `<li><i>${i + 1}</i><span>${t}</span></li>`).join('')}</ol>`, comparte = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V3.500M8 7l4-4 4 4M7 11H5v9.500h14V11h-2"/></svg>'.replaceAll('500', '5');
  const safari = ios && !/CriOS|FxiOS|EdgiOS|Instagram|FBAN|FBAV|Line\//.test(ua);
  puerta = { pinta(hecha) {
    d.innerHTML = `<div class="card"><img src="/icono-192.png" width="96" height="96" alt=""><h2>${hecha ? 'Ya está instalada' : 'Instala BideBat'}</h2><p class="ad">${hecha ? 'Ábrela desde el icono de tu pantalla de inicio.' : 'Se queda en tu pantalla de inicio, como una app más.'}</p>${hecha ? '' : ios ? pasos([safari ? `Toca <b>Compartir</b> ${comparte}` : `Toca <b>Compartir</b> ${comparte}. Si no lo ves, abre esta página en Safari`, 'Elige <b>Añadir a pantalla de inicio</b>', 'Toca <b>Añadir</b> y abre BideBat desde su icono']) : ofrece ? '<button class="btn go" data-i="si">Instalar</button>' : pasos(['Abre el menú <b>⋮</b> del navegador', 'Elige <b>Instalar app</b> o <b>Añadir a pantalla de inicio</b>', 'Abre BideBat desde su icono'])}<button class="no" data-i="no">¿No funciona? Abrir en el navegador</button></div>`;
  } };
  d.onclick = async e => { const a = e.target.closest('[data-i]')?.dataset.i; if (a === 'no') { guardaSes('1'); d.remove(); puerta = null; } if (a === 'si' && ofrece) { const o = ofrece; ofrece = null; o.prompt(); const r = await o.userChoice; puerta?.pinta(r.outcome === 'accepted'); } };
  puerta.pinta(); document.body.append(d);
});

// la pantalla de carga se borra en cuanto termina de desvanecerse
addEventListener('DOMContentLoaded', () => { const l = document.getElementById('load'); if (!l) return; const o = new MutationObserver(() => { if (l.classList.contains('ok')) { o.disconnect(); setTimeout(() => l.remove(), 700); } }); o.observe(l, { attributes: true, attributeFilter: ['class'] }); });

// iPhone instalada con la hora encima del mapa: a veces la ventana se queda corta por abajo, justo lo que mide esa
// franja. Si pasa, se alarga todo hasta el alto real de la pantalla (también lo que el mapa cree que mide).
if (ios && navigator.standalone === true) {
  const h = document.documentElement; h.classList.add('ios-app');
  const ajusta = () => {
    const v = h.clientHeight, d = matchMedia('(orientation:portrait)').matches ? screen.height - v : 0, falta = d > 0 && d < 100 ? d : 0;
    h.style.setProperty('--falta', falta + 'px'); Object.defineProperty(window, 'innerHeight', { configurable: true, get: () => h.clientHeight + falta });
  };
  ajusta(); addEventListener('resize', ajusta); addEventListener('orientationchange', () => setTimeout(() => dispatchEvent(new Event('resize')), 300));
}
