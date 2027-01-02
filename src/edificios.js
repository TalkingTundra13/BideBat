// Edificios con aspecto real y las tiendas que hay de verdad en cada fachada. Lo llama el mapa al construir la ciudad.
// La planta, la altura, el color y el tejado salen de OpenStreetMap (ciudad.js); lo que no consta se elige según la zona.
const MURO_CENTRO = ['#ffe6b5', '#ffd894', '#fff1d6', '#ffcf9e', '#ffe0c2', '#fbe3a4', '#ffd2b8', '#f6ecff'], MURO = ['#ffeccb', '#ffc99b', '#ff9f7d', '#ffb7a0', '#fff4e0', '#bfe3f2', '#f58a6b', '#ffe08a', '#cdeccf', '#f7c6dd', '#d9cdfa'], TEJA = ['#e8623a', '#f27a4a', '#dc5232', '#f58d58'], PIZARRA = ['#5b86b5', '#6f9ac4', '#4d76a6'], AZOTEA = ['#e2bf90', '#eccb98', '#84c768', '#dda97e', '#6dbd80', '#9fc3d6'];
const rgb = s => { const v = parseInt(s.slice(1), 16); return [v >> 16, v >> 8 & 255, v & 255]; }, azar = n => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
const APLASTA = `uniform vec3 uF; float sq(vec3 c){ return mix(1.,smoothstep(12.,34.,distance(c.xy,uF.xy)-c.z),uF.z); }`;
const VS = `${APLASTA} uniform float pronto; attribute vec4 col; attribute vec3 mid; attribute vec3 inf; uniform vec4 uA[4]; varying float vCorte; varying vec4 vC; flat varying vec3 vI; varying vec3 vN, vW; varying vec2 vU;
void main(){ vCorte=1e5; for(int i=0;i<4;i++) if(distance(mid.xy,uA[i].xy)<.3) vCorte=uA[i].z; vC=col; if(col.a<.9) vC.rgb=mix(col.rgb,col.rgb*vec3(.24,.2,.32)+vec3(.055,.04,.165),pronto); vN=normal; vU=uv; vI=inf; vec3 p=position; float k=sq(mid); p.y+=uv.y*k-(1.-k)*9.; vW=vec3(position.x,uv.y,position.z); gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }`;
// vI: altura del edificio, número al azar, tipo (0 viviendas, 1 cristal, 2 iglesia, 3 nave)
const FS = low => `uniform vec3 amb; uniform float night, snow; varying float vCorte; varying vec4 vC; flat varying vec3 vI; varying vec3 vN, vW; varying vec2 vU;
float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
float ns(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),f.x),f.y); }
float caja(vec2 f, vec2 c, vec2 r, vec2 a){ vec2 q=smoothstep(r+a,r-a,abs(f-c)); return q.x*q.y; }
void main(){ if(vU.y>vCorte) discard; vec3 n=normalize(vN), c=vC.rgb, em=vec3(0.); float ek=0.; float sol=max(dot(n,normalize(vec3(-.6,.7,.45))),0.); float luz=(.74+.44*sol+.08*n.y)*(1.+.55*night); vec3 calle=vec3(1.,.72,.42)*night*.26*exp(-max(vU.y,0.)*.16);
 if(vU.x<0.){ // tejado
  ${low ? '' : 'float fw=fwidth(vW.y*3.2)+fwidth(vW.x+vW.z)*.4; float hil=n.y<.97?smoothstep(.0,.35,abs(fract(vW.y*3.2)-.5)):1.; c*=mix(1.,.78+.26*hil,clamp(1.-fw*1.6,0.,1.)); ' + (liso ? 'c*=.97+.06*ns(vW.xz*.12);' : 'c*=.9+.2*ns(vW.xz*.6);') + ' if(n.y>.97){ vec2 g=abs(fract(vW.xz/4.)-.5);  ' + (liso ? 'c*=mix(1.,.94+.06*step(.03,min(g.x,g.y)),clamp(1.-fwidth(vW.x)*3.,0.,1.));' : 'c*=.94+.06*step(.03,min(g.x,g.y));') + ' }'}
  c=mix(c,vec3(.95,.96,.99),snow*.8*smoothstep(.4,.8,n.y)); gl_FragColor=vec4(c*luz*.93*amb,1.); return; }
 float y=vU.y; ${low ? '' : `
 float r=vI.y, mt=y*1.; c*=${liso ? '.98+.04' : '.93+.14'}*ns(vec2(vU.x*2.3,y*.55)+r*50.); c*=mix(.72,1.,smoothstep(-.5,3.5,y));
 if(vI.z<.5||vI.z>2.5){
  bool bajo=y<4.; float py=bajo?y/4.:(y-4.)/3.05, piso=bajo?-1.:floor(py); vec2 f=vec2(fract(vU.x),bajo?py:fract(py)); vec2 a=max(vec2(fwidth(vU.x),fwidth(bajo?y/4.:py)),vec2(.012)); float cerca=clamp(1.35-max(a.x,a.y)*3.2,0.,1.);
  vec2 id=vec2(floor(vU.x),piso); float azul=h(id+r*31.); bool nave=vI.z>2.5;
  vec3 cielo=mix(vec3(.16,.36,.56),vec3(.55,.84,.98),clamp(f.y*.7+.25*azul+.2*n.z,0.,1.)); vec3 marco=r>.72?vec3(.32,.25,.19):vec3(.93,.92,.88);
  if(y>=0.&&y<vI.x-1.){
   if(bajo&&!nave){ // planta baja: zócalo de piedra, portal o escaparate apagado
    c=mix(c*.95,vec3(.86,.76,.62),.3); c*=1.-.2*(1.-smoothstep(.0,a.y*1.5,abs(fract(y*1.6)-.5)-.44))*cerca; float hueco=caja(f,vec2(.5,.40),vec2(.40,.36),a), dentro=caja(f,vec2(.5,.40),vec2(.365,.325),a);
    vec3 esc=azul>.8?mix(vec3(.30,.20,.13),vec3(.40,.28,.18),step(.5,fract(f.x*4.))):mix(vec3(.09,.11,.13),vec3(.34,.40,.44),smoothstep(.1,.9,f.y+f.x*.3)); c=mix(c,mix(vec3(.20,.19,.18),esc,dentro),hueco*cerca); if(azul<.35&&night>.02){ ek=dentro*night*cerca*.8; em=vec3(1.,.86,.62); }
   } else {
    float alto=r>.45?.37:.29, cy=r>.45?.46:.5, an=nave?.40:.2; float jam=caja(f,vec2(.5,cy),vec2(an+.055,alto+.05),a), vid=caja(f,vec2(.5,cy),vec2(an,alto),a); float part=smoothstep(.012,.012+a.x,abs(f.x-.5))*smoothstep(.012,.012+a.y,abs(f.y-cy-alto*.35)); 
    c=mix(c,vec3(1.,.97,.91),jam*cerca*.85); vec3 g=mix(marco,cielo,part*cerca+(1.-cerca)); float per=step(.72,h(id*1.7+r*9.)); if(per>.5&&f.y>cy+alto*(1.-2.*azul*.8)) g=mix(vec3(.78,.75,.68),vec3(.66,.63,.57),step(.5,fract(f.y*22.)));
    c=mix(c,g,vid*mix(.75,1.,cerca)); c*=1.-.28*caja(f,vec2(.5,cy+alto-.02),vec2(an,.03),a)*cerca;
    if(night>.02){ float enc=step(.56,h(id*3.1+r*77.)); ek=enc*vid*night*mix(.6,1.,part); em=mix(vec3(1.,.78,.42),vec3(1.,.90,.70),azul); }
    if(!nave&&r>.45&&mod(id.x+floor(r*7.),r>.8?1.:2.)<.5){ float ba=caja(f,vec2(.5,.16),vec2(.36,.15),a), los=caja(f,vec2(.5,.03),vec2(.40,.035),a); float hie=max(1.-smoothstep(.10,.10+a.x*9.,abs(fract(f.x*9.)-.5)),smoothstep(.27,.29,f.y)); c=mix(c,vec3(.13,.13,.14),ba*hie*.85*cerca); ek*=1.-ba*hie*.8; c=mix(c,vec3(.80,.77,.70),los*cerca); c*=1.-.3*caja(f,vec2(.5,.97),vec2(.40,.05),a)*cerca; } }
  }
  float imp=smoothstep(.12,.04,abs(y-4.05))+smoothstep(.55,.35,abs(y-vI.x+.45)); c=mix(c,vec3(1.,.97,.90),clamp(imp,0.,1.)*.8*step(5.,vI.x)); c*=1.-.25*smoothstep(1.5,1.,abs(y-vI.x+1.9))*step(5.,vI.x)*step(y,vI.x-1.);
 } else if(vI.z<1.5){ vec2 f=fract(vec2(vU.x*1.4,y*.5)); c=mix(vec3(.55,.68,.74),vec3(.80,.88,.90),smoothstep(0.,vI.x,y)); c*=.86+.14*step(.06,min(f.x,f.y)); ek=night*.55; em=vec3(.72,.90,1.); }
 else { vec2 b=vec2(vU.x*2.2+.5*mod(floor(y*1.3),2.),y*1.3); vec2 f=fract(b); c*=.92+.12*h(floor(b)); c*=.82+.18*step(.05,min(f.x,f.y)); vec2 w=vec2(fract(vU.x*.5),y/max(vI.x,8.)); float v=step(abs(w.x-.5),.13)*step(abs(w.y-.5),.24-max(0.,abs(w.x-.5))); c=mix(c,vec3(.17,.19,.26),v*.85); ek=v*night*.7; em=vec3(1.,.72,.36); }`}
 gl_FragColor=vec4(mix(c*(luz*amb+calle),em,clamp(ek,0.,1.)),1.); }`;

