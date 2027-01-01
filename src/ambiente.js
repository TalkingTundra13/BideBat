// Hora y tiempo del mapa: lo normal es lo real, y desde Ajustes se puede elegir otra cosa. La fiesta y la ropa de la gente van siempre con la fecha. El mapa pregunta aquí antes de pintar.
const lee = k => { try { return localStorage.getItem('amb:' + k) || ''; } catch { return ''; } }, VIEJO = { dia: '13', tarde: '18', noche: '23' }, est = { hora: VIEJO[lee('hora')] || lee('hora'), tiempo: lee('tiempo') };
try { localStorage.removeItem('amb:fiesta'); } catch { } // lo que se eligió cuando se podía
let cielo = '', fiesta = '', pend = 0; const avisa = () => { if (!pend) pend = setTimeout(() => { pend = 0; dispatchEvent(new Event('viste')); }, 60); };
export const ahora = () => { const p = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Madrid', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date()).split(':'); return +p[0] + p[1] / 60; };
window.Ambiente = {
  // sol(fecha): altura del sol. Con una hora elegida se usa la de hoy a esa hora, así que amanece y anochece cuando toca
  est, alt: (v, sol) => window.Nochevieja?.prueba ? -35 : est.hora ? sol(new Date(Date.now() + (est.hora - ahora()) * 3600e3)) : v, hora: h => window.Nochevieja?.prueba ? (window.Nochevieja.t < 0 ? 23 : 0) : est.hora ? Math.floor(est.hora) : h,
  cielo(k) { k = est.tiempo || k; if (k !== cielo) { cielo = k; avisa(); } return k; },
  cal(c) { if (window.Nochevieja?.t != null) { c.fest = 'navidad'; c.fireworks = false; } if (c.fest !== fiesta) { fiesta = c.fest; avisa(); } return c; },
  ahora, get tiempo() { return cielo; }, get llueve() { return cielo === 'lluvia' || cielo === 'tormenta'; }, get fiesta() { return fiesta; },
  pon(k, v) { const a = est[k]; est[k] = v; try { v ? localStorage.setItem('amb:' + k, v) : localStorage.removeItem('amb:' + k); } catch { } window.oficial?.mapa?.ambiente(); if (k !== 'hora' || !a !== !v || Math.floor(a) !== Math.floor(v)) avisa(); },
};
