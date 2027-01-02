// Buses y trenes siempre al día. La consulta se para si la pestaña está oculta: aquí se reanuda al volver, y se ajusta a cuándo publica datos nuevos cada servicio.
const modo = () => window.oficial?.mapa?.modo(), ya = () => { if (!document.hidden) try { modo()?.tick?.(); } catch (e) { console.warn('En vivo', e.message); } };
document.addEventListener('visibilitychange', ya); for (const k of ['pageshow', 'online', 'focus']) addEventListener(k, () => setTimeout(ya, 50));
/** cuánto falta para volver a preguntar, en milisegundos. Dbus publica cada dos minutos y tarda unos cuarenta segundos en hacerlo: se aprende sobre la marcha */
window.BideBatEspera = m => {
  const t = Date.now() / 1000, v = m.__vivo ??= { sello: 0, cada: 0, tarda: 0, veces: 0 }; if (!m.stamp || m.online === false) return 12000;
  if (m.stamp !== v.sello) { const d = m.stamp - v.sello; if (v.sello && d > 5) v.cada = Math.min(v.cada && d > v.cada * 1.6 ? v.cada : d, 180); const a = t - m.stamp; v.tarda = v.tarda ? Math.min(v.tarda + 2, a) : a; v.sello = m.stamp; v.veces = 0; } else v.veces++;
  if (!v.cada) return 12000; const falta = m.stamp + v.cada + v.tarda + 1 - t; return falta > 6 ? Math.min(falta, 60) * 1000 : v.veces < 25 ? 7000 : 20000;
};
