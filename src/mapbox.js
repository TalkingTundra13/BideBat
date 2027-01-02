// La ciudad con el motor de Mapbox: pone el suelo, las calles con su nombre, el agua, el relieve y los monumentos en 3D, con sus propios colores. Solo en dev.
// Lo nuestro (edificios con balcones, gente, coches, buses, estaciones) se dibuja dentro del mismo mapa como una capa suya: un solo lienzo y una sola profundidad.
const LAT = 43.312, LON = -1.974, KX = 80999.67188360359, KY = 110950, RAD = Math.PI / 180, COS = Math.cos(LAT * RAD), R = document.documentElement;
// del mapa (x este, y arriba, z sur, en metros) a las coordenadas de Mapbox; medio palmo más alto, para que pies y ruedas no se hundan
const X0 = (LON + 180) / 360, Y0 = .5 - Math.log(Math.tan(Math.PI / 4 + LAT * RAD / 2)) / (2 * Math.PI), SX = 1 / (360 * KX), SZ = 1 / (360 * COS * KY), SY = 1 / (2 * Math.PI * 6371008.8 * COS), ALZA = .3;
const MODELO = [SX, 0, 0, 0, 0, 0, SY, 0, 0, SZ, 0, 0, X0, Y0, ALZA * SY, 1];
const por = (a, b) => { const o = new Array(16); for (let c = 0; c < 4; c++) for (let f = 0; f < 4; f++) o[c * 4 + f] = a[f] * b[c * 4] + a[4 + f] * b[c * 4 + 1] + a[8 + f] * b[c * 4 + 2] + a[12 + f] * b[c * 4 + 3]; return o; };
let mapa = null, pedido = false, listo = false, fallo = '', desde = 0, turno = null, luz = '', ancho = 0, alto = 0, rat = 0, dpr = 0;
// Mapbox mide los píxeles con devicePixelRatio; la app baja la resolución cuando hace falta, así que mientras dibuja él se le da la nuestra
const propio = Object.getOwnPropertyDescriptor(window, 'devicePixelRatio'); try { Object.defineProperty(window, 'devicePixelRatio', { configurable: true, get: () => dpr || propio.get.call(window), set: () => { } }); } catch { }
const con = (r, f) => { dpr = r.getPixelRatio(); try { return f(); } finally { dpr = 0; } };
const caja = (x, z, r) => { const p = (a, b) => [LON + (x + a) / KX, LAT - (z + b) / KY]; return { type: 'Feature', properties: {}, geometry: { type: 'Polygon', coordinates: [[p(-r, -r), p(r, -r), p(r, r), p(-r, r), p(-r, -r)]] } }; };
const trae = u => new Promise((si, no) => { const s = document.createElement('script'); s.src = u; s.onload = si; s.onerror = () => no(new Error('no carga ' + u)); document.head.append(s); });
async function empieza(r) {
  const q = await fetch('/r/mapbox', { cache: 'no-store' }); if (!q.ok) throw new Error('token ' + q.status); const { k } = await q.json(); await trae('/mapbox-gl.js'); const M = window.mapboxgl, P = M.Map.prototype, c = r.domElement; M.accessToken = k;
  // un solo lienzo: el de la app, que Mapbox adopta en vez de crear otro
  const monta = P._setupContainer, crea = document.createElement; P._setupContainer = function () { document.createElement = function (t, ...a) { return t === 'canvas' ? c : crea.call(document, t, ...a); }; try { return monta.call(this); } finally { document.createElement = crea; } };
  P._resizeCanvas = () => { }; P._triggerFrame = () => { }; // el tamaño y el ritmo los lleva la app
  const d = crea.call(document, 'div'); d.id = 'mbx'; c.before(d); mide(c, r);
  const m = con(r, () => new M.Map({ container: d, style: 'mapbox://styles/mapbox/standard', config: { basemap: { lightPreset: luz = momento(), show3dBuildings: false, show3dFacades: false, show3dTrees: false, showPlaceLabels: false, showPointOfInterestLabels: false, showTransitLabels: false, showIndoor: false, showAdminBoundaries: false, showLandmarkIcons: false } }, center: [LON, LAT], zoom: 13, projection: 'mercator', interactive: false, antialias: true, maxPitch: 85, maxZoom: 24, renderWorldCopies: false, fadeDuration: 0, trackResize: false, attributionControl: false, language: R.lang === 'eu' ? 'eu' : 'es' }));
  P._setupContainer = monta; m.addControl(new M.AttributionControl({ compact: true, customAttribution: 'Relieve © IGN' }), 'bottom-left');
  m.on('error', e => { const t = String(e.error?.message || e.error || ''); if (!listo && [401, 403].includes(e.error?.status)) fallo = 'token ' + e.error.status; console.warn('Mapbox', t.split('?')[0].slice(0, 160)); });
  m.on('style.load', () => {
    m.addSource('suelo', { type: 'raster-dem', tiles: [location.origin + '/relieve/{z}/{x}/{y}.png'], tileSize: 512, minzoom: 8, maxzoom: 13, bounds: [-2.5, 43.05, -1.65, 43.5], encoding: 'mapbox' }); m.setTerrain({ source: 'suelo', exaggeration: 1 });
    m.addSource('propios', { type: 'geojson', data: { type: 'FeatureCollection', features: [caja(-352, -1390, 105), caja(40, 1180, 130), caja(-691, -1236, 34)] } }); m.addLayer({ id: 'propios', type: 'clip', source: 'propios', layout: { 'clip-layer-types': ['model'], 'clip-layer-scope': ['basemap'] } }); // Kursaal, Anoeta y La Bretxa: los nuestros
    m.addLayer({ id: 'bidebat', type: 'custom', renderingMode: '3d', slot: 'top', render: (gl, matriz) => turno?.(matriz) }); desde = performance.now(); m.__puesto = true;
  }); mapa = m; desde = performance.now();
}
const momento = () => { const n = window.BideBatLuz?.night.value || 0; return n > .6 ? 'night' : n > .2 ? 'dusk' : 'day'; };
function mide(c, r) { const w = c.clientWidth || innerWidth, h = c.clientHeight || innerHeight, p = r.getPixelRatio(); if (w === ancho && h === alto && p === rat) return false; ancho = w; alto = h; rat = p; return true; }
// del mapa dibujado solo se esconde el suelo: el de la ciudad y el de alrededor
const esSuelo = o => o.userData.suelo || (o.isMesh && !o.isInstancedMesh && (/^uniform sampler2D map, det, mk/.test(o.material?.fragmentShader || '') || (o.material?.type === 'MeshBasicMaterial' && o.material.vertexColors))); const ocultos = new Map(); let hecho = false;
function aparta(s) { if (hecho) return; hecho = true; for (const o of s.children) if (esSuelo(o)) o.traverse(h => { ocultos.set(h, h.layers.mask); h.layers.mask = 0; }); R.classList.add('mbxya'); }
function vuelve() { if (!hecho) return; for (const [o, m] of ocultos) o.layers.mask = m; ocultos.clear(); hecho = false; R.classList.remove('mbxya'); }
function coloca(M, cam) { // la cámara de la app, tal cual
  const e = cam.matrixWorld.elements, t = mapa.transform, f = M.getFreeCameraOptions(), v = cam.view; t.fov = cam.fov; const ox = v?.enabled ? v.offsetX : 0, oy = v?.enabled ? v.offsetY : 0; t.padding = { left: ox < 0 ? -2 * ox : 0, right: ox > 0 ? 2 * ox : 0, top: oy < 0 ? -2 * oy : 0, bottom: oy > 0 ? 2 * oy : 0 };
  f.position = new window.mapboxgl.MercatorCoordinate(X0 + e[12] * SX, Y0 + e[14] * SZ, (e[13] + ALZA) * SY); const x = -e[8], y = -e[9], z = -e[10]; f.setPitchBearing(Math.min(84.5, Math.acos(Math.max(-1, Math.min(1, -y))) / RAD), Math.atan2(x, -z) / RAD); M.setFreeCameraOptions(f);
}
window.BideBatMapbox = {
  get estado() { return { listo, fallo, puesto: !!mapa?.__puesto, cargado: !!mapa?.__puesto && mapa.areTilesLoaded() }; }, get mapa() { return mapa; },
  render(r, s, cam) {
    if (fallo || r.getContext().isContextLost() || window.oficial?.mapa?.modo()?.lur) { vuelve(); return false; } // Lurraldebus sale de Donostia: se queda el mapa dibujado
    if (!pedido) { pedido = true; empieza(r).catch(e => { fallo = e.message; console.warn('Mapbox', fallo); }); } if (!mapa) return false;
    const t = performance.now(), l = momento(); if (mapa.__puesto && l !== luz) { luz = l; mapa.setConfigProperty('basemap', 'lightPreset', l); }
    cam.updateMatrixWorld(); let ok = false; const P = cam.projectionMatrix, I = cam.projectionMatrixInverse;
    con(r, () => {
      if (mide(r.domElement, r)) mapa.resize(); coloca(mapa, cam); if (listo) aparta(s);
      turno = !listo ? null : M => { const p0 = P.toArray(), i0 = I.toArray(), ac = r.autoClear; P.fromArray(por(por(M, MODELO), cam.matrixWorld.toArray())); I.copy(P).invert(); r.resetState(); r.autoClear = false; try { r.render(s, cam); ok = true; } finally { P.fromArray(p0); I.fromArray(i0); r.autoClear = ac; } };
      try { mapa._render(t); } finally { turno = null; r.resetState(); }
    });
    if (!listo) { if (mapa.__puesto && (mapa.areTilesLoaded() && t - desde > 300 || t - desde > 9000)) listo = true; else if (t - desde > 25000) { fallo = 'no llega el estilo'; } return false; }
    return ok;
  },
};
