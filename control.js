// Modo mantenimiento y panel del dueño. Todo se comprueba aquí, en el servidor: la página solo enseña los botones.
//  - ADMIN_SECRETO: secreto al azar con el que se firman los pases del dueño.
//  - ADMIN_ACTIVA: «caducidad.huella» del enlace de un solo uso con el que el dueño fija su correo y su contraseña (se guardan solo sus huellas).
// La cuenta del dueño es solo de BideBat: nunca se envía al servicio de bicis.
import { DurableObject } from 'cloudflare:workers';
import { DEV } from './dev-guarda.js';
import { OPS, limpia } from './anuncios-guarda.js';
const BASE = { m: false, mensaje: '', pausa: false, desde: 0, registro: [], anuncios: [], pendientes: 0 }, cod = new TextEncoder(), hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
const ANULA = Date.UTC(2027, 0, 3);
export class Control extends DurableObject {
  async lee() { return { ...BASE, ...(await this.ctx.storage.get('e')) }; }
  async cambia(c, que) { const e = { ...await this.lee(), ...c }; if (que) e.registro = [{ t: Date.now(), que }, ...e.registro].slice(0, 40); await this.ctx.storage.put('e', e); return e; }
  // contraseña del dueño: solo su huella. Tras 15 fallos seguidos se bloquea 15 minutos
  async prueba(h) {
    const g = this.ctx.storage, f = (await g.get('f')) || { n: 0, hasta: 0 }; if (f.hasta > Date.now()) return 'bloqueo'; const c = await g.get('c'); if (c && c === h) { if (f.n) await g.delete('f'); return 'bien'; }
    const n = f.n + 1; await g.put('f', n >= 15 ? { n: 0, hasta: Date.now() + 9e5 } : { n, hasta: 0 }); return 'mal';
  }
  intento(ip) { // 5 por minuto y dirección
    const t = Date.now(); this.l ??= new Map(); if (this.l.size > 5000) this.l.clear();
    const a = (this.l.get(ip) || []).filter(x => t - x < 60000); a.push(t); this.l.set(ip, a); return a.length <= 5;
  }
  // solicitudes de anuncios (anuncios.js); viven en un objeto aparte
  anuncio(op, ...a) { return Object.hasOwn(OPS, op) ? OPS[op](this.ctx.storage, ...a, ...(op === 'parte' ? [this.v ??= new Map()] : [])) : null; }
  // el código de la web de dev (dev.js); en otro objeto
  dev(op, ...a) { return Object.hasOwn(DEV, op) ? DEV[op](this.ctx.storage, ...a, ...(op === 'entra' ? [this.d ??= new Map()] : [])) : null; }
  async alarm() { if (await limpia(this.ctx.storage)) await this.ctx.storage.setAlarm(Date.now() + 864e5); }
  async correo() { return (await this.ctx.storage.get('o')) || ''; }
  // hasta: cuándo caduca el enlace. Los repartidos antes de ANULA no valen, ni siquiera desde una versión antigua de la web (que no manda «hasta»)
  async activa(codigo, h, o, hasta) { const g = this.ctx.storage; if (!(hasta > ANULA) || await g.get('u') === codigo) return false; await g.put({ u: codigo, c: h, o }); await g.delete('f'); await this.cambia({}, 'Cuenta del dueño activada'); return true; }
}
const objeto = env => env.CONTROL.get(env.CONTROL.idFromName('bidebat'));
export const objetoAnuncios = env => env.CONTROL.get(env.CONTROL.idFromName('anuncios'));
let memo = null, memoEn = 0; // cada servidor recuerda el estado diez segundos
export async function estado(env) { if (!env.CONTROL) return BASE; if (memo && Date.now() - memoEn < 1e4) return memo; try { memo = await objeto(env).lee(); memoEn = Date.now(); } catch (e) { console.error('control', e.message); } return memo || BASE; }
export async function cambia(env, c, que) { memo = await objeto(env).cambia(c, que); memoEn = Date.now(); return memo; }
async function firma(env, t) { const k = await crypto.subtle.importKey('raw', cod.encode(env.ADMIN_SECRETO), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']); return hex(await crypto.subtle.sign('HMAC', k, cod.encode(t))); }
export const firmaDe = firma;
const igual = (a, b) => { if (a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; };
export const intento = (env, ip) => env.CONTROL ? objeto(env).intento(ip) : true;
export const hayDueno = env => !!env.CONTROL && (env.ADMIN_SECRETO || '').length >= 32;
async function huellaClave(env, clave) { const k = await crypto.subtle.importKey('raw', cod.encode(clave), 'PBKDF2', false, ['deriveBits']); return firma(env, 'clave:' + hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: cod.encode(env.ADMIN_SECRETO), iterations: 10000 }, k, 256))); }
export const pruebaClave = async (env, clave) => objeto(env).prueba(await huellaClave(env, clave));
export async function activa(env, codigo, correo, clave) { // devuelve el motivo del fallo, o nada si ha ido bien
  const [hasta, h] = String(env.ADMIN_ACTIVA || '').split('.'), mia = await firma(env, 'activa:' + codigo); if (!hayDueno(env) || !h || !igual(mia, h) || +hasta < Date.now()) return 'El enlace no vale o ha caducado.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) return 'Escribe un correo válido.';
  if (clave.length < 12) return 'Usa 12 caracteres o más.'; memo = null; return await objeto(env).activa(h, await huellaClave(env, clave), await huellaCorreo(env, correo), +hasta) ? '' : 'Este enlace ya no vale.';
}
const huellaCorreo = (env, c) => firma(env, 'correo:' + c.toLowerCase());
export const esCorreoDueno = async (env, correo) => hayDueno(env) && igual(await huellaCorreo(env, correo), await objeto(env).correo());
// pase firmado: tipo («dueno» para ver la app en mantenimiento, «llave» para usar el panel), cuándo se dio y hasta cuándo vale
export async function pase(env, tipo, segundos, dado = Date.now()) { const t = `${dado}.${Date.now() + segundos * 1000}`; return `${t}.${await firma(env, tipo + ':' + t)}`; }
export async function vale(env, tipo, p, e) { if (!hayDueno(env)) return 0; const [a, b, f] = String(p || '').split('.'); if (!f || !igual(await firma(env, `${tipo}:${a}.${b}`), f)) return 0; return +b > Date.now() && +a >= e.desde ? +a : 0; }

