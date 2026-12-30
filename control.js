// Modo mantenimiento y panel del dueño. Todo se comprueba aquí, en el servidor: la página solo enseña los botones.
//  - ADMIN_SECRETO: secreto al azar con el que se firman los pases del dueño.
//  - ADMIN_HUELLA: huella (HMAC) del correo del dueño; el correo no está escrito en ningún sitio.
import { DurableObject } from 'cloudflare:workers';
const BASE = { m: false, mensaje: '', pausa: false, desde: 0, registro: [] }, cod = new TextEncoder(), hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
export class Control extends DurableObject {
  async lee() { return { ...BASE, ...(await this.ctx.storage.get('e')) }; }
  async cambia(c, que) { const e = { ...await this.lee(), ...c }; e.registro = [{ t: Date.now(), que }, ...e.registro].slice(0, 40); await this.ctx.storage.put('e', e); return e; }
}
const objeto = env => env.CONTROL.get(env.CONTROL.idFromName('bidebat'));
let memo = null, memoEn = 0; // cada servidor recuerda el estado diez segundos
export async function estado(env) { if (!env.CONTROL) return BASE; if (memo && Date.now() - memoEn < 1e4) return memo; try { memo = await objeto(env).lee(); memoEn = Date.now(); } catch (e) { console.error('control', e.message); } return memo || BASE; }
export async function cambia(env, c, que) { memo = await objeto(env).cambia(c, que); memoEn = Date.now(); return memo; }
async function firma(env, t) { const k = await crypto.subtle.importKey('raw', cod.encode(env.ADMIN_SECRETO), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']); return hex(await crypto.subtle.sign('HMAC', k, cod.encode(t))); }
const igual = (a, b) => { if (a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; };
export const hayDueno = env => (env.ADMIN_SECRETO || '').length >= 32 && /^[0-9a-f]{64}$/.test(env.ADMIN_HUELLA || '');
export const esCorreoDueno = async (env, correo) => hayDueno(env) && igual(await firma(env, 'correo:' + correo.toLowerCase()), env.ADMIN_HUELLA);
// pase firmado: tipo («dueno» para ver la app en mantenimiento, «llave» para usar el panel), cuándo se dio y hasta cuándo vale
export async function pase(env, tipo, segundos, dado = Date.now()) { const t = `${dado}.${Date.now() + segundos * 1000}`; return `${t}.${await firma(env, tipo + ':' + t)}`; }
export async function vale(env, tipo, p, e) { if (!hayDueno(env)) return 0; const [a, b, f] = String(p || '').split('.'); if (!f || !igual(await firma(env, `${tipo}:${a}.${b}`), f)) return 0; return +b > Date.now() && +a >= e.desde ? +a : 0; }

export function pagina(e) {
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  return new Response(`<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="robots" content="noindex"><title>BideBat, en mantenimiento</title><link rel="icon" href="/icono-192.png"><link rel="stylesheet" href="/web.css"><style>
body{margin:0;min-height:100vh;display:grid;place-items:center;padding:24px;box-sizing:border-box;background:#17113a;color:#f6f2ff;font-family:system-ui,sans-serif;text-align:center}main{max-width:380px;width:100%}img{border-radius:24px}h1{font-size:30px;line-height:1.1;margin:18px 0 10px}p{font-size:17px;line-height:1.4;margin:0 0 18px;white-space:pre-line}form{display:grid;gap:10px;margin-top:14px}form[hidden]{display:none}input,form button{height:52px;box-sizing:border-box;border-radius:15px;border:3px solid #0d0828;padding:0 14px;font:600 17px system-ui}input{background:#2a2163;color:#fff}form button{background:#7a5cff;color:#fff}#d{background:none;border:0;color:#bdb3ea;font:600 14px system-ui;text-decoration:underline;min-height:44px;margin-top:22px}#e{color:#ff8fa3;font-weight:600;margin:12px 0 0}</style></head><body><main><img src="/icono-192.png" width="96" height="96" alt=""><h1>En mantenimiento</h1><p>${esc(e.mensaje || 'Estamos haciendo cambios en BideBat. Vuelve en un rato.')}</p><button id="d">Soy el dueño</button><form hidden><input name="correo" type="email" placeholder="Correo" aria-label="Correo" autocomplete="username" required><input name="clave" type="password" placeholder="Contraseña" aria-label="Contraseña" autocomplete="current-password" required><button>Entrar</button></form><p id="e" role="alert"></p></main><script>
const f=document.forms[0],d=document.getElementById('d'),e=document.getElementById('e');d.onclick=()=>{f.hidden=false;d.hidden=true;f.correo.focus()};f.onsubmit=async v=>{v.preventDefault();e.textContent='';const b=f.querySelector('button');b.disabled=true;try{const r=await fetch('/b/entra',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({correo:f.correo.value,clave:f.clave.value})}),j=await r.json();if(r.ok)return location.reload();e.textContent=j.error}catch{e.textContent='No hay conexión.'}b.disabled=false};
setInterval(async()=>{if(document.hidden||!f.hidden)return;try{const j=await(await fetch('/b/estado',{cache:'no-store'})).json();if(j.mantenimiento===false)location.reload()}catch{}},30000)</script></body></html>`, { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'Retry-After': '600', 'X-Frame-Options': 'DENY' } });
}
