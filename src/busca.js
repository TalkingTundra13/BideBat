// Buscador de vuelos: «de España a Alemania», «de Bilbao a Múnich» o por número. Las rutas van dentro de la app.
import { gunzipSync, strFromU8 } from 'fflate';
import { baja } from './comun.js';

const limpio = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9ñ ]+/g, ' ').replace(/\s+/g, ' ').trim();
// los aeropuertos vienen en inglés o en su idioma
const CIUDAD = { londres: 'london', paris: 'paris', roma: 'rome', milan: 'milan', munich: 'munich', colonia: 'cologne', francfort: 'frankfurt', hamburgo: 'hamburg', nuremberg: 'nuremberg', estugarda: 'stuttgart', 'nueva york': 'new york', lisboa: 'lisbon', oporto: 'porto', ginebra: 'geneva', zurich: 'zurich', basilea: 'basel', viena: 'vienna', praga: 'prague', varsovia: 'warsaw', cracovia: 'krakow', atenas: 'athens', estambul: 'istanbul', moscu: 'moscow', copenhague: 'copenhagen', estocolmo: 'stockholm', bruselas: 'brussels', dublin: 'dublin', edimburgo: 'edinburgh', bucarest: 'bucharest', belgrado: 'belgrade', venecia: 'venice', napoles: 'naples', florencia: 'florence', turin: 'turin', niza: 'nice', marsella: 'marseille', burdeos: 'bordeaux', tolosa: 'toulouse', 'el cairo': 'cairo', tokio: 'tokyo', pekin: 'beijing', seul: 'seoul', singapur: 'singapore', dubai: 'dubai', 'nueva delhi': 'delhi', 'ciudad de mexico': 'mexico city', 'la habana': 'havana', 'sao paulo': 'sao paulo', 'los angeles': 'los angeles', filadelfia: 'philadelphia', argel: 'algiers', tanger: 'tangier', marrakech: 'marrakesh', 'san sebastian': 'san sebastian', donostia: 'san sebastian', hondarribia: 'san sebastian' };
const PAIS = { 'reino unido': 'GB', inglaterra: 'GB', escocia: 'GB', eeuu: 'US', 'ee uu': 'US', usa: 'US', 'estados unidos': 'US', holanda: 'NL', 'paises bajos': 'NL', chequia: 'CZ', 'republica checa': 'CZ', emiratos: 'AE', 'corea del sur': 'KR', rusia: 'RU', turquia: 'TR', marruecos: 'MA' };

let datos = null, cargando = null;
export function carga() {
  return datos ? Promise.resolve(datos) : cargando ??= new Promise((si, no) => { if (window.__rutas) return si(); const s = document.createElement('script'); s.src = './rutas.js'; s.onload = () => si(); s.onerror = () => { s.remove(); no(new Error('rutas.js')); }; document.head.append(s); }).then(() => {
    const b = Uint8Array.from(atob(window.__rutas), c => c.charCodeAt(0)); delete window.__rutas; const [A, R, V] = strFromU8(gunzipSync(b)).split('\f');
    const nombres = new Intl.DisplayNames(['es'], { type: 'region' }), pais = {}, paises = new Map();
    const aero = A.split('\n').map(l => { const [icao, iata, name, city, cc, la, lo] = l.split('|'); if (cc && !(cc in pais)) { let n = cc; try { n = nombres.of(cc) || cc; } catch { } pais[cc] = n; paises.set(limpio(n), cc); } return { icao, iata, name, city, cc, la: +la, lo: +lo, k: limpio(city), m: limpio(name) }; });
    for (const k in PAIS) paises.set(k, PAIS[k]);
    const rutas = R.split('\n').map(l => l.split(' ').map(q => parseInt(q, 36))), linea = new Map();
    for (const l of V.split('\n')) linea.set(l.slice(0, 3), l.slice(3)); // cada compañía se abre cuando hace falta
    const abiertas = new Map();
    const ruta = v => { const c = v.slice(0, 3); let m = abiertas.get(c); if (!m) { m = new Map(); const l = linea.get(c); if (l) for (const e of l.split(' ')) { const i = e.indexOf(','); m.set(e.slice(0, i), parseInt(e.slice(i + 1), 36)); } abiertas.set(c, m); } const r = m.get(v.slice(3)); return r === undefined ? null : rutas[r]; };
    return datos = { aero, pais, paises, ruta };
  }).catch(e => { cargando = null; throw e; });
}
// convierte lo escrito en { si: aeropuertos que valen, t: cómo se llama } o null si no se conoce
export function lugar(txt) {
  const q = limpio(txt); if (!q) return { si: null, t: '' }; const { aero, pais, paises } = datos;
  let cc = paises.get(q); if (!cc && q.length >= 4) for (const [n, c] of paises) if (n.startsWith(q)) { cc = c; break; }
  const junta = (f, t) => { const s = new Set(); aero.forEach((a, i) => f(a) && s.add(i)); return s.size ? { si: s, t } : null; };
  if (cc) return junta(a => a.cc === cc, pais[cc]);
  if (/^[a-z]{3,4}$/.test(q)) { const c = q.toUpperCase(), r = aero.find(a => a.iata === c || a.icao === c); if (r) return junta(a => a === r, `${r.city || r.name} (${c})`); }
  const c = CIUDAD[q] || q, n = txt.trim().replace(/^./, x => x.toUpperCase());
  return junta(a => a.k === c, n) || junta(a => a.k.startsWith(c), n) || junta(a => (' ' + a.m).includes(' ' + c), n) || junta(a => (' ' + a.k).includes(' ' + c), n);
}
export const ruta = v => v && datos ? datos.ruta(v) : null;
export const corto = r => r.map(i => { const a = datos.aero[i]; return a.iata || a.icao; }).join(' → ');
export const largo = r => r.map(i => datos.aero[i].city || datos.aero[i].name).join(' → ');
// en vuelos con escala vale cualquier tramo que vaya en ese sentido
export function casa(r, de, a) {
  if (!r) return false; for (let i = 0; i < r.length - 1; i++) if (!de || de.has(r[i])) for (let j = i + 1; j < r.length; j++) if (!a || a.has(r[j])) return true; return false;
}
// «IB436» o «VY 1234» → el indicativo que emite el avión
export async function indicativo(txt) {
  const q = txt.toUpperCase().replace(/[^A-Z0-9]/g, ''); if (!/^[A-Z0-9]{2}\d{1,4}[A-Z]?$/.test(q)) return q;
  try { return (await baja('https://api.adsbdb.com/v0/callsign/' + encodeURIComponent(q))).response?.flightroute?.callsign_icao || q; } catch { return q; }
}