const ESTILO = `body{margin:0;min-height:100vh;display:grid;place-items:center;padding:24px;box-sizing:border-box;background:#17113a;color:#f6f2ff;font-family:system-ui,sans-serif;text-align:center}main{max-width:380px;width:100%}img{border-radius:24px}h1{font-size:30px;line-height:1.1;margin:18px 0 10px}p{font-size:17px;line-height:1.4;margin:0 0 18px;white-space:pre-line}form{display:grid;gap:10px;margin-top:14px}form[hidden]{display:none}input,form button,a.b{height:52px;box-sizing:border-box;border-radius:15px;border:3px solid #0d0828;padding:0 14px;font:600 17px system-ui}input{background:#2a2163;color:#fff}form button,a.b{background:#7a5cff;color:#fff}a.b{display:grid;place-items:center;text-decoration:none}#d{background:none;border:0;color:#bdb3ea;font:600 14px system-ui;text-decoration:underline;min-height:44px;margin-top:22px}#e{color:#ff8fa3;font-weight:600;margin:12px 0 0}`;
export const paginaActiva = () => new Response(`<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="robots" content="noindex"><meta name="referrer" content="no-referrer"><title>BideBat, cuenta del dueño</title><link rel="icon" href="/icono-192.png"><style>${ESTILO}</style></head><body><main><img src="/icono-192.png" width="96" height="96" alt=""><h1>Cuenta del dueño</h1><p>Escribe el correo del dueño y elige la contraseña del panel: 12 caracteres o más, y que no uses en otro sitio. Solo ese correo podrá entrar al panel.</p><form><input name="correo" type="email" placeholder="Correo" aria-label="Correo" autocomplete="username" required><input name="clave" type="password" minlength="12" placeholder="Contraseña nueva" aria-label="Contraseña nueva" autocomplete="new-password" required><input name="otra" type="password" placeholder="Repítela" aria-label="Repite la contraseña" autocomplete="new-password" required><button>Guardar</button></form><p id="e" role="alert"></p></main><script>
const f=document.forms[0],e=document.getElementById('e'),c=location.hash.slice(1);history.replaceState(null,'','/activar');if(!c)e.textContent='Abre el enlace completo que te han dado.';f.onsubmit=async v=>{v.preventDefault();e.textContent='';if(f.clave.value!==f.otra.value)return e.textContent='Las contraseñas no coinciden.';const b=f.querySelector('button');b.disabled=true;try{const r=await fetch('/b/activa',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({codigo:c,correo:f.correo.value,clave:f.clave.value})}),j=await r.json();if(r.ok){document.querySelector('main p').textContent='Listo. Ya puedes entrar con ese correo y esa contraseña en BideBat, en Cuenta.';f.outerHTML='<a class="b" href="/">Abrir BideBat</a>';return}e.textContent=j.error}catch{e.textContent='No hay conexión.'}b.disabled=false}</script></body></html>`, { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'X-Frame-Options': 'DENY', 'Referrer-Policy': 'no-referrer' } });

