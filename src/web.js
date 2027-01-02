// Lo que hace que la web sea una app: intermediario para los datos, instalación, y seguimiento con notificación.
import { t as tr, eu, region, cambia } from './idioma.js';
import { Viaje } from './viaje.js';
import './guardia.js';
import './ubicacion.js';
import './bicis.js';
import './edificios.js';
import './ambiente.js';
import './ajustes.js';
import './diseno.js';
import './movimiento.js';
import './cine.js';
import './vivo.js';
import './trackpad.js';
import './flota.js';
import './buscabus.js';

const ua = navigator.userAgent, ios = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1), movil = ios || /Android/i.test(ua);

// --- datos: estas fuentes no dejan que las llame un navegador, así que pasan por /r/ (worker.js)
const HOSTS = ['opendata.euskadi.eus'], directo = window.fetch.bind(window);
window.fetch = (q, o) => { const u = String(q?.url || q); for (const h of HOSTS) if (u.startsWith(`https://${h}/`)) return directo('/r/' + u.slice(8), o); return directo(q, o); };

// --- seguimiento: la notificación se va actualizando mientras el móvil deje viva la app
const guarda = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch { } };
const hora = new Intl.DateTimeFormat(region, { timeZone: 'Europe/Madrid', hour: '2-digit', minute: '2-digit' });
let clave = '', pendiente = '', viaje = null, reloj, turno = 0, leido = 0, previa = '';
const titulo = () => tr(`${viaje.linea} · Hacia ${viaje.hacia}`);
async function avisa(t, cuerpo, fin) {
  if (!('Notification' in window) || Notification.permission !== 'granted') return; const s = t + '\n' + cuerpo; if (s === previa && !fin) return; previa = s;
  const r = await navigator.serviceWorker?.ready; await r?.showNotification(t, { body: cuerpo, tag: fin ? 'directo-fin' : 'directo', silent: !fin, renotify: false, icon: '/icono-192.png', data: { clave }, ...(fin ? {} : { actions: [{ action: 'deja', title: tr('Dejar de seguir') }] }) });
}
const limpia = async () => { const r = await navigator.serviceWorker?.ready; for (const n of await r?.getNotifications?.({ tag: 'directo' }) || []) n.close(); };
function cuentaViaje() {
  const t = Date.now() / 1000, k = viaje.siguiente(t), n = viaje.paradas.length - 1, m = Math.round((viaje.horas[k] - t) / 60), r = Math.trunc(viaje.retraso / 60);
  const cuando = !viaje.vivo(t) ? 'Según el horario' : r >= 1 ? `${r} min de retraso` : r <= -1 ? `${-r} min de adelanto` : 'En hora';
  return tr(`${k === 0 ? 'Sale de' : k === n ? 'Última parada:' : 'Próxima parada:'} ${viaje.paradas[k]}, ${m < 1 ? 'ahora' : `en ${m} min`}\n${k === n ? '' : `Llega a ${viaje.paradas[n]} a las ${hora.format(viaje.horas[n] * 1000)} · `}${cuando}`);
}
async function vuelta() {
  clearTimeout(reloj); const mio = turno; if (!clave) return; const espera = 10e3;
  try {
    if (Date.now() - leido > (viaje.tren ? 59e3 : 29e3)) { leido = Date.now(); const v = viaje, r = await fetch(v.url + '?t=' + leido, { signal: AbortSignal.timeout(15e3) }); if (!r.ok) throw new Error(r.status); const b = new Uint8Array(await r.arrayBuffer()); if (mio !== turno) return; viaje.lee(b); }
  } catch (e) { console.warn('Seguimiento', e.message); }
  if (mio !== turno) return;
  if (viaje.siguiente() < 0) return acaba(tr('Ha llegado al final: ' + viaje.paradas.at(-1)));
  avisa(titulo(), cuentaViaje()).catch(e => console.warn('Notificación', e.message)); reloj = setTimeout(vuelta, espera);
}
function acaba(que) { const t = titulo(); avisa(t, que, true).catch(() => { }); deja(); }
function empieza(s) {
  let d; try { d = JSON.parse(s); } catch { return; } if (!/^(bus|tren):.+$/.test(d?.clave || '')) return;
  const otro = d.clave !== clave; clave = d.clave; if (otro) { viaje = new Viaje(d); leido = 0; previa = ''; } turno++; guarda('directo', JSON.stringify({ s, t: Date.now() })); vuelta();
}
function deja() { turno++; clearTimeout(reloj); clave = ''; viaje = null; previa = ''; guarda('directo', null); limpia().catch(() => { }); }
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
if (location.protocol !== 'file:') { // aviso de versión nueva: se compara la versión que está abierta con la publicada, así da igual si es el móvil, el ordenador o una pestaña abierta hace días
  const MIA = '__VERSION__', borra = async () => { for (const k of await caches.keys()) if (k.startsWith('bidebat-')) await caches.delete(k); };
  const aviso = () => { if (document.querySelector('#nueva')) return; const d = document.createElement('div'); d.id = 'nueva'; d.setAttribute('role', 'alert'); d.innerHTML = '<p><b>BideBat se ha actualizado</b><span>Recarga para ver lo nuevo.</span></p><button class="btn go">Recargar</button>'; d.querySelector('button').onclick = async e => { e.target.disabled = true; await Promise.race([borra().catch(() => { }), new Promise(r => setTimeout(r, 2000))]); location.reload(); }; document.body.append(d); };
  let u = 0; const mira = async () => { if (Date.now() - u < 15e3) return; u = Date.now(); try { const r = await directo('/sw.js?v=' + u, { cache: 'no-store' }), v = r.ok && (await r.text()).match(/bidebat-([0-9a-f]{12})/)?.[1]; if (v && v !== MIA) aviso(); } catch { } };
  document.addEventListener('visibilitychange', () => document.hidden || mira()); for (const n of ['focus', 'online', 'pageshow']) addEventListener(n, mira); setInterval(mira, 60e3); setTimeout(mira, 4000);
  navigator.serviceWorker?.register('/sw.js').catch(e => console.warn('sw', e.message));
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
    d.innerHTML = `<div class="card"><img src="/icono-192.png" width="96" height="96" alt=""><h2>${hecha ? 'Ya está instalada' : 'Instala BideBat'}</h2><p class="ad">${hecha ? 'Ábrela desde el icono de tu pantalla de inicio.' : 'Se queda en tu pantalla de inicio, como una app más.'}</p>${hecha ? '' : ios ? pasos([safari ? `Toca <b>Compartir</b> ${comparte}` : `Toca <b>Compartir</b> ${comparte}. Si no lo ves, abre esta página en Safari`, 'Elige <b>Añadir a pantalla de inicio</b>', 'Toca <b>Añadir</b> y abre BideBat desde su icono']) : ofrece ? '<button class="btn go" data-i="si">Instalar</button>' : pasos(['Abre el menú <b>⋮</b> del navegador', 'Elige <b>Instalar app</b> o <b>Añadir a pantalla de inicio</b>', 'Abre BideBat desde su icono'])}<button class="no" data-i="no">¿No funciona? Abrir en el navegador</button><button class="no" data-i="idioma">${eu ? 'Castellano' : 'Euskara'}</button></div>`;
  } };
  d.onclick = async e => { const a = e.target.closest('[data-i]')?.dataset.i; if (a === 'idioma') cambia(); if (a === 'no') { guardaSes('1'); d.remove(); puerta = null; } if (a === 'si' && ofrece) { const o = ofrece; ofrece = null; o.prompt(); const r = await o.userChoice; puerta?.pinta(r.outcome === 'accepted'); } };
  puerta.pinta(); document.body.append(d);
});

