// La Tierra redonda con los aviones de todo el mundo. OpenSky da el mundo entero de una vez;
// si no responde o se acaba su cupo diario, se recorre por zonas con adsb.fi (una petición por segundo como mucho).
import { geoOrthographic, geoPath, geoGraticule10 } from 'd3-geo';
import { feature, mesh } from 'topojson-client';
import T110 from './tierra-110m.topo';
import T50 from './tierra-50m.topo';
import ZONAS from './zonas.json';
import * as busca from './busca.js';
import { alternaAvion, botonAvion, completaAvion } from './directo.js';
import { $, esc, num, baja, ficha, nombre, ICO, X, pideRuta, rutas, calma } from './comun.js';

const FI = 'https://opendata.adsb.fi/api/', CIELO = 'https://opensky-network.org/api/states/all';
const CASA = [-1.981, 43.3183], RAD = Math.PI / 180, PASO = 1150, CADA_MUNDO = 120e3, CADUCA = 420e3, INK = '#1c1646';
const SITIOS = [['San Sebastián', ...CASA, 0], ['Madrid', -3.7, 40.42, 2], ['Londres', -.13, 51.5, 2], ['París', 2.35, 48.86, 3.5], ['Roma', 12.5, 41.9, 2.5], ['Berlín', 13.4, 52.52, 3], ['Moscú', 37.62, 55.75, 1.6], ['Estambul', 28.98, 41.01, 2], ['El Cairo', 31.24, 30.04, 1.6], ['Lagos', 3.4, 6.5, 1.8], ['Nairobi', 36.82, -1.29, 1.8], ['Johannesburgo', 28.05, -26.2, 1.6], ['Dubái', 55.27, 25.2, 1.8], ['Delhi', 77.2, 28.6, 1.6], ['Bangkok', 100.5, 13.75, 1.8], ['Pekín', 116.4, 39.9, 1.6], ['Tokio', 139.7, 35.68, 1.6], ['Singapur', 103.8, 1.35, 2], ['Sídney', 151.2, -33.87, 1.6], ['Nueva York', -74, 40.7, 1.6], ['Los Ángeles', -118.24, 34.05, 1.6], ['Ciudad de México', -99.13, 19.43, 1.8], ['Bogotá', -74.07, 4.71, 1.8], ['São Paulo', -46.63, -23.55, 1.6], ['Buenos Aires', -58.4, -34.6, 1.8], ['Bilbao', -2.93, 43.26, 14], ['Barcelona', 2.17, 41.39, 5], ['Lisboa', -9.14, 38.72, 4], ['Biarritz', -1.56, 43.48, 24], ['Burdeos', -.58, 44.84, 10], ['Sevilla', -5.98, 37.39, 6], ['Zaragoza', -.88, 41.65, 10], ['Vitoria', -2.67, 42.85, 24], ['Pamplona', -1.64, 42.81, 24]];

