// «¿A dónde vas?» y «Cómo llegar»: los botones que abren el planificador. El planificador se descarga al usarlos.
import { $, tr } from './comun.js';
let carga = null; const plan = () => carga ??= new Promise((si, no) => { const s = document.createElement('script'); s.src = '/plan.js'; s.onload = () => si(window.BideBatPlan); s.onerror = () => { carga = null; s.remove(); no(new Error(tr('No hay conexión.'))); }; document.head.append(s); });
export function irA(M) {
  const b = document.createElement('button'); b.id = 'irA'; b.innerHTML = '<svg viewBox="0 0 24 24"><circle cx="6" cy="18" r="2.4"/><circle cx="18" cy="6" r="2.4"/><path d="M8.400 18H14a3.500 3.500 0 0 0 0-7h-4a3.500 3.500 0 0 1 0-7h5.500"/></svg><b>¿A dónde vas?</b>'.replaceAll('400', '4').replaceAll('500', '5'); $('.chips').prepend(b); const abre = (f = P => P.abre({ d: null, via: null })) => plan().then(f).catch(e => M.nota(e.message)); b.onclick = () => abre();
  const dock = $('#dock'), sitio = () => { const m = M.modo(); if (m) return m.sel?.type === 'stop' ? { n: m.sel.t.name, x: m.sel.t.x, z: m.sel.t.z, t: m.kind } : null; const e = M.red().elegida(); return e ? { n: e.d.name, x: e.x, z: e.z, t: 'bici' } : null; };
  const pon = () => { const s = sitio(), f = s && dock.querySelector('.card'); let q = dock.querySelector('[data-llegar]'); if (!f) return q?.remove(); if (q) return; q = document.createElement('button'); q.className = 'btn go'; q.dataset.llegar = ''; q.textContent = tr('Cómo llegar'); f.append(q); };
  new MutationObserver(pon).observe(dock, { childList: true, subtree: true }); setInterval(pon, 1500); dock.addEventListener('click', e => { if (!e.target.closest('[data-llegar]')) return; e.stopPropagation(); const s = sitio(); if (s) abre(P => P.abre({ d: s, via: null })); }, true);
  const q = new URLSearchParams(location.search).get('ruta'); if (q) { history.replaceState(null, '', '/'); abre(P => P.desdeEnlace(q)); }
}
