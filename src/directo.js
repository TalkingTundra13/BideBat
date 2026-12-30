// Seguimiento con notificación en directo: habla con Directo.java. Sirve para aviones, buses y topos.
import { $, rutas } from './comun.js';

const nativo = window.DirectoNativo;
export const hay = !!nativo;
export const siguiendo = () => nativo?.siguiendo() || '';
const deAvion = a => { const r = rutas.get(a.flight), n = q => q.municipality || q.name || ''; return { clave: 'avion:' + a.hex, vuelo: a.flight || a.r || '', cia: r?.cia || '', ...(r ? { de: n(r.de), a: n(r.a), deLat: +r.de.latitude, deLon: +r.de.longitude, aLat: +r.a.latitude, aLon: +r.a.longitude } : {}) }; };
export const botonAvion = a => hay ? `<button class="btn go" data-v="s">${siguiendo() === 'avion:' + a.hex ? 'Dejar de seguir' : 'Seguir en directo'}</button>` : '';
export function alternaAvion(a) { if (siguiendo() === 'avion:' + a.hex) nativo.deja(); else nativo.sigue(JSON.stringify(deAvion(a))); }
export function completaAvion(a) { if (siguiendo() === 'avion:' + a.hex && rutas.get(a.flight)) nativo.sigue(JSON.stringify(deAvion(a))); } // la ruta llega después

export function deViaje(m, b) {
  const t = b.tr, base = t.base || t, st = t.pat.stops, ids = {};
  for (const id in m.N.par || {}) { const k = st.indexOf(m.N.par[id]); if (k >= 0) ids[id] = k; }
  return { clave: m.kind + ':' + t.id, viaje: t.id, linea: b.route.n, hacia: t.pat.head, color: b.route.color, paradas: st.map(i => m.N.stops[i].name), horas: st.map((_, i) => Math.round(b.t0 + (i ? base.arr : base.times)[i])), ahora: st.map((_, i) => Math.round(m.N.eta(b, i))), retraso: Math.round(b.official || 0), visto: b.live && !b.guess ? Math.round(b.est ? m.stamp : b.ts) : 0, ids };
}
// el botón se añade a la ficha del bus o del tren cada vez que el mapa la vuelve a pintar
export function vigilaFicha(M) {
  if (!hay) return; const dock = $('#dock');
  const elegido = () => { const m = M.modo(); return m && (m.kind === 'bus' || m.kind === 'tren') && m.sel?.type === 'bus' && m.sel.s.b.tr ? [m, m.sel.s.b] : null; };
  const pon = () => {
    const e = elegido(), fila = e && dock.querySelector('.two'); let b = dock.querySelector('[data-directo]'); if (!fila) return b?.remove();
    if (!b) { b = document.createElement('button'); b.className = 'btn go'; b.dataset.directo = ''; b.style.cssText = 'width:100%;min-height:50px;margin-top:11px;font-size:16px'; fila.after(b); }
    const t = siguiendo() === e[0].kind + ':' + e[1].tr.id ? 'Quitar la notificación' : 'Notificación en directo'; if (b.textContent !== t) b.textContent = t;
  };
  new MutationObserver(pon).observe(dock, { childList: true, subtree: true }); setInterval(pon, 1000);
  dock.addEventListener('click', x => { if (!x.target.closest('[data-directo]')) return; x.stopPropagation(); const e = elegido(); if (!e) return; const c = e[0].kind + ':' + e[1].tr.id; if (siguiendo() === c) nativo.deja(); else { nativo.sigue(JSON.stringify(deViaje(...e))); M.nota('Te lo cuento en la notificación'); } setTimeout(pon, 400); }, true);
}
// al tocar la notificación se abre lo que se estaba siguiendo
export function atiende(M, avion, ciudad) {
  if (!hay) return; let busca = null;
  setInterval(() => {
    if (document.hidden) return; const p = nativo.pendiente();
    if (p) { const i = p.indexOf(':'), k = p.slice(0, i), v = p.slice(i + 1); if (k === 'avion') { busca = null; avion(v); } else { ciudad(); M.cambiaModo(k); busca = { v, hasta: Date.now() + 60e3 }; } }
    if (busca) { const m = M.modo(), s = m?.vis && [...m.vis.values()].find(q => q.b?.tr?.id === busca.v && !q.dead); if (s) { busca = null; m.selectBus(s); } else if (Date.now() > busca.hasta) busca = null; }
  }, 700);
}
