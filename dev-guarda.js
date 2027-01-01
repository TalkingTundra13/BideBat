// El código de la web de dev: solo se guarda su huella, con sal. Corre dentro del objeto de control, en uno aparte llamado «dev».
const cod = new TextEncoder(), hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join(''), azar = n => hex(crypto.getRandomValues(new Uint8Array(n)));
const huella = async (c, sal) => { const k = await crypto.subtle.importKey('raw', cod.encode(c), 'PBKDF2', false, ['deriveBits']); return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: cod.encode(sal), iterations: 60000 }, k, 256)); };
// huellas de enlaces anulados antes de usarse
const ANULADOS = ['2be87fda01899944fe170c5a904fc1e340bc143762f52dd70c453877e7251110'];
async function prueba(g, codigo, ip, l) {
    const t = Date.now(), a = (l.get(ip) || []).filter(x => t - x < 60000); if (l.size > 5000) l.clear(); a.push(t); l.set(ip, a); if (a.length > 5) return { espera: true };
    const c = await g.get('c'); if (!c) return { falta: true }; const f = (await g.get('f')) || { n: 0, v: 0, hasta: 0, u: 0 }; if (f.hasta > t) return { espera: true };
    // se apunta como fallo antes de comprobarlo; si acierta, se descuenta
    const v = t - f.hasta > 1728e5 ? 0 : f.v, n = (t - f.u > 864e5 ? 0 : f.n) + 1; await g.put('f', n >= 10 ? { n: 0, v: v + 1, hasta: t + Math.min(432e5, 9e5 * 2 ** v), u: t } : { n, v, hasta: f.hasta, u: t });
    const h = await huella(codigo, c.sal); let d = h.length ^ c.h.length; for (let i = 0; i < h.length; i++) d |= h.charCodeAt(i) ^ c.h.charCodeAt(i); if (d) return {};
    const q = await g.get('f'); await g.put('f', n >= 10 ? f : { ...q, n: Math.max(0, q.n - 1) }); l.get(ip)?.pop(); return { k: await g.get('k') }; // los aciertos no cuentan para el límite por minuto
}
export const DEV = {
  // cada enlace vale una vez. Al poner un código nuevo se cierran las sesiones abiertas con el anterior
  async pon(g, enlace, codigo) { const u = (await g.get('u')) || []; if (ANULADOS.includes(enlace) || u.includes(enlace)) return ''; const sal = azar(16), h = await huella(codigo, sal), k = azar(32); if (((await g.get('u')) || []).includes(enlace)) return ''; await g.put({ u: [...u, enlace].slice(-50), c: { sal, h }, k }); await g.delete('f'); return k; },
  // solo hay diez mil códigos: cinco intentos por minuto y dirección y, cada diez fallos entre todos, una espera que se dobla: 15 minutos, 30, una hora… hasta doce. Tras dos días tranquilos se olvida
  // de uno en uno, para que muchos a la vez no se salten la cuenta
  entra(g, codigo, ip, l) { const r = (l.cola || Promise.resolve()).then(() => prueba(g, codigo, ip, l)); l.cola = r.catch(() => { }); return r; },
  async llave(g) { return (await g.get('k')) || ''; },
};
