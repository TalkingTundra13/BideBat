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
// Fotobus (flota.js de la raíz): matrícula, modelo exacto, chasis y fechas de cada uno. Se pide la primera vez que hace falta y se renueva sola cada día.
const FB = new Map(); let cuando = 0, pedido = null; const ESPERA = new Set();
const mete = j => { const m = new Map(); for (const b of j.b) { const a = m.get(b[0]); if (!a || b[6] > a[6] || (b[6] === a[6] && b[5].slice(-4) >= a[5].slice(-4))) m.set(b[0], b); } FB.clear(); for (const [k, v] of m) FB.set(k, v); cuando = j.t; };
export const carga = () => pedido ??= (async () => { for (const u of ['/r/flota', '/flota.json']) try { const r = await fetch(u, { signal: AbortSignal.timeout(15000) }); if (!r.ok) throw new Error(r.status); mete(await r.json()); break; } catch (x) { console.warn('Flota', x.message); } ESPERA.forEach(f => f()); ESPERA.clear(); })();
export const fichaDe = num => FB.get(String(num)) || null, activos = m => [...FB.values()].filter(b => b[6] && b[2] === m).length;
/** el modelo de un número: lo que dice Fotobus, con las plazas y la potencia de Dbus. seguro es false si no está en ninguna lista pero cae entre dos del mismo modelo */
export function modelo(num) {
  const n = /^\d{3}$/.test(String(num).trim()) ? +num : 0; if (!n) return null; const b = fichaDe(n), d = DE.get(n);
  if (b) { const x = `${b[2]} ${b[3]}`, carrocero = b[3] && !/^MAN|^Irizar|^Solaris/.test(b[2]); // si la carrocería es de otra marca, manda ella y el chasis va aparte
    const mo = d?.[1] || (/hybrid/i.test(x) ? 'h' : /electric|i2e|ie tram|eCitaro|7900E|\bE\b/i.test(x) ? 'e' : 'd'), largo = d ? d[2] : /Sprinter|In-Urban|Tatoo/.test(x) ? 0 : /\b18\b|NG\d|A23|A24|O405G|Delfos|Diana/.test(x) ? 18 : /NM\d/.test(x) ? 10 : 12;
    const corto = b[2].replace(/^MAN (A\d\d|\d\dC) /, 'MAN ').replace(/ (N[LG]\d+[A-Z]?)\b/, '').replace(/(\d\d) E$/, '$1E').replace('hybrid', 'Hybrid'); return { m: [carrocero ? b[2] : d?.[0] || corto, mo, largo, ...(d ? d.slice(3, 7) : [0, 0, 0, 0]), d?.[7] || []], seguro: true, b }; }
  if (d) return { m: d, seguro: true }; let a = 0, c = 0; for (let i = 1; i < 5; i++) { if (!a && DE.has(n - i)) a = n - i; if (!c && DE.has(n + i)) c = n + i; } return a && c && DE.get(a) === DE.get(c) ? { m: DE.get(a), seguro: false } : null;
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
const MESES = f => { const [m, a] = f.includes('.') ? f.split('.') : ['', f]; return m ? new Intl.DateTimeFormat(region, { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(Date.UTC(+a, m - 1, 15)) : a; }, esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
function abre(num) {
  document.querySelector('#flota')?.remove(); const h = document.createElement('section'); h.id = 'flota'; h.className = 'hoja'; h.setAttribute('role', 'dialog'); h.setAttribute('aria-label', `Bus ${num}`); const X = '<button class="x" data-x aria-label="Cerrar"><svg viewBox="0 0 24 24"><path d="m6 6 12 12M18 6 6 18"/></svg></button>', nu = x => x.toLocaleString(region);
  const pinta = () => { const q = modelo(num); if (!q) { h.innerHTML = `<div class="card">${X}<h2>Bus ${num}</h2><p class="ad">${cuando ? 'Este número no está en ninguna lista de la flota, así que no sabemos qué modelo es.' : 'Buscando este bus…'}</p></div>`; return; }
    const [n, mo, largo, as, pie, cv, kg] = q.m, M = MOTOR[mo], b = q.b, dato = (a, t) => `<div><b translate="no">${a}</b><span>${t}</span></div>`, fila = (t, v) => v ? `<p class="dato"><span>${t}</span><b translate="no">${v}</b></p>` : '', iguales = b ? activos(b[2]) : 0;
    h.innerHTML = `<div class="card">${X}<p class="num">Bus ${num}</p><h2 translate="no">${esc(n)}</h2>${q.seguro ? '' : '<p class="ad">Seguramente. Este número no está en las listas, pero los de al lado son de este modelo.</p>'}${dibujo(largo, mo, num)}<div class="eti"><em style="--c:${M[1]}">${sv(M[2])}<span>${M[0]}</span></em><em><span>${largo === 18 ? 'Articulado, 18 metros' : largo === 12 ? '12 metros' : largo ? 'Midibús' : 'Microbús'}</span></em>${b?.[1] ? `<em class="mat" aria-label="${tr('Matrícula')} ${esc(b[1])}"><i>E</i><span translate="no">${esc(b[1])}</span></em>` : ''}</div>${as ? `<div class="fic">${dato(as, 'Asientos')}${dato(pie, 'De pie')}${dato(cv, 'Caballos')}${kg ? dato(nu(Math.round(kg / 100) / 10) + ' t', 'Peso vacío') : ''}</div>` : ''}${b ? fila('Modelo exacto', esc(b[2])) + fila('Chasis', esc(b[3])) + fila('Fabricado', b[4] && MESES(b[4])) + fila('En servicio desde', b[5] && MESES(b[5])) + (b[6] ? fila('Iguales en activo', iguales > 1 ? iguales : '') : '<p class="ad">Fotobus lo da por retirado.</p>') : ''}${b?.[7] ? `<a class="btn" href="${esc(b[7])}" target="_blank" rel="noopener noreferrer">Ver una foto</a>` : ''}<p class="fue">${tr('Datos:')} <a href="https://fotobus.msk.ru/depot/23799" target="_blank" rel="noopener noreferrer">Fotobus</a>${cuando ? ` (${new Date(cuando).toLocaleDateString(region, { day: 'numeric', month: 'short', year: 'numeric' })})` : ''} ${eu ? 'eta' : 'y'} <a href="https://dbus.eus/es/la-compania/flota/" target="_blank" rel="noopener noreferrer">dbus.eus</a></p></div>`; };
  h.onclick = e => { if (e.target === h || e.target.closest('[data-x]')) h.remove(); }; pinta(); document.body.append(h); if (!cuando) { ESPERA.add(() => h.isConnected && pinta()); carga(); } h.querySelector('[data-x]').focus({ preventScroll: true });
}
const BUS = '<rect x="4" y="4" width="16" height="14" rx="3"/><path d="M4 11h16M7.500 18v2M16.500 18v2"/>';
/** el número del bus en su ficha: se toca y cuenta qué modelo es */
window.BideBatFlota = num => /^\d{3}$/.test(num) ? carga() && `<button class="nbus" data-flota="${num}" aria-label="${tr('Qué modelo es el bus')} ${num}">${sv(BUS)}<span>Bus ${num}</span>${sv('<path d="m9 6 6 6-6 6"/>', 'fl')}</button>` : '';
document.addEventListener('click', e => { const b = e.target.closest?.('[data-flota]'); if (b) { e.stopPropagation(); e.preventDefault(); abre(b.dataset.flota); } }, true);
