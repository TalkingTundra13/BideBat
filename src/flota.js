// Qué modelo es cada bus de Dbus, según su número. Datos de https://dbus.eus/es/la-compania/flota/ (1 de enero de 2027).
// El 413 al 416 salen allí dos veces: vale la ficha que es solo de ellos. Faltan algunos números que sí circulan (como el 440).
import { eu, region, t as tr } from './idioma.js';
const r = (a, b, no = []) => Array.from({ length: b - a + 1 }, (_, i) => a + i).filter(n => !no.includes(n));
// modelo, motor (e eléctrico, h híbrido, d diésel), largo (18, 12 o 0 si es microbús), asientos, de pie, caballos, kilos vacío, números
const F = [
  ['MAN Lion’s City 12E', 'e', 12, 27, 56, 326, 14610, r(845, 882, [863])],
  ['MAN Lion’s City 18E', 'e', 18, 46, 74, 363, 21685, [...r(430, 437), ...r(441, 444)]],
  ['MAN Lion’s City 12C EfficientHybrid', 'h', 12, 22, 86, 325, 11019, r(820, 831)],
  ['MAN Lion’s City 18C EfficientHybrid', 'h', 18, 39, 120, 360, 16080, r(420, 428)],
  ['MAN Lion’s City Hybrid', 'h', 12, 25, 67, 240, 12906, [780, ...r(800, 817)]],
  ['Irizar i2e', 'e', 12, 28, 45, 313, 0, r(745, 747)],
  ['Solaris Urbino 12 Hybrid', 'h', 12, 26, 81, 277, 11430, r(785, 799)],
  ['Integralia Tattoo In Urban', 'd', 0, 13, 13, 163, 3700, [564, ...r(566, 570), ...r(580, 585)]],
  ['MAN Lion’s City G Euro 6', 'd', 18, 37, 108, 315, 17185, r(413, 416)],
  ['MAN Lion’s City G Euro 6', 'd', 18, 40, 121, 320, 16779, r(410, 412)],
  ['MAN Lion’s City G EEV', 'd', 18, 41, 102, 320, 16540, [...r(484, 487), 489]],
  ['MAN Lion’s City 273 E4', 'd', 12, 26, 63, 260, 11640, [...r(729, 734), ...r(737, 743)]],
  ['MAN Lion’s City A21 E6', 'd', 12, 0, 0, 0, 0, r(750, 752)], // Dbus los pone con los 273 E4, pero son A21 Euro 6; sus cifras no las publica
  ['MAN NG 313 F', 'd', 18, 40, 97, 311, 16500, r(481, 483)],
];
const DE = new Map(); for (const m of F) for (const n of m[7]) if (!DE.has(n)) DE.set(n, m);
/** el modelo de un número; seguro es false si Dbus no lo tiene en su lista pero cae entre dos del mismo modelo */
export function modelo(num) {
  const n = /^\d{3}$/.test(String(num).trim()) ? +num : 0; if (DE.has(n)) return { m: DE.get(n), seguro: true }; if (!n) return null;
  let a = 0, b = 0; for (let i = 1; i < 5; i++) { if (!a && DE.has(n - i)) a = n - i; if (!b && DE.has(n + i)) b = n + i; } return a && b && DE.get(a) === DE.get(b) ? { m: DE.get(a), seguro: false } : null;
}
export const MOTOR = { e: ['Eléctrico', '#4fdc8b', '<path d="M13.500 2.500 5 13.500h6l-1 8 8.500-11.500h-6z"/>'], h: ['Híbrido', '#3fd9cd', '<path d="M5 19c0-9 5-14 15-14 0 10-5 15-13 14M5 21c1-5 4-9 9-11"/>'], d: ['Diésel', '#ffd84d', '<path d="M12 3c4 5 6 8 6 11.500a6 6 0 0 1-12 0C6 11 8 8 12 3z"/>'] }, T = '#1d1836';
const sv = (d, c = '') => `<svg viewBox="0 0 24 24" class="${c}" aria-hidden="true">${d.replaceAll('500', '5')}</svg>`;
function dibujo(largo, motor, num) { // de perfil, a escala: articulado, de doce metros o microbús
  const W = largo === 18 ? 430 : largo === 12 ? 290 : 176, x0 = (460 - W) / 2, h = largo ? 92 : 84, y = 34, S = `stroke="${T}" stroke-width="5" stroke-linejoin="round"`, fuelle = largo === 18 ? x0 + 262 : 0; let v = '';
  const rueda = x => `<g><circle cx="${x}" cy="${y + h}" r="19" fill="${T}"/><circle cx="${x}" cy="${y + h}" r="8" fill="#cfd5e2"/></g>`, hueco = (x, w, a = 40) => `<rect x="${x}" y="${y + 15}" width="${w}" height="${a}" rx="7" fill="#bfe9ff" ${S}/>`, puerta = x => `<rect x="${x}" y="${y + 15}" width="34" height="${h - 20}" rx="6" fill="#bfe9ff" ${S}/><path d="M${x + 17} ${y + 15}v${h - 20}" ${S}/>`;
  const cuerpo = (x, w) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="17" fill="#fffdf7" ${S}/><path d="M${x + 2.5} ${y + h - 30}h${w - 5}v13a14 14 0 0 1-14 14h${33 - w}a14 14 0 0 1-14-14z" fill="#0a6fc2"/>`;
  const P = (x, w, puertas) => { let s = '', c = x + 14; const fin = x + w - 12; for (const p of [...puertas, fin]) { const ancho = p - c - 7, n = Math.max(0, Math.round(ancho / 52)); for (let i = 0; i < n; i++) s += hueco(c + i * (ancho + 7) / n, (ancho + 7) / n - 7); if (p !== fin) s += puerta(p); c = p + 41; } return s; };
  if (largo === 18) v = `<rect x="${fuelle - 9}" y="${y + 6}" width="28" height="${h - 12}" fill="#6d7488" ${S}/><path d="M${fuelle} ${y + 8}v${h - 16}M${fuelle + 9} ${y + 8}v${h - 16}" ${S} stroke-width="3"/>` + cuerpo(x0, 258) + cuerpo(fuelle + 14, W - 276) + P(x0, 258, [x0 + 96]) + P(fuelle + 14, W - 276, [fuelle + 64]) + rueda(x0 + 62) + rueda(x0 + 214) + rueda(x0 + W - 40);
  else if (largo) v = cuerpo(x0, W) + P(x0, W, [x0 + 14, x0 + 138]) + rueda(x0 + 78) + rueda(x0 + W - 62); else v = cuerpo(x0, W) + P(x0, W, [x0 + 62]) + rueda(x0 + 40) + rueda(x0 + W - 38);
  const techo = motor === 'd' ? '' : `<rect x="${x0 + 58}" y="${y - 13}" width="${Math.min(120, W * .36)}" height="15" rx="6" fill="${MOTOR[motor][1]}" ${S}/>`;
  return `<svg class="dib" viewBox="0 0 460 160" role="img" aria-label="${tr('Dibujo del bus')}"><path d="M0 ${y + h + 19}h460" stroke="${T}" stroke-width="5" stroke-linecap="round" opacity=".18"/>${techo}${v}${largo ? `<text x="${largo === 18 ? x0 + 166 : x0 + W - 16}" y="${y + h - 9}" text-anchor="end" font-size="19" font-weight="900" style="fill:#fff;stroke:none">${num}</text>` : ''}</svg>`;
}
function abre(num) {
  document.querySelector('#flota')?.remove(); const q = modelo(num), h = document.createElement('section'); h.id = 'flota'; h.className = 'hoja'; h.setAttribute('role', 'dialog'); h.setAttribute('aria-label', `Bus ${num}`); const X = '<button class="x" data-x aria-label="Cerrar"><svg viewBox="0 0 24 24"><path d="m6 6 12 12M18 6 6 18"/></svg></button>', web = '<a class="btn w" href="https://dbus.eus/es/la-compania/flota/" target="_blank" rel="noopener noreferrer">Ver la flota en dbus.eus</a>', nu = x => x.toLocaleString(region);
  if (!q) h.innerHTML = `<div class="card">${X}<h2>Bus ${num}</h2><p class="ad">Dbus no tiene este número en la lista de su flota, así que no sabemos qué modelo es.</p>${web}</div>`;
  else { const [n, mo, largo, as, pie, cv, kg, l] = q.m, M = MOTOR[mo], dato = (a, b) => `<div><b translate="no">${a}</b><span>${b}</span></div>`;
    h.innerHTML = `<div class="card">${X}<p class="num">Bus ${num}</p><h2 translate="no">${n}</h2>${q.seguro ? '' : '<p class="ad">Seguramente. Dbus no tiene este número en su lista, pero los de al lado son de este modelo.</p>'}${dibujo(largo, mo, num)}<div class="eti"><em style="--c:${M[1]}">${sv(M[2])}<span>${M[0]}</span></em><em><span>${largo === 18 ? 'Articulado, 18 metros' : largo ? '12 metros' : 'Microbús'}</span></em></div>${as ? `<div class="fic">${dato(as, 'Asientos')}${dato(pie, 'De pie')}${dato(cv, 'Caballos')}${kg ? dato(nu(Math.round(kg / 100) / 10) + ' t', 'Peso vacío') : ''}</div>` : ''}<p class="ad">${!as ? tr('Dbus no publica los asientos ni la potencia de este modelo.') : eu ? `Dbusek honelako ${l.length} ditu bere zerrendan.` : `Dbus tiene ${l.length} como este en su lista.`}</p>${web}</div>`; }
  h.onclick = e => { if (e.target === h || e.target.closest('[data-x]')) h.remove(); }; document.body.append(h); h.querySelector('[data-x]').focus({ preventScroll: true });
}
const BUS = '<rect x="4" y="4" width="16" height="14" rx="3"/><path d="M4 11h16M7.500 18v2M16.500 18v2"/>';
/** el número del bus en su ficha: se toca y cuenta qué modelo es */
window.BideBatFlota = num => /^\d{3}$/.test(num) ? `<button class="nbus" data-flota="${num}" aria-label="${tr('Qué modelo es el bus')} ${num}">${sv(BUS)}<span>Bus ${num}</span>${sv('<path d="m9 6 6 6-6 6"/>', 'fl')}</button>` : '';
document.addEventListener('click', e => { const b = e.target.closest?.('[data-flota]'); if (b) { e.stopPropagation(); e.preventDefault(); abre(b.dataset.flota); } }, true);
