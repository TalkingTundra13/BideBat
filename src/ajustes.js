// Ajustes: tamaño de la interfaz, esconderla, idioma, tema y cuánta vida tiene la ciudad. Recoge botones que antes estaban sueltos en el mapa.
import { animaBici } from './anima.js';
import { eu, cambia, t as tr } from './idioma.js';
const lee = (k, d) => { try { return localStorage.getItem(k) ?? d; } catch { return d; } }, pon = (k, v) => { try { localStorage.setItem(k, v); } catch { } }, R = document.documentElement, $ = s => document.querySelector(s), amb = window.Ambiente.est;
const X = '<svg viewBox="0 0 24 24"><path d="m6 6 12 12M18 6 6 18"/></svg>', OJO = '<svg viewBox="0 0 24 24"><path d="M2.5 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12z"/><circle cx="12" cy="12" r="2.800"/></svg>'.replaceAll('500', '5').replaceAll('800', '8');
const talla = v => { v = Math.max(.55, Math.min(1.15, +v || .8)); R.style.setProperty('--ui', v); return v; }; let ui = talla(lee('ui', .8));
export function esconde(si) { R.classList.toggle('limpia', si); if (si && lee('limpia') !== '1') { pon('limpia', '1'); } let b = $('#vuelve'); if (!b) { b = document.createElement('button'); b.id = 'vuelve'; b.innerHTML = OJO; b.setAttribute('aria-label', 'Mostrar la interfaz'); b.onclick = () => esconde(false); document.body.append(b); } }
function abre() {
  $('#ajustes')?.remove(); const h = document.createElement('section'); h.id = 'ajustes'; h.className = 'hoja'; h.setAttribute('role', 'dialog'); h.setAttribute('aria-label', 'Ajustes');
  const tema = () => R.classList.contains('negro') ? 2 : R.classList.contains('dark') ? 1 : 0, op = (k, l, v) => `<div class="ops" data-g="${k}">${l.map(([t, x]) => `<button data-v="${x}" aria-pressed="${String(x) === String(v)}">${t}</button>`).join('')}</div>`;
  const pinta = () => { h.innerHTML = `<div class="card"><button class="x" data-x aria-label="Cerrar">${X}</button><h2>Ajustes</h2>
<h3>Idioma / Hizkuntza</h3>${op('idioma', [['Castellano', 0], ['Euskara', 1]], eu ? 1 : 0)}
<h3>Tamaño de la interfaz</h3><div class="tam"><span>A</span><input type="range" min="55" max="115" step="5" value="${Math.round(ui * 100)}" aria-label="Tamaño de la interfaz"><b>A</b><output>${Math.round(ui * 100)} %</output></div>
<button class="btn go" data-oculta>Esconder la interfaz</button>
<h3>Hora del mapa</h3>${op('hora', [['La real', ''], ['Día', 'dia'], ['Atardecer', 'tarde'], ['Noche', 'noche']], amb.hora)}
<h3>Tiempo</h3>${op('tiempo', [['El real', ''], ['Sol', 'despejado'], ['Nubes', 'nublado'], ['Lluvia', 'lluvia'], ['Tormenta', 'tormenta'], ['Nieve', 'nieve'], ['Niebla', 'niebla']], amb.tiempo)}
<h3>Fiesta y ropa de la gente</h3><p class="ad">Según la fecha: Navidad hasta el día de Reyes, Tamborrada el 20 de enero y Semana Grande en agosto.</p>${op('fiesta', [['Según la fecha', ''], ['Ropa normal', 'nada'], ['Navidad', 'navidad'], ['Tamborrada', 'tamborrada'], ['Semana Grande', 'semana grande']], amb.fiesta)}
${amb.hora || amb.tiempo || amb.fiesta ? '<button class="btn w" data-normal>Volver a la normalidad</button>' : ''}
<h3>Tema</h3>${op('tema', [['Claro', 0], ['Oscuro', 1], ['Negro', 2]], tema())}
<h3>Vida en la ciudad</h3><p class="ad">Gente, coches y bicis inventados, para dar ambiente.</p>${op('vida', [['Nada', 0], ['Poca', .4], ['Mucha', 1]], lee('vida', 1))}
<h3>Ver las animaciones de la bici</h3><div class="ops"><button data-anima="suelta">Desbloquear</button><button data-anima="devuelta">Devolver</button></div>
<h3>Rendimiento</h3>${op('bajo', [['Completo', 0], ['Bajos recursos', 1]], R.classList.contains('low') ? 1 : 0)}<p class="pie">${tr('Versión del')} ${__FECHA__}</p></div>`; }; pinta();
  const repinta = () => { const y = h.scrollTop; pinta(); h.scrollTop = y; };
  h.addEventListener('input', e => { if (e.target.type === 'range') { ui = talla(e.target.value / 100); pon('ui', ui); h.querySelector('output').textContent = Math.round(ui * 100) + ' %'; h.classList.add('mide'); } }); h.addEventListener('change', () => h.classList.remove('mide'));
  h.addEventListener('click', e => { if (e.target === h || e.target.closest('[data-x]')) return h.remove(); if (e.target.closest('[data-oculta]')) { h.remove(); return esconde(true); } const an = e.target.closest('[data-anima]')?.dataset.anima; if (an) return void animaBici(an, tr('Es solo una muestra: no se ha alquilado nada.')); if (e.target.closest('[data-normal]')) { for (const k of ['hora', 'tiempo', 'fiesta']) window.Ambiente.pon(k, ''); return repinta(); } const b = e.target.closest('.ops button'); if (!b) return; if (b.parentElement.dataset.g in amb) { window.Ambiente.pon(b.parentElement.dataset.g, b.dataset.v); return repinta(); } const g = b.parentElement.dataset.g, v = +b.dataset.v;
    if (g === 'idioma' && !!v !== eu) cambia(); if (g === 'tema') { for (let n = 0; n < 3 && tema() !== v; n++) $('#bDark').click(); pinta(); } if (g === 'vida') { pon('vida', v); dispatchEvent(new Event('vida')); pinta(); } if (g === 'bajo' && (R.classList.contains('low') ? 1 : 0) !== v) $('#bLow').click(); });
  document.body.append(h);
}
addEventListener('DOMContentLoaded', () => { const t = $('#tools'); if (!t) return; const b = document.createElement('button'); b.id = 'bAjustes'; b.setAttribute('aria-label', 'Ajustes'); b.innerHTML = '<svg viewBox="0 0 24 24"><path d="M4 7h9M18.500 7H20M4 17h2M11.500 17H20"/><circle cx="15.700" cy="7" r="2.600"/><circle cx="8.700" cy="17" r="2.600"/></svg>'.replaceAll('500', '5').replaceAll('700', '7').replaceAll('600', '6'); b.onclick = abre;
  const o = document.createElement('button'); o.id = 'bOculta'; o.innerHTML = OJO; o.setAttribute('aria-label', 'Esconder la interfaz'); o.onclick = () => esconde(true); t.append(b, o); });