export function pagina(e) {
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  return new Response(`<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="robots" content="noindex"><title>BideBat, en mantenimiento</title><link rel="icon" href="/icono-192.png"><style>${ESTILO}</style></head><body><main><img src="/icono-192.png" width="96" height="96" alt=""><h1>En mantenimiento</h1><p>${esc(e.mensaje || 'Estamos haciendo cambios en BideBat. Vuelve en un rato.')}</p><button id="d">Soy el dueño</button><form hidden><input name="correo" type="email" placeholder="Correo" aria-label="Correo" autocomplete="username" required><input name="clave" type="password" placeholder="Contraseña" aria-label="Contraseña" autocomplete="current-password" required><button>Entrar</button></form><p id="e" role="alert"></p></main><script>
let eu=false;try{eu=(localStorage.getItem('idioma')||navigator.language).startsWith('eu')}catch{}if(eu){document.documentElement.lang='eu';document.querySelector('h1').textContent='Mantentze-lanetan';const p=document.querySelector('main p');if(p.textContent==='Estamos haciendo cambios en BideBat. Vuelve en un rato.')p.textContent='Aldaketak egiten ari gara BideBaten. Itzuli geroxeago.';document.getElementById('d').textContent='Jabea naiz';const c=document.forms[0];c.correo.placeholder='Posta elektronikoa';c.clave.placeholder='Pasahitza';c.querySelector('button').textContent='Sartu'}
const f=document.forms[0],d=document.getElementById('d'),e=document.getElementById('e');d.onclick=()=>{f.hidden=false;d.hidden=true;f.correo.focus()};f.onsubmit=async v=>{v.preventDefault();e.textContent='';const b=f.querySelector('button');b.disabled=true;try{const r=await fetch('/b/entra',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({correo:f.correo.value,clave:f.clave.value})}),j=await r.json();if(r.ok)return location.reload();e.textContent=j.error}catch{e.textContent='No hay conexión.'}b.disabled=false};
setInterval(async()=>{if(document.hidden||!f.hidden)return;try{const j=await(await fetch('/b/estado',{cache:'no-store'})).json();if(j.mantenimiento===false)location.reload()}catch{}},30000)</script></body></html>`, { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'Retry-After': '600', 'X-Frame-Options': 'DENY' } });
}