export function creaMundo({ alAbrir, alCerrar, verCerca }) {
  const css = document.createElement('style'); css.textContent = `
#mun{position:fixed;inset:0;z-index:99990;background:radial-gradient(#fff 1px,transparent 1.6px) 0 0/83px 97px,radial-gradient(#ffe9a8 1.2px,transparent 1.8px) 31px 47px/127px 113px,#17113a}.negro #mun{background:#000}
#mun canvas{position:absolute;inset:0;width:100%;height:100%;touch-action:none;display:block}
#mun .cab{position:absolute;left:16px;top:calc(var(--t) + 12px);right:80px;pointer-events:none}#mun h1{color:#fff}
#mun .ch{display:inline-flex;align-items:center;gap:7px;margin-top:14px;padding:6px 12px 4px;background:var(--paper);color:var(--fg);border:3px solid var(--ink);border-radius:99px;font-size:14px;font-weight:700;font-variant-numeric:tabular-nums}#mun .ch i{width:11px;height:11px;border-radius:50%;background:var(--grn);margin-top:-2px}#mun .ch.off i{background:var(--red)}
#mun .bt2{position:absolute;right:14px;top:calc(var(--t) + 14px);display:grid;gap:9px}#mun .bt2 button{width:50px;height:50px;border-radius:17px;border:3px solid var(--ink);background:var(--azul);box-shadow:0 4px 0 var(--ink);display:grid;place-items:center}#mun .bt2 svg{stroke:#fff}
#mun .abajo{position:absolute;left:12px;right:12px;bottom:calc(var(--b) + 12px);max-width:440px;margin:auto}
#mun .pie0{font-size:12px;font-weight:600;color:#d6cff5;text-align:center;line-height:1.3;margin-top:9px}#mun .cerca{width:100%}
#mun .busq{position:absolute;left:12px;right:12px;top:calc(var(--t) + 12px);max-width:440px;margin:auto}#mun .busq h2{margin-bottom:10px}#mun .busq label{display:flex;align-items:center;gap:10px;margin-top:8px;font-weight:800;font-size:15px}#mun .busq label span{width:52px;flex:none}#mun .busq input{flex:1;min-width:0;height:48px;border:3px solid var(--ink);border-radius:15px;padding:4px 13px 0;font-weight:700;font-size:16px;background:var(--field);color:var(--fg);user-select:text;-webkit-user-select:text}.negro #mun .busq input{border-color:#38383e}#mun .busq .mal{color:var(--red);font-weight:700;font-size:14px;margin-top:9px}
#mun .lis{max-height:32vh;overflow-y:auto;overscroll-behavior:contain;touch-action:pan-y;margin-top:4px}#mun .lis .it em{font-size:13px}`; document.head.append(css);
  const caja = document.createElement('section'); caja.id = 'mun'; caja.hidden = true; caja.setAttribute('aria-label', 'Aviones del mundo');
  caja.innerHTML = `<canvas></canvas><div class="cab"><h1><span data-t="Todo el">Todo el</span> <span data-t="mundo">mundo</span></h1><div class="ch" role="status"><i></i><b>Buscando aviones…</b></div></div><div class="bt2"><button data-m="x" aria-label="Volver al mapa de San Sebastián">${X}</button><button data-m="busca" aria-label="Buscar vuelos"><svg viewBox="0 0 24 24"><circle cx="10.5" cy="10.5" r="6"/><path d="m15 15 5.5 5.5"/></svg></button><button data-m="casa" aria-label="Centrar en San Sebastián"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="6.5"/><circle cx="12" cy="12" r="1.6"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3"/></svg></button><button data-m="todo" aria-label="Ver la Tierra entera"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.500c5 5 5 12 0 17M12 3.500c-5 5-5 12 0 17"/></svg></button></div><div class="abajo"></div><form class="busq" hidden><div class="card"><button type="button" class="x" data-m="nobusca" aria-label="Cerrar">${X}</button><h2>Buscar vuelos</h2><label><span>Desde</span><input name="de" placeholder="País, ciudad o aeropuerto" autocomplete="off" enterkeyhint="search"></label><label><span>Hasta</span><input name="a" placeholder="País, ciudad o aeropuerto" autocomplete="off" enterkeyhint="search"></label><label><span>Vuelo</span><input name="v" placeholder="O su número: IB436" autocomplete="off" autocapitalize="characters" enterkeyhint="search"></label><p class="mal" hidden role="alert"></p><div class="two"><button class="btn go">Buscar</button></div></div></form>`.replaceAll('3.500', '3.5');
  document.body.append(caja);
  const lienzo = caja.querySelector('canvas'), g = lienzo.getContext('2d'), fondo = document.createElement('canvas'), f = fondo.getContext('2d'), chapa = caja.querySelector('.ch'), abajo = caja.querySelector('.abajo');

  let abierto = false, W = 1, H = 1, D = 1, R0 = 1, lon = CASA[0], lat = 25, zoom = 1, vuelo = null, inercia = null, tocado = 0, elegido = null, sigue = false, sucio = true, fino = false, pintado = 0;
  const aviones = new Map(), geos = {};
  const geo = k => geos[k] ??= (() => { const t = JSON.parse(k === 'fino' ? T50 : T110), o = t.objects.countries; return { tierra: feature(t, t.objects.land), bordes: mesh(t, o, (a, b) => a !== b) }; })();
  const proy = geoOrthographic().clipAngle(90).precision(.6), camino = geoPath(proy, f), camino2 = geoPath(proy, g), malla = geoGraticule10();
  const cy = () => H * (elegido || filtro ? .37 : .47), tope = () => 9000 / R0;

  // --- datos: cada avión guarda su última posición real y desde ahí sigue recto
  function mete(d) {
    const a = aviones.get(d.hex); if (a && a.t > d.t) return;
    if (!a) aviones.set(d.hex, d); else { for (const k of ['flight', 'r', 'tipo', 'pais']) if (!d[k]) delete d[k]; Object.assign(a, d); }
  }
  const deCielo = (s, ahora) => { if (typeof s[5] !== 'number' || typeof s[6] !== 'number') return; const v = s[9] || 0; mete({ hex: s[0], flight: (s[1] || '').trim(), pais: s[2] || '', lon: s[5], lat: s[6], suelo: !!s[8], alt: Math.max(0, s[7] ?? s[13] ?? 0), g: v, kmh: v * 3.6, r0: s[10] || 0, vs: s[11] || 0, emerg: ['7500', '7600', '7700'].includes(s[14]), t: Math.min(ahora, (s[3] || ahora / 1000) * 1000) }); };
  const deFi = (d, ahora) => { if (!d.hex || typeof d.lat !== 'number' || typeof d.lon !== 'number') return; const suelo = d.alt_baro === 'ground', pies = suelo ? 0 : typeof d.alt_baro === 'number' ? d.alt_baro : d.alt_geom ?? 0, v = (d.gs || 0) * .514444; mete({ hex: d.hex, flight: (d.flight || '').trim(), r: d.r || '', tipo: d.desc || d.t || '', lon: d.lon, lat: d.lat, suelo, alt: Math.max(0, pies * .3048), g: v, kmh: v * 3.6, r0: d.track ?? d.true_heading ?? 0, vs: (d.baro_rate ?? d.geom_rate ?? 0) * .00508, emerg: !!d.emergency && d.emergency !== 'none' || ['7500', '7600', '7700'].includes(d.squawk), t: ahora - (d.seen_pos || 0) * 1000 }); };
  function ahi(a, ahora) { const s = a.suelo ? 0 : Math.max(0, (ahora - a.t) / 1000) * a.g / 6371000 / RAD; a.la = Math.max(-89, Math.min(89, a.lat + s * Math.cos(a.r0 * RAD))); a.lo = a.lon + s * Math.sin(a.r0 * RAD) / Math.cos(a.la * RAD); }

  let cieloEn = 0, cieloBien = 0, cieloNo = 0, cieloYa = false, cieloFallo = false, fiFallo = false, fiLibre = 0, hexEn = 0, zonaEn = 0, ocupada = false, visto = 0;
  const zonas = ZONAS.map(([la, lo, n]) => ({ la, lo, n, peso: Math.sqrt(n + .3), en: 0 })), total = ZONAS.reduce((a, z) => a + z[2], 0);
  async function cielo() {
    const t = Date.now(); if (cieloYa || t < cieloNo || t - cieloEn < CADA_MUNDO) return; cieloYa = true; cieloEn = t;
    try { const j = await baja(CIELO, 30000), ahora = Date.now(); if (!j.states?.length) throw new Error('vacío'); for (const s of j.states) deCielo(s, ahora); cieloBien = ahora; cieloFallo = false; sucio = true; }
    catch (e) { cieloFallo = true; cieloNo = Date.now() + (e.status === 429 ? 3600e3 : 300e3); console.warn('OpenSky', e.message); }
    cieloYa = false; estado();
  }
  const lejos = (la, lo) => Math.acos(Math.min(1, Math.max(-1, Math.sin(la * RAD) * Math.sin(lat * RAD) + Math.cos(la * RAD) * Math.cos(lat * RAD) * Math.cos((lo - lon) * RAD)))) / RAD;
  const barre = () => Date.now() - cieloBien > 300e3;
  function siguiente() {
    const t = Date.now(), a = aviones.get(elegido);
    if (a && t - hexEn > 10e3) { hexEn = t; return 'v2/hex/' + encodeURIComponent(a.hex.replace('~', '')); }
    if (zoom >= 4 && t - zonaEn > 6e3) { zonaEn = t; return `v3/lat/${lat.toFixed(2)}/lon/${lon.toFixed(2)}/dist/250`; }
    if (!barre()) return null;
    let m = null, n = -1; for (const z of zonas) { const e = z.en ? Math.min(600, (t - z.en) / 1000) : 3000, p = e < 100 ? 0 : z.peso * e * (lejos(z.la, z.lo) < 50 ? 3 : 1); if (p > n) { n = p; m = z; } }
    if (n <= 0) return null; if (!m.en) visto += m.n; m.en = t; return `v3/lat/${m.la}/lon/${m.lo}/dist/250`;
  }
  async function trabaja() {
    if (!abierto || document.hidden) return; cielo();
    if (ocupada || Date.now() < fiLibre) return; const u = siguiente(); if (!u) return; ocupada = true; fiLibre = Date.now() + PASO;
    try { const j = await baja(FI + u), ahora = Date.now(); for (const d of j.ac || []) deFi(d, ahora); fiFallo = false; sucio = true; }
    catch (e) { if (e.status !== 404) { fiFallo = true; fiLibre = Date.now() + (e.status === 429 || e.status === 403 ? 60e3 : 5e3); console.warn('adsb.fi', e.message); } }
    ocupada = false;
  }
  function estado() {
    if (!abierto) return; const t = Date.now(); for (const a of aviones.values()) if (t - a.t > CADUCA) { aviones.delete(a.hex); if (a.hex === elegido) elige(null); }
    cumple(); const roto = fiFallo && barre(), n = aviones.size; chapa.classList.toggle('off', roto);
    const pc = Math.floor(visto / total * 100), falta = barre() && pc < 98 ? ` · ${pc} %` : '';
    chapa.lastChild.textContent = roto ? (n ? `${num(n)} aviones, sin conexión` : 'Sin conexión con los aviones') : n ? `${num(n)} aviones en directo${falta}` : 'Buscando aviones…'; tarjeta();
  }
  // --- búsqueda: solo se ven los aviones que están volando y cumplen
  const form = caja.querySelector('.busq'), mal = form.querySelector('.mal'); let filtro = null, turnoB = 0;
  const deVuelo = a => a.rv === a.flight ? a.ru : (a.rv = a.flight, a.ru = busca.ruta(a.flight));
  function cumple() { if (!filtro) return; filtro.hay = new Set(); for (const a of aviones.values()) if (filtro.v ? (a.flight || '').includes(filtro.v) || a.r?.replace('-', '') === filtro.v : !a.suelo && busca.casa(deVuelo(a), filtro.de, filtro.a)) filtro.hay.add(a.hex); }
  const muestraForm = si => { form.hidden = !si; caja.querySelector('.cab').hidden = caja.querySelector('.bt2').hidden = si; if (!si) document.activeElement?.blur(); };
  async function buscaVuelos() {
    const [de, a, v] = ['de', 'a', 'v'].map(k => form.elements[k].value.trim()), fallo = t => { mal.textContent = t; mal.hidden = !t; }, mio = ++turnoB; fallo('');
    if (!de && !a && !v) return fallo('Escribe de dónde sale, a dónde va o el número de vuelo.');
    try { await busca.carga(); } catch (e) { console.warn('rutas', e.message); return fallo('No he podido abrir las rutas. Cierra la app y vuelve a intentarlo.'); }
    let f; if (v) { const c = await busca.indicativo(v); f = { v: c, t: `con «${v.toUpperCase()}»` }; }
    else { const D = busca.lugar(de), A = busca.lugar(a); if (!D) return fallo(`No conozco «${de}».`); if (!A) return fallo(`No conozco «${a}».`); f = { de: D.si, a: A.si, t: [D.t && 'de ' + D.t, A.t && 'a ' + A.t].filter(Boolean).join(' ') }; }
    if (mio !== turnoB || !abierto) return; filtro = f; cumple(); elige(null); muestraForm(false); estado(); encuadra();
  }
  function encuadra() { // que quepan todos los encontrados
    const l = [...filtro.hay].map(h => aviones.get(h)).filter(Boolean); if (!l.length) return; const ahora = Date.now(); let x = 0, y = 0, z = 0;
    for (const a of l) { ahi(a, ahora); const c = Math.cos(a.la * RAD); x += c * Math.cos(a.lo * RAD); y += c * Math.sin(a.lo * RAD); z += Math.sin(a.la * RAD); }
    const lo = Math.atan2(y, x) / RAD, la = Math.atan2(z, Math.hypot(x, y)) / RAD, [l0, a0] = [lon, lat]; lon = lo; lat = la; const m = Math.max(4, ...l.map(a => lejos(a.la, a.lo))); lon = l0; lat = a0; vuela(lo, Math.max(-80, Math.min(80, la)), Math.max(1, Math.min(8, .8 / Math.sin(Math.min(89, m) * RAD))));
  }
  form.addEventListener('submit', e => { e.preventDefault(); buscaVuelos(); });
  let hecho = '';
  function tarjeta() {
    const a = aviones.get(elegido), fu = cieloFallo && barre() ? 'Datos: adsb.fi, zona a zona. OpenSky ahora no responde.' : 'Datos: OpenSky y adsb.fi'; let h;
    if (a) { ahi(a, Date.now()); h = `<div class="card" id="mfi">${ficha(a, 6371 * Math.acos(Math.min(1, Math.sin(a.la * RAD) * Math.sin(CASA[1] * RAD) + Math.cos(a.la * RAD) * Math.cos(CASA[1] * RAD) * Math.cos((a.lo - CASA[0]) * RAD))), 'km a San Sebastián')}<p class="pie">${fu} · Rutas: adsbdb.com, orientativas</p>${botonAvion(a)}</div>`; }
    else if (filtro) {
      const l = [...filtro.hay].map(k => aviones.get(k)).filter(Boolean).sort((p, q) => nombre(p).localeCompare(nombre(q))), r = p => { const t = deVuelo(p); return t ? esc(busca.largo(t)) : esc(p.tipo || 'Ruta desconocida'); };
      h = `<div class="card"><button class="x" data-m="quita" aria-label="Quitar la búsqueda">${X}</button><h2>${l.length} ${l.length === 1 ? 'vuelo' : 'vuelos'} ${esc(filtro.t)}</h2><div class="lis">${l.slice(0, 150).map(p => `<button class="it" data-h="${esc(p.hex)}"><em style="--c:#ffd21f">${esc((p.flight || '').slice(0, 3) || '?')}</em><span>${esc(nombre(p))}<small>${r(p)}</small></span></button>`).join('') || '<p class="emp">Ahora no veo ninguno en el aire. Si aparece uno, saldrá aquí.</p>'}</div><p class="pie0" style="color:var(--mut)">Solo los que vuelan ahora. Rutas: Virtual Radar Server, orientativas.</p><button class="btn cerca" data-m="busca" style="margin-top:10px">Cambiar la búsqueda</button></div>`;
    }
    else h = `<button class="btn cerca" data-m="cerca">Ver los que hay cerca de San Sebastián</button><p class="pie0">${fu}<br>Mapa: Natural Earth</p>`;
    if (h !== hecho) { hecho = h; const y = abajo.querySelector('.lis')?.scrollTop || 0; abajo.innerHTML = h; const s = abajo.querySelector('.lis'); if (s) s.scrollTop = y; }
  }
  function elige(h, ir = true) {
    elegido = h; hexEn = 0; sigue = false; sucio = true; tarjeta(); const a = aviones.get(h); if (!a) return; pideRuta(a, () => { sucio = true; completaAvion(a); tarjeta(); });
    if (ir) { ahi(a, Date.now()); vuela(a.lo, a.la, Math.max(zoom, 3), () => sigue = true); }
  }
  function vuela(lo, la, z, fin) { inercia = null; const d = ((lo - lon) % 360 + 540) % 360 - 180; if (calma) { lon = lo; lat = la; zoom = z; sucio = true; fin?.(); return; } vuelo = { t: performance.now(), a: [lon, lat, Math.log(zoom)], b: [lon + d, la, Math.log(z)], fin }; }

  // --- dibujo
  function talla() { W = innerWidth; H = innerHeight; D = Math.min(2, devicePixelRatio || 1); for (const c of [lienzo, fondo]) { c.width = W * D; c.height = H * D; } R0 = Math.min(W, H * .62) * .46; zoom = Math.min(zoom, tope()); sucio = true; }
  const iconos = new Map();
  function icono(px, color) { // una tira con el avión girado en 48 direcciones
    const k = px + color; if (iconos.has(k)) return iconos.get(k); const n = Math.ceil(px * D * 1.3), c = document.createElement('canvas'); c.width = n * 48; c.height = n; const q = c.getContext('2d'), e = px * D / 24;
    const p = new Path2D('M0-11C1.2-11 1.9-9.5 1.9-7.5V-3.2L10.5 2.5V5L1.9 2.4V7.2L4.6 9.3V11.2L0 10L-4.6 11.2V9.3L-1.9 7.2V2.4L-10.5 5V2.5L-1.9-3.2V-7.5C-1.9-9.5-1.2-11 0-11Z');
    for (let i = 0; i < 48; i++) { q.setTransform(e, 0, 0, e, n * (i + .5), n / 2); q.rotate(i / 48 * 2 * Math.PI); q.lineJoin = 'round'; q.lineWidth = px < 13 ? 4.5 : 3; q.strokeStyle = INK; q.stroke(p); q.fillStyle = color; q.fill(p); }
    if (iconos.size > 40) iconos.clear(); const r = { c, n }; iconos.set(k, r); return r;
  }
  function pintaFondo(detalle) {
    const R = R0 * zoom, X0 = W / 2, Y0 = cy(), c = document.documentElement.classList, col = c.contains('negro') ? ['#0b1a2b', '#1f5a3a', '#4c8f69', '#ffffff14'] : c.contains('dark') ? ['#2a4fa8', '#3fa06a', '#1c1646', '#ffffff1c'] : ['#5fd0f5', '#a5e36b', '#1c1646', '#ffffff55'];
    proy.rotate([-lon, -lat]).scale(R).translate([X0, Y0]).clipExtent([[-20, -20], [W + 20, H + 20]]);
    f.setTransform(D, 0, 0, D, 0, 0); f.clearRect(0, 0, W, H); f.lineJoin = 'round';
    f.beginPath(); f.arc(X0, Y0, R, 0, 7); f.fillStyle = col[0]; f.fill();
    f.beginPath(); camino(malla); f.strokeStyle = col[3]; f.lineWidth = 1; f.stroke();
    const G = geo(detalle ? 'fino' : 'grueso'); f.beginPath(); camino(G.tierra); f.fillStyle = col[1]; f.fill(); f.strokeStyle = col[2]; f.lineWidth = 1.6; f.stroke();
    f.beginPath(); camino(G.bordes); f.globalAlpha = .4; f.lineWidth = 1; f.stroke(); f.globalAlpha = 1;
    f.beginPath(); f.arc(X0, Y0, R, 0, 7); f.strokeStyle = INK; f.lineWidth = 4; f.stroke();
    if (zoom < 3) { const s = f.createRadialGradient(X0 - R * .35, Y0 - R * .4, R * .2, X0, Y0, R); s.addColorStop(0, '#ffffff22'); s.addColorStop(.6, '#ffffff00'); s.addColorStop(1, '#1c164666'); f.fillStyle = s; f.fill(); }
  }
  let vista = [];
  function dibuja() {
    const ahora = Date.now(), R = R0 * zoom, X0 = W / 2, Y0 = cy(), s0 = Math.sin(lat * RAD), c0 = Math.cos(lat * RAD);
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, lienzo.width, lienzo.height); g.drawImage(fondo, 0, 0); g.setTransform(D, 0, 0, D, 0, 0);
    const pon = (lo, la) => { const l = (lo - lon) * RAD, s = Math.sin(la * RAD), c = Math.cos(la * RAD), k = Math.cos(l); if (s0 * s + c0 * c * k < .02) return null; const x = X0 + R * c * Math.sin(l), y = Y0 - R * (c0 * s - s0 * c * k); return x < -20 || y < -20 || x > W + 20 || y > H + 20 ? null : [x, y]; };
    const e = aviones.get(elegido), ru = e && rutas.get(e.flight);
    if (ru) { g.beginPath(); camino2({ type: 'LineString', coordinates: [[ru.de.longitude, ru.de.latitude], [ru.a.longitude, ru.a.latitude]] }); g.lineCap = 'round'; g.strokeStyle = INK; g.lineWidth = 6; g.stroke(); g.strokeStyle = '#ff4d6d'; g.lineWidth = 3; g.stroke(); }
    const letra = (t, x, y, px, col = '#fff') => { g.font = `800 ${px}px 'Grandstander Variable',sans-serif`; g.textAlign = 'center'; g.lineJoin = 'round'; g.strokeStyle = INK; g.lineWidth = 4; g.strokeText(t, x, y); g.fillStyle = col; g.fillText(t, x, y); };
    const px = Math.round(Math.min(26, (filtro ? 13 : 8) + 5 * Math.log2(Math.max(1, zoom)))), ic = icono(px, '#ffd21f'), it = icono(px, '#cfc8e6'), n = ic.n, m = n / 2 / D; vista = [];
    g.setTransform(1, 0, 0, 1, 0, 0);
    for (const a of aviones.values()) {
      if (filtro ? !filtro.hay.has(a.hex) && a !== e : a.suelo && zoom < 6 && a !== e) continue; ahi(a, ahora);
      const l = (a.lo - lon) * RAD, p = a.la * RAD, s = Math.sin(p), c = Math.cos(p), k = Math.cos(l); if (s0 * s + c0 * c * k < .02) continue;
      const sl = Math.sin(l), x = X0 + R * c * sl, y = Y0 - R * (c0 * s - s0 * c * k); if (x < -20 || y < -20 || x > W + 20 || y > H + 20) continue;
      const h = a.r0 * RAD, dp = Math.cos(h), dl = Math.sin(h) / c, dx = -s * dp * sl + c * k * dl, dy = c0 * c * dp + s0 * s * dp * k + s0 * c * sl * dl;
      const i = Math.round(Math.atan2(dx, dy) / (2 * Math.PI) * 48 + 48) % 48; vista.push(a, x, y); if (a === e) { a.i = i; continue; }
      const q = a.suelo ? it : ic; g.drawImage(q.c, i * n, 0, n, n, Math.round((x - m) * D), Math.round((y - m) * D), n, n);
    }
    g.setTransform(D, 0, 0, D, 0, 0);
    const casa = pon(...CASA); if (casa) { g.beginPath(); g.arc(...casa, 6, 0, 7); g.fillStyle = '#ff4d6d'; g.fill(); g.strokeStyle = INK; g.lineWidth = 3; g.stroke(); }
    for (const [t, lo, la, z] of SITIOS) if (zoom >= z) { const p = pon(lo, la); if (p) { if (z) { g.beginPath(); g.arc(...p, 3, 0, 7); g.fillStyle = '#fff'; g.fill(); g.strokeStyle = INK; g.lineWidth = 2; g.stroke(); } letra(t, p[0], p[1] - 11, z ? 12.5 : 14); } }
    if (ru) for (const q of [ru.de, ru.a]) { const p = pon(q.longitude, q.latitude); if (p) { g.beginPath(); g.arc(...p, 5, 0, 7); g.fillStyle = '#ff4d6d'; g.fill(); g.strokeStyle = INK; g.lineWidth = 2.5; g.stroke(); letra(q.iata_code || q.icao_code, p[0], p[1] + 19, 13, '#ffc2cd'); } }
    if (zoom > 7 && vista.length < 240) for (let i = 0; i < vista.length; i += 3) if (vista[i] !== e) letra(vista[i].flight || vista[i].r || '', vista[i + 1], vista[i + 2] + px * .5 + 13, 11);
    const v = vista.indexOf(e); if (e && v >= 0) { const q = icono(px + 14, '#ff4d6d'); g.drawImage(q.c, e.i * q.n, 0, q.n, q.n, vista[v + 1] - q.n / 2 / D, vista[v + 2] - q.n / 2 / D, q.n / D, q.n / D); letra(e.flight || e.r || e.hex.toUpperCase(), vista[v + 1], vista[v + 2] + px * .5 + 24, 14, '#ffd21f'); }
  }
  function cuadro(ms) {
    if (!abierto) return; requestAnimationFrame(cuadro);
    if (vuelo) { const k = Math.min(1, (ms - vuelo.t) / 900), q = k * k * (3 - 2 * k), [a, b] = [vuelo.a, vuelo.b]; lon = a[0] + (b[0] - a[0]) * q; lat = a[1] + (b[1] - a[1]) * q; zoom = Math.exp(a[2] + (b[2] - a[2]) * q); sucio = true; tocado = ms; if (k >= 1) { const h = vuelo.fin; vuelo = null; h?.(); } }
    else if (inercia) { const dt = Math.min(50, ms - inercia.t); inercia.t = ms; mueve(inercia.x * dt, inercia.y * dt); const r = Math.exp(-dt / 260); inercia.x *= r; inercia.y *= r; tocado = ms; if (Math.hypot(inercia.x, inercia.y) < .02) inercia = null; }
    else if (sigue && aviones.has(elegido) && ms - pintado > 90) { const a = aviones.get(elegido); ahi(a, Date.now()); const d = ((a.lo - lon) % 360 + 540) % 360 - 180, p = Math.hypot(d, a.la - lat) * RAD * R0 * zoom; if (p > 1.5) { lon += d * .3; lat += (a.la - lat) * .3; sucio = true; } }
    const detalle = zoom > 2.2 && ms - tocado > 180; if (detalle !== fino) sucio = true;
    if (sucio) { fino = detalle; sucio = false; pintaFondo(detalle); dibuja(); pintado = ms; } else if (ms - pintado > (zoom > 8 ? 60 : zoom > 3 ? 200 : 600)) { dibuja(); pintado = ms; }
  }

  // --- gestos: un dedo la gira, dos la acercan
  const dedos = new Map(); let antes = null, toque = null, ultToque = null, vel = null;
  function mueve(dx, dy) { const q = 1 / (R0 * zoom) / RAD; lon -= dx * q / Math.max(.25, Math.cos(lat * RAD)); lat = Math.max(-85, Math.min(85, lat + dy * q)); lon = ((lon + 540) % 360 + 360) % 360 - 180; sucio = true; }
  const acerca = z => { zoom = Math.max(.75, Math.min(tope(), z)); sucio = true; };
  const mide = () => { const p = [...dedos.values()], n = p.length; return { n, x: p.reduce((a, q) => a + q[0], 0) / n, y: p.reduce((a, q) => a + q[1], 0) / n, d: n > 1 ? Math.hypot(p[0][0] - p[1][0], p[0][1] - p[1][1]) : 0 }; };
  lienzo.addEventListener('pointerdown', e => { try { lienzo.setPointerCapture(e.pointerId); } catch { } dedos.set(e.pointerId, [e.clientX, e.clientY]); vuelo = inercia = null; antes = mide(); toque = dedos.size === 1 ? { x: e.clientX, y: e.clientY, t: performance.now() } : null; vel = null; });
  lienzo.addEventListener('pointermove', e => {
    if (!dedos.has(e.pointerId)) return; dedos.set(e.pointerId, [e.clientX, e.clientY]); if (toque) { if (Math.hypot(e.clientX - toque.x, e.clientY - toque.y) < 9) return; toque = null; antes = mide(); }
    const m = mide(), t = performance.now(); tocado = t; sigue = false; if (antes?.n === m.n) { const dx = m.x - antes.x, dy = m.y - antes.y; mueve(dx, dy); if (m.d && antes.d) acerca(zoom * m.d / antes.d); const dt = Math.max(8, t - (vel?.t ?? t - 16)); vel = m.n === 1 ? { x: .6 * dx / dt + .4 * (vel?.x || 0), y: .6 * dy / dt + .4 * (vel?.y || 0), t } : null; } antes = m;
  });
  const suelta = e => {
    if (!dedos.delete(e.pointerId)) return; antes = dedos.size ? mide() : null; const t = performance.now();
    if (toque && e.type === 'pointerup' && t - toque.t < 500) toca(toque.x, toque.y, t); else if (!dedos.size && vel && t - vel.t < 60 && !calma) inercia = { x: vel.x, y: vel.y, t }; toque = null; if (dedos.size) vel = null;
  };
  lienzo.addEventListener('pointerup', suelta); lienzo.addEventListener('pointercancel', suelta);
  lienzo.addEventListener('wheel', e => { e.preventDefault(); tocado = performance.now(); acerca(zoom * Math.exp(-e.deltaY * .0015)); }, { passive: false });
  function toca(x, y, t) {
    let m = null, n = 24; for (let i = 0; i < vista.length; i += 3) { const d = Math.hypot(vista[i + 1] - x, vista[i + 2] - y); if (d < n) { n = d; m = vista[i]; } }
    const R = R0 * zoom, dx = (x - W / 2) / R, dy = (cy() - y) / R;
    if (ultToque && t - ultToque.t < 320 && Math.hypot(x - ultToque.x, y - ultToque.y) < 30) { // doble toque: acercarse a ese punto
      ultToque = null; const r = Math.hypot(dx, dy); if (r < 1) { const p = proy.invert([x, y]); if (p) { elige(null); vuela(p[0], Math.max(-85, Math.min(85, p[1])), Math.min(tope(), zoom * 2.5)); } } return;
    }
    ultToque = { x, y, t }; if (m) elige(m.hex); else if (elegido) elige(null);
  }
  caja.addEventListener('click', e => {
    if (e.target.closest('[data-v=x]')) return elige(null); if (e.target.closest('[data-v=s]')) { const a = aviones.get(elegido); if (a) alternaAvion(a); return setTimeout(tarjeta, 400); } const a = e.target.closest('[data-m]')?.dataset.m;
    const h = e.target.closest('[data-h]')?.dataset.h; if (h) return elige(h);
    if (a === 'busca') { muestraForm(true); mal.hidden = true; busca.carga().catch(() => { }); return; } if (a === 'nobusca') return muestraForm(false); if (a === 'quita') { filtro = null; sucio = true; return estado(); }
    if (a === 'x') cierra(); else if (a === 'cerca') { cierra(); verCerca(); } else if (a === 'casa') { elige(null); vuela(...CASA, Math.min(tope(), 9)); } else if (a === 'todo') { elige(null); vuela(lon, Math.max(-35, Math.min(35, lat)), 1); }
  });
  addEventListener('resize', () => { if (abierto) talla(); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) trabaja(); });
  setInterval(trabaja, 200); setInterval(estado, 1000);
  function abre() { if (abierto) return; abierto = true; caja.hidden = false; [lon, lat, zoom] = [CASA[0], 25, 1]; elegido = null; filtro = null; hecho = ''; muestraForm(false); talla(); alAbrir(); requestAnimationFrame(cuadro); estado(); trabaja(); }
  function cierra() { if (!abierto) return; abierto = false; caja.hidden = true; vuelo = inercia = null; dedos.clear(); elegido = null; alCerrar(); }
  async function ve(h) { // desde la notificación: ese avión puede no estar aún en el globo
    abre(); if (!aviones.has(h)) try { const j = await baja(FI + 'v2/hex/' + encodeURIComponent(h.replace('~', ''))); for (const d of j.ac || []) deFi(d, Date.now()); } catch (e) { console.warn('adsb.fi', e.message); }
    if (aviones.has(h)) elige(h);
  }
  return { ve, abre, cierra, get abierto() { return abierto; }, vacia() { aviones.clear(); }, prueba: { get n() { return aviones.size; }, get vista() { return vista; }, get pos() { return [lon, lat, zoom]; }, get elegido() { return elegido; }, vuela, lienzo } };
}
