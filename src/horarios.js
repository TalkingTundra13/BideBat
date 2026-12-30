// Todos los horarios: el día entero de cada parada y de cada línea, de los GTFS que el mapa ya descarga.
import { $, esc, X, tr, region } from './comun.js';
const plano = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(), dos = n => String(n).padStart(2, '0');
const chapa = r => `<em class="lin" style="--c:${esc(r.color)};--k:${esc(r.ink)}">${esc(r.n)}</em>`;
const hoy = (d = 0) => { const f = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid', year: 'numeric', month: '2-digit', day: '2-digit' }).format(Date.now()), t = new Date(f + 'T12:00:00Z'); t.setUTCDate(t.getUTCDate() + d); return t.toISOString().slice(0, 10).replaceAll('-', ''); };
const minutoAhora = () => { const [h, m] = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Madrid', hour: '2-digit', minute: '2-digit' }).format(Date.now()).split(':'); return +h * 60 + +m; };
const rotulo = (k, i) => i === 0 ? 'Hoy' : i === 1 ? 'Mañana' : window.Idioma?.eu ? `${['ig.', 'al.', 'ar.', 'az.', 'og.', 'or.', 'lr.'][new Date(`${k.slice(0, 4)}-${k.slice(4, 6)}-${k.slice(6)}T12:00:00Z`).getUTCDay()]} ${+k.slice(6)}` : new Intl.DateTimeFormat(region, { timeZone: 'UTC', weekday: 'short', day: 'numeric' }).format(new Date(`${k.slice(0, 4)}-${k.slice(4, 6)}-${k.slice(6)}T12:00:00Z`));

// minutos desde medianoche a los que sale de una parada; pasadas las 24:00 siguen siendo del mismo día de servicio
export function salidas(N, dia, pats, parada) {
  const s = new Set(N.days[dia] || []), t = new Set();
  for (const p of pats) { const n = p.stops.length - 1; p.stops.forEach((q, k) => { if (q !== parada || k === n) return; for (const g of p.groups) if (s.has(g.s)) for (const v of g.trips) t.add(Math.floor((v.start + v.times[k]) / 60)); }); }
  return [...t].sort((a, b) => a - b);
}
const sentidos = r => { const m = new Map(); for (const p of r.pats) (m.get(p.head) || m.set(p.head, []).get(p.head)).push(p); return m; };
function tabla(l, esHoy) {
  if (!l.length) return '<p class="nada">Ese día no pasa.</p>'; const a = esHoy ? minutoAhora() : -1, sig = l.find(m => m >= a), h = new Map(); for (const m of l) { const k = Math.floor(m / 60); (h.get(k) || h.set(k, []).get(k)).push(m); }
  return `<table>${[...h].map(([k, v]) => `<tr><th scope="row">${dos(k % 24)}</th><td>${v.map(m => `<span class="${m < a ? 'ya' : esHoy && m === sig ? 'sig' : ''}">${dos(m % 60)}</span>`).join('')}</td></tr>`).join('')}</table>`;
}

// El mapa solo lleva las líneas de Euskotren que pasan por San Sebastián; aquí se leen todas. Se guardan un día en el móvil.
const TREN = 'https://opendata.euskadi.eus/transport/moveuskadi/euskotren/gtfs_euskotren.zip'; let completo = null, pidiendo = null, malTren = false;
async function bajaTren() {
  const c = window.caches ? await caches.open('horarios-tren').catch(() => null) : null, ya = await c?.match('/horarios-tren'), dia = hoy(); let b = ya && ya.headers.get('X-Dia') === dia ? await ya.arrayBuffer() : null;
  if (!b) try { const r = await fetch(TREN, { signal: AbortSignal.timeout(60000) }); if (!r.ok) throw new Error(r.status); b = await r.arrayBuffer(); await c?.put('/horarios-tren', new Response(b.slice(0), { headers: { 'X-Dia': dia } })).catch(() => { }); } catch (e) { if (!ya) throw e; b = await ya.arrayBuffer(); }
  return new Promise((si, no) => { const w = new Worker('/trenes.js'); w.onmessage = e => { w.terminate(); e.data.d ? si(e.data.d) : no(new Error(e.data.error)); }; w.onerror = e => { w.terminate(); no(new Error(e.message || 'trenes.js')); }; w.postMessage(b, [b]); });
}
function monta(d, base) { // mismos nombres que en el mapa, y las líneas de San Sebastián delante
  const nom = new Map(); for (const l of [base.stops, base.routes]) for (const x of l) if (x.orig) nom.set(x.orig, x.name); for (const p of base.pats) if (p.orig) nom.set(p.orig, p.head); const pon = s => nom.get(s) || window.Idioma.nombre(s), de = new Map(base.stops.map(s => [s.id, s.name])), rs = new Map(base.routes.map(r => [r.id, r]));
  const stops = d.stops.map(([id, n], i) => ({ i, id, name: de.get(id) || pon(n), orig: n, pats: [] })), routes = d.routes.map(([id, n, name, color, ink], i) => { const r = rs.get(id); return { i, id, n, name: r?.name || pon(name), orig: name, color: r?.color || color || '#5b4b8a', ink: r?.ink || (ink && ink.toUpperCase() !== '#FFFFFF' ? '#1c1646' : '#fff'), casa: !!r, pats: [] }; });
  for (const [r, h, q, g] of d.pats) { const p = { route: routes[r], head: pon(h), stops: q, groups: Object.entries(g).map(([s, v]) => ({ s: +s, trips: v.map(([start, times]) => ({ start, times })) })) }; routes[r].pats.push(p); q.forEach((x, k) => stops[x].pats.push([p, k])); }
  const sorted = [...routes].sort((a, b) => b.casa - a.casa || a.n.localeCompare(b.n, 'es', { numeric: true })); sorted.forEach((r, o) => { r.o = o; }); return { stops, routes, sorted, days: d.dias };
}

export function horarios(M) {
  let hoja = null, pila = [], dia = 0, vista = null; const cierra = () => { hoja?.remove(); hoja = null; pila = []; vista = null; };
  let paraN = null; const datos = m => m.rail && completo && paraN === m.N ? completo : m.N, linea = (n, id) => n.routes.find(r => r.id === id), sitio = (n, id) => n.stops.find(s => s.id === id);
  let crudo = null; function trenes(m) { if (!m.rail || (completo && paraN === m.N)) return; if (crudo) { completo = monta(crudo, m.N); paraN = m.N; return; } if (pidiendo) return; malTren = false; pidiendo = bajaTren().then(d => { crudo = d; }).catch(e => { malTren = true; console.warn('Euskotren', e.message); }).then(() => { pidiendo = null; if (hoja) pinta(); }); }
  const N = () => datos(M.modo()), ve = v => { if (vista) pila.push(vista); vista = v; pinta(true); };
  function pinta(arriba) {
    const m = M.modo(); if (!m?.ready) return cierra(); if (!malTren) trenes(m); const n = datos(m), dias = Array.from({ length: 14 }, (_, i) => hoy(i)).filter(k => n.days[k]), k = dias[Math.min(dia, dias.length - 1)], esHoy = k === hoy(); let t, s = '', c = '';
    const chips = dias.length ? `<div class="dias">${dias.map((q, i) => `<button data-d="${i}" aria-pressed="${q === k}">${rotulo(q, q === hoy() ? 0 : q === hoy(1) ? 1 : 2)}</button>`).join('')}</div>` : '';
    if (vista.t === 'parada') {
      const p = sitio(n, vista.id); if (!p) return cierra(); const g = new Map(); for (const [q] of p.pats) { const id = q.route.i + '|' + q.head; (g.get(id) || g.set(id, new Set()).get(id)).add(q); }
      t = p.name; s = m.rail ? 'Estación de Euskotren' : p.town || (m.lur ? 'Lurraldebus' : 'Parada ' + p.id); c = chips + ([...g.values()].map(q => [...q]).map(q => [q[0], salidas(n, k, q, p.i)]).filter(([, l]) => l.length).sort((a, b) => a[0].route.o - b[0].route.o).map(([q, l]) => `<section><button class="tit" data-l="${esc(q.route.id)}">${chapa(q.route)}<b>${esc(q.head)}</b></button>${tabla(l, esHoy)}</section>`).join('') || '<p class="nada">Ese día no pasa nada por aquí.</p>');
    } else if (vista.t === 'linea') {
      const r = linea(n, vista.id); if (!r) return cierra(); const z = sentidos(r), cab = [...z.keys()]; vista.h = z.has(vista.h) ? vista.h : cab[0]; const pats = z.get(vista.h) || [], orden = []; [...pats].sort((a, b) => b.stops.length - a.stops.length).forEach(p => p.stops.slice(0, -1).forEach(q => orden.includes(q) || orden.push(q))); const pa = orden.find(q => n.stops[q].id === vista.p) ?? orden[0];
      t = `${chapa(r)} ${esc(r.name)}`; s = 'Elige el sentido y la parada'; c = (cab.length > 1 ? `<div class="sen">${cab.map((h, i) => `<button data-h="${i}" aria-pressed="${h === vista.h}">Hacia ${esc(h)}</button>`).join('')}</div>` : `<p class="ad">Hacia ${esc(vista.h || '')}</p>`) + (orden.length ? `<label class="sel"><span>Parada</span><select>${orden.map(q => `<option value="${esc(n.stops[q].id)}"${q === pa ? ' selected' : ''}>${esc(n.stops[q].name)}</option>`).join('')}</select></label>${chips}<section>${tabla(salidas(n, k, pats, pa), esHoy)}</section>` : '<p class="nada">No hay horarios de esta línea.</p>');
    } else { t = 'Todos los horarios'; s = m.w.by; c = `<input type="search" placeholder="Línea, parada o destino" aria-label="Buscar línea, parada o destino" value="${esc(vista.q || '')}"><div class="res"></div>`; }
    if (!hoja) { hoja = document.createElement('section'); hoja.className = 'hoja horas'; hoja.setAttribute('role', 'dialog'); hoja.setAttribute('aria-label', 'Horarios'); hoja.innerHTML = '<div class="card"></div>'; document.body.append(hoja); hoja.addEventListener('click', toca); hoja.addEventListener('input', e => { if (e.target.type === 'search') { vista.q = e.target.value; resultados(); } }); hoja.addEventListener('change', e => { if (e.target.tagName === 'SELECT') { vista.p = e.target.value; pinta(); } }); }
    const y = hoja.scrollTop, x = hoja.querySelector('.dias')?.scrollLeft || 0; hoja.firstChild.innerHTML = `${pila.length ? '<button class="atras" data-atras>‹ Volver</button>' : ''}<button class="x" data-cierra aria-label="Cerrar">${X}</button><h2>${vista.t === 'linea' ? t : esc(t)}</h2><p class="ad">${esc(s)}</p>${c}${m.rail && n === m.N ? `<p class="ad">${malTren ? 'No he podido cargar las líneas de fuera de San Sebastián.' : 'Cargando también las líneas de fuera de San Sebastián…'}</p>` : ''}<p class="pie">Horas programadas de ${esc(m.w.by)}, de Open Data Euskadi. No incluyen retrasos.</p>`; if (!vista.t) resultados(); hoja.scrollTop = arriba ? 0 : y; const d = hoja.querySelector('.dias'); if (d) d.scrollLeft = x;
  }
  function resultados() {
    const m = M.modo(), n = datos(m), q = plano(vista.q || '').trim(), r = n.sorted.filter(l => l.pats.length && (!q || plano([l.n, l.name, l.orig || '', ...l.pats.map(p => p.head)].join(' ')).includes(q))), p = q ? n.stops.filter(a => a.pats.length && plano(`${a.name} ${a.orig || ''} ${a.town || ''} ${a.id}`).includes(q)).sort((a, b) => a.name.localeCompare(b.name, 'es')).slice(0, 60) : [];
    hoja.querySelector('.res').innerHTML = r.map((l, i) => `${l.casa === false && (!i || r[i - 1].casa) ? '<h3>Resto de Euskadi</h3>' : ''}<button class="it" data-l="${esc(l.id)}">${chapa(l)}<span>${esc(l.name)}</span></button>`).join('') + p.map(a => `<button class="it" data-p="${esc(a.id)}"><span>${esc(a.name)}<small>${esc(a.town || (m.rail ? 'Estación' : 'Parada'))}</small></span></button>`).join('') || '<p class="nada">No encuentro nada con ese nombre.</p>';
  }
  function toca(e) {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if ('cierra' in d) cierra(); else if ('atras' in d) { vista = pila.pop(); pinta(true); } else if (d.d) { dia = +d.d; pinta(); } else if (d.h) { vista.h = [...sentidos(linea(N(), vista.id)).keys()][+d.h]; vista.p = undefined; pinta(); } else if (d.l) ve({ t: 'linea', id: d.l }); else if (d.p) ve({ t: 'parada', id: d.p });
  }
  const abre = v => { cierra(); dia = 0; malTren = false; ve(v); };
  const dock = $('#dock'), pon = () => {
    const m = M.modo(), c = dock.querySelector('.card:last-of-type'); let b = dock.querySelector('[data-horarios]'); if (!m?.ready || !c) return b?.remove();
    if (!b) { b = document.createElement('button'); b.className = 'btn'; b.dataset.horarios = ''; b.style.cssText = 'width:100%;min-height:48px;margin-top:11px;font-size:16px'; c.append(b); }
    const s = m.sel?.type, t = tr(s === 'stop' ? 'Todos los horarios de aquí' : s ? 'Todos los horarios de la línea' : 'Todos los horarios'); if (b.textContent !== t) b.textContent = t;
  };
  new MutationObserver(pon).observe(dock, { childList: true, subtree: true }); setInterval(pon, 1500);
  dock.addEventListener('click', e => { if (!e.target.closest('[data-horarios]')) return; e.stopPropagation(); const l = M.modo()?.sel; if (!l) return abre({ t: '' }); if (l.type === 'stop') return abre({ t: 'parada', id: l.t.id }); if (l.type === 'line') return abre({ t: 'linea', id: l.route.id }); const b = l.s.b; abre({ t: 'linea', id: b.route.id, h: b.tr?.pat.head }); }, true);
}