function area(q) { let a = 0; q.forEach((p, i) => { const s = q[(i + 1) % q.length]; a += p[0] * s[1] - s[0] * p[1]; }); return a / 2; }
// mete el contorno hacia dentro d metros; null si algún lado se da la vuelta
function encoge(q, d, sg) {
  const n = q.length, L = q.map((p, i) => { const s = q[(i + 1) % n], dx = s[0] - p[0], dz = s[1] - p[1], l = Math.hypot(dx, dz) || 1; return { dx: dx / l, dz: dz / l, l }; }), o = [];
  for (let i = 0; i < n; i++) { const a = L[(i + n - 1) % n], b = L[i], ax = -a.dz * sg, az = a.dx * sg, bx = -b.dz * sg, bz = b.dx * sg, k = 1 + ax * bx + az * bz; if (k < .25) return null; o.push([q[i][0] + (ax + bx) / k * d, q[i][1] + (az + bz) / k * d]); }
  for (let i = 0; i < n; i++) { const s = o[(i + 1) % n], v = (s[0] - o[i][0]) * L[i].dx + (s[1] - o[i][1]) * L[i].dz; if (v < Math.min(.6, L[i].l * .3)) return null; } return o;
}

import { esHito } from './hitos.js';
import { real, mate, colores } from './real.js';
import { interiores } from './interior.js';
import { vida } from './vida.js';
import { kursaal, esKursaal } from './kursaal.js';
import { anoeta, esAnoeta } from './anoeta.js';
import { PRUEBAS } from './rama.js';
import { bretxa, esBretxa, BRETXA } from './bretxa.js';
const nueva = PRUEBAS && document.documentElement.classList.contains('r2');
const liso = document.documentElement.classList.contains('r2'); // la interfaz nueva lleva tejados más lisos
// fachadas de verdad: arenisca de Igueldo en el ensanche; revoco, ladrillo y hormigón en los barrios; teja árabe, pizarra y grava
const PIEDRAS = ['#e8d2a0', '#f0deb4', '#dfc592', '#f3e6c6', '#e6c9a0', '#efd9ab', '#e3d3b2', '#f6ebd2'], FACHADAS = ['#efe3cd', '#e6c48f', '#cf7f5f', '#f4ead6', '#dc9a72', '#e9d3b0', '#c4745a', '#dcd9d0', '#f6efe0', '#dcb98a', '#c9d3d6'], TEJAS = ['#cf6a45', '#db7a50', '#c05c3d', '#d6825a'], PIZ = ['#5c6b80', '#68788c', '#536075'], CUBIERTA = ['#b5aea3', '#c6beb0', '#a7a29b', '#bfab97', '#cdc5b8'];
const pinta = h => { const c = rgb(h); return real && !PROPIAS.has(h) ? colores([c])[0] : c; }, PROPIAS = new Set([...PIEDRAS, ...FACHADAS, ...TEJAS, ...PIZ, ...CUBIERTA]);
// suciedad bajo cornisas, juntas de sillería y reflejos del cielo en los cristales
const piedra = s => s.replace('vec3 cielo=mix(vec3(.16,.36,.56),vec3(.55,.84,.98)', 'vec3 cielo=mix(vec3(.12,.24,.38),vec3(.50,.74,.90)').replace('float imp=smoothstep(', 'float gri=ns(vec2(vU.x*1.1,y*.16)+r*31.), fwy=fwidth(y); c*=.92+.12*gri; c*=1.-.07*smoothstep(.55,.85,ns(vec2(vU.x*5.,y*.22)))*smoothstep(vI.x-9.,vI.x,y); { vec2 sj=vec2(vU.x*2.6+.5*mod(floor(y*1.9),2.),y*1.9); vec2 sf=abs(fract(sj)-.5); float cc=clamp(1.-fwy*9.,0.,1.); c*=1.-.10*cc*smoothstep(.455,.49,max(sf.x,sf.y)); c*=1.+(h(floor(sj))-.5)*.10*cc; } float imp=smoothstep(').replace('vec3(1.,.97,.90),clamp(imp,0.,1.)*.8', 'c*1.18,clamp(imp,0.,1.)*.8').replace('vec3(1.,.97,.91),jam*cerca*.85', 'mix(c*1.16,vec3(.82,.80,.75),.45),jam*cerca*.85');
window.BideBatCiudad = function (q) { window.BideBatLuz = q.env; return ciudad(q); }; const ciudad = function ({ escena, edificios, alto, oscuro, foco, env, bajo, T, triangula, x0, z0, ancho, largo, calles, playas, aMundo, detalle, cota, pueblos }) {
  const datos = window.BideBatDatos || { e: {} }, trozos = Array.from({ length: 36 }, () => ({ P: [], N: [], K: [], U: [], M: [], I: [] })), centro = [-900, -650];
  const mbx = document.documentElement.classList.contains('g3d');
  edificios.forEach((b, n) => {
    if (mbx && esHito((b.a + b.c) / 2, (b.b + b.d) / 2)) { b.k = 1; return; } // los monumentos los pone Mapbox
    if (nueva && esBretxa((b.a + b.c) / 2, (b.b + b.d) / 2)) { b.k = 1; return; } // La Bretxa, también aparte
    if (liso && (esKursaal((b.a + b.c) / 2, (b.b + b.d) / 2) || esAnoeta((b.a + b.c) / 2, (b.b + b.d) / 2))) { b.k = 1; return; } // el Kursaal y Anoeta se construyen aparte
    const mx = (b.a + b.c) / 2, mz = (b.b + b.d) / 2, base = alto(mx, mz), q = b.q, rad = Math.hypot(b.c - b.a, b.d - b.b) * .38, R = azar(n), so = oscuro(mx, mz), t = trozos[Math.min(5, Math.max(0, (mz - z0) / largo * 6 | 0)) * 6 + Math.min(5, Math.max(0, (mx - x0) / ancho * 6 | 0))];
    const [hO, cO, fO, tO] = datos.e[n] || [], h = hO || b.h, ens = Math.hypot(mx - centro[0], mz - centro[1]) < 1250, S = area(q), sg = S > 0 ? 1 : -1, m2 = Math.abs(S), pal = real ? ens ? PIEDRAS : FACHADAS : ens ? MURO_CENTRO : MURO;
    const muro = pinta(cO || (b.k === 1 ? '#c9dde2' : b.k === 2 ? '#cdb893' : b.k === 3 ? '#d5d2ca' : pal[R * pal.length | 0])), plano = fO === 'flat' || b.k === 1 || (b.k === 3 && m2 > 700) || m2 > 2600 || h < 3.2, teja = pinta(real && !tO ? (plano || m2 > 1500 ? CUBIERTA[R * 89 % 5 | 0] : ens && R > .55 ? PIZ[R * 97 % 3 | 0] : TEJAS[R * 97 % 4 | 0]) : tO || (plano || m2 > 1500 ? AZOTEA[R * 89 % 6 | 0] : ens && R > .62 ? PIZARRA[R * 97 % 3 | 0] : TEJA[R * 97 % 4 | 0]));
    const v = (x, z, y, nx, ny, nz, k, u) => { t.P.push(x, base, z); t.N.push(nx * 127, ny * 127, nz * 127); t.K.push(k[0], k[1], k[2], so ? 200 : 255); t.U.push(u, y); t.M.push(mx, mz, rad); t.I.push(h, R, b.k); };
    q.forEach((p, i) => { const s = q[(i + 1) % q.length], L = Math.hypot(s[0] - p[0], s[1] - p[1]) || 1, nx = (s[1] - p[1]) / L * sg, nz = -(s[0] - p[0]) / L * sg, w = Math.max(1, Math.round(L / 3.2)); for (const [e, u, y] of [[p, 0, -5], [s, w, -5], [p, 0, h], [p, 0, h], [s, w, -5], [s, w, h]]) v(e[0], e[1], y, nx, 0, nz, muro, u); });
    let cima = null, sube = 0; if (!plano) for (const d of m2 < 400 ? [5.5, 4, 3, 2, 1.2] : [3.2, 2.2, 1.3]) { cima = encoge(q, d, sg); if (cima) { sube = d * (ens ? .95 : .55); break; } }
    if (cima) q.forEach((p, i) => { const j = (i + 1) % q.length, s = q[j], c = cima[i], e = cima[j], L = Math.hypot(s[0] - p[0], s[1] - p[1]) || 1, nx = (s[1] - p[1]) / L * sg, nz = -(s[0] - p[0]) / L * sg, k = ens ? .72 : .48, w = Math.sqrt(1 - k * k); for (const [a, y] of [[p, h], [s, h], [c, h + sube], [c, h + sube], [s, h], [e, h + sube]]) v(a[0], a[1], y, nx * k, w, nz * k, teja, -1); });
    const c = cima || q; for (const f of triangula(c)) for (const i of f) v(c[i][0], c[i][1], h + sube, 0, 1, 0, teja, -1);
  });
  const abiertos = Array.from({ length: 4 }, () => new T.Vector4(1e7, 1e7, 1e5, 0)), mat = new T.ShaderMaterial({ side: 2, uniforms: { uA: { value: abiertos }, uF: foco, amb: env.amb, night: env.night, snow: env.snow, pronto: env.pronto }, vertexShader: VS, fragmentShader: real ? piedra(mate(FS(bajo))) : FS(bajo) });
  for (const t of trozos) if (t.P.length) { const g = new T.BufferGeometry(), f = (k, A, n, z) => g.setAttribute(k, new T.BufferAttribute(new A(t[z]), n, A !== Float32Array)); f('position', Float32Array, 3, 'P'); f('normal', Int8Array, 3, 'N'); f('col', Uint8Array, 4, 'K'); f('uv', Float32Array, 2, 'U'); f('mid', Float32Array, 3, 'M'); f('inf', Float32Array, 3, 'I'); g.computeBoundingSphere(); g.boundingSphere.radius += 90; escena.add(new T.Mesh(g, mat)); }
  window.BideBatT = T; if (window.BideBatReal) window.BideBatReal.env = env; if (!bajo) tiendas({ escena, edificios, alto, foco, env, T }); const dentro = (q, x, z) => { let c = false; for (let i = 0, j = q.length - 1; i < q.length; j = i++) if ((q[i][1] > z) !== (q[j][1] > z) && x < (q[j][0] - q[i][0]) * (z - q[i][1]) / (q[j][1] - q[i][1]) + q[i][0]) c = !c; return c; }, casas = interiores({ escena, edificios, alto, env, T, bajo, abiertos, foco, dentro, triangula });
  vida({ interior: casas, escena, edificios, calles, playas, suelo: alto, aMundo, env, bajo, T, detalle, cota, pueblos });
  if (liso) { kursaal({ escena, alto, env, T, triangula, bajo, foco }); anoeta({ escena, alto, env, T, bajo }); } if (nueva) bretxa({ escena, alto, env, T });
};

