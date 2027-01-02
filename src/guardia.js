// Que nada pare el mapa. Cada pieza que se engancha al dibujo va por su cuenta: si una falla, se apunta y las demás siguen.
// También vigila que salgan imágenes, devuelve la cámara a su sitio si se pierde y guarda un informe, que no sale de aquí si no se copia.
import { DEV } from './rama.js';
import { t as tr } from './idioma.js';
const M = () => window.oficial?.mapa, T0 = Date.now(), fallos = new Map(), hechos = []; let buena = null, ultima = 0, vistas = 0, pulso = 0, peor = 0, pintor = null, avisado = false, lenta = 0;
const apunta = (que, x) => { if (/ResizeObserver loop/.test(x?.message || x)) return; const k = `${que}: ${x?.message || x}`, f = fallos.get(k) || { n: 0, t: Math.round((Date.now() - T0) / 1000), pila: String(x?.stack || '').split('\n').slice(1, 5).map(s => s.trim().replace(/https?:\/\/[^/]+/, '')).join(' < ') }; f.n++; fallos.set(k, f); if (f.n === 1) { console.warn('Guardia', k, f.pila); hechos.push(`${f.t}s ${k}`); guarda(); } if (!/^(página|promesa)/.test(que)) avisa(); };
function protege(f, que) { if (typeof f !== 'function' || f.__sana) return f; const g = function (...a) { try { return f.apply(this, a); } catch (x) { apunta(que, x); } }; g.__sana = true; return g; }
window.BideBatGuardia = {
  apunta,
  escena(e) { for (const k of ['onBeforeRender', 'onAfterRender']) { let v = e[k]; Object.defineProperty(e, k, { configurable: true, get: () => v, set(f) { v = protege(f, k); } }); } return e; },
  imagen(pinta, t) { // una imagen
    const a = performance.now(); if (ultima && !document.hidden) { const d = a - pulso; if (d > peor && d < 60000) peor = d; if (d > 900) lenta++; } pulso = a; try { pinta(t); ultima = performance.now(); vistas++; } catch (x) { apunta('imagen', x); }
    const m = M(); if (!m) return; const p = m.cam.position, c = m.ctl.target; if (isFinite(p.x + p.y + p.z + c.x + c.y + c.z) && p.distanceTo(c) > .01) { if (vistas % 20 === 0) buena = [p.x, p.y, p.z, c.x, c.y, c.z]; } else if (buena) { apunta('cámara perdida', { message: `${p.x} ${p.y} ${p.z} / ${c.x} ${c.y} ${c.z}` }); p.set(...buena.slice(0, 3)); c.set(...buena.slice(3)); m.cam.up.set(0, 1, 0); }
  },
  pintor(r) { if (pintor) return; pintor = r; const c = r.domElement; c.addEventListener('webglcontextlost', () => { hechos.push(`${Math.round((Date.now() - T0) / 1000)}s la gráfica ha cortado el mapa`); guarda(); }); },
};
addEventListener('error', e => apunta('página', e.error || { message: e.message })); addEventListener('unhandledrejection', e => apunta('promesa', e.reason || { message: 'sin motivo' }));
function informe() {
  const m = M(), g = pintor?.getContext(), d = g?.getExtension('WEBGL_debug_renderer_info'), R = document.documentElement, p = m?.cam.position, c = m?.ctl.target, n = x => Math.round(x * 10) / 10, i = pintor?.info;
  return ['INFORME DEL MAPA DE BIDEBAT', `versión ${__FECHA__} · ${location.hostname}`, navigator.userAgent, `gráfica: ${d ? g.getParameter(d.UNMASKED_RENDERER_WEBGL) : '?'} · cortada: ${g ? g.isContextLost() : '?'} · error: ${g && !g.isContextLost() ? g.getError() : '-'}`, `pantalla ${innerWidth}×${innerHeight} ×${devicePixelRatio} · lienzo ${pintor?.domElement.width}×${pintor?.domElement.height} · memoria ${navigator.deviceMemory || '?'} GB · núcleos ${navigator.hardwareConcurrency || '?'}`, `clases ${R.className} · modo ${R.dataset.modo} · ${JSON.stringify(window.BideBatCalidad?.())}`, `cámara ${p ? [p.x, p.y, p.z, c.x, c.y, c.z].map(n).join(' ') : '?'}`, `imágenes ${vistas} · última hace ${Math.round(performance.now() - ultima)} ms · la más lenta ${Math.round(peor)} ms · de más de 0,9 s: ${lenta}`, i ? `geometrías ${i.memory.geometries} · texturas ${i.memory.textures} · programas ${i.programs?.length}` : '', `gente ${window.BideBatVida?.().gente ?? '?'} · llevaba ${Math.round((Date.now() - T0) / 1000)} s`, '--- fallos', ...[...fallos].map(([k, f]) => `${f.n}× (${f.t}s) ${k} | ${f.pila}`), '--- en orden', ...hechos.slice(-25), ...(previo ? ['--- la vez anterior', previo] : [])].filter(Boolean).join('\n');
}
const CAJA = 'caja'; let previo = ''; try { previo = sessionStorage.getItem(CAJA) || ''; sessionStorage.removeItem(CAJA); } catch { } const guarda = () => { try { sessionStorage.setItem(CAJA, informe().split('\n--- la vez anterior')[0].slice(0, 6000)); } catch { } };
export async function copiaInforme(b) { const t = informe(); try { await navigator.clipboard.writeText(t); if (b) b.textContent = tr('Informe copiado'); } catch { const a = document.createElement('textarea'); a.value = t; a.readOnly = true; a.style.cssText = 'position:fixed;inset:10% 5%;z-index:200000;width:90%;height:60%;font:12px monospace'; document.body.append(a); a.select(); a.onblur = () => a.remove(); } }
function avisa(texto) { if (!DEV || avisado) return; avisado = true; const d = document.createElement('div'); d.id = 'guardia'; d.innerHTML = `<b>${texto || tr('El mapa ha tenido un fallo.')}</b><button data-c>${tr('Copiar informe')}</button><button data-x aria-label="${tr('Cerrar')}">×</button>`; d.onclick = e => { if (e.target.closest('[data-c]')) copiaInforme(e.target); if (e.target.closest('[data-x]')) d.remove(); }; (document.body || document.documentElement).append(d); }
// ¿salen imágenes? Si en cuatro segundos no hay ninguna, se apunta por qué y se intenta arreglar
let latido = 0; const late = () => { latido = performance.now(); requestAnimationFrame(late); }; requestAnimationFrame(late); let quieto = 0;
setInterval(() => {
  const t = performance.now(); if (document.hidden) { ultima &&= t; latido = t; return; } if (!ultima || t - ultima < 4000) { quieto = 0; return; } if (quieto++) return;
  const g = pintor?.getContext(); apunta('mapa parado', { message: t - latido > 3000 ? 'la gráfica no da más imágenes' : g?.isContextLost() ? 'la gráfica lo ha cortado' : 'el dibujo falla' }); if (t - latido > 3000) window.BideBatAlivia?.(); avisa(tr('El mapa se ha parado.'));
}, 1000);
