// Aviones en directo sobre el mapa de BideBat. Opción oculta: 5 toques seguidos en «San Sebastián».
// Necesita window.oficial.mapa, que añade parche.py al app.js compilado.
import { $, esc, guarda, num, ICO, X, baja, nombre, pideRuta, ficha } from './comun.js';
import { creaMundo } from './mundo.js';
import { alternaAvion, atiende, botonAvion, completaAvion, vigilaFicha } from './directo.js';

(() => {
  const API = 'https://opendata.adsb.fi/api/v3/lat/43.312/lon/-1.974/dist/50', RESERVA = 'https://api.adsb.lol/v2/point/43.312/-1.974/50';
  const CADA = 5000, CADUCA = 60; // ms entre consultas; segundos sin señal hasta quitar un avión

  const css = document.createElement('style'); css.textContent = `
.avl{position:absolute;left:0;top:0;pointer-events:auto;padding:0;width:0;height:0}
.avl b{position:absolute;top:20px;translate:-50% 0;white-space:nowrap;padding:4px 9px 2px;border:2.5px solid #1c1646;border-radius:99px;background:#fff;color:#1c1646;font-weight:800;font-size:12.5px;line-height:1.15}
.avl.sel b{background:#ffd21f}.avl::after{content:'';position:absolute;left:-26px;top:-24px;width:52px;height:48px}
#avp{position:fixed;left:12px;right:12px;bottom:calc(var(--b) + 12px);max-width:440px;margin:auto;z-index:99998}
:is(#avp,#mfi) .avs{max-height:46vh;overflow-y:auto;overscroll-behavior:contain;touch-action:pan-y;margin-top:4px}
:is(#avp,#mfi) .ad{margin-bottom:9px}:is(#avp,#mfi) .nums strong{font-size:24px}:is(#avp,#mfi) .nums{margin-top:8px}
:is(#avp,#mfi) .rt{display:flex;align-items:center;gap:10px;padding:9px 12px 7px;border-radius:16px;background:var(--soft);font-weight:800;font-size:15px;line-height:1.15}:is(#avp,#mfi) .rt span{flex:1;min-width:0}:is(#avp,#mfi) .rt span:last-child{text-align:right}:is(#avp,#mfi) .rt small{display:block;font-weight:600;font-size:12.5px;color:var(--mut)}:is(#avp,#mfi) .rt svg{flex:none;rotate:90deg;width:24px;height:24px}
:is(#avp,#mfi) .pie{font-size:11.5px;font-weight:600;color:var(--mut);margin-top:9px;line-height:1.25}
:is(#avp,#mfi) .btn{margin-top:11px;width:100%}:is(#avp,#mfi) .two{margin-top:0}:is(#avp,#mfi) .two .btn{width:auto;font-size:15px;min-height:48px;padding-inline:8px}
:is(#avp,#mfi) .sb{font-size:14px}.avon #dock{visibility:hidden!important}.mov #avp{opacity:.85}`; document.head.append(css);

  let M, T, grupo, geo, borde, matG, matB, boton, panel, vivo = false, abierto = null, sigue = null, reloj, turno = 0, ultimo = 0, fallo = false, cuerpo = '';
  let mundo; const aviones = new Map(); // abierto: null, 'lista' o el código del avión

  // --- dibujo: avión de juguete mirando a -z (norte), de longitud 1
  function modelo() {
    const v = [], c = [], w = [], caras = [[0, 2, 1], [1, 2, 3], [4, 5, 6], [5, 7, 6], [0, 1, 4], [1, 5, 4], [2, 6, 3], [3, 6, 7], [0, 4, 2], [2, 4, 6], [1, 3, 5], [3, 7, 5]];
    const LUZ = [.8, .8, 1, 1, .86, .86, .9, .9, .84, .84, .84, .84];
    // caja deformada: 8 esquinas, primero las 4 de abajo y luego las 4 de arriba
    const pieza = (e, col, g = .028) => {
      const m = [0, 1, 2].map(i => e.reduce((a, p) => a + p[i], 0) / 8);
      caras.forEach((f, k) => { for (const i of [f[0], f[2], f[1]]) { v.push(...e[i]); c.push(...col.map(q => q * LUZ[k])); w.push(...e[i].map((q, j) => q + Math.sign(q - m[j]) * g)); } });
    };
    const caja = (x0, x1, y0, y1, z0, z1) => [[x0, y0, z0], [x1, y0, z0], [x0, y0, z1], [x1, y0, z1], [x0, y1, z0], [x1, y1, z0], [x0, y1, z1], [x1, y1, z1]];
    const placa = (a, b, cc, d, y, h) => [y, y + h].flatMap(q => [a, b, cc, d].map(p => [p[0], q, p[1]]));
    const B = [1, 1, 1], A = [.35, .62, .95], R = [1, .24, .36], O = [.2, .16, .45];
    pieza(caja(-.065, .065, -.06, .07, -.32, .3), B);
    pieza([[-.03, -.04, -.5], [.03, -.04, -.5], [-.065, -.06, -.32], [.065, -.06, -.32], [-.03, .01, -.5], [.03, .01, -.5], [-.065, .07, -.32], [.065, .07, -.32]], B);
    pieza([[-.065, -.06, .3], [.065, -.06, .3], [-.02, .02, .5], [.02, .02, .5], [-.065, .07, .3], [.065, .07, .3], [-.02, .07, .5], [.02, .07, .5]], B);
    pieza(caja(-.045, .045, .06, .085, -.36, -.29), O, .008);
    for (const s of [1, -1]) {
      const p = (x, z) => [x * s, z], q = (a, b, cc, d) => s > 0 ? [a, b, cc, d] : [b, a, d, cc];
      pieza(placa(...q(p(.05, -.13), p(.5, .12), p(.05, .1), p(.5, .2)), -.03, .03), A);
      pieza(placa(...q(p(.02, .34), p(.2, .43), p(.02, .46), p(.2, .49)), .03, .025), A);
      pieza(caja(.2 * s - .035, .2 * s + .035, -.095, -.03, -.13, .05), B, .02);
    }
    pieza([[-.015, .06, .3], [.015, .06, .3], [-.015, .06, .48], [.015, .06, .48], [-.015, .25, .43], [.015, .25, .43], [-.015, .25, .52], [.015, .25, .52]], R);
    const g = q => new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(q, 3));
    geo = g(v).setAttribute('color', new T.Float32BufferAttribute(c, 3)); borde = g(w);
    matG = new T.MeshBasicMaterial({ vertexColors: true, side: 2 }); matB = new T.MeshBasicMaterial({ color: '#1c1646', side: 1 });
  }

  // --- datos
  const km = a => Math.hypot(a.x, a.z) / 1000;
  const alto = a => a.suelo ? 'En tierra' : num(a.alt) + ' m';
  function anota(d, ahora) {
    if (!d.hex || typeof d.lat !== 'number' || typeof d.lon !== 'number') return;
    let a = aviones.get(d.hex); if (!a) { a = { hex: d.hex, nuevo: true }; aviones.set(d.hex, a); }
    const suelo = d.alt_baro === 'ground', pies = suelo ? 0 : typeof d.alt_baro === 'number' ? d.alt_baro : d.alt_geom, vs = d.baro_rate ?? d.geom_rate ?? 0;
    const [x, z] = M.toWorld(d.lat, d.lon), g = (d.gs || 0) * .514444, r = d.track ?? d.true_heading ?? a.r0 ?? 0, k = r * Math.PI / 180, t = ahora - (d.seen_pos || 0) * 1000;
    Object.assign(a, { flight: (d.flight || '').trim(), r: d.r || '', tipo: d.desc || d.t || '', cat: d.category, suelo, alt: Math.max(0, (pies ?? a.pies ?? 0) * .3048), pies: pies ?? a.pies ?? 0, vs: vs * .00508, kmh: g * 3.6, g, r0: r, vx: Math.sin(k) * g, vz: -Math.cos(k) * g, bx: x, bz: z, t, emerg: d.emergency && d.emergency !== 'none' || ['7500', '7600', '7700'].includes(d.squawk) });
    if (a.nuevo) { a.nuevo = false; a.rot = r; sitio(a, ahora, 1); }
  }
  // entre una consulta y otra sigue recto a su velocidad; la corrección se reparte para que no dé saltos
  function sitio(a, ahora, k) {
    const s = Math.min(30, Math.max(0, (ahora - a.t) / 1000)), x = a.bx + a.vx * s, z = a.bz + a.vz * s, h = a.suelo ? 0 : Math.max(0, a.alt + a.vs * s);
    a.x = (a.x ?? x) + (x - (a.x ?? x)) * k; a.z = (a.z ?? z) + (z - (a.z ?? z)) * k; a.h = (a.h ?? h) + (h - (a.h ?? h)) * k; a.rot += (((a.r0 - a.rot) % 360 + 540) % 360 - 180) * k;
  }
  async function consulta() {
    clearTimeout(reloj); if (!vivo || document.hidden || mundo.abierto) return; const mio = ++turno; let espera = CADA;
    try {
      const j = await baja(API).catch(e => { if (e.status === 429) throw e; return baja(RESERVA); }); if (mio !== turno || !vivo) return; const ahora = Date.now();
      for (const d of j.ac || []) anota(d, ahora);
      ultimo = ahora; fallo = false;
    } catch (e) { if (mio !== turno) return; fallo = true; espera = e.status === 429 ? 60000 : 15000; console.warn('Aviones', e.message); }
    for (const a of [...aviones.values()]) if (Date.now() - a.t > CADUCA * 1000) quita(a);
    if (aviones.has(abierto)) M.toca(); // con un avión elegido, la cámara no se va a ver una bici
    pinta(); reloj = setTimeout(consulta, espera);
  }
  function quita(a) { a.o && grupo.remove(a.o); a.e?.remove(); aviones.delete(a.hex); if (abierto === a.hex) { abierto = 'lista'; } }

  // --- cada fotograma
  let antes = 0;
  function dibuja() {
    if (!vivo || mundo.abierto) return; const ahora = Date.now(), dt = Math.min(.2, (ahora - antes) / 1000), k = 1 - Math.exp(-dt * 1.5); antes = ahora; const cam = M.cam, p = cam.position;
    for (const a of aviones.values()) {
      sitio(a, ahora, k);
      if (!a.o) { a.o = new T.Group(); const c = new T.Mesh(geo, matG), b = new T.Mesh(borde, matB); c.frustumCulled = b.frustumCulled = false; a.o.add(b, c); grupo.add(a.o); }
      if (!a.e) { a.e = document.createElement('button'); a.e.className = 'avl'; a.e.append(document.createElement('b')); a.e.onclick = () => abre(a.hex); $('#labels').append(a.e); }
      // los muy lejanos se acercan sin cambiar de dirección, y la altura se comprime, para que quepan en la vista
      const [x, y, z] = lugar(a), d = Math.hypot(x - p.x, y - p.y, z - p.z), L = Math.max(40, d * .042);
      a.o.position.set(x, y + (a.suelo ? L * .1 : 0), z); a.o.scale.setScalar(L); a.o.rotation.set(0, -a.rot * Math.PI / 180, 0);
      const v = new T.Vector3(x, y, z).project(cam), ve = v.z < 1 && v.z > -1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1;
      a.o.visible = ve; a.e.style.display = ve ? '' : 'none';
      if (ve) { a.e.style.transform = `translate(${((v.x + 1) / 2 * innerWidth).toFixed(1)}px,${((1 - v.y) / 2 * innerHeight).toFixed(1)}px)`; a.e.style.zIndex = abierto === a.hex ? 10000 : 5000; const t = nombre(a); if (a.e.firstChild.textContent !== t) { a.e.firstChild.textContent = t; a.e.setAttribute('aria-label', 'Avión ' + t); } a.e.classList.toggle('sel', abierto === a.hex); }
    }
    grupo.updateMatrixWorld(true); persigue(1 - Math.exp(-dt * 4));
  }
  function lugar(a) {
    const r = Math.hypot(a.x, a.z), q = r > 25000 ? Math.min(33000, 25000 + (r - 25000) * .12) / r : 1, x = a.x * q, z = a.z * q, s = M.suelo(x, z);
    return [x, a.suelo ? s + 4 : Math.max(s + 60, 90 + a.h * .12), z];
  }

  // --- interfaz
  function pinta() {
    if (!panel) return; const a = aviones.get(abierto); panel.hidden = !abierto; document.documentElement.classList.toggle('avon', !!abierto); if (!abierto) return;
    const pie = `<p class="pie">${fallo ? (ultimo ? 'Sin conexión con los aviones. Lo intento otra vez enseguida.' : 'No consigo cargar los aviones. Lo intento otra vez enseguida.') : 'En directo. Datos: adsb.fi' + (a ? ' · Rutas: adsbdb.com, orientativas' : '')}</p>`;
    let h;
    if (a) {
      h = ficha(a, km(a), 'km del centro') + pie + '<div class="two">' + botonAvion(a) + '<button class="btn" data-v="l">Ver la lista</button></div>';
    } else {
      const l = [...aviones.values()].sort((p, q) => km(p) - km(q));
      h = `<button class="x" data-v="x" aria-label="Cerrar">${X}</button><h2>Aviones cerca</h2><div class="avs">${l.map(p => `<button class="it" data-h="${esc(p.hex)}"><em style="--c:${p.suelo ? '#e3dcff' : p.vs > 1 ? '#9deb9f' : p.vs < -1 ? '#ffb03d' : '#a8d0fa'}">${p.suelo ? '=' : p.vs > 1 ? '↑' : p.vs < -1 ? '↓' : '→'}</em><span>${esc(nombre(p))}<small>${alto(p)}, ${num(p.kmh)} km/h, a ${num(km(p))} km</small></span></button>`).join('') || `<p class="emp">${ultimo ? 'Ahora no hay ningún avión cerca.' : 'Buscando aviones…'}</p>`}</div>${pie}<button class="btn" data-v="m">Ver todo el mundo</button>`;
    }
    if (h === cuerpo) return; cuerpo = h; const y = panel.querySelector('.avs')?.scrollTop || 0; panel.firstChild.innerHTML = h; const s = panel.querySelector('.avs'); if (s) s.scrollTop = y;
  }
  function abre(h) {
    abierto = h; const a = aviones.get(h); pinta(); if (!a) return; pideRuta(a, () => { completaAvion(a); pinta(); });
    mira(a);
  }
  // la cámara no puede salir de la ciudad: si el avión está encima lo sigue; si está fuera, mira hacia él
  function mira(a) {
    const [x, y, z] = lugar(a), [x0, z0, x1, z1] = M.limites, dentro = x > x0 && x < x1 && z > z0 && z < z1; sigue = null; M.toca();
    const v = dentro ? M.vuela({ t: new T.Vector3(x, M.suelo(x, z), z), d: Math.min(5900, Math.max(2600, y * 4)), pol: .8, az: M.az() })
      : M.vuela(desde(x, y, z));
    const h = a.hex; v?.then(ok => { if (ok && abierto === h) sigue = { h, dentro }; });
  }
  // vista desde el centro de la ciudad que deja al avión algo por encima de la mitad de la pantalla
  function desde(x, y, z) {
    const [x0, z0, x1, z1] = M.limites, tx = (x0 + x1) / 2, tz = (z0 + z1) / 2, d = 5000, ty = M.suelo(tx, tz), lejos = Math.hypot(x - tx, z - tz); let pol = 1.42, mejor = 9;
    for (let q = .6; q <= 1.42; q += .005) { const e = Math.abs(Math.atan2(y - ty - d * Math.cos(q), lejos + d * Math.sin(q)) + Math.PI / 2 - q - .13); if (e < mejor) { mejor = e; pol = q; } }
    return { t: new T.Vector3(tx, ty, tz), d, pol, az: Math.atan2(tx - x, tz - z) };
  }
  function persigue(k) {
    if (!sigue) return; const a = aviones.get(sigue.h); if (!a || abierto !== sigue.h) { sigue = null; return; }
    const [x, y, z] = lugar(a), [x0, z0, x1, z1] = M.limites, c = M.cam.position, t = M.ctl.target, dentro = x > x0 && x < x1 && z > z0 && z < z1;
    if (dentro !== sigue.dentro) return mira(a);
    if (dentro) { const dx = (x - t.x) * k, dz = (z - t.z) * k; t.x += dx; t.z += dz; c.x += dx; c.z += dz; return; }
    const v = desde(x, y, z), o = Math.atan2(c.x - t.x, c.z - t.z), az = o + Math.atan2(Math.sin(v.az - o), Math.cos(v.az - o)) * k, d = c.distanceTo(t), p0 = Math.acos((c.y - t.y) / d), pol = p0 + (v.pol - p0) * k;
    c.set(t.x + d * Math.sin(pol) * Math.sin(az), t.y + d * Math.cos(pol), t.z + d * Math.sin(pol) * Math.cos(az));
  }
  function enciende(si) {
    vivo = si; guarda('aviones', si ? '1' : '0'); boton.hidden = !si; grupo.visible = si; M.ctl.maxPolarAngle = si ? 1.42 : 1.3; // más inclinación, para ver el horizonte
    antes = Date.now();
    if (si) consulta(); else { clearTimeout(reloj); turno++; abierto = null; for (const a of [...aviones.values()]) quita(a); abierto = null; ultimo = 0; fallo = false; mundo.vacia(); pinta(); }
  }
  function monta() {
    M = window.oficial?.mapa; if (!M) return false; T = M.T; modelo(); grupo = new T.Group(); M.escena.add(grupo);
    const previo = M.escena.onBeforeRender; M.escena.onBeforeRender = function (...q) { previo?.apply(this, q); dibuja(); };
    boton = document.createElement('button'); boton.id = 'bAvi'; boton.setAttribute('aria-label', 'Aviones en directo'); boton.innerHTML = ICO; boton.onclick = () => mundo.abre(); $('#tools').append(boton);
    panel = document.createElement('section'); panel.id = 'avp'; panel.hidden = true; panel.setAttribute('aria-label', 'Aviones'); panel.innerHTML = '<div class="card"></div>'; document.body.append(panel);
    panel.onclick = e => { const h = e.target.closest('[data-h]')?.dataset.h, v = e.target.closest('[data-v]')?.dataset.v; if (h) abre(h); else if (v === 'm') mundo.abre(); else if (v === 's') { const a = aviones.get(abierto); if (a) alternaAvion(a); setTimeout(pinta, 400); } else if (v) { abierto = v === 'l' ? 'lista' : null; pinta(); } };
    $('#gl').addEventListener('pointerdown', () => sigue = null);
    // la lista de estaciones y la información ocupan su sitio
    $('#bList').addEventListener('click', () => { abierto = null; pinta(); }); $('#labels').addEventListener('click', e => { if (e.target.closest('.avl') || !abierto) return; abierto = null; pinta(); }, true);
    // con el globo delante, la ciudad de detrás no se dibuja
    mundo = creaMundo({
      alAbrir() { abierto = null; sigue = null; pinta(); clearTimeout(reloj); turno++; M.escena.visible = false; $('#labels').style.display = 'none'; },
      alCerrar() { M.escena.visible = true; $('#labels').style.display = ''; antes = Date.now(); consulta(); },
      verCerca() { abierto = 'lista'; pinta(); },
    });
    window.oficial.mundo = mundo.prueba; // para las pruebas
    vigilaFicha(M); atiende(M, h => { if (!vivo) enciende(true); mundo.ve(h); }, () => { mundo.cierra(); abierto = null; pinta(); });
    let toques = [];
    $('#city').addEventListener('click', e => { const t = performance.now(); toques = toques.filter(q => t - q < 2500); toques.push(t); if (toques.length < 5) return; toques = []; e.stopImmediatePropagation(); if (vivo) { enciende(false); M.nota('Aviones escondidos'); } else { mundo.abre(); enciende(true); } }, true);
    document.addEventListener('visibilitychange', () => { if (document.hidden) clearTimeout(reloj); else if (vivo) consulta(); });
    setInterval(() => { if (vivo && abierto) pinta(); }, 1000);
    enciende(guarda('aviones') === '1'); return true;
  }
  let n = 0; const ojo = setInterval(() => { if (monta() || ++n > 300) clearInterval(ojo); }, 200);
})();
