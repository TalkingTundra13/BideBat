// Solicitudes de anuncios: lo que se guarda y cómo. Corre dentro del objeto de control, en uno aparte llamado «anuncios».
//  a:<id>  datos de la solicitud · v:<id>:<n>  trozos del vídeo · d  cuántas se han creado hoy
// Estados: sube (a medias), espera (por revisar), si (en el Kursaal), no (rechazada), fin (ya no se emite)
// Cada anuncio sale desde un día hasta otro, los dos incluidos, con la hora de aquí. Los primeros no llevaban fechas y salen siempre.
const MADRID = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid' });
export const fechaDe = (t = Date.now()) => MADRID.format(t);
export const vivos = (l, formato = 'video') => { const h = fechaDe(); return (l || []).map(x => typeof x === 'string' ? [x] : x).filter(([, a, b]) => (!a || a <= h) && (!b || b >= h)).filter(x => (x[3] || 'video') === formato).map(x => x[0]); };
export const mueven = l => (l || []).filter(x => x[4]).map(x => x[0]); // banners que se deslizan
export const TROZO = 1572864, MAXIMO = 30e6, MAXBANNER = 2e6, EMITIDOS = 10; const DIA = 864e5, k = n => String(n).padStart(3, '0');
const todas = async g => [...(await g.list({ prefix: 'a:' })).values()], sinVideo = async (g, a) => { const l = Array.from({ length: a.partes }, (_, n) => `v:${a.id}:${k(n)}`); if (l.length) await g.delete(l); };
const resumen = async g => { const l = await todas(g); return { emite: l.filter(a => a.estado === 'si').sort((a, b) => a.tr - b.tr).map(a => [a.id, a.desde, a.hasta, a.formato, a.mueve ? 1 : 0]), pendientes: l.filter(a => a.estado === 'espera').length }; };
const mia = async (g, id, clave) => { const a = await g.get('a:' + id); return a && a.clave === clave ? a : null; };
export async function limpia(g) { let q = 0; for (const a of await todas(g)) { const t = Date.now(); if (a.estado === 'si' && a.hasta && a.hasta < fechaDe()) { await sinVideo(g, a); await g.put('a:' + a.id, { ...a, estado: 'fin', partes: 0, tr: t }); q++; } else if (a.estado === 'sube' && t - a.t > 36e5 || (a.estado === 'no' || a.estado === 'fin') && t - a.tr > 30 * DIA) { await sinVideo(g, a); await g.delete('a:' + a.id); } else if (a.estado !== 'si' || a.hasta) q++; } return q; }
export const OPS = {
  async crea(g, a) {
    await limpia(g); const hoy = Math.floor(Date.now() / DIA), d = await g.get('d'), n = d?.hoy === hoy ? d.n : 0, l = (await todas(g)).filter(x => x.estado === 'sube' || x.estado === 'espera');
    if (n >= 150 || l.length >= 25) return 'lleno'; if (l.filter(x => x.ip === a.ip).length >= 3) return 'muchos';
    await g.put({ ['a:' + a.id]: { ...a, partes: Math.ceil(a.tam / TROZO), estado: 'sube', t: Date.now() }, d: { hoy, n: n + 1 } }); if (!await g.getAlarm()) await g.setAlarm(Date.now() + DIA); return '';
  },
  async parte(g, id, clave, n, b, memo) {
    const a = await mia(g, id, clave); if (!a || a.estado !== 'sube' || !(n >= 0 && n < a.partes)) return false; if (b.byteLength !== (n === a.partes - 1 ? a.tam - n * TROZO : TROZO)) return false;
    const v = (memo.get(id) || 0) + 1; if (v > a.partes * 3) return false; if (memo.size > 500) memo.clear(); memo.set(id, v); await g.put(`v:${id}:${k(n)}`, b); return true;
  },
  async listo(g, id, clave) {
    const a = await mia(g, id, clave); if (!a) return { error: 'No existe.' }; if (a.estado !== 'sube') return resumen(g);
    for (let n = 0; n < a.partes; n++) if ((await g.get(`v:${id}:${k(n)}`))?.byteLength !== (n === a.partes - 1 ? a.tam - n * TROZO : TROZO)) return { error: 'Falta una parte del vídeo. Vuelve a enviarlo.' };
    const c = await g.get(`v:${id}:000`), ban = a.formato === 'banner', t = ban ? c[0] === 255 && c[1] === 216 && c[2] === 255 ? 'image/jpeg' : '' : String.fromCharCode(...c.subarray(4, 8)) === 'ftyp' ? 'video/mp4' : c[0] === 26 && c[1] === 69 && c[2] === 223 && c[3] === 163 ? 'video/webm' : ''; // se mira el contenido, no lo que diga el navegador
    if (!t) { await sinVideo(g, a); await g.delete('a:' + id); return { error: ban ? 'Ese archivo no es una imagen válida.' : 'Ese archivo no es un vídeo MP4 o WebM.' }; }
    await g.put('a:' + id, { ...a, tipo: t, estado: 'espera', t: Date.now() }); return { ...await resumen(g), nueva: a };
  },
  async mira(g, id, clave) { const a = await mia(g, id, clave); return a ? { estado: a.estado, motivo: a.motivo || '', empresa: a.empresa, desde: a.desde, hasta: a.hasta, hoy: fechaDe() } : null; },
  async retira(g, id, clave) { const a = await mia(g, id, clave); if (!a) return null; await sinVideo(g, a); await g.delete('a:' + id); return resumen(g); },
  async lista(g) { await limpia(g); return (await todas(g)).filter(a => a.estado !== 'sube').sort((a, b) => b.t - a.t).map(({ clave, ip, ...a }) => a); },
  async decide(g, id, que, motivo) {
    const a = await g.get('a:' + id), pasa = { si: ['espera'], no: ['espera'], fin: ['si'] }[que]; if (!a || !pasa?.includes(a.estado)) return { error: 'Esa solicitud ya no está.' };
    if (que === 'si' && a.hasta && a.hasta < fechaDe()) return { error: 'Esas fechas ya han pasado.' };
    if (que === 'si' && (await resumen(g)).emite.filter(x => (x[3] || 'video') === (a.formato || 'video')).length >= EMITIDOS) return { error: 'Ya hay 10 anuncios aceptados de este tipo. Quita uno antes.' };
    if (que !== 'si') await sinVideo(g, a); await g.put('a:' + id, { ...a, estado: que, motivo, tr: Date.now(), ...(que === 'si' ? {} : { partes: 0 }) }); return { ...await resumen(g), empresa: a.empresa };
  },
  async mueve(g, id) { const a = await g.get('a:' + id); if (a?.formato !== 'banner') return { error: 'Esa solicitud ya no está.' }; await g.put('a:' + id, { ...a, mueve: !a.mueve }); return resumen(g); },
  async ficha(g, id) { const a = await g.get('a:' + id); return a && a.partes && a.estado !== 'sube' ? { tam: a.tam, tipo: a.tipo } : null; },
  async trozo(g, id, n) { return g.get(`v:${id}:${k(n)}`); },
};
