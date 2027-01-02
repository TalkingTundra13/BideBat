// Para que no dé tirones: lo secundario entra en el mapa poco a poco, cuando la gráfica ya lo tiene listo, y si aun así va justa se baja la resolución.
import { t as tr } from './idioma.js';
const cola = []; let escena = null, andando = false;
export const pon = (e, m) => { escena = e; cola.push(m); return m; };
async function vacia(r, cam) { while (cola.length) { const m = cola.shift(); try { const q = window.BideBatReal?.rt; if (q) r.setRenderTarget(q); const pr = r.compileAsync(m, cam, escena); if (q) r.setRenderTarget(null); await Promise.race([pr, new Promise(s => setTimeout(s, 4000))]); } catch (e) { console.warn('Carga', e.message); } escena.add(m); await new Promise(s => requestAnimationFrame(s)); } andando = false; }
const PASOS = [1, .85, .72, .6]; let eternas = 0, rapidas = 0, base = 0, paso = 0, medio = 16, ult = 0, cuando = 0, malo = 0, veces = 0;
let elPintor = null; export function cuida(r, cam) { elPintor = r; // se llama en cada imagen
  const t = performance.now(), dt = t - ult; ult = t; if (!base) { base = r.getPixelRatio(); cuando = t + 2500; } if (cola.length && !andando) { andando = true; setTimeout(() => vacia(r, cam), 60); }
  if (document.hidden || window.BideBatFino) return; if (dt > 250) { if (dt < 15000 && t > cuando && (rapidas = 0, (eternas += dt > 900 ? 2 : 1) >= 3) && paso < PASOS.length - 1) { eternas = 0; malo = t; paso = Math.min(PASOS.length - 1, paso + 2); cuando = t + 2500; medio = 18; setTimeout(() => r.setPixelRatio(Math.max(.7, base * PASOS[paso])), 0); } return; } if (eternas && ++rapidas > 6) eternas = rapidas = 0; // las imágenes eternas son las que más falta hace arreglar: a la tercera, se baja de golpe medio += (dt - medio) * .04; if (t < cuando) return; const pon2 = n => { paso = n; cuando = t + 2200; medio = 18; setTimeout(() => r.setPixelRatio(Math.min(base, Math.max(.8, base * PASOS[n]))), 0); };
  if (medio > 21.5 && paso < PASOS.length - 1) { malo = t; pon2(paso + 1); } else if (medio < 17.6 && paso && t - malo > 20000 && veces < 2) { veces++; pon2(paso - 1); }
}
export const ritmoImagen = () => medio;
// con la ayuda, las rutas o el tiempo a pantalla completa, el mapa de detrás casi se para
let tapa = false, cuandoTapa = 0, imagen = 0; window.BideBatPausa = () => { const t = performance.now(); if (t - cuandoTapa > 200) { cuandoTapa = t; tapa = !document.documentElement.classList.contains('wide') && !!document.querySelector('#info:not([hidden]),#plan:not([hidden]),#tiempo:not([hidden])'); } return tapa && ++imagen % 20 !== 0; };
// Si la gráfica se queda sin memoria, el navegador corta el mapa y hay que volver a empezar. Se apunta, y durante una semana se dibuja con menos para que no se repita.
const CAE = 'caidas', caidas = (() => { try { const c = JSON.parse(localStorage.getItem(CAE)); return c && Date.now() - c.t < 6048e5 ? c : { n: 0, t: 0 }; } catch { return { n: 0, t: 0 }; } })(), nivel = Math.min(3, caidas.n);
window.BideBatCaida = () => { try { localStorage.setItem(CAE, JSON.stringify({ n: Math.min(3, nivel + 1), t: Date.now() })); sessionStorage.setItem(CAE, '1'); } catch { } };
addEventListener('load', () => setTimeout(() => { try { if (sessionStorage.getItem(CAE)) { sessionStorage.removeItem(CAE); window.oficial?.mapa?.nota?.(tr('La gráfica no podía más. El mapa vuelve con menos detalle.')); } } catch { } }, 3500));
/** cuántos píxeles se dibujan: nunca más de lo que se distingue, y menos si ya se ha caído */
window.BideBatDensidad = (d, real) => Math.min(d, Math.max(.7, Math.sqrt((real ? 3.4e6 : 4.6e6) * [1, .7, .5, .35][nivel] / (innerWidth * innerHeight))));
/** la gráfica se ha atascado: al mínimo de golpe */ window.BideBatAlivia = () => { paso = PASOS.length - 1; elPintor?.setPixelRatio(Math.max(.7, base * PASOS[paso])); medio = 18; cuando = performance.now() + 4000; window.BideBatCaida?.(); try { sessionStorage.removeItem(CAE); } catch { } };
window.BideBatCalidad = () => ({ medio: +medio.toFixed(1), paso: Math.max(paso, nivel), cola: cola.length });
