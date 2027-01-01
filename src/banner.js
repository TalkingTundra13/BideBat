// Banners de empresas en la pantalla alargada del Kursaal (el cubo pequeño): se turnan cada diez segundos. Sin ninguno, o con los anuncios apagados, la pantalla anuncia la beta.
// Las imágenes solo se descargan si el Kursaal está cerca.
let lista = [], si = true, turno = 0, reloj = 0, puesta; const fotos = new Map(), CADA = 10000;
const cerca = () => { const c = window.oficial?.mapa?.cam?.position; return c && !document.hidden && Math.hypot(c.x + 339, c.z + 1395) < 1500; };
const foto = id => { if (!fotos.has(id)) { const i = new Image(); i.onerror = () => setTimeout(() => fotos.delete(id), 60000); i.src = '/a/video/' + id; fotos.set(id, i); } return fotos.get(id); };
function pasa() {
  clearTimeout(reloj); let espera = 1500; const pinta = window.BideBatBanner;
  if (pinta && cerca()) { let k = null; if (si) for (let n = 0; n < lista.length; n++) { const i = foto(lista[(turno + n) % lista.length]); if (i.complete && i.naturalWidth) { k = i; turno += n + 1; break; } } const q = k || 'casa'; if (q !== puesta) { puesta = q; pinta(k, true); } if (k) espera = CADA; }
  reloj = setTimeout(pasa, espera);
}
export function banners(enciende, l) { const n = (l || []).filter(x => /^[0-9a-f]{16}$/.test(x)); if (reloj && enciende === si && n.join() === lista.join()) return; si = enciende; lista = n; for (const k of fotos.keys()) if (!n.includes(k)) fotos.delete(k); pasa(); }
