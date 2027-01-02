// Para que no dé tirones: lo secundario entra en el mapa poco a poco, cuando la gráfica ya lo tiene listo, y si aun así va justa se baja la resolución.
const cola = []; let escena = null, andando = false;
export const pon = (e, m) => { escena = e; cola.push(m); return m; };
async function vacia(r, cam) { while (cola.length) { const m = cola.shift(); try { const q = window.BideBatReal?.rt; if (q) r.setRenderTarget(q); const pr = r.compileAsync(m, cam, escena); if (q) r.setRenderTarget(null); await Promise.race([pr, new Promise(s => setTimeout(s, 4000))]); } catch (e) { console.warn('Carga', e.message); } escena.add(m); await new Promise(s => requestAnimationFrame(s)); } andando = false; }
const PASOS = [1, .85, .72, .6]; let base = 0, paso = 0, medio = 16, ult = 0, cuando = 0, malo = 0, veces = 0;
export function cuida(r, cam) { // se llama en cada imagen
  const t = performance.now(), dt = t - ult; ult = t; if (!base) { base = r.getPixelRatio(); cuando = t + 2500; } if (cola.length && !andando) { andando = true; setTimeout(() => vacia(r, cam), 60); }
  if (dt > 250 || document.hidden || window.BideBatFino) return; medio += (dt - medio) * .04; if (t < cuando) return; const pon2 = n => { paso = n; cuando = t + 2200; medio = 18; setTimeout(() => r.setPixelRatio(Math.min(base, Math.max(.8, base * PASOS[n]))), 0); };
  if (medio > 21.5 && paso < PASOS.length - 1) { malo = t; pon2(paso + 1); } else if (medio < 17.6 && paso && t - malo > 20000 && veces < 2) { veces++; pon2(paso - 1); }
}
export const ritmoImagen = () => medio;
// con la ayuda, las rutas o el tiempo a pantalla completa, el mapa de detrás casi se para
let tapa = false, cuandoTapa = 0, imagen = 0; window.BideBatPausa = () => { const t = performance.now(); if (t - cuandoTapa > 200) { cuandoTapa = t; tapa = !document.documentElement.classList.contains('wide') && !!document.querySelector('#info:not([hidden]),#plan:not([hidden]),#tiempo:not([hidden])'); } return tapa && ++imagen % 20 !== 0; };
/** en pantallas muy densas no se dibuja más de lo que el ojo distingue */ window.BideBatDensidad = (d, real) => Math.min(d, Math.max(1, Math.sqrt((real ? 3.4e6 : 4.6e6) / (innerWidth * innerHeight))));
window.BideBatCalidad = () => ({ medio: +medio.toFixed(1), paso, cola: cola.length });
