// Vida inventada para la ciudad: gente que pasea, entra y sale de los locales, llena las playas y los sitios más visitados, coches y ciclistas.
// Nada de esto son datos reales. Se crea solo alrededor de donde se mira y se recoloca al moverse, para que no pese.
const az = Math.random, uno = l => l[az() * l.length | 0], rgb = s => { const v = parseInt(s.slice(1), 16); return [(v >> 16) / 255, (v >> 8 & 255) / 255, (v & 255) / 255]; };
// sitios con más gente: latitud, longitud, radio en metros y cuánta
const SITIOS = [[43.3243, -1.9851, 130, 5], [43.3228, -1.9838, 170, 5], [43.3246, -1.9836, 90, 3.5], [43.3211, -1.9858, 130, 4.5], [43.3182, -1.9868, 170, 3.5], [43.3160, -1.9905, 170, 3], [43.3169, -1.9813, 130, 4], [43.3203, -1.9815, 120, 3], [43.3217, -1.9829, 120, 3.5], [43.3242, -1.9783, 130, 4], [43.3252, -1.9737, 220, 3.5], [43.3233, -1.9760, 170, 3], [43.3178, -1.9768, 120, 3.5], [43.3170, -1.9742, 100, 2.5], [43.3214, -2.0056, 90, 4], [43.3170, -2.0060, 170, 2.5], [43.3223, -1.9905, 100, 3.5], [43.3239, -1.9892, 80, 2.5], [43.3213, -2.0100, 80, 3], [43.3013, -1.9736, 190, 3], [43.3112, -1.9790, 150, 2], [43.3060, -2.0105, 170, 2], [43.2935, -1.9720, 150, 2], [43.3105, -2.0070, 170, 2.2], [43.3142, -1.9985, 100, 2]];
const ROPA = ['#c94f4f', '#3f6fb5', '#2c3e57', '#e9e4da', '#d9a441', '#4d7a57', '#8c5a86', '#22242b', '#7f8c99', '#e08a5b', '#b8c9d6', '#f2f0ea'].map(rgb), PANT = ['#2d3a55', '#23242a', '#6a5b48', '#8b8d92', '#39425a', '#b8a98c'].map(rgb), PIEL = ['#f0c6a4', '#e2ad86', '#c48a60', '#8d5a3a', '#f3d2b5'].map(rgb), PELO = ['#2a1c14', '#5a3a22', '#a8793e', '#15120f', '#8b8580', '#7a3820'].map(rgb), COCHE = ['#e8e9ea', '#1f2226', '#8d9298', '#b9bdc1', '#7d1f26', '#26406b', '#f2f2f0', '#3b4a40', '#c4552d', '#5b6168'].map(rgb), BICI = ['#1f6fb8', '#3cc04a'].map(rgb), TELA = ['#e4574c', '#f3c742', '#3f8fd0', '#f4f1ea', '#42a37b', '#e88a3c'].map(rgb);

