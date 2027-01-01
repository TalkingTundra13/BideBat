// Banners de empresas en la pantalla alargada del Kursaal (el cubo pequeño): se turnan cada diez segundos o, si se deslizan, tras dar vueltas enteras.
// Sin ninguno, o con los anuncios apagados, la pantalla anuncia la beta. Las imágenes solo se descargan si el Kursaal está cerca.
let lista = [], mueven = [], casa = true, turno = 0, reloj = 0, puesta, clave = ''; const fotos = new Map(), CADA = 10000, VUELTA = 6.5; // segundos en recorrer lo que mide la pantalla
const calma = matchMedia('(prefers-reduced-motion:reduce)').matches;
const cerca = () => { const c = window.oficial?.mapa?.cam?.position; return c && !document.hidden && Math.hypot(c.x + 339, c.z + 1395) < 1500; };
const foto = id => { if (!fotos.has(id)) { const i = new Image(); i.onerror = () => setTimeout(() => fotos.delete(id), 60000); i.src = '/a/video/' + id; fotos.set(id, i); } return fotos.get(id); };
function pasa() {
  clearTimeout(reloj); let espera = 1500; const pinta = window.BideBatBanner;
  if (pinta && cerca()) { let k = null, id = ''; for (let n = 0; n < lista.length; n++) { const d = lista[(turno + n) % lista.length], i = foto(d); if (i.complete && i.naturalWidth) { k = i; id = d; turno += n + 1; break; } }
    const m = !calma && (k ? mueven.includes(id) : casa), q = (id || 'casa') + m; if (q !== puesta) { puesta = q; pinta(k, m ? VUELTA : 0); }
    if (k) { const v = k.naturalWidth / k.naturalHeight / 4 * VUELTA * 1000; espera = m ? Math.max(1, Math.ceil(CADA / v)) * v : CADA; } }
  reloj = setTimeout(pasa, espera);
}
export function banners(si, { l, m, casa: c = true }) { const n = si ? (l || []).filter(x => /^[0-9a-f]{16}$/.test(x)) : [], k = JSON.stringify([n, m, c]); if (reloj && k === clave) return; clave = k; lista = n; mueven = m || []; casa = c; for (const x of fotos.keys()) if (!n.includes(x)) fotos.delete(x); pasa(); }
