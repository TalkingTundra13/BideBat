// Ubicación: se pide una vez, se recuerda lo que decidió la persona y solo se vuelve a preguntar si toca el botón y no hay posición.
const lee = k => { try { return localStorage.getItem(k); } catch { return null; } }, pon = (k, v) => { try { localStorage.setItem(k, v); } catch { } };
let ojo = null, ultima = null, mal = false; const G = navigator.geolocation, ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const llega = p => { ultima = [p.coords.latitude, p.coords.longitude]; mal = false; pon('ubi', 'si'); window.oficial?.me?.(...ultima); };
function vigila() { if (ojo !== null || !G) return; ojo = G.watchPosition(llega, e => { mal = true; if (e.code === 1) { G.clearWatch(ojo); ojo = null; pon('ubi', 'no'); } }, { enableHighAccuracy: true, maximumAge: 15000 }); }
const permiso = async () => { try { return (await navigator.permissions.query({ name: 'geolocation' })).state; } catch { return lee('ubi') ? 'no se sabe' : 'prompt'; } };
// al abrir: solo pregunta la primera vez de todas; si ya se decidió, no molesta
async function arranca() { const p = await permiso(); if (p === 'granted' || (p === 'prompt' && !lee('ubi'))) vigila(); }
function cartel(e) {
  document.querySelector('#ubi')?.remove(); const no = e?.code === 1, h = document.createElement('section'); h.id = 'ubi'; h.className = 'hoja'; h.setAttribute('role', 'alertdialog'); h.setAttribute('aria-label', 'Permitir ubicación');
  const pasos = l => `<ol class="pasos">${l.map(t => `<li>${t}</li>`).join('')}</ol>`;
  h.innerHTML = `<div class="card"><h2>${no ? 'Permitir ubicación' : 'No encuentro tu ubicación'}</h2><p class="ad">${no ? 'BideBat la usa para enseñarte lo que tienes cerca y llevarte a los sitios. No se guarda en ningún servidor.' : 'Puede que la ubicación del móvil esté apagada.'}</p>${no ? '<p class="ad">El móvil la tiene bloqueada. Para permitirla:</p>' + pasos(ios ? ['Abre Ajustes del iPhone', 'Entra en Privacidad y seguridad, Localización', 'Busca Sitios web de Safari y elige Al usarse la app', 'Vuelve aquí y toca Permitir ubicación'] : ['Mantén pulsado el icono de BideBat y toca la «i»', 'Entra en Permisos, Ubicación', 'Elige Permitir solo con la app en uso']) : pasos(['Baja el panel de ajustes rápidos del móvil', 'Enciende Ubicación', 'Vuelve aquí y toca el botón'])}<button class="btn go" data-si>${no ? 'Permitir ubicación' : 'Volver a intentarlo'}</button><button class="btn w" data-no>Ahora no</button></div>`;
  h.onclick = x => { if (x.target.closest('[data-no]') || x.target === h) h.remove(); if (x.target.closest('[data-si]')) { const b = x.target.closest('button'); b.disabled = true; b.textContent = 'Buscando…'; if (ios && no) return otra(); ir(); } }; document.body.append(h);
}
const ses = (k, v) => { try { if (v === undefined) return sessionStorage.getItem(k); v === null ? sessionStorage.removeItem(k) : sessionStorage.setItem(k, v); } catch { return null; } };
// en el iPhone, un «no» se queda pegado hasta recargar: si responde que no sin haber preguntado, se recarga una vez y entonces sí sale la ventana del sistema
const otra = () => { ses('ubi', 'pide'); location.reload(); };
function fallo(e) { if (e?.code !== 1) return cartel(e); if (e.ms > 900) return void ses('ubi', null); if (ios && ses('ubi') !== 'pedida') return otra(); ses('ubi', null); cartel(e); }
if (ses('ubi') === 'pide') { ses('ubi', 'pedida'); let n = 0; const r = setInterval(() => { if (document.querySelector('#load:not(.ok)') && ++n < 60) return; clearInterval(r); ir(); }, 300); }
const pide = () => new Promise((si, no) => { const t0 = performance.now(); if (!G) return no(new Error('sin GPS')); G.getCurrentPosition(p => { llega(p); ses('ubi', null); if (ojo === null) vigila(); si(ultima); }, e => { mal = true; if (e.code === 1) pon('ubi', 'no'); no({ code: e.code, message: e.message, ms: performance.now() - t0 }); }, { enableHighAccuracy: true, timeout: 12000, maximumAge: 10000 }); });
let en = null; const da = () => en ??= pide().finally(() => { en = null; }); // si el permiso está sin decidir, aquí sale la ventana del propio móvil
function ir() { da().then(() => { document.querySelector('#ubi')?.remove(); setTimeout(() => document.querySelector('#bMe')?.click(), 60); }, fallo); }
window.BideBatUbi = { arranca, ir, da, fallo, fresca: () => !!ultima && !mal, get ultima() { return ultima; } };
