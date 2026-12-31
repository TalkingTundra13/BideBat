// Hora y tiempo del mapa: lo normal es lo real, y desde Ajustes se puede elegir otra cosa. La fiesta y la ropa de la gente van siempre con la fecha. El mapa pregunta aquí antes de pintar.
const lee = k => { try { return localStorage.getItem('amb:' + k) || ''; } catch { return ''; } }, est = { hora: lee('hora'), tiempo: lee('tiempo') }, ALT = { dia: 42, tarde: 0, noche: -20 }, HORA = { dia: 13, tarde: 20, noche: 23 };
try { localStorage.removeItem('amb:fiesta'); } catch { } // lo que se eligió cuando se podía
let cielo = '', fiesta = '', pend = 0; const avisa = () => { if (!pend) pend = setTimeout(() => { pend = 0; dispatchEvent(new Event('viste')); }, 60); };
window.Ambiente = {
  est, alt: v => est.hora ? ALT[est.hora] : v, hora: h => est.hora ? HORA[est.hora] : h,
  cielo(k) { k = est.tiempo || k; if (k !== cielo) { cielo = k; avisa(); } return k; },
  cal(c) { if (c.fest !== fiesta) { fiesta = c.fest; avisa(); } return c; },
  get llueve() { return cielo === 'lluvia' || cielo === 'tormenta'; }, get fiesta() { return fiesta; },
  pon(k, v) { est[k] = v; try { v ? localStorage.setItem('amb:' + k, v) : localStorage.removeItem('amb:' + k); } catch { } window.oficial?.mapa?.ambiente(); avisa(); },
};
