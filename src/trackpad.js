// Trackpad (beta): dos dedos giran e inclinan el mapa, con mayúsculas lo mueven, y pellizcar acerca hacia el cursor.
// En Safari también se gira torciendo los dedos; los demás navegadores no cuentan ese gesto a las webs.
// La rueda del ratón sigue acercando y alejando, como siempre.
import { t as tr } from './idioma.js';
export const hayPad = () => location.hostname.startsWith('beta.') && matchMedia('(any-pointer:fine)').matches && !/iPhone|iPad|Android/.test(navigator.userAgent);
export const padModo = () => { try { return localStorage.getItem('pad') || 'gira'; } catch { return 'gira'; } };
// ¿Es la rueda de un ratón? Va a saltos de 120 y solo en vertical. Se decide al empezar el gesto y no cambia hasta que se para.
export const esRueda = e => e.deltaMode !== 0 || (!e.deltaX && Math.abs(e.wheelDeltaY || 0) >= 120 && Math.abs(e.wheelDeltaY) % 120 === 0 && e.wheelDeltaY !== -3 * e.deltaY);
const espera = () => window.oficial?.mapa?.ctl && document.querySelector('#gl') ? pon() : setTimeout(espera, 200); if (hayPad()) espera();
function pon() {
  const M = window.oficial.mapa, gl = document.querySelector('#gl'), { cam, ctl } = M, V = M.T.Vector3, acota = (x, a, b) => Math.max(a, Math.min(b, x));
  const q = { az: 0, pol: 0, zoom: 0, x: 0, z: 0 }; let eje = null, anda = 0, ant = 0, fin = 0, rueda = false, sx = 0, sy = 0, torci = null;
  // punto del suelo bajo el cursor: es el centro del zoom
  const bajo = (x, y) => { const o = cam.position, d = new V(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2, .5).unproject(cam).sub(o).normalize(), D = o.distanceTo(ctl.target); if (d.y > -.04) return ctl.target.clone(); let a = ctl.target.y, k = 0; for (let n = 0; n < 5; n++) { k = Math.min((a - o.y) / d.y, D * 3); a = M.suelo(o.x + d.x * k, o.z + d.z * k); if (!isFinite(a)) return ctl.target.clone(); } return k > 0 ? new V(o.x + d.x * k, ctl.target.y, o.z + d.z * k) : ctl.target.clone(); };
  const gira = (p, c, a) => { const x = p.x - c.x, z = p.z - c.z, s = Math.sin(a), k = Math.cos(a); p.x = c.x + x * k + z * s; p.z = c.z - x * s + z * k; };
  function paso(t) {
    const dt = Math.min(.05, (t - ant) / 1000 || .016), k = 1 - Math.exp(-dt * 26); ant = t; const o = cam.position, c = ctl.target, da = q.az * k, dp = q.pol * k, dz = q.zoom * k; q.az -= da; q.pol -= dp; q.zoom -= dz;
    if (da) { const e = eje || c.clone(); gira(o, e, da); gira(c, e, da); }
    if (dp) { const v = o.clone().sub(c), D = v.length(), h = Math.hypot(v.x, v.z) || 1e-6, f0 = Math.atan2(h, v.y), f = acota(f0 + dp, .06, ctl.maxPolarAngle), r = D * Math.sin(f) / h; o.set(c.x + v.x * r, c.y + D * Math.cos(f), c.z + v.z * r); if (f !== f0 + dp) q.pol = 0; }
    if (dz) { const D = o.distanceTo(c), s = acota(D * Math.exp(dz), ctl.minDistance, ctl.maxDistance) / D, e = eje || c.clone(); if (Math.abs(s - Math.exp(dz)) > 1e-6) q.zoom = 0; for (const p of [o, c]) p.sub(e).multiplyScalar(s).add(e); }
    if (q.x || q.z) { const mx = q.x * k, mz = q.z * k; q.x -= mx; q.z -= mz; const a = M.az(), D = o.distanceTo(c), u = 2 * D * Math.tan(cam.fov * Math.PI / 360) / innerHeight, pol = Math.acos(acota((o.y - c.y) / D, -1, 1)), fz = mz * u / Math.max(.35, Math.cos(pol)), x = mx * u * Math.cos(a) + fz * Math.sin(a), z = -mx * u * Math.sin(a) + fz * Math.cos(a); for (const p of [o, c]) { p.x += x; p.z += z; } }
    if (Math.abs(q.az) + Math.abs(q.pol) + Math.abs(q.zoom) > 2e-5 || Math.abs(q.x) + Math.abs(q.z) > .02) anda = requestAnimationFrame(paso); else { q.az = q.pol = q.zoom = q.x = q.z = 0; anda = 0; }
  }
  const mueve = () => { if (!anda) { ant = performance.now() - 16; anda = requestAnimationFrame(paso); } }, enMapa = e => e.target === gl || !!e.target.closest?.('#labels');
  const avisa = () => { try { if (localStorage.getItem('padvisto')) return; localStorage.setItem('padvisto', '1'); } catch { return; } M.nota(tr('Dos dedos para girar e inclinar. Pellizca para acercar.')); };
  addEventListener('wheel', e => {
    if (!enMapa(e)) return; const t = performance.now(), nuevo = t - fin > 180; fin = t; if (nuevo) { rueda = !e.ctrlKey && esRueda(e); sx = sy = 0; }
    if (rueda && !e.ctrlKey) { if (e.target !== gl) { e.preventDefault(); gl.dispatchEvent(new WheelEvent('wheel', e)); } return; } // sobre una chincheta también funciona
    const modo = padModo(); if (modo === 'zoom' && !e.ctrlKey && !e.shiftKey) { if (e.target !== gl) { e.preventDefault(); gl.dispatchEvent(new WheelEvent('wheel', e)); } return; }
    e.preventDefault(); e.stopImmediatePropagation(); if (nuevo) M.toca(); const u = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 100 : 1, dx = acota(e.deltaX * u, -160, 160), dy = acota(e.deltaY * u, -160, 160);
    if (e.ctrlKey) { eje = bajo(e.clientX, e.clientY); q.zoom += acota(dy, -60, 60) * .0105; return mueve(); }
    if (e.shiftKey || modo === 'mueve') { q.x += dx; q.z += dy; return mueve(); }
    // si el gesto va claramente en una dirección, la otra no molesta
    sx = sx * .9 + Math.abs(dx); sy = sy * .9 + Math.abs(dy); eje = null; q.az += sy > sx * 2.5 ? 0 : dx * .0046; q.pol += sx > sy * 1.6 ? 0 : dy * .0032; mueve(); if (nuevo) avisa();
  }, { capture: true, passive: false });
  // Safari: pellizcar y torcer a la vez
  for (const k of ['gesturestart', 'gesturechange', 'gestureend']) addEventListener(k, e => {
    if (!enMapa(e)) return; e.preventDefault(); if (k === 'gesturestart') { M.toca(); torci = { s: 1, r: 0 }; } if (!torci) return; eje = bajo(e.clientX, e.clientY);
    if (e.scale > 0) { q.zoom -= Math.log(e.scale / torci.s); torci.s = e.scale; } q.az += (e.rotation - torci.r) * Math.PI / 180; torci.r = e.rotation; if (k === 'gestureend') torci = null; mueve();
  }, { capture: true, passive: false });
  // al arrastrar, el mapa va más pegado al cursor
  gl.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse') ctl.dampingFactor = .3; }, true); addEventListener('pointerup', () => { ctl.dampingFactor = .13; }, true); ctl.dampingFactor = .13;
}
