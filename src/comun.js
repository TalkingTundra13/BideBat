// Lo que comparten el mapa de la ciudad y el globo.
export const $ = s => document.querySelector(s), esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
export const guarda = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch { } };
export const num = n => Math.round(n).toLocaleString('es-ES', { useGrouping: 'always' });
export const calma = matchMedia('(prefers-reduced-motion:reduce)').matches;
const RUMBO = ['norte', 'noreste', 'este', 'sureste', 'sur', 'suroeste', 'oeste', 'noroeste'], rumbo = g => RUMBO[Math.round(((g % 360) + 360) % 360 / 45) % 8];
export const ICO = '<svg viewBox="0 0 24 24"><path d="M12 2.8c1 0 1.6 1.2 1.6 2.8v4l7 4.2v2l-7-2.2v4.2l2.2 1.7V21L12 20l-3.8 1v-1.5l2.2-1.7v-4.2l-7 2.2v-2l7-4.2v-4c0-1.6.6-2.8 1.6-2.8z"/></svg>';
export const X = '<svg viewBox="0 0 24 24"><path d="m6 6 12 12M18 6 6 18"/></svg>';
let turnoFi = 0; // a adsb.lol, una petición por segundo como mucho, contando el globo y la ciudad
export async function baja(url, ms = 12000) {
  if (url.includes('adsb.lol')) { const t = Date.now(), e = Math.max(0, turnoFi - t); turnoFi = t + e + 1100; if (e) await new Promise(r => setTimeout(r, e)); }
  const r = await fetch(url, { cache: 'no-store', credentials: 'omit', signal: AbortSignal.timeout(ms) });
  if (!r.ok) throw Object.assign(new Error(r.status), { status: r.status }); return r.json();
}
export const nombre = a => a.flight || a.r || a.hex.toUpperCase();
const sube = a => a.suelo ? 'En tierra' : a.vs > 1 ? 'Subiendo' : a.vs < -1 ? 'Bajando' : 'En crucero';
export const rutas = new Map(); // vuelo → { de, a, cia }, o null si no se conoce
export async function pideRuta(a, listo) {
  const n = a.flight; if (!n || n === a.r || rutas.has(n)) return; rutas.set(n, null);
  try { const f = (await baja('https://api.adsbdb.com/v0/callsign/' + encodeURIComponent(n))).response?.flightroute; if (f?.origin && f?.destination) rutas.set(n, { de: f.origin, a: f.destination, cia: f.airline?.name }); }
  catch (e) { if (e.status !== 404) rutas.delete(n); } // sin ruta conocida no se vuelve a preguntar
  listo();
}
export function ficha(a, km, de) {
  const f = rutas.get(a.flight), pt = q => `<span>${esc(q.municipality || q.name)}<small>${esc(q.iata_code || q.icao_code || '')}</small></span>`, c = (n, t, k) => `<div style="--c:${k}"><strong>${n}</strong>${t}</div>`;
  return `<button class="x" data-v="x" aria-label="Cerrar">${X}</button><h2>${esc(nombre(a))}</h2><p class="ad">${esc([f?.cia, a.tipo, a.r].filter(Boolean).join(' · ') || (a.pais ? 'Matriculado en: ' + a.pais : 'Avión sin identificar'))}</p>${a.emerg ? '<p class="ad"><b>Emite un código de emergencia</b></p>' : ''}${f ? `<div class="rt">${pt(f.de)}${ICO}${pt(f.a)}</div>` : ''}<div class="nums">${c(a.suelo ? '0' : num(a.alt), 'metros', '#a8d0fa')}${c(num(a.kmh), 'km/h', '#9deb9f')}${c(num(km), de, '#e3dcff')}</div><p class="pie sb">${sube(a)}${a.g > 2 ? ', hacia el ' + rumbo(a.r0) : ''}${!a.suelo && Math.abs(a.vs) > 1 ? `, ${num(Math.abs(a.vs))} m por segundo` : ''}</p>`;
}
