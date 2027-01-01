// El código de la web de dev: solo se guarda su huella, con sal. Corre dentro del objeto de control, en uno aparte llamado «dev».
const cod = new TextEncoder(), hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join(''), azar = n => hex(crypto.getRandomValues(new Uint8Array(n)));
const huella = async (c, sal) => { const k = await crypto.subtle.importKey('raw', cod.encode(c), 'PBKDF2', false, ['deriveBits']); return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: cod.encode(sal), iterations: 60000 }, k, 256)); };
export const DEV = {
  // cada enlace vale una vez. Al poner un código nuevo se cierran las sesiones abiertas con el anterior
  async pon(g, enlace, codigo) { const u = (await g.get('u')) || []; if (u.includes(enlace)) return ''; const sal = azar(16), h = await huella(codigo, sal), k = azar(32); if (((await g.get('u')) || []).includes(enlace)) return ''; await g.put({ u: [...u, enlace].slice(-50), c: { sal, h }, k }); await g.delete('f'); return k; },
  // diez intentos por minuto y dirección; con cuarenta fallos seguidos, entre todos, espera diez minutos
  async entra(g, codigo, ip, l) {
    const t = Date.now(), a = (l.get(ip) || []).filter(x => t - x < 60000); if (l.size > 5000) l.clear(); a.push(t); l.set(ip, a); const f = (await g.get('f')) || { n: 0, hasta: 0 }; if (a.length > 10 || f.hasta > t) return { espera: true };
    const c = await g.get('c'); if (!c) return { falta: true }; const h = await huella(codigo, c.sal); let d = h.length ^ c.h.length; for (let i = 0; i < h.length; i++) d |= h.charCodeAt(i) ^ c.h.charCodeAt(i); if (!d) { if (f.n) await g.delete('f'); return { k: await g.get('k') }; }
    const n = f.n + 1; await g.put('f', n >= 40 ? { n: 0, hasta: t + 6e5 } : { n, hasta: 0 }); return {};
  },
  async llave(g) { return (await g.get('k')) || ''; },
};
