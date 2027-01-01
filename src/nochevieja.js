// El reloj de Nochevieja (hora de Madrid). t: segundos desde las doce, negativos antes. Solo existe el 31 de diciembre y el 1 de enero, o mientras dura una prueba.
const R = document.documentElement, si = R.classList.contains('r2'), F = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Madrid', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric', hourCycle: 'h23' });
let sim = 0, memo = [0, null]; const ANTES = 16, DESPUES = 95;
function cuenta() {
  if (!si) return null; if (sim) { const s = (Date.now() - sim) / 1000 - ANTES; if (s < DESPUES) return s; sim = 0; setTimeout(cambia, 0); }
  const n = Date.now(); if (n - memo[0] < 200) return memo[1] === null ? null : memo[1] + (n - memo[0]) / 1000; const p = Object.fromEntries(F.formatToParts(n).map(x => [x.type, +x.value])), h = window.Ambiente?.est.hora, s = h ? h * 3600 : p.hour * 3600 + p.minute * 60 + p.second + n % 1000 / 1000;
  N.anio = p.month === 12 ? p.year + 1 : p.year; const v = p.month === 12 && p.day === 31 ? (h && h < 6 ? s : s - 86400) : p.month === 1 && p.day === 1 ? s : null; memo = [n, v]; return v;
}
const cambia = () => { window.oficial?.mapa?.ambiente(); dispatchEvent(new Event('viste')); };
const N = window.Nochevieja = {
  anio: 2027, get t() { return cuenta(); }, get prueba() { return !!sim; },
  /** de las once de la noche a las seis: fuera de ahí, ni gorros ni cohetes */ get fiestas() { const t = cuenta(); return t !== null && t >= -3600 && t < 21600; },
  get prepara() { const t = cuenta(); return t !== null && t >= -3600 && t < 0; }, get fiesta() { const t = cuenta(); return t !== null && t >= 0 && t < 21600; },
  /** desde las once hasta la una y media no duerme nadie */ get despiertos() { const t = cuenta(); return t !== null && t >= -3600 && t < 5400; },
  /** cuánta gente hay en la calle; null: lo normal */ ritmo() { const t = cuenta(); if (t === null || t < -3600 || t >= 23400) return null; return t < 5400 ? 1.2 : Math.max(.14, 1 - (t - 5400) / 16200 * .85); },
  /** cohetes por segundo */ fuegos() { const t = cuenta(); if (t === null || t < 0 || t >= 21600) return 0; return t < 300 ? 5 : t < 1800 ? 2.6 : t < 5400 ? 1.6 : t < 10800 ? .7 : .28; },
  empieza() { sim = Date.now(); memo = [0, null]; cambia(); }, para() { sim = 0; cambia(); },
};
// --- en pantalla: un botón con lo que falta, los diez últimos segundos en grande y la felicitación
const dos = n => String(n).padStart(2, '0'); export const reloj = s => { s = Math.max(0, Math.ceil(s)); return `${dos(s / 3600 | 0)}:${dos(s / 60 % 60 | 0)}:${dos(s % 60)}`; };
export const alKursaal = (ms) => { const M = window.oficial?.mapa; if (!M) return; if (R.dataset.modo !== 'bici') document.querySelector('[data-m=bici]')?.click(); M.toca(); const ancho = R.classList.contains('wide'); M.vuela({ t: new M.T.Vector3(ancho ? -372 : -398, ancho ? 48 : 40, -1376), d: ancho ? 270 : 360, pol: 1.3, az: ancho ? -.16 : -.72 }, ms); };
if (si) addEventListener('DOMContentLoaded', () => {
  const chips = document.querySelector('.chips'); if (!chips) return; const b = document.createElement('button'); b.id = 'nvieja'; b.hidden = true; b.innerHTML = '<svg viewBox="0 0 24 24"><path d="M12 3v4M12 17v4M3 12h4M17 12h4M5.600 5.600l2.900 2.900M15.500 15.500l2.900 2.900M18.400 5.600l-2.900 2.900M8.500 15.500l-2.900 2.900"/></svg><b></b>'.replace(/(\d\.\d)00/g, '$1'); b.setAttribute('aria-label', 'Ir al Kursaal'); b.onclick = () => alKursaal(); chips.append(b); const x = b.querySelector('b');
  const g = document.createElement('div'); g.id = 'nvgrande'; g.setAttribute('aria-hidden', 'true'); document.body.append(g); let ult = null, visto = '', once = false;
  const pinta = () => {
    const t = N.t; b.hidden = t === null || t >= 86400; if (t === null) { if (visto) g.className = visto = ''; ult = null; return; }
    const s = t < 0 ? reloj(-t) : `¡Feliz ${N.anio}!`; if (x.textContent !== s) x.textContent = s; b.classList.toggle('ya', t >= 0 && t < 21600);
    if (!once && t >= -3600 && t < 0 && !N.prueba && ult !== null && ult < -3600) dispatchEvent(new Event('viste')); if (t >= -3600) once = true;
    if (t < 0 && t > -10.05) { const n = String(Math.ceil(-t)); if (visto !== n) { visto = n; g.textContent = n; g.className = 'cifra'; g.style.animation = 'none'; g.offsetWidth; g.style.animation = ''; navigator.vibrate?.(40); } }
    else if (t >= 0 && t < 9) { if (visto !== 'feliz') { visto = 'feliz'; g.className = 'feliz'; g.innerHTML = `<b>¡Feliz ${N.anio}!</b><span>Urte berri on</span>${Array.from({ length: 46 }, (_, i) => `<i style="left:${Math.random() * 100}%;--c:${['#ff4d6d', '#ffd84d', '#22b8f0', '#7a5cff', '#2fd08a', '#ff8a2b'][i % 6]};animation-delay:${(Math.random() * 1.6).toFixed(2)}s;--g:${Math.random() * 900 - 450 | 0}deg"></i>`).join('')}`; navigator.vibrate?.([200, 80, 200, 80, 400]); } }
    else if (visto) { visto = ''; g.className = ''; g.textContent = ''; } ult = t;
  }; setInterval(pinta, 100); pinta();
});