// --- piezas: cada vértice sabe de qué parte es (0 tronco, 1-2 piernas, 3-4 brazos, 5 cabeza, 6 pelo, 7 pintura, 8 negro, 9 cristal, 10 faro, 11 piloto, 12 metal)
function pieza() {
  const P = [], N = [], K = [], v = (p, n, k) => { P.push(...p); N.push(...n); K.push(k); }, cara = (a, b, c, d, k) => { const u = b.map((x, i) => x - a[i]), w = d.map((x, i) => x - a[i]), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = Math.hypot(...n) || 1, m = n.map(x => x / l); for (const q of [a, b, c, a, c, d]) v(q, m, k); };
  return { P, N, K,
    tubo(n, y0, y1, r0, r1, x, z, sx, sz, k) { const at = (i, y, r) => { const a = i / n * Math.PI * 2; return [[x + Math.cos(a) * r * sx, y, z + Math.sin(a) * r * sz], [Math.cos(a), .1, Math.sin(a)]]; }; for (let i = 0; i < n; i++) { const a = at(i, y0, r0), b = at(i + 1, y0, r0), c = at(i + 1, y1, r1), d = at(i, y1, r1); for (const q of [a, c, b, a, d, c]) v(q[0], q[1], k); for (const q of [d, [[x, y1, z]], c]) v(q[0], [0, 1, 0], k); } },
    bola(n, m, r, x, y, z, k, tope = 1) { const at = (i, j) => { const a = i / n * Math.PI * 2, b = j / m * Math.PI * tope, s = Math.sin(b); return [s * Math.cos(a), Math.cos(b), s * Math.sin(a)]; }; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const q = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)]; for (const e of [0, 1, 2, 0, 2, 3]) v([x + q[e][0] * r, y + q[e][1] * r, z + q[e][2] * r], q[e], k); } },
    // prisma con la tapa más pequeña que la base (carrocerías y cabinas)
    caja(x0, x1, y0, y1, a, k, m0 = 0, m1 = 0, mz = 0, kt = k) { const A = [[x0, y0, -a], [x1, y0, -a], [x1, y0, a], [x0, y0, a]], B = [[x0 + m0, y1, -a + mz], [x1 - m1, y1, -a + mz], [x1 - m1, y1, a - mz], [x0 + m0, y1, a - mz]]; cara(A[1], A[0], B[0], B[1], k); cara(A[3], A[2], B[2], B[3], k); cara(A[0], A[3], B[3], B[0], k); cara(A[2], A[1], B[1], B[2], k); cara(B[0], B[3], B[2], B[1], kt); },
    rueda(x, y, z, r, g, k, n = 9) { for (let i = 0; i < n; i++) { const a = i / n * 6.2832, b = (i + 1) / n * 6.2832, p = (t, s) => [x + Math.cos(t) * r, y + Math.sin(t) * r, z + s * g]; cara(p(a, -1), p(b, -1), p(b, 1), p(a, 1), k); for (const s of [1, -1]) for (const q of s > 0 ? [[x, y, z + g], p(a, 1), p(b, 1)] : [[x, y, z - g], p(b, -1), p(a, -1)]) v(q, [0, 0, s], k); } },
  };
}
function persona(g) { g.tubo(6, .84, 1.42, .17, .2, 0, 0, .78, 1.08, 0); for (const s of [-1, 1]) { g.tubo(5, 0, .9, .075, .095, 0, s * .095, 1, 1, s < 0 ? 1 : 2); g.tubo(5, .78, 1.38, .045, .06, 0, s * .245, 1, 1, s < 0 ? 3 : 4); } g.bola(7, 5, .145, .01, 1.6, 0, 5); g.bola(7, 3, .16, -.02, 1.63, 0, 6, .55); return g; }
function bici(g) { g.rueda(-.55, .34, 0, .34, .025, 8, 12); g.rueda(.55, .34, 0, .34, .025, 8, 12); g.caja(-.5, .5, .4, .52, .05, 7); g.caja(-.27, -.17, .5, .88, .03, 12); g.caja(.36, .48, .5, 1.06, .04, 7); g.caja(.52, .72, .82, 1.02, .14, 8); g.caja(-.36, -.1, .86, .93, .09, 8); g.caja(.32, .38, 1.04, 1.09, .27, 8); return g; }
function coche(g) { g.caja(-2.05, 2.05, .3, .86, .88, 7, .1, .16, .05); g.caja(-1.55, 1.1, .84, 1.42, .79, 9, .42, .72, .13, 7); g.caja(2.0, 2.07, .56, .72, .74, 10); g.caja(-2.09, -2.02, .6, .74, .74, 11); g.caja(-2.12, 2.12, .26, .4, .84, 8); for (const x of [-1.3, 1.3]) for (const z of [-.8, .8]) g.rueda(x, .32, z, .32, .1, 8); return g; }
function furgo(g) { g.caja(-2.6, 1.5, .4, 2.15, .97, 7, .04, .02, .06); g.caja(1.45, 2.6, .4, 1.15, .95, 7, 0, .1, .04); g.caja(1.42, 2.4, 1.1, 1.95, .9, 9, 0, .62, .08, 7); g.caja(2.55, 2.63, .6, .8, .8, 10); g.caja(-2.64, -2.58, .7, .95, .86, 11); for (const x of [-1.6, 1.7]) for (const z of [-.86, .86]) g.rueda(x, .36, z, .36, .11, 8); return g; }
function sombrilla(g) { g.tubo(5, 0, 2.1, .03, .03, 0, 0, 1, 1, 12); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.2832, b = (i + 1) / 8 * 6.2832; for (const t of [a, b]) void t; g.P.push(0, 2.35, 0, Math.cos(b) * 1.25, 1.85, Math.sin(b) * 1.25, Math.cos(a) * 1.25, 1.85, Math.sin(a) * 1.25); for (let j = 0; j < 3; j++) { g.N.push(Math.cos((a + b) / 2) * .4, .9, Math.sin((a + b) / 2) * .4); g.K.push(i % 2 ? 7 : 0); } } g.caja(-.2, 1.7, .02, .05, .42, 7); return g; }