// la pantalla de carga se borra en cuanto termina de desvanecerse
addEventListener('DOMContentLoaded', () => { const l = document.getElementById('load'); if (!l) return; const o = new MutationObserver(() => { if (l.classList.contains('ok')) { o.disconnect(); setTimeout(() => l.remove(), 700); } }); o.observe(l, { attributes: true, attributeFilter: ['class'] }); });

// iPhone instalada con la hora encima del mapa: según la versión de iOS, la ventana se queda corta por abajo justo lo que mide esa franja, o llega
// hasta el final aunque diga que no. Por eso no se pregunta cuánto mide: se pone algo pegado abajo y se mira dónde cae. Si falta un trozo, se alarga todo.
if (ios && navigator.standalone === true) {
  const h = document.documentElement, sonda = document.createElement('div'); let alto = 0, antes = ''; h.classList.add('ios-app'); sonda.style.cssText = 'position:fixed;inset:0;visibility:hidden;pointer-events:none;z-index:-1';
  Object.defineProperty(window, 'innerHeight', { configurable: true, get: () => alto || h.clientHeight });
  const ajusta = () => {
    if (!sonda.isConnected) (document.body || h).append(sonda); const v = sonda.getBoundingClientRect().bottom || h.clientHeight, d = matchMedia('(orientation:portrait)').matches ? screen.height - v : 0, falta = d > 1 && d < 100 ? d : 0;
    alto = Math.round(v + falta); const k = `${falta} ${alto}`; if (k === antes) return false; antes = k; h.style.setProperty('--falta', falta + 'px'); h.style.setProperty('--pantalla', alto + 'px'); return true;
  };
  const otra = () => { if (ajusta()) dispatchEvent(new Event('resize')); }; ajusta(); addEventListener('resize', ajusta); addEventListener('DOMContentLoaded', otra); addEventListener('load', otra); addEventListener('pageshow', otra);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { setTimeout(otra, 60); setTimeout(otra, 600); } }); addEventListener('orientationchange', () => setTimeout(() => { ajusta(); dispatchEvent(new Event('resize')); }, 300)); setTimeout(otra, 1500);
}