// --- tiendas: rótulo con su nombre, escaparate y toldo, solo alrededor de donde se mira
const COL = { f: '#13803c', s: '#1f7a3a', r: '#7a2230', c: '#6b4426', b: '#2b2b30', m: '#1d1d22', d: '#8a3d6b', p: '#b06a1c', k: '#1c4f8f', h: '#223a5e', o: '#36474f', u: '#7b2f8a' }, ANCHO = 408, ALTO = 102, COLS = 5, FILAS = 20, MAX = COLS * FILAS;
function tiendas({ escena, edificios, alto, foco, env, T }) {
  let L = null, pide = false, ult = null, malla = null; const c = document.createElement('canvas'); c.width = 2048; c.height = 2048; const g = c.getContext('2d'), tex = new T.CanvasTexture(c); tex.anisotropy = 4;
  const mat = new T.ShaderMaterial({ side: 2, uniforms: { map: { value: tex }, uF: foco, amb: env.amb, night: env.night }, vertexShader: `${APLASTA} attribute vec3 mid; attribute vec4 tin; varying vec2 vU; varying vec4 vT; void main(){ vU=uv; vT=tin; vec3 p=position; float k=sq(mid); p.y=mix(p.y-60.,p.y,step(.92,k)); gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }`, fragmentShader: `uniform sampler2D map; uniform vec3 amb; uniform float night; varying vec2 vU; varying vec4 vT; void main(){ vec3 c; float e=0.; if(vT.a>.9){ c=texture2D(map,vU).rgb; e=.75; } else if(vT.a>.4){ c=mix(vT.rgb,vec3(.96,.95,.92),step(.5,fract(vU.x*4.))); c*=.7+.3*vU.y; } else { vec2 f=vU; float m=step(.03,f.x)*step(f.x,.97)*step(.05,f.y)*step(f.y,.95)*step(.012,abs(f.x-.68)); float cosa=step(f.y,.18+.22*fract(sin(floor(f.x*9.)*12.9+vT.r*40.)*437.5))*step(.12,fract(f.x*9.)); vec3 v=mix(vec3(.20,.24,.27),vec3(.52,.58,.60),f.y); v=mix(v,mix(vT.rgb,vec3(.85,.78,.66),.5),cosa*step(f.x,.66)); c=mix(vec3(.12),v,m); e=.6*m; c=mix(c,mix(vec3(1.,.88,.66),vT.rgb+.35,cosa*.6),night*m*.8); } gl_FragColor=vec4(mix(c*amb,c,max(night,.0)*e),1.); }` });
  const carga = () => { if (L || pide) return; pide = true; fetch('/tiendas.json').then(r => r.ok ? r.json() : Promise.reject(new Error(r.status))).then(d => { L = window.BideBatTiendas = nueva ? d.filter(t => t[4] !== BRETXA) : d; ult = null; }).catch(e => { console.warn('Tiendas', e.message); setTimeout(() => { pide = false; }, 30000); }); };
  function monta(x, z) {
    const l = L.map(t => [Math.hypot(t[0] - x, t[1] - z), t]).filter(t => t[0] < 330).sort((a, b) => a[0] - b[0]).slice(0, MAX), P = [], U = [], M = [], K = []; g.textBaseline = 'middle'; g.textAlign = 'center';
    l.forEach(([, [tx, tz, a, w, b, tipo, nombre]], i) => {
      const cx = i % COLS * ANCHO, cy = (i / COLS | 0) * ALTO, col = COL[tipo] || COL.o, k = rgb(col); g.fillStyle = col; g.fillRect(cx, cy, ANCHO, ALTO); g.fillStyle = '#ffffff22'; g.fillRect(cx, cy, ANCHO, 6); g.fillStyle = '#fff'; let px = 60, s = (tipo === 'f' ? '✚ ' : '') + nombre; const fam = "'Grandstander Variable',system-ui,sans-serif"; g.font = `800 ${px}px ${fam}`; const med = g.measureText(s).width, cabe = ANCHO * .93 * Math.min(1, w / 5.6); if (med > cabe) { px = Math.max(30, px * cabe / med); g.font = `800 ${px}px ${fam}`; }
      g.save(); g.beginPath(); g.rect(cx, cy, ANCHO, ALTO); g.clip(); g.translate(cx + ANCHO / 2, cy + ALTO / 2 + 3); g.scale(5.6 / w, 1); g.fillText(s, 0, 0, cabe); g.restore();
      const e = edificios[b], mx = (e.a + e.c) / 2, mz = (e.b + e.d) / 2, rad = Math.hypot(e.c - e.a, e.d - e.b) * .38, base = alto(mx, mz), nx = Math.cos(a), nz = Math.sin(a), ux = nz, uz = -nx; // u: a la derecha de quien mira la fachada
      const cara = (l0, l1, y0, y1, o0, o1, uv, t) => { const p = (s, y, o) => [tx + ux * s + nx * o, base + y, tz + uz * s + nz * o]; for (const [s, y, o, u, v] of [[l0, y0, o0, 0, 0], [l1, y0, o0, 1, 0], [l1, y1, o1, 1, 1], [l0, y0, o0, 0, 0], [l1, y1, o1, 1, 1], [l0, y1, o1, 0, 1]]) { P.push(...p(s, y, o)); U.push(uv ? (cx + 2 + u * (ANCHO - 4)) / c.width : u, uv ? 1 - (cy + 2 + (1 - v) * (ALTO - 4)) / c.height : v); M.push(mx, mz, rad); K.push(k[0] / 255, k[1] / 255, k[2] / 255, t); } }, h = w / 2;
      cara(-h, h, .15, 3, .12, .12, false, 0); cara(-h, h, 3.02, 4.45, .4, .4, true, 1); if ('rcdps'.includes(tipo)) cara(-h, h, 2.45, 3.05, 1.35, .3, false, .5);
    });
    tex.needsUpdate = true; if (malla) { escena.remove(malla); malla.geometry.dispose(); malla = null; } if (!P.length) return;
    const q = new T.BufferGeometry(); for (const [n, A, s] of [['position', P, 3], ['uv', U, 2], ['mid', M, 3], ['tin', K, 4]]) q.setAttribute(n, new T.BufferAttribute(new Float32Array(A), s)); malla = new T.Mesh(q, mat); malla.frustumCulled = false; escena.add(malla);
  }
  let n = 0; const previo = escena.onBeforeRender; escena.onBeforeRender = function (r, s, cam, ...z) {
    previo?.call(this, r, s, cam, ...z); if (++n % 12) return; const e = cam.matrixWorld.elements, dy = -e[9]; if (dy > -.05) return; const y = e[13] - 15, d = y / -dy, cerca = d < 1000; if (malla) malla.visible = cerca; if (!cerca) return; if (!L) return carga();
    const x = e[12] - e[8] * d, zz = e[14] - e[10] * d; if (ult && Math.hypot(x - ult[0], zz - ult[1]) < 70) return; ult = [x, zz]; monta(x, zz);
  };
}
