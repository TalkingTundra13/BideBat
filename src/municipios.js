// Lurraldebus de lejos: en vez de 1.290 puntos, un cartel por municipio con cuántas paradas tiene. Al tocarlo, te lleva.
import { esc } from './comun.js';
export function municipios(M) {
  const caja = document.createElement('div'); caja.id = 'munis'; document.querySelector('#labels').append(caja); let de = null, L = [];
  const monta = m => { de = m; caja.textContent = ''; const g = new Map(); for (const s of m.stops) if (s.town) (g.get(s.town) || g.set(s.town, []).get(s.town)).push(s);
    L = [...g].map(([n, l]) => { const med = k => l.map(s => s[k]).sort((a, b) => a - b)[l.length >> 1], e = document.createElement('button'), x = med('x'), z = med('z'); e.className = 'muni'; e.innerHTML = `<b>${esc(n)}</b><i>${l.length}</i>`; e.setAttribute('aria-label', `${n}, ${l.length} paradas`); e.onclick = () => { M.toca(); M.vuela({ t: new M.T.Vector3(x, M.suelo(x, z), z), d: 2300, pol: .7, az: M.az() }); }; caja.append(e); return { e, x, z, n: l.length, w: n.length * 8.6 + 52, y: M.suelo(x, z) }; }).sort((a, b) => b.n - a.n); };
  const previo = M.escena.onAfterRender, v = new M.T.Vector3(); M.escena.onAfterRender = function (...a) {
    previo?.apply(this, a); const m = M.modo(), si = m?.kind === 'lur' && m.ready && !m.sel && M.cam.position.distanceTo(M.ctl.target) > 3200; caja.hidden = !si; if (!si) return; if (de !== m) monta(m); const W = innerWidth, H = innerHeight, o = [], u = .3 + .7 * (parseFloat(document.documentElement.style.getPropertyValue('--ui')) || .8);
    for (const t of L) { v.set(t.x, t.y, t.z).project(M.cam); const x = (v.x + 1) / 2 * W, y = (1 - v.y) / 2 * H, k = t.on ? -4 : 6, ve = v.z < 1 && x > -40 && y > 0 && x < W + 40 && y < H && !o.some(q => Math.abs(q[0] - x) < (q[2] + t.w) / 2 * u + k && Math.abs(q[1] - y) < 34 * u + k); t.on = ve; t.e.style.display = ve ? '' : 'none'; if (ve) { o.push([x, y, t.w]); t.e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-50%) scale(${u})`; } }
  };
}
