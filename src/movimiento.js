// Movimiento de la interfaz nueva: la ficha se desliza al cambiar de modo, la pestaña elegida viaja, las ventanas suben, bajan y se cierran arrastrando.
// Nada de esto toca los datos: si el móvil pide menos movimiento, no se activa.
const R = document.documentElement, $ = s => document.querySelector(s), MUELLE = 'cubic-bezier(.22,1.25,.36,1)', SUAVE = 'cubic-bezier(.2,.8,.2,1)', quieto = matchMedia('(prefers-reduced-motion:reduce)');
const PAGINA = ['plan', 'tiempo'], mueve = (e, k, o) => e?.animate?.(k, { duration: 320, easing: SUAVE, fill: 'backwards', ...o });
if (R.classList.contains('r2') && !quieto.matches) addEventListener('DOMContentLoaded', () => {
  const dock = $('#dock'); if (!dock) return; const movil = () => !R.classList.contains('wide');
  // --- entrada: la barra baja y la ficha sube cuando se va la pantalla de carga
  const entra = () => { if (movil()) mueve(dock, [{ transform: 'translateY(110%)' }, { transform: 'none' }], { duration: 620, easing: MUELLE }); [$('#irA'), $('#bMas'), $('#live'), $('#wx')].forEach((e, i) => mueve(e, [{ transform: 'translateY(-90px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 520, delay: 60 + i * 55, easing: MUELLE })); mueve($('#bMe'), [{ transform: 'scale(0)' }, { transform: 'none' }], { duration: 480, delay: 380, easing: MUELLE }); };
  const load = $('#load'); if (load && !load.classList.contains('ok')) { const o = new MutationObserver(() => { if (load.classList.contains('ok') || !load.isConnected) { o.disconnect(); entra(); } }); o.observe(load, { attributes: true, attributeFilter: ['class'] }); } else entra();

  // --- ficha
  // mientras la ficha sube o baja, las pestañas se quedan clavadas abajo; si se repinta a medias, se sigue por donde iba
  let salto = null; const ancla = () => { if (!salto) return; const t = performance.now() - salto[1]; if (t > 350) { salto = null; return; } const a = mueve(dock.querySelector('.mo'), [{ transform: `translateY(${-salto[0]}px)` }, { transform: 'none' }], { duration: 360 }); if (a) a.currentTime = t; };
  let modo = -1, titulo = '', cifras = [], alto = 0, previa = null;
  const lee = () => { const b = [...dock.querySelectorAll('.mo [data-m]')]; return { b, i: b.findIndex(x => x.getAttribute('aria-pressed') === 'true'), t: dock.querySelector('.card h2')?.textContent || '', n: [...dock.querySelectorAll('.nums strong')].map(x => x.textContent) }; };
  const mira = () => {
    const s = lee(), c = dock.querySelector('.card'); if (!c) return; ancla(); const partes = [...c.children].filter(x => !x.classList.contains('asa')), dir = s.i < 0 || modo < 0 ? 0 : Math.sign(s.i - modo);
    if (dir) { partes.forEach((e, i) => mueve(e, [{ transform: `translateX(${dir * 70}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 380, delay: Math.min(i, 6) * 35 })); const el = s.b[s.i], a = el.getBoundingClientRect(); if (previa && a.width) { const z = a.width / el.offsetWidth || 1; mueve(el, [{ transform: `translateX(${(previa.left - a.left) / z}px)` }, { transform: 'none' }], { duration: 420, easing: MUELLE, pseudoElement: '::before' }); } mueve(el.querySelector('svg'), [{ transform: 'none' }, { transform: 'translateY(-7px) scale(1.18)' }, { transform: 'none' }], { duration: 420 }); }
    else if (s.t !== titulo && modo >= 0) partes.forEach((e, i) => mueve(e, [{ transform: `translateY(${s.t ? 26 : -14}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 340, delay: Math.min(i, 7) * 32 }));
    else if (s.t === titulo && s.n.length === cifras.length) dock.querySelectorAll('.nums strong').forEach((e, i) => { if (s.n[i] !== cifras[i]) mueve(e, [{ transform: 'none' }, { transform: `translateY(${+s.n[i] > +cifras[i] ? -7 : 7}px) scale(1.2)` }, { transform: 'none' }], { duration: 460 }); });
    if (s.i >= 0) { modo = s.i; previa = s.b[s.i].getBoundingClientRect(); } titulo = s.t; cifras = s.n;
  };
  let pend = 0; new MutationObserver(() => { if (!pend) pend = queueMicrotask(() => { pend = 0; mira(); }) || 1; }).observe(dock, { childList: true, subtree: true }); mira();
  // al cambiar de altura no pega un salto: sube o baja hasta su sitio
  new ResizeObserver(() => { const h = dock.offsetHeight, d = h - alto; if (alto && movil() && Math.abs(d) > 6 && Math.abs(d) < 700 && h) { mueve(dock, [{ transform: `translateY(${d}px)` }, { transform: 'none' }], { duration: 360 }); salto = [d, performance.now()]; ancla(); } alto = h; }).observe(dock);
  // deslizar la ficha a los lados cambia de modo
  let ini = null; const rueda = e => { for (let x = e; x && x !== dock; x = x.parentElement) if (x.scrollWidth > x.clientWidth + 4 && /auto|scroll/.test(getComputedStyle(x).overflowX)) return true; return false; };
  dock.addEventListener('touchstart', e => { ini = e.touches.length === 1 && movil() && !rueda(e.target) ? [e.touches[0].clientX, e.touches[0].clientY, performance.now()] : null; }, { passive: true });
  dock.addEventListener('touchend', e => { if (!ini) return; const x = e.changedTouches[0].clientX - ini[0], y = e.changedTouches[0].clientY - ini[1], t = performance.now() - ini[2]; ini = null; if (Math.abs(x) < 64 || Math.abs(y) > Math.abs(x) * .6 || t > 1200) return; const s = lee(), q = s.b[s.i - Math.sign(x)]; if (q) { navigator.vibrate?.(12); q.click(); } else mueve(dock, [{ transform: 'none' }, { transform: `translateX(${Math.sign(x) * 16}px)` }, { transform: 'none' }], { duration: 260 }); }, { passive: true });

  // --- ventanas
  const fuera = Element.prototype.remove, saliendo = new Set(), va = h => PAGINA.includes(h.id);
  function abre(h) {
    const relevo = saliendo.size > 0; for (const q of saliendo) fuera.call(q); saliendo.clear(); if (h.id === 'bicianima') return; const c = h.querySelector(':scope>.card'), lado = movil();
    if (va(h)) mueve(h, [{ transform: lado ? 'translateX(100%)' : 'translateY(40px)', opacity: lado ? 1 : 0 }, { transform: 'none', opacity: 1 }], { duration: 380 }); else if (c) mueve(c, relevo ? [{ transform: 'translateX(60px)', opacity: 0 }, { transform: 'none', opacity: 1 }] : [{ transform: 'translateY(100%)' }, { transform: 'none' }], { duration: relevo ? 300 : 460, easing: relevo ? SUAVE : 'cubic-bezier(.2,1.05,.3,1)' });
    h.querySelectorAll('.masl button,#novedades li').forEach((b, i) => mueve(b, [{ transform: 'translateY(34px) scale(.86)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 420, delay: 90 + Math.min(i, 12) * 32, easing: MUELLE }));
    // al quitarla del código se despide antes de irse de verdad
    h.remove = () => { if (saliendo.has(h) || !h.isConnected || h.hidden) { saliendo.delete(h); return fuera.call(h); } saliendo.add(h); h.inert = true; h.style.pointerEvents = 'none'; const y = +h.dataset.arrastre || 0, o = { duration: 230, easing: 'cubic-bezier(.5,0,.8,.4)', fill: 'forwards' }, k = h.querySelector(':scope>.card'), a = va(h) ? mueve(h, [{ transform: 'none', opacity: 1 }, { transform: lado ? 'translateX(100%)' : 'translateY(40px)', opacity: lado ? 1 : 0 }], o) : mueve(k || h, [{ transform: `translateY(${y}px)` }, { transform: 'translateY(105%)' }], o); if (!va(h)) mueve(h, [{ backgroundColor: getComputedStyle(h).backgroundColor }, { backgroundColor: '#0f0c1f00' }], o); setTimeout(() => { if (saliendo.delete(h)) fuera.call(h); }, a ? 225 : 0); };
    if (!va(h) && c && lado) arrastra(h, c);
  }
  // se cierra tirando de ella hacia abajo
  function arrastra(h, c) {
    if (!c.querySelector(':scope>.asa')) { const a = document.createElement('i'); a.className = 'asa'; c.prepend(a); } let y0 = null, d = 0; const z = () => +getComputedStyle(c).zoom || 1;
    h.addEventListener('touchstart', e => { const t = e.touches[0]; y0 = h.scrollTop <= 0 && !e.target.closest('input,textarea,select,video,.ops,.reloj') && t.clientY - c.getBoundingClientRect().top < 110 ? t.clientY : null; d = 0; }, { passive: true });
    h.addEventListener('touchmove', e => { if (y0 === null) return; d = Math.max(0, e.touches[0].clientY - y0); if (d > 6) { e.preventDefault(); c.style.transform = `translateY(${d / z()}px)`; } }, { passive: false });
    const suelta = () => { if (y0 === null) return; y0 = null; if (d > 110) { h.dataset.arrastre = d / z(); const x = c.querySelector('.x,[data-x],[data-no]'); x ? x.click() : h.remove(); if (h.isConnected && !saliendo.has(h)) { h.dataset.arrastre = 0; c.style.transform = ''; } } else if (d) { c.style.transform = ''; mueve(c, [{ transform: `translateY(${d / z()}px)` }, { transform: 'none' }], { duration: 300, easing: MUELLE }); } }; h.addEventListener('touchend', suelta); h.addEventListener('touchcancel', suelta);
  }
  new MutationObserver(l => { for (const m of l) for (const n of m.addedNodes) if (n.nodeType === 1 && n.classList.contains('hoja') && !saliendo.has(n)) abre(n); }).observe(document.body, { childList: true });
  // la lista y la ayuda no se quitan, se esconden: también se despiden
  for (const id of ['#sheet', '#info']) { const h = $(id); if (!h) continue; let yendo = false; new MutationObserver(l => { if (!h.hidden || yendo || !movil() || l[0].oldValue !== null) return; /* ya estaba escondida: la app la vuelve a esconder en cada cambio de modo */ yendo = true; h.hidden = false; h.inert = true; mueve(h, [{ transform: 'none' }, { transform: 'translateY(100%)' }], { duration: 230, easing: 'cubic-bezier(.5,0,.8,.4)', fill: 'forwards' }); setTimeout(() => { const otra = dock.style.visibility === 'hidden'; h.getAnimations().forEach(a => a.cancel()); if (!otra) h.hidden = true; h.inert = false; setTimeout(() => { yendo = false; }, 0); }, 225); }).observe(h, { attributes: true, attributeFilter: ['hidden'], attributeOldValue: true }); }
  R.classList.add('movida');
});
