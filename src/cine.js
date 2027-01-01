// Vídeo en las pantallas del Kursaal, de momento solo en la beta. El archivo lo elige cada uno y se queda en su dispositivo: no se sube a ningún sitio.
import { t as tr } from './idioma.js';
import { PRUEBAS } from './rama.js';
import { banners } from './banner.js';
import { alKursaal } from './nochevieja.js';
export const hayCine = () => PRUEBAS;
const base = () => new Promise((si, no) => { const p = indexedDB.open('cine', 1); p.onupgradeneeded = () => p.result.createObjectStore('v'); p.onsuccess = () => si(p.result); p.onerror = () => no(p.error); });
const caja = async (modo, f) => { const b = await base(); try { return await new Promise((si, no) => { const x = b.transaction('v', modo), r = f(x.objectStore('v')); x.oncomplete = () => si(r.result); x.onerror = x.onabort = () => no(x.error); }); } finally { b.close(); } };
const guarda = v => { try { localStorage.setItem('cine', v); } catch { } }; let video = null, url = '', propio = false, para = false; // propio: lo ha elegido esta persona y manda sobre el anuncio de todos
function apaga() { window.BideBatCine?.(null); propio = false; if (video) { video.pause(); video.removeAttribute('src'); video.load(); } if (url) URL.revokeObjectURL(url); video = null; url = ''; }
// --- sonido de los anuncios: bajito, más cuanto más cerca, y se quita con un botón. Los navegadores no dejan que suene nada hasta que se toca la página.
// Es siempre el mismo <video>, porque en el iPhone el permiso se le da a cada uno; allí tampoco se puede cambiar el volumen, y se hace con Web Audio.
const ALTO = .2, CERCA = 210, LEJOS = 620; let tele = null, tocado = false, ctx = null, llave = null, nivel = 0, pista = 0;
const pantalla = () => { if (tele) return tele; const v = tele = document.createElement('video'); v.muted = v.defaultMuted = true; v.playsInline = true; v.setAttribute('playsinline', ''); v.setAttribute('muted', ''); return v; };
export const sonido = () => { try { return localStorage.getItem('cinesonido') !== '0'; } catch { return true; } };
export function ponSonido(si) { try { localStorage.setItem('cinesonido', si ? '1' : '0'); } catch { } if (si) toque(); oye(); }
const fijo = (() => { const v = document.createElement('video'); v.volume = .5; return v.volume !== .5; })(); // iPhone: el volumen no se deja tocar
function toque() {
  tocado = true; if (!fijo || !sonido()) return; const v = pantalla();
  try { if (navigator.audioSession) navigator.audioSession.type = 'ambient'; if (!ctx) { ctx = new (window.AudioContext || window.webkitAudioContext)(); llave = ctx.createGain(); llave.gain.value = 0; ctx.createMediaElementSource(v).connect(llave).connect(ctx.destination); } if (ctx.state !== 'running') ctx.resume(); if (!v.src) v.load(); } catch (x) { console.warn('Sonido', x.message); }
}
for (const k of ['pointerup', 'touchend', 'keydown']) addEventListener(k, e => { if (e.target.closest?.('#sonido')) return; if (!tocado || (fijo && ctx?.state !== 'running')) toque(); }, { capture: true, passive: true });
function oye() {
  clearTimeout(pista); const v = tele, c = window.oficial?.mapa?.cam?.position, suena = v && video === v && !propio && !v.paused && !document.hidden, d = c ? Math.hypot(c.x + 400, c.y - 25, c.z + 1380) : 1e9, x = Math.max(0, Math.min(1, (LEJOS - d) / (LEJOS - CERCA))), guia = document.documentElement.classList.contains('ruta'); // mientras te guía una ruta, calla
  const meta = suena && tocado && sonido() && !guia && (!fijo || ctx?.state === 'running') ? ALTO * x * x * (3 - 2 * x) : 0; nivel += (meta - nivel) * (meta ? .3 : .55); if (nivel < .002 && !meta) nivel = 0;
  if (v) { if (llave) llave.gain.value = nivel; else if (!fijo) v.volume = nivel; if (v.muted === nivel > 0) { v.muted = !nivel; if (nivel && v.paused && video === v) { v.muted = true; nivel = 0; tocado = false; v.play().catch(() => { }); } } } // si el navegador no deja, sigue en silencio hasta el próximo toque
  boton(suena && x > 0 && !guia); if (v && (video === v || nivel)) pista = setTimeout(oye, 120); else boton(false);
}
const ALTAVOZ = '<path d="M4 9.500v5h3.500l4.500 4v-13l-4.500 4z"/>', ON = ALTAVOZ + '<path d="M15.500 9a4.200 4.200 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11"/>', OFF = ALTAVOZ + '<path d="m16 9.500 5 5M21 9.500l-5 5"/>';
function boton(si) {
  let b = document.querySelector('#sonido'); if (!si) return void b?.remove(); const on = sonido() && tocado, k = on ? '1' : '0'; if (!b) { b = document.createElement('button'); b.id = 'sonido'; b.onclick = () => { ponSonido(!(sonido() && tocado)); }; document.body.append(b); } if (b.dataset.on === k) return;
  b.dataset.on = k; b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${on ? ON : OFF}</svg><span>${tr(on ? 'Quitar sonido' : 'Poner sonido')}</span>`;
}
// Los anuncios los ve todo el mundo mientras estén encendidos en el panel: el de BideBat y, por turnos, los de las empresas que haya aceptado el dueño.
// Cada uno se descarga cuando le toca, y solo si el Kursaal está cerca. Ninguno pasa de un minuto.
let lista = ['/anuncio.mp4'], turno = 0, fallos = 0, baja = null; export function anuncio(si, otros, ban) { para = !!si; banners(para, ban || {}); if (Array.isArray(otros)) { lista = [...otros.filter(x => /^[0-9a-f]{16}$/.test(x)).map(x => '/a/video/' + x), '/anuncio.mp4']; if (video && !propio) { if (!lista.includes(video.__de)) apaga(); else video.loop = lista.length < 2; } } if (!para) { if (!propio && video) apaga(); return; } if (baja) return; baja = setInterval(async () => {
  if (!para || video || document.hidden || !window.BideBatCine || document.documentElement.classList.contains('low')) return; const c = window.oficial?.mapa?.cam?.position; if (!c || Math.hypot(c.x + 414, c.z + 1382) > 1500) return;
  const de = lista[turno++ % lista.length], v = pantalla(), mio = () => video === v && v.__de === de && !propio; v.__de = de; v.loop = lista.length < 2; v.muted = true; v.src = de; video = v;
  const sigue = () => { if (!mio()) return; if (lista.length < 2) { v.currentTime = 0; v.play().catch(() => { }); } else video = null; }; v.onended = sigue; v.ontimeupdate = () => { if (v.currentTime > 61) { v.ontimeupdate = null; v.pause(); sigue(); } };
  try { await v.play(); if (mio() && para) { fallos = 0; window.BideBatCine(v); oye(); } } catch (x) { if (v.__de !== de) return; console.warn('Anuncio', x.message); if (video === v) video = null; if (++fallos < lista.length) return; fallos = 0; clearInterval(baja); baja = null; setTimeout(() => anuncio(para), 60000); }
}, 1500); }
async function enciende(f) { apaga(); propio = true; const v = document.createElement('video'); v.muted = true; v.defaultMuted = true; v.volume = 0; v.loop = true; v.playsInline = true; v.setAttribute('playsinline', ''); v.setAttribute('muted', ''); video = v; url = v.src = URL.createObjectURL(f); await new Promise((si, no) => { v.onloadeddata = si; v.onerror = () => no(new Error(tr('Este vídeo no se puede reproducir.'))); setTimeout(() => no(new Error(tr('Este vídeo no se puede reproducir.'))), 15000); }); if (video !== v) return; await v.play(); window.BideBatCine?.(v); }
document.addEventListener('visibilitychange', () => { if (video) { document.hidden ? video.pause() : video.play().catch(() => { }); if (video === tele) setTimeout(oye, 300); } });
if (hayCine()) addEventListener('load', async () => { try { if (localStorage.getItem('cine') !== '1') return; const f = await caja('readonly', s => s.get('f')); if (f) for (let i = 0; i < 40 && !window.BideBatCine; i++) await new Promise(r => setTimeout(r, 500)); if (f) await enciende(f); } catch (e) { console.warn('Cine', e.message); } });
export function cine() {
  document.querySelector('#cine')?.remove(); const h = document.createElement('section'); h.id = 'cine'; h.className = 'hoja'; h.setAttribute('role', 'dialog'); h.setAttribute('aria-label', 'Vídeo en el Kursaal'); let f = null, mal = '', toca = false;
  const pinta = () => { h.innerHTML = `<div class="card"><button class="x" data-x aria-label="Cerrar"><svg viewBox="0 0 24 24"><path d="m6 6 12 12M18 6 6 18"/></svg></button><h2>Vídeo en el Kursaal</h2><p class="ad">Se ve en las pantallas del Kursaal, sin sonido y en bucle. Solo lo ves tú: el vídeo no sale de este dispositivo.</p>${f ? `<p class="dato"><span>Vídeo</span><b></b></p><button class="btn go" data-c="on">${propio ? 'Apagar el vídeo' : 'Encender el vídeo'}</button>` : ''}<label class="btn${f ? ' w' : ' go'} elige"><span>${f ? 'Elegir otro vídeo' : 'Elegir vídeo'}</span><input type="file" accept="video/*"></label>${f ? '<button class="btn w" data-c="fuera">Borrar el vídeo</button>' : ''}<p class="mal" role="alert"${mal ? '' : ' hidden'}></p></div>`; if (f) h.querySelector('.dato b').textContent = f.name || ''; h.querySelector('.mal').textContent = mal; }; pinta();
  const prende = async () => { mal = ''; try { await enciende(f); guarda('1'); h.remove(); document.querySelectorAll('.hoja').forEach(q => q.remove()); alKursaal(); } catch (e) { apaga(); guarda('0'); mal = e.message; pinta(); } };
  h.onchange = async e => { const n = e.target.files?.[0]; if (!n) return; if (n.size > 80e6) { mal = tr('El vídeo pesa demasiado. El máximo son 80 MB.'); return pinta(); } toca = true; f = n; await caja('readwrite', s => s.put(n, 'f')).catch(x => console.warn('Cine', x?.message)); prende(); };
  h.onclick = async e => { if (e.target === h || e.target.closest('[data-x]')) return h.remove(); const c = e.target.closest('[data-c]')?.dataset.c; if (c === 'on') { if (!propio) return prende(); apaga(); guarda('0'); pinta(); } if (c === 'fuera') { apaga(); guarda('0'); toca = true; f = null; mal = ''; pinta(); caja('readwrite', s => s.delete('f')).catch(x => console.warn('Cine', x?.message)); } };
  document.body.append(h); caja('readonly', s => s.get('f')).then(x => { if (x && !toca && h.isConnected) { f = x; pinta(); } }).catch(() => { });
}
