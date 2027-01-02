// La ciudad de verdad: las teselas 3D fotorrealistas de Google (Map Tiles API), dibujadas bajo las bicis, los buses y las paradas de siempre. Solo en dev.
// Comparten lienzo y profundidad: primero se dibuja Google y encima lo nuestro, así que un edificio tapa al bus que pasa por detrás.
// Nada se guarda ni se modifica: las teselas se piden según se mira, con la atribución a la vista, como piden sus condiciones.
import { WebGLRenderer, Scene, PerspectiveCamera, Matrix4, Group, Vector3, Raycaster } from 'three';
import { TilesRenderer } from '3d-tiles-renderer/three';
import { GoogleCloudAuthPlugin, GLTFExtensionsPlugin } from '3d-tiles-renderer/plugins';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
const LAT = 43.312, LON = -1.974, KX = 80999.67188360359, KY = 110950, GEOIDE = 49.3, movil = matchMedia('(pointer:coarse)').matches; // el cero de Google es el elipsoide: aquí, 48,7 m por debajo del mar; medio metro más para que las ruedas y las líneas no queden bajo el asfalto
let T = null, r2 = null, escena = null, cam2 = null, listo = false, fallo = '', desde = 0, tope = 0, ultimo = 0, cre = null, pedido = false; const luz = { value: new Vector3(1, 1, 1) }, noche = { value: 0 }, rayo = new Raycaster(), ABAJO = new Vector3(0, -1, 0);
function tinte(m) { // de noche y con mal tiempo, la foto se oscurece con la misma luz que lo demás
  m.onBeforeCompile = s => { s.uniforms.luz = luz; s.uniforms.noche = noche; s.fragmentShader = s.fragmentShader.replace('void main() {', 'uniform vec3 luz; uniform float noche; void main() {').replace('#include <opaque_fragment>', '#include <opaque_fragment>\n float gr=dot(gl_FragColor.rgb,vec3(.3,.59,.11)); gl_FragColor.rgb=mix(gl_FragColor.rgb*luz,mix(vec3(gr),gl_FragColor.rgb,.55)*vec3(.20,.26,.50)+vec3(.004,.006,.018),noche);'); }; m.customProgramCacheKey = () => 'bidebat'; m.needsUpdate = true;
}
async function empieza(r) {
  let k; try { const q = await fetch('/r/g3d', { cache: 'no-store' }); if (!q.ok) throw new Error('clave ' + q.status); k = (await q.json()).k; } catch (e) { fallo = e.message; console.warn('Google 3D', fallo); return; }
  const c = r.domElement; r2 = new WebGLRenderer({ canvas: c, context: r.getContext(), antialias: true, alpha: true }); r2.autoClear = false; r2.setClearColor(0, 0); escena = new Scene(); cam2 = new PerspectiveCamera(); cam2.matrixAutoUpdate = cam2.matrixWorldAutoUpdate = false;
  T = new TilesRenderer(); T.registerPlugin(new GoogleCloudAuthPlugin({ apiToken: k, autoRefreshToken: true })); T.registerPlugin(new GLTFExtensionsPlugin({ dracoLoader: new DRACOLoader().setDecoderPath('/draco/') }));
  T.lruCache.maxBytesSize = (movil ? .16 : .7) * 2 ** 30; T.lruCache.minBytesSize = T.lruCache.maxBytesSize * .7; T.lruCache.maxSize = movil ? 700 : 2500; T.lruCache.minSize = T.lruCache.maxSize * .7;
  T.addEventListener('load-model', e => e.scene.traverse(o => { if (o.material) tinte(o.material); })); T.addEventListener('load-error', e => { if (!listo && /40[0-9]|429/.test(String(e.error))) { fallo = String(e.error).slice(0, 90); console.warn('Google 3D', fallo); } });
  // este, norte y arriba en Donostia, con la escala del mapa (x este, z sur)
  const m = new Matrix4(), g = new Group(); T.ellipsoid.getEastNorthUpFrame(LAT * Math.PI / 180, LON * Math.PI / 180, 0, m); const f = LAT * Math.PI / 180, e2 = .00669437999, w = Math.sqrt(1 - e2 * Math.sin(f) ** 2), mx = 6378137 / w * Math.cos(f) * Math.PI / 180, my = 6378137 * (1 - e2) / w ** 3 * Math.PI / 180;
  g.matrixAutoUpdate = false; g.matrix.set(KX / mx, 0, 0, 0, 0, 0, 1, -GEOIDE, 0, -KY / my, 0, 0, 0, 0, 0, 1).multiply(m.invert()); g.add(T.group); escena.add(g); g.updateMatrixWorld(true); T.setCamera(cam2); desde = performance.now();
}
// lo dibujado deja sitio a lo real: el suelo, los edificios, los árboles y el mar del mapa. Quedan las estaciones, los viajes, los buses, los trenes y las rutas
const ocultos = new Map(); let hecho = false; const tapa = o => { if (o.layers.mask) { ocultos.set(o, o.layers.mask); o.layers.mask = 0; } };
function aparta(s) { for (const o of s.children) { if (o.__g3d) continue; o.__g3d = 1; if (o.userData.queda || o.isLight) continue; if (o.isMesh || o.isPoints || o.isLine) tapa(o); else if (!hecho) o.traverse(tapa); } hecho = true; }
/** el mapa dibujado vuelve: Lurraldebus sale de Donostia, donde no hay relieve fino y las líneas quedarían bajo el suelo */
function vuelve(s) { if (!hecho) return; for (const [o, m] of ocultos) o.layers.mask = m; ocultos.clear(); for (const o of s.children) o.__g3d = 0; hecho = false; if (cre) cre.hidden = true; }
function marca(W, H) {
  if (cre) cre.hidden = false; else { cre = document.createElement('div'); cre.id = 'g3dcre'; cre.translate = false; document.body.append(cre); } const a = T.getAttributions([]), x = (a.find(q => q.type === 'string')?.value || '').split('; ').filter(q => q !== 'Google').join(' · '); const h = `<b>Google</b><span></span>`; if (cre.dataset.x !== x) { cre.dataset.x = x; cre.innerHTML = h; cre.lastChild.textContent = x; }
}
window.BideBatG3d = {
  get estado() { return { listo, fallo, ...(T ? { cargando: T.stats.downloading + T.stats.parsing, visibles: T.visibleTiles.size, mb: Math.round(T.lruCache.cachedBytes / 1e6) } : {}) }; },
  render(r, s, cam) {
    if (fallo || r.getContext().isContextLost()) { vuelve(s); return false; } if (window.oficial?.mapa?.modo()?.lur) { vuelve(s); return false; } if (!pedido) { pedido = true; empieza(r).catch(e => { fallo = e.message; console.warn('Google 3D', fallo); }); } if (!T) return false;
    const c = r.domElement, W = c.width, H = c.height, t = performance.now(), Q = window.BideBatCalidad?.().paso || 0, e = window.BideBatLuz; cam2.fov = cam.fov; cam2.aspect = cam.aspect; cam2.near = cam.near; cam2.far = cam.far; cam2.projectionMatrix.fromArray(cam.projectionMatrix.elements); cam2.projectionMatrixInverse.copy(cam2.projectionMatrix).invert(); cam.updateMatrixWorld(); cam2.matrixWorld.fromArray(cam.matrixWorld.elements); cam2.matrixWorldInverse.copy(cam2.matrixWorld).invert(); cam2.matrix.copy(cam2.matrixWorld); cam2.position.setFromMatrixPosition(cam2.matrixWorld);
    T.errorTarget = (movil ? 20 : 10) * [1, 1.4, 2, 3][Q]; T.setResolution(cam2, W, H); T.update(); if (!listo) { const q = T.stats; if (T.visibleTiles.size > 4 && (q.downloading + q.parsing < 6 || t - desde > 9000)) { listo = true; document.documentElement.classList.add('g3dya'); } else return false; }
    if (e) { const a = e.amb.value, n = e.night.value; luz.value.set(a.x ?? a.r, a.y ?? a.g, a.z ?? a.b); noche.value = Math.min(1, n * .92); } aparta(s);
    r2.resetState(); r2.setRenderTarget(null); r2.setViewport(0, 0, W / r2.getPixelRatio(), H / r2.getPixelRatio()); r2.clear(true, true, true); r2.render(escena, cam2); r.resetState(); const ac = r.autoClear; r.autoClear = false; try { r.render(s, cam); } finally { r.autoClear = ac; }
    // la cámara no se mete en los edificios: si hay un tejado por encima, sube
    if (t - ultimo > 160) { ultimo = t; marca(); rayo.set(new Vector3(cam.position.x, cam.position.y + 500, cam.position.z), ABAJO); rayo.firstHitOnly = true; const i = cam.position.y < 420 ? rayo.intersectObject(T.group, true)[0] : null; tope = i ? i.point.y + 7 : 0; } if (tope && cam.position.y < tope) cam.position.y += Math.min(6, (tope - cam.position.y) * .12 + .05);
    return true;
  },
};