// b: fase, cuánto se mueve, postura (0 de pie, 1 tumbada, 2 en bici, 3 sentada) y tamaño
const VS = `attribute float parte; attribute vec4 a, b; attribute vec3 c1, c2, c3, c4; uniform float night; varying vec3 vC, vN; varying float vE;
void main(){ vec3 p=position, n=normal; float k=parte, w=0., pv=0.;
 if(k>.5&&k<4.5){ bool br=k>2.5; float s=(k<1.5||k>3.5)?1.:-1.; pv=br?1.36:.86; w=sin(b.x)*s*b.y*(br?.55:.62); if(b.z>1.5&&b.z<2.5) w=br?1.15:.75+sin(b.x)*s*.42; if(b.z>2.5) w=br?.45:1.45; float c=cos(w), q=sin(w); vec2 d=vec2(p.x,p.y-pv); p.xy=vec2(d.x*c-d.y*q,d.x*q+d.y*c+pv); n.xy=vec2(n.x*c-n.y*q,n.x*q+n.y*c); }
 if(k<6.5){ if(b.z>1.5&&b.z<2.5){ p.x+=-.27+max(p.y-.9,0.)*.28; p.y+=.12; } if(b.z>2.5) p.y-=.72; if(b.z<.5) p.y+=abs(cos(b.x))*.035*b.y; if(b.z>.5&&b.z<1.5){ p=vec3(p.y-.85,.16-p.x,p.z); n=vec3(n.y,-n.x,n.z); } }
 vC=k<.5?c1:k<2.5?c2:k<4.5?mix(c1,c3,step(p.y,1.02)*.0+step(position.y,.95)):k<5.5?c3:k<6.5?c4:k<7.5?c1:k<8.5?vec3(.09,.09,.11):k<9.5?vec3(.16,.21,.26):k<10.5?mix(vec3(.85),vec3(1.,.95,.78),night):k<11.5?vec3(.75,.08,.08):vec3(.62,.64,.67);
 vE=k>9.5&&k<11.5?night:0.; float cs=cos(a.w), sn=sin(a.w); p*=b.w; p=vec3(p.x*cs+p.z*sn,p.y,-p.x*sn+p.z*cs)+a.xyz; vN=vec3(n.x*cs+n.z*sn,n.y,-n.x*sn+n.z*cs); gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }`;
const FS = `uniform vec3 amb; uniform float night; varying vec3 vC, vN; varying float vE; void main(){ float s=max(dot(normalize(vN),normalize(vec3(-.6,.7,.45))),0.); vec3 l=(.62+.5*s)*amb*(1.+.75*night)+vec3(.30,.21,.12)*night; gl_FragColor=vec4(mix(vC*l,vC,vE),1.); }`;

export function vida({ escena, edificios, calles, playas, agua, suelo, aMundo, env, bajo, T }) {
  const lote = (max, forma) => {
    const f = forma(pieza()), g = new T.BufferGeometry(), I = {}; g.setAttribute('position', new T.BufferAttribute(new Float32Array(f.P), 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(f.N), 3)); g.setAttribute('parte', new T.BufferAttribute(new Float32Array(f.K), 1));
    for (const [n, k] of [['a', 4], ['b', 4], ['c1', 3], ['c2', 3], ['c3', 3], ['c4', 3]]) { I[n] = new T.InstancedBufferAttribute(new Float32Array(max * k), k); if (k === 4) I[n].usage = 35048; g.setAttribute(n, I[n]); }
    const m = new T.InstancedMesh(g, mat, max); m.frustumCulled = false; m.count = 0; m.visible = false; escena.add(m); return { m, I, max, l: [] };
  };
  const mat = new T.ShaderMaterial({ side: 2, uniforms: { amb: env.amb, night: env.night }, vertexShader: VS, fragmentShader: FS });
  const G = bajo ? { gente: 110, coche: 22, furgo: 4, bici: 8, sombra: 20 } : { gente: 950, coche: 74, furgo: 12, bici: 34, sombra: 150 };
  const gente = lote(G.gente, persona), coches = lote(G.coche, coche), furgos = lote(G.furgo, furgo), bicis = lote(G.bici, g => persona(bici(g))), sombras = lote(G.sombra, sombrilla), LOTES = [gente, coches, furgos, bicis, sombras];
  const sitios = SITIOS.map(([la, lo, r, n]) => [...aMundo(la, lo), r, n]), fama = (x, z) => { let s = .3; for (const q of sitios) { const d = Math.hypot(x - q[0], z - q[1]) / q[2]; if (d < 2.4) s += q[3] * Math.exp(-d * d); } return s; };

  // --- dónde hay casa, agua o calle, por cuadrículas
  const CEL = 60, casas = new Map(), tramos = new Map(), puntas = new Map(), mete = (m, k, v) => { const l = m.get(k); l ? l.push(v) : m.set(k, [v]); }, celda = (x, z) => Math.floor(x / CEL) * 4096 + Math.floor(z / CEL);
  for (const e of edificios) for (let i = Math.floor(e.a / CEL); i <= Math.floor(e.c / CEL); i++) for (let j = Math.floor(e.b / CEL); j <= Math.floor(e.d / CEL); j++) mete(casas, i * 4096 + j, e);
  const dentro = (q, x, z) => { let c = false; for (let i = 0, j = q.length - 1; i < q.length; j = i++) if ((q[i][1] > z) !== (q[j][1] > z) && x < (q[j][0] - q[i][0]) * (z - q[i][1]) / (q[j][1] - q[i][1]) + q[i][0]) c = !c; return c; };
  const enCasa = (x, z) => (casas.get(celda(x, z)) || []).some(e => x > e.a && x < e.c && z > e.b && z < e.d && dentro(e.q, x, z)), punta = p => Math.round(p[0] / 3) * 65536 + Math.round(p[1] / 3);
  for (const r of calles) { r.L = [0]; for (let i = 1; i < r.q.length; i++) r.L.push(r.L[i - 1] + Math.hypot(r.q[i][0] - r.q[i - 1][0], r.q[i][1] - r.q[i - 1][1])); r.largo = r.L.at(-1); if (r.k === 7 || r.largo < 6) continue; for (const e of [0, 1]) mete(puntas, punta(r.q[e ? r.q.length - 1 : 0]), [r, e]); const s = new Set(); for (let d = 0; d <= r.largo; d += 25) { const p = en(r, d); s.add(celda(p[0], p[1])); } for (const c of s) mete(tramos, c, r); }
  function en(r, d) { let i = 1; while (i < r.L.length - 1 && r.L[i] < d) i++; const t = (d - r.L[i - 1]) / (r.L[i] - r.L[i - 1] || 1), a = r.q[i - 1], b = r.q[i], l = r.L[i] - r.L[i - 1] || 1; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, (b[0] - a[0]) / l, (b[1] - a[1]) / l]; }

  let nivel = 1; const mideVida = () => { try { nivel = +(localStorage.getItem('vida') ?? 1); } catch { } }; mideVida(); addEventListener('vida', mideVida);
  // --- a qué hora y en qué época
  const reloj = () => { const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Madrid', hour: 'numeric', month: 'numeric', hourCycle: 'h23' }).formatToParts(new Date()).map(x => [x.type, x.value])); return { h: +p.hour, mes: +p.month }; };
  let H = reloj(), foco = null, R = 0, cerca = [], playa = [], locales = [], suma = 0; const ritmo = () => H.h < 6 ? .42 : H.h < 8 ? .5 : H.h < 10 ? .8 : H.h < 22 ? 1 : .7, verano = () => H.mes > 5 && H.mes < 10, dia = () => H.h > 8 && H.h < 20; setInterval(() => { H = reloj(); }, 60e3);

  // --- lo que hay alrededor de donde se mira
  function mira(x, z, r) {
    foco = [x, z]; R = r; const s = new Set(); for (let i = Math.floor((x - r) / CEL); i <= Math.floor((x + r) / CEL); i++) for (let j = Math.floor((z - r) / CEL); j <= Math.floor((z + r) / CEL); j++) for (const q of tramos.get(i * 4096 + j) || []) s.add(q); cerca = [...s];
    suma = 0; for (const q of cerca) { const m = en(q, q.largo / 2); q.pie = q.k === 5 ? 0 : Math.min(q.largo, 200) * fama(m[0], m[1]) * ({ 0: q.w > 4 ? .22 : .8, 1: 3.4, 6: .5 }[q.k] ?? 1); suma += q.pie; }
    playa = playas.filter(p => x + r > p.a && x - r < p.c && z + r > p.b && z - r < p.d); const L = window.BideBatTiendas; locales = L ? L.filter(t => Math.hypot(t[0] - x, t[1] - z) < Math.min(r, 380)) : [];
  }
  const fuera = (x, z, m = 1.15) => Math.abs(x - foco[0]) > R * m || Math.abs(z - foco[1]) > R * m;
  const lugar = q => { for (let n = 0; n < 4; n++) { const d = az() * q.largo, p = en(q, d); if (!fuera(p[0], p[1], 1)) return d; } return -1; };
  const viste = (L, i, o) => { const c = { c1: uno(ROPA), c2: uno(PANT), c3: uno(PIEL), c4: uno(PELO), ...o }; for (const k of ['c1', 'c2', 'c3', 'c4']) { L.I[k].array.set(c[k], i * 3); L.I[k].needsUpdate = true; } };

  function naceGente(p, i) {
    p.t = 0; p.pose = 0; p.v = 0; p.fase = az() * 6.28; p.alto = .93 + az() * .2; if (az() < .08) p.alto *= .68; let r = az(), ropa = null;
    if (playa.length && r < .76) { // playa: en verano, toallas y sombrillas; el resto del año, paseos por la orilla
      const q = uno(playa); for (let n = 0; n < 12; n++) { const x = q.a + az() * (q.c - q.a), z = q.b + az() * (q.d - q.b); if (fuera(x, z, 1) || !dentro(q.q, x, z)) continue; p.x = x; p.z = z; const sol = verano() && dia(), a = az() * 6.28; p.rot = a; if (sol && az() < .55) { p.modo = 'quieto'; p.pose = az() < .7 ? 1 : 3; ropa = { c1: uno(TELA), c2: uno(PIEL) }; } else if (az() < .35) { p.modo = 'quieto'; p.pose = az() < .5 ? 3 : 0; } else { p.modo = 'vaiven'; p.ex = x + Math.cos(a) * 18; p.ez = z + Math.sin(a) * 18; if (!dentro(q.q, p.ex, p.ez)) { p.modo = 'quieto'; } p.ox = x; p.oz = z; p.v = .7 + az() * .6; p.s = az(); } viste(gente, i, ropa); return true; }
    }
    if (locales.length && (r = az()) < .34) { // entra o sale de un local que a esta hora está abierto
      for (let n = 0; n < 6; n++) { const t = uno(locales), k = t[5], abre = 'rc'.includes(k) ? H.h >= 8 || H.h < 2 : k === 'h' ? true : k === 'u' ? H.h > 9 && H.h < 23 : H.h >= 9 && H.h < 21; if (!abre) continue;
        const nx = Math.cos(t[2]), nz = Math.sin(t[2]), at = (o, l) => [t[0] + nx * o + nz * l, t[1] + nz * o - nx * l];
        if ('rc'.includes(k) && az() < .5) { const l = (az() - .5) * 6, c = at(2.4 + az(), l), a = az() * 6.28; p.x = c[0] + Math.cos(a) * .6; p.z = c[1] + Math.sin(a) * .6; if (enCasa(p.x, p.z)) continue; p.rot = Math.atan2(Math.sin(a), -Math.cos(a)); p.modo = 'corro'; p.pose = 0; p.dura = 25 + az() * 60; viste(gente, i); return true; }
        const l = (az() < .5 ? -1 : 1) * (7 + az() * 16), via = [at(-.7, 0), at(1.5 + az(), 0), at(1.6 + az() * 1.2, l)]; if (enCasa(...via[2]) || enCasa(...via[1])) continue; if (az() < .5) via.reverse(); p.modo = 'visita'; p.via = via; p.n = 0; p.s = az() * .9; p.v = 1 + az() * .5; [p.x, p.z] = via[0]; viste(gente, i); return true; }
    }
    if (!suma) return false; let s = az() * suma, q = null; for (q of cerca) if ((s -= q.pie) < 0) break; const d = lugar(q); if (d < 0) return false; const c = en(q, d), acera = q.k !== 0 && q.k !== 1 && q.k !== 6;
    p.modo = 'calle'; p.q = q; p.d = d; p.dir = az() < .5 ? 1 : -1; p.lado = acera ? (az() < .5 ? 1 : -1) * (q.w / 2 + .5 + az() * 1.3) : (az() - .5) * Math.max(.6, q.w - 1); p.v = .9 + az() * .7;
    if (enCasa(c[0] - c[3] * p.lado, c[1] + c[2] * p.lado)) { p.lado *= .45; if (enCasa(c[0] - c[3] * p.lado, c[1] + c[2] * p.lado)) return false; }
    if (!acera && az() < .22 * Math.min(1, fama(c[0], c[1]) / 3)) { p.x = c[0] - c[3] * p.lado; p.z = c[1] + c[2] * p.lado; p.rot = az() * 6.28; p.modo = 'corro'; p.dura = 15 + az() * 45; } viste(gente, i); return true;
  }
  const RODAR = { coche: q => q.k > 1 && q.k < 6 && q.w > 5, bici: q => q.k === 6 || q.k === 2 || q.k === 3 || (q.k === 1 && q.w > 5) };
  const sentido = q => q.w > 8.5 ? (az() < .5 ? 1 : -1) : (q.q[0][0] * 7 | 0) % 2 ? 1 : -1;
  function naceRueda(p, i, L, tipo) {
    for (let n = 0; n < 10; n++) { const q = uno(cerca); if (!q || !RODAR[tipo](q) || az() * 130 > q.largo * (q.k > 3 ? 1.6 : 1)) continue; const d = lugar(q); if (d < 0) continue; const c = en(q, d); if (enCasa(c[0], c[1])) continue; Object.assign(p, { t: 0, modo: 'calle', q, d, dir: sentido(q), vmax: tipo === 'bici' ? 3.6 + az() * 1.8 : (q.k > 3 ? 10 : 7) + az() * 3, fase: az() * 6, alto: 1, pose: tipo === 'bici' ? 2 : 0 }); p.v = p.vmax; p.carril = () => p.dir * (tipo === 'bici' ? Math.max(.3, p.q.w / 2 - .9) : p.q.w > 8.5 ? p.q.w / 4 : 0); p.lado = p.carril(); viste(L, i, { c1: tipo === 'bici' ? uno(BICI) : uno(COCHE) }); return true; } return false;
  }
  // al llegar al final de una calle sigue por otra que salga de ahí
  function sigue(p, vale, coche) {
    const f = p.dir > 0, o = p.q.q[f ? p.q.q.length - 1 : 0], l = (puntas.get(punta(o)) || []).filter(([r]) => r !== p.q && vale(r)); if (!l.length) return false; const c = en(p.q, f ? p.q.largo : 0), hx = c[2] * p.dir, hz = c[3] * p.dir, s = l.map(([r, e]) => { const q = en(r, e ? r.largo : 0), k = e ? -1 : 1; return { r, e, k, g: (q[2] * hx + q[3] * hz) * k }; }).filter(x => x.g > -.75 && (!coche || x.r.w > 8.5 || sentido(x.r) === x.k)); if (!s.length) return false; const x = uno(s); p.q = x.r; p.d = x.e ? x.r.largo : 0; p.dir = x.k; return true;
  }
  function anda(p, dt, tipo) {
    p.t += dt; if (p.modo === 'quieto') return !fuera(p.x, p.z); if (p.modo === 'corro') return (p.dura -= dt) > 0 && !fuera(p.x, p.z);
    if (p.modo === 'vaiven') { const l = Math.hypot(p.ex - p.ox, p.ez - p.oz); p.s += dt * p.v / l; if (p.s > 1) { p.s = 0; [p.ox, p.oz, p.ex, p.ez] = [p.ex, p.ez, p.ox, p.oz]; } p.x = p.ox + (p.ex - p.ox) * p.s; p.z = p.oz + (p.ez - p.oz) * p.s; p.rot = Math.atan2(-(p.ez - p.oz), p.ex - p.ox); return !fuera(p.x, p.z); }
    if (p.modo === 'visita') { const a = p.via[p.n], b = p.via[p.n + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; p.s += dt * p.v / l; if (p.s >= 1) { p.n++; p.s = 0; if (p.n > 1) return false; return true; } p.x = a[0] + (b[0] - a[0]) * p.s; p.z = a[1] + (b[1] - a[1]) * p.s; gira(p, Math.atan2(-(b[1] - a[1]), b[0] - a[0]), dt); return !fuera(p.x, p.z); }
    p.d += p.v * p.dir * dt; if (p.d < 0 || p.d > p.q.largo) { if (tipo === 'gente') { if (!sigue(p, r => r.k !== 5 && r.k !== 7, false)) { p.dir *= -1; p.d = Math.max(0, Math.min(p.q.largo, p.d)); } const w = p.q.w; p.lado = p.q.k > 1 && p.q.k < 6 ? Math.sign(p.lado || 1) * (w / 2 + .5 + az()) : (az() - .5) * Math.max(.6, w - 1); } else if (!sigue(p, RODAR[tipo], tipo === 'coche')) return false; else p.carrilN = p.carril(); }
    if (p.carrilN !== undefined) p.lado += (p.carrilN - p.lado) * Math.min(1, dt * 3); if (p.real === undefined) p.real = p.lado; p.real += (p.lado - p.real) * Math.min(1, dt * 2);
    const c = en(p.q, p.d); p.x = c[0] - c[3] * p.real; p.z = c[1] + c[2] * p.real; gira(p, Math.atan2(-c[3] * p.dir, c[2] * p.dir), dt); return !fuera(p.x, p.z);
  }
  const gira = (p, a, dt) => { if (p.rot === undefined || p.t < .1) { p.rot = a; return; } const d = Math.atan2(Math.sin(a - p.rot), Math.cos(a - p.rot)); p.rot += d * Math.min(1, dt * 7); };
  // los coches no se comen al de delante
  function frena() { const l = [...coches.l, ...furgos.l].filter(p => p.vivo); for (const p of l) { const fx = Math.cos(p.rot || 0), fz = -Math.sin(p.rot || 0); let v = p.vmax; for (const o of l) if (o !== p) { const dx = o.x - p.x, dz = o.z - p.z, f = dx * fx + dz * fz; if (f > 0 && f < 14 && Math.abs(dx * fz - dz * fx) < 1.7) { const mira = fx * Math.cos(o.rot || 0) - fz * Math.sin(o.rot || 0); if (mira > -.3) v = Math.min(v, Math.max(0, (f - 6) * .9)); } } p.meta = v; if (v < .2) p.parado = (p.parado || 0) + .25; else p.parado = 0; if (p.parado > 12) p.vivo = false; } }

  function pinta(L, dt, tipo, cupo, nace, esc) {
    const A = L.I.a.array, B = L.I.b.array, n = Math.min(L.max, Math.round(cupo)); let nuevos = 0; const tope = L.lleno ? 14 : 1e9;
    for (let i = 0; i < n; i++) {
      const p = L.l[i] ||= {}; if (p.vivo && p.meta !== undefined) p.v += (p.meta - p.v) * Math.min(1, dt * 2.5); if (p.vivo) p.vivo = anda(p, dt, tipo); if (!p.vivo && nuevos < tope) { nuevos++; p.real = p.carrilN = p.meta = p.rot = undefined; p.vivo = nace(p, i); if (p.vivo) { if (!L.lleno) p.t = 1; p.vivo = anda(p, .001, tipo); } }
      const k = i * 4; if (!p.vivo) { B[k + 3] = 0; continue; } let s = Math.min(1, p.t * 2.5) * p.alto; if (p.modo === 'visita') { const f = p.via, e = (p.n === 0 && f[0].puerta !== 0 ? Math.hypot(p.x - f[0][0], p.z - f[0][1]) : 9), q = Math.hypot(p.x - f[2][0], p.z - f[2][1]); s *= Math.min(1, e * 1.4, q * 1.4); }
      p.fase += dt * (tipo === 'bici' ? p.v * 1.6 : p.v * 4.6); A[k] = p.x; A[k + 1] = suelo(p.x, p.z) + .06; A[k + 2] = p.z; A[k + 3] = p.rot || 0; B[k] = p.modo === 'corro' ? Math.sin(p.t * 1.3 + p.fase) * .5 : p.fase; B[k + 1] = p.modo === 'quieto' ? 0 : p.modo === 'corro' ? .35 : 1; B[k + 2] = p.pose; B[k + 3] = s * esc;
    }
    L.lleno = true; L.m.count = n; L.I.a.needsUpdate = L.I.b.needsUpdate = true;
  }
  function ponSombras() { const A = sombras.I.a.array, B = sombras.I.b.array; let n = 0; if (verano() && dia()) for (const q of playa) for (let k = 0; k < 400 && n < sombras.max; k++) { const x = q.a + az() * (q.c - q.a), z = q.b + az() * (q.d - q.b); if (fuera(x, z, 1.2) || !dentro(q.q, x, z)) continue; A.set([x, suelo(x, z), z, az() * 6.28], n * 4); B.set([0, 0, 0, 1.15], n * 4); viste(sombras, n, { c1: uno(TELA) }); n++; } sombras.m.count = n; sombras.I.a.needsUpdate = sombras.I.b.needsUpdate = true; }

  let antes = 0, cuenta = 0, locs = 0; const previo = escena.onBeforeRender;
  escena.onBeforeRender = function (r, s, cam, ...z) {
    previo?.call(this, r, s, cam, ...z); const e = cam.matrixWorld.elements, dy = e[9], y = e[13] - 12, d = dy > .05 ? y / dy : 1e9, ve = d < 1700 && nivel > 0, pie = d < 950; for (const L of LOTES) L.m.visible = ve && (pie || L === coches || L === furgos); if (!ve) return;
    const t = performance.now(), dt = Math.min(.1, (t - antes) / 1000); if (dt < (bajo ? .045 : .012)) return; antes = t; const x = e[12] - e[8] * d, zz = e[14] - e[10] * d, r2 = Math.max(110, Math.min(bajo ? 260 : 520, d * .85)), L = window.BideBatTiendas;
    if (!foco || Math.hypot(x - foco[0], zz - foco[1]) > R * .22 || Math.abs(r2 - R) > R * .3 || (L && !locs)) { const salto = !foco || Math.hypot(x - foco[0], zz - foco[1]) > R; locs = L ? 1 : 0; mira(x, zz, r2); ponSombras(); if (salto) for (const l of LOTES) l.lleno = false; }
    // menos gente en los barrios tranquilos y mucha más donde va todo el mundo
    const w = ritmo() * nivel, f = Math.min(1, .16 + fama(x, zz) * .2 + (playa.length ? .6 : 0)) * Math.min(1, .3 + R / 330), esc = 1.12 + Math.min(.75, d / 900); if (++cuenta % 15 === 0) frena();
    if (pie) { pinta(gente, dt, 'gente', gente.max * w * f, naceGente, esc); pinta(bicis, dt, 'bici', bicis.max * Math.max(.4 * nivel, w), (p, i) => naceRueda(p, i, bicis, 'bici'), esc); }
    const c = Math.min(1, R / 380) * (H.h < 6 ? .35 * nivel : w); pinta(coches, dt, 'coche', Math.max(6, coches.max * c), (p, i) => naceRueda(p, i, coches, 'coche'), 1.05 + Math.min(.5, d / 1800)); pinta(furgos, dt, 'coche', Math.max(1, furgos.max * c), (p, i) => naceRueda(p, i, furgos, 'coche'), 1.05 + Math.min(.5, d / 1800));
  };
  window.BideBatVida = () => ({ gente: gente.l.filter(p => p.vivo).length, modos: gente.l.reduce((a, p) => { if (p.vivo) a[p.modo] = (a[p.modo] || 0) + 1; return a; }, {}), coches: coches.l.filter(p => p.vivo).length, bicis: bicis.l.filter(p => p.vivo).length, cupo: gente.m.count, sombras: sombras.m.count });
}
