// La gente de la interfaz nueva: muñecos cabezones con ojos, contorno de tinta y gestos. Todo el movimiento se calcula en la tarjeta gráfica.
// Partes: 0 tronco, 39 falda, 1-2 piernas, 3-4 zapatos, 5-6 mangas, 7-8 manos; de la 9 a la 30, la cabeza; de la 40 en adelante, lo que llevan; 60 y más, la bici.
// look: peinado, complemento, gesto y semilla.
export function muneco(g, fino) {
  const N = fino ? 8 : fino === null ? 4 : 5, M = fino ? 5 : fino === null ? 2 : 3, n = fino ? 5 : 3, m = fino ? 3 : 2;
  const mini = fino === null;
  const ov = (a, b, rx, ry, rz, x, y, z, k, desde = 0, hasta = 1) => { const at = (i, j) => { const t = i / a * 6.2832, f = (desde + (hasta - desde) * j / b) * 3.14159, s = Math.sin(f); return [s * Math.cos(t), Math.cos(f), s * Math.sin(t)]; }; for (let i = 0; i < a; i++) for (let j = 0; j < b; j++) { const q = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)]; for (const e of [[0, 1, 2], [0, 2, 3]]) { if (e.some((u, w) => e.some((v, r) => r > w && Math.hypot(...q[u].map((c, d) => c - q[v][d])) < 1e-4))) continue; for (const u of e) { const c = q[u], l = Math.hypot(c[0] / rx, c[1] / ry, c[2] / rz); g.P.push(x + c[0] * rx, y + c[1] * ry, z + c[2] * rz); g.N.push(c[0] / rx / l, c[1] / ry / l, c[2] / rz / l); g.K.push(k); } } } };
  // cuerpo de pera, piernas cortas, zapatones y manos redondas
  ov(N, M, .21, .33, .24, 0, .86, 0, 0); g.tubo(N, .5, .86, .34, .16, 0, 0, .9, 1, 39);
  for (const s of [-1, 1]) { const d = s > 0 ? 1 : 0; g.tubo(n, .06, .64, .085, .105, 0, s * .115, 1, 1, 1 + d); ov(n, m, .15, .085, .1, .05, .075, s * .115, 3 + d); g.tubo(n, .7, 1.1, .062, .08, 0, s * .245, 1, 1, 5 + d); ov(n, m, .085, .085, .085, .01, .66, s * .25, 7 + d); }
  if (mini) { ov(5, 3, .3, .3, .31, 0, 1.46, 0, 9); ov(4, 3, .32, .31, .33, -.08, 1.52, 0, 10); g.tubo(4, 1.68, 2.2, .3, .03, -.04, 0, 1, 1, 25); g.tubo(4, 1.64, 2.05, .3, .33, -.02, 0, 1, 1, 27); g.tubo(4, 1.64, 2.05, .29, .32, -.02, 0, 1, 1, 28); g.tubo(5, 2.12, 2.46, .8, .04, .12, .2, 1, 1, 44); return gira(g); }
  // cabeza
  ov(N + 1, M + 1, .3, .3, .31, 0, 1.46, 0, 9); ov(N, M, .315, .31, .325, -.07, 1.505, 0, 10);
  for (const s of [-1, 1]) { ov(fino ? 7 : 5, m, .035, .068, .042, .272, 1.485, s * .115, 11); if (fino) { ov(4, 2, .014, .02, .015, .303, 1.515, s * .115 + .012, 15); ov(n, 3, .02, .032, .045, .245, 1.385, s * .2, 12); ov(n, 3, .055, .075, .035, 0, 1.45, s * .31, 9); } ov(n, m, .1, .12, .1, -.06, 1.42, s * .37, 22); ov(n, 3, .025, .075, .09, .292, 1.485, s * .115, 23); ov(n, 3, .035, .03, .075, .3, 1.395, s * .065, 24); }
  ov(n, 3, .035, .08, .085, .268, 1.375, 0, 13, .5, 1); ov(n, m, .045, .04, .042, .305, 1.425, 0, 14);
  ov(n, m, .15, .34, .27, -.22, 1.24, 0, 16); ov(n, m, .13, .13, .13, -.1, 1.86, 0, 17); ov(N, M, .43, .41, .45, -.12, 1.62, 0, 18); for (let i = 0; i < 5; i++) { const a = -.9 + i * .55; g.tubo(4, 1.72 - Math.abs(a) * .1, 2.02 - Math.abs(a) * .12, .09, .01, -a * .24 + .02, 0, 1, 1, 19); }
  ov(N, m, .37, .085, .37, -.03, 1.745, .04, 20); g.tubo(4, 1.8, 1.9, .015, .015, -.03, .04, 1, 1, 20); ov(N, m, .33, .2, .34, -.03, 1.62, 0, 21, 0, .5); ov(n, 3, .2, .025, .2, .3, 1.63, 0, 21);
  g.tubo(N, 1.68, 2.2, .3, .03, -.04, 0, 1, 1, 25); g.tubo(N, 1.62, 1.74, .33, .33, -.03, 0, 1, 1, 26); ov(n, m, .085, .085, .085, -.05, 2.22, 0, 26); g.tubo(N, 1.64, 1.86, .28, .28, -.02, 0, 1, 1, 27); ov(N, m, .37, .16, .37, -.02, 1.95, 0, 27); g.tubo(N, 1.64, 2.05, .29, .32, -.02, 0, 1, 1, 28); g.tubo(4, 2, 2.34, .05, .08, .16, 0, 1, 1, 29);
  // lo que llevan
  ov(n, m, .13, .21, .19, -.25, .92, 0, 40); g.tubo(N, 1.08, 1.2, .2, .2, .01, 0, 1, 1, 41); g.tubo(4, .82, 1.12, .06, .05, .17, .09, 1, 1, 41); g.tubo(N, .56, .9, .23, .23, .42, 0, 1, 1, 42); g.tubo(N, .89, .92, .24, .24, .42, 0, 1, 1, 43); g.tubo(8, 2.12, 2.46, .8, .04, .12, .2, 1, 1, 44); g.tubo(3, 1.02, 2.4, .018, .018, .3, .27, 1, 1, 45);
  ov(n + 1, m + 1, .24, .29, .24, .12, 2.42, -.42, 46); g.tubo(3, .8, 2.15, .008, .008, .12, -.42, 1, 1, 47); g.caja(-.02, .02, .52, .7, .06, 48); g.tubo(n, .4, .62, .012, .06, .02, .25, 1, 1, 49); ov(n, m, .085, .085, .085, .02, .37, .25, 50);
  // de Nochevieja: bengala, copa, cohete en el suelo y su caja
  g.tubo(3, .16, .62, .012, .012, .02, .25, 1, 1, 51); ov(n, m, .13, .13, .13, .02, .13, .25, 52); g.tubo(n, .42, .6, .075, .03, .03, .25, 1, 1, 54); g.tubo(3, 0, .55, .014, .014, .62, 0, 1, 1, 55); g.tubo(n, .34, .72, .055, .055, .62, 0, 1, 1, 56); g.tubo(n, .72, .86, .075, .005, .62, 0, 1, 1, 57); g.caja(.5, .95, 0, .26, .2, 58); for (let i = 0; i < 6; i++) if (g.K[g.K.length - 1 - i] === 58) void i;
  return gira(g);
}
// la bici de siempre, con sus partes corridas a partir del 60
export function montado(bici, g, fino) { bici(g); g.K.forEach((k, i) => { g.K[i] = k + 60; }); return muneco(g, fino); }
// todas las caras mirando hacia fuera: sin esto el contorno saldría por dentro
function gira(g) { const { P, N } = g; for (let i = 0; i < P.length; i += 9) { const a = [P[i + 3] - P[i], P[i + 4] - P[i + 1], P[i + 5] - P[i + 2]], b = [P[i + 6] - P[i], P[i + 7] - P[i + 1], P[i + 8] - P[i + 2]], c = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; let d = 0; for (let j = 0; j < 9; j++) d += c[j % 3] * N[i + j]; if (d < 0) for (const L of [P, N]) for (let j = 0; j < 3; j++) { const t = L[i + 3 + j]; L[i + 3 + j] = L[i + 6 + j]; L[i + 6 + j] = t; } } return g; }

// gestos andando: 1 a saltitos, 2 como un pato, 3 mirando el móvil, 4 pierde el bus, 5 tropieza, 6 con ritmo
// gestos en el sitio: 10 saluda, 11 salta de alegría, 12 baila, 13 selfi, 14 se parte de risa, 15 baile de brazos, 16 pirueta, 17 charla, 18 estornuda, 19 helado
export const VSM = `attribute float parte, traje; attribute vec4 a, b, look; attribute vec3 c1, c2, c3, c4; uniform float night, reloj; varying vec3 vC, vN; varying float vE;
#define en(x,y) (k>x-.5&&k<y+.5)
#define es(v,x) (abs(v-x)<.5)
void main(){ vec4 q0=projectionMatrix*modelViewMatrix*vec4(a.xyz+vec3(0.,1.5,0.)*b.w,1.); float rr=3.5*b.w*max(projectionMatrix[0][0],projectionMatrix[1][1]); if(b.w<.01||abs(q0.x)>q0.w+rr||abs(q0.y)>q0.w+rr){ gl_Position=vec4(2.,2.,2.,1.); return; } // fuera de la pantalla no se calcula nada
 vec3 p=position, n=normal; float k=parte, tr=mod(traje,10.), sm=look.w, T=reloj+sm*37., f=b.x, ge=look.z, pe=look.x, co=look.y; bool pg=traje>9.5, tam=tr>1.5&&tr<3.5, bici=b.z>1.5&&b.z<2.5, sent=b.z>2.5, tumb=b.z>.5&&b.z<1.5, anda=b.y>.9&&b.z<.5; if(tr>.5&&pe>1.5&&pe<7.5) pe=0.; vN=vec3(0.,1.,0.); vC=vec3(0.); vE=0.;
 bool ve=true;
 if(es(k,39.)) ve=sm>.7&&tr<1.5&&b.z<.5; else if(es(k,10.)) ve=!es(pe,5.); else if(es(k,16.)) ve=es(pe,1.); else if(es(k,17.)) ve=es(pe,2.); else if(es(k,18.)) ve=es(pe,3.); else if(es(k,19.)) ve=es(pe,4.); else if(es(k,20.)) ve=es(pe,6.); else if(es(k,21.)) ve=es(pe,7.); else if(es(k,22.)) ve=es(pe,8.); else if(es(k,24.)) ve=es(pe,5.)||es(pe,9.); else if(es(k,23.)) ve=es(co,3.);
 else if(en(25.,26.)) ve=es(tr,1.)||(es(k,25.)&&es(tr,4.)); else if(es(k,27.)) ve=es(tr,2.); else if(en(28.,29.)) ve=es(tr,3.); else if(es(k,40.)) ve=es(co,1.); else if(es(k,41.)) ve=es(co,2.); else if(en(42.,43.)) ve=tam; else if(en(44.,45.)) ve=pg; else if(en(46.,47.)) ve=es(co,4.)&&!pg&&b.z<.5; else if(es(k,48.)) ve=es(ge,3.)||es(ge,13.); else if(en(49.,50.)) ve=es(ge,19.); else if(en(51.,52.)) ve=es(ge,21.); else if(es(k,54.)) ve=es(ge,22.); else if(en(55.,57.)) ve=es(ge,20.)||es(ge,23.); else if(es(k,58.)) ve=es(ge,23.);
 #ifdef TINTA
 if(en(11.,15.)||es(k,47.)||es(k,52.)) ve=false;
 #endif
 if(!ve||b.w<.01){ gl_Position=vec4(2.,2.,2.,1.); return; }
 // --- qué hace: hop salto, bal balanceo, inc inclinación, tor giro del tronco, giro vuelta entera, apl aplastado; brazos: w adelante, u hacia arriba
 float sf=sin(f), hop=0., bal=0., inc=0., tor=0., giro=0., apl=1., cab=0., lad=sin(T*1.3)*.05, boca=.75, wi=0., wd=0., ui=.16, ud=.16, paso=0.;
 if(anda){ paso=sf*.75; wi=-sf*.7; wd=sf*.7; hop=abs(cos(f))*.075; bal=sf*.07; apl=1.-.05*cos(f*2.); tor=sf*.14;
  if(es(ge,1.)){ hop=abs(cos(f*.5))*.34; paso=sin(f*.5)*.95; ui=ud=.7+.5*abs(cos(f*.5)); apl=.94+.12*abs(cos(f*.5)); boca=1.3; }
  else if(es(ge,2.)){ bal=sf*.24; ui=ud=.75; wi=wd=0.; paso=sf*.45; }
  else if(es(ge,3.)){ wd=1.55; ud=0.; cab=-.32; }
  else if(es(ge,4.)){ paso=sf*1.15; ui=2.5+sin(T*17.)*.35; ud=2.5+cos(T*15.)*.35; wi=wd=0.; inc=-.24; boca=1.9; hop=abs(cos(f))*.13; }
  else if(es(ge,5.)){ float q=fract(T/7.); if(q<.17){ float r=sin(q/.17*3.14159); inc=-.85*r; ui=.2+1.5*r+sin(T*34.)*.35*r; ud=.2+1.5*r+cos(T*31.)*.35*r; paso=sf*(1.+.4*r); hop+=.1*r; boca=.75+1.2*r; } }
  else if(es(ge,6.)){ tor=sf*.4; bal=sf*.13; wi=.5-sf*.9; wd=.5+sf*.9; cab=sin(f*2.)*.14; }
 } else if(b.z<.5&&!tam||b.z<.5&&b.y<.1){ apl=1.+sin(T*2.4)*.018;
  if(es(ge,10.)){ ud=2.55+sin(T*9.)*.38; bal=sin(T*4.5)*.05; lad=.1; boca=1.2; }
  else if(es(ge,11.)){ float j=abs(sin(T*4.2)); hop=j*.5; ui=ud=.5+2.3*j; apl=.87+.2*j; boca=1.5; }
  else if(es(ge,12.)){ bal=sin(T*5.)*.17; tor=sin(T*5.)*.45; ui=1.5+sin(T*5.)*1.1; ud=1.5-sin(T*5.)*1.1; hop=abs(sin(T*5.))*.1; lad=-bal; paso=sin(T*5.)*.25; boca=1.2; }
  else if(es(ge,13.)){ wd=1.75; ud=.25; ui=2.45; lad=.2+sin(T*1.6)*.08; tor=-.2; boca=1.4; }
  else if(es(ge,14.)){ inc=-.12+.1*sin(T*2.); apl=1.+sin(T*24.)*.025; wi=wd=1.; ui=ud=-.05; cab=.2; boca=1.9+.3*sin(T*24.); }
  else if(es(ge,15.)){ float q=sin(T*7.); ui=.2+q*.85; ud=.2-q*.85; bal=-q*.12; tor=q*.15; wi=.3*cos(T*7.); wd=wi; }
  else if(es(ge,16.)){ float q=fract(T/3.4), r=smoothstep(0.,.45,q); giro=r*12.5664; hop=sin(clamp(q/.45,0.,1.)*3.14159)*.32; ui=ud=.4+1.3*(1.-smoothstep(.45,.75,q)); }
  else if(es(ge,17.)){ wd=.75+sin(T*3.1)*.45; wi=.5+sin(T*2.3+1.)*.4; cab=sin(T*3.)*.09; boca=.7+.7*abs(sin(T*6.)); }
  else if(es(ge,18.)){ float q=fract(T/4.); float r=smoothstep(.0,.3,q)*(1.-smoothstep(.3,.36,q)), e=smoothstep(.3,.36,q)*(1.-smoothstep(.4,.6,q)); inc=r*.2-e*.5; cab=r*.3-e*.4; wi=wd=r*1.1+e*2.; boca=.6+r*1.5; hop=e*.09; }
  else if(es(ge,19.)){ wd=2.05+sin(T*3.)*.12; ud=-.12; cab=sin(T*3.)*.1; }
  else if(es(ge,20.)){ float q=fract(T/5.2); if(q<.42){ inc=-.5; apl=.86; wd=1.25+sin(T*11.)*.08; ud=-.05; wi=.3; cab=-.05; } else { float r=smoothstep(.42,.52,q); ui=ud=.3+2.3*r; hop=abs(sin(T*4.6))*.26*r; cab=.38*r; boca=1.7; } }
  else if(es(ge,21.)){ ud=2.2+sin(T*6.)*.55; wd=sin(T*4.3)*.45; hop=abs(sin(T*5.))*.1; bal=sin(T*5.)*.1; boca=1.4; }
  else if(es(ge,22.)){ wd=2.0+sin(T*3.)*.16; ud=.15; hop=abs(sin(T*3.))*.07; ui=1.3+sin(T*3.)*.4; lad=sin(T*3.)*.12; boca=1.5; }
  else if(es(ge,23.)){ inc=-.6; apl=.84; wi=1.0+sin(T*5.)*.22; wd=1.0-sin(T*5.)*.22; ui=ud=-.05; cab=sin(T*1.3)*.16; }
  else if(es(ge,24.)){ cab=.45+sin(T*1.1)*.06; wd=2.5; ud=.12; boca=1.6; bal=sin(T*2.)*.04; }
 }
 if(tam&&b.z<.5){ wi=1.05+sin(f*2.)*.4; wd=1.05-sin(f*2.)*.4; ui=ud=-.1; cab=sin(f*2.)*.07; boca=1.; }
 if(es(co,4.)&&b.z<.5&&!pg&&ge<9.5){ wi=.8; ui=.3; } if(pg&&b.z<.5){ wd=1.25; ud=0.; }
 if(sent){ paso=0.; wi=wd=.5+sin(T*2.)*.1; lad=sin(T*1.1)*.12; } if(tumb){ ui=ud=2.6; cab=0.; } if(bici){ wi=wd=.95; ui=ud=-.05; bal=sf*.04; lad=sin(T*1.7)*.09; cab=.05; }
 #ifdef TINTA
 float gr=k>59.5?.016:.022; p+=n*gr*(1.+GORDO);
 #endif
 if(k<59.5&&!en(55.,58.)){
  // los cuerpos no son todos iguales, pero todos miden lo mismo
  float ancho=.86+.42*fract(sm*7.3); if(es(k,0.)||es(k,39.)||en(40.,41.)) p.xz*=vec2(ancho,.5+.5*ancho); if(en(5.,8.)||en(48.,54.)) p.z+=sign(p.z)*(ancho-1.)*.1;
  if(es(k,48.)) p.z+=.25; if(es(k,52.)) p+=(p-vec3(.02,.13,.25))*(.4+1.3*fract(sin(floor(T*22.)+dot(position,vec3(91.,37.,53.)))*437.5));
  if(en(1.,4.)){ float s=(es(k,1.)||es(k,3.))?1.:-1., w=sent?1.45:bici?.45+sf*s*.5:paso*s, c=cos(w), q=sin(w); vec2 d=vec2(p.x,p.y-.58); if(tumb) d=vec2(p.x,p.y-.58); p.xy=vec2(d.x*c-d.y*q,d.x*q+d.y*c+.58); n.xy=vec2(n.x*c-n.y*q,n.x*q+n.y*c); }
  if(en(5.,8.)||en(48.,54.)){ bool der=es(k,6.)||es(k,8.)||k>40.; float s=der?1.:-1., w=der?wd:wi, u=der?ud:ui, l=bici?1.35:1.; vec3 d=vec3(p.x,(p.y-1.06)*l,(p.z-s*.2)*s); float c=cos(u), q=sin(u); d.yz=vec2(d.y*c+d.z*q,-d.y*q+d.z*c); vec3 e=vec3(n.x,n.y,n.z*s); e.yz=vec2(e.y*c+e.z*q,-e.y*q+e.z*c); c=cos(w); q=sin(w); d.xy=vec2(d.x*c-d.y*q,d.x*q+d.y*c); e.xy=vec2(e.x*c-e.y*q,e.x*q+e.y*c); p=vec3(d.x,d.y+1.06,(d.z)*s+s*.2); n=vec3(e.xy,e.z*s); }
  if(en(9.,30.)){ if(es(k,11.)){ float gu=step(.035,fract(T*.31))*(es(ge,14.)?.25:1.); p.y=1.485+(p.y-1.485)*max(gu,.12); } if(es(k,13.)){ p.y=1.375+(p.y-1.375)*boca; } if(en(25.,26.)&&p.y>1.75) p.xz+=vec2(-.35,.2*sin(T*3.+f))*(p.y-1.75)*(1.+.3*sin(f*2.)); if(es(k,16.)||es(k,22.)||es(k,18.)||es(k,29.)) p.x-=.05*sin(f*2.+1.)*b.y; if(es(k,17.)) p.y+=.02*sin(f*2.); vec2 d=vec2(p.x,p.y-1.16); float c=cos(cab), q=sin(cab); p.xy=vec2(d.x*c-d.y*q,d.x*q+d.y*c+1.16); n.xy=vec2(n.x*c-n.y*q,n.x*q+n.y*c); d=vec2(p.z,p.y-1.16); c=cos(lad); q=sin(lad); p.zy=vec2(d.x*c-d.y*q,d.x*q+d.y*c+1.16); n.zy=vec2(n.z*c-n.y*q,n.z*q+n.y*c); }
  if(en(46.,47.)){ float q=max(p.y-1.,0.); p.x+=sin(T*1.7)*.09*q-b.y*.12*q; p.z+=cos(T*1.3)*.08*q; }
  if(!en(1.,4.)&&b.z<.5){ float c=cos(tor), q=sin(tor); p.xz=vec2(p.x*c+p.z*q,-p.x*q+p.z*c); n.xz=vec2(n.x*c+n.z*q,-n.x*q+n.z*c); }
  p.y*=apl; p.xz*=1.+(1.-apl)*.7; { float c=cos(bal), q=sin(bal); p.zy=vec2(p.z*c-p.y*q,p.z*q+p.y*c); c=cos(inc); q=sin(inc); vec2 d=vec2(p.x,p.y-.3); if(p.y>.3){ p.xy=vec2(d.x*c-d.y*q,d.x*q+d.y*c+.3); n.xy=vec2(n.x*c-n.y*q,n.x*q+n.y*c); } }
  p.y+=hop; if(bici){ p.x+=-.24+max(p.y-.58,0.)*.12; p.y+=.4; } if(sent) p.y-=.46; if(tumb){ p=vec3(p.y-.85,.24-p.x,p.z); n=vec3(n.y,-n.x,n.z); }
 }
 #ifdef TINTA
 vC=vec3(.11,.086,.275);
 #else
 float raya=fract(sm*13.7); vec3 cam=c1; if(tr<1.5&&raya<.26) cam=mix(c1,vec3(1.,.98,.93),step(.5,fract(position.y*7.5))); else if(tr<1.5&&raya<.36) cam=mix(c1,vec3(1.,.85,.25),step(.92,position.y)*step(position.y,1.));
 vC=es(k,0.)?cam:es(k,39.)?c1:en(1.,2.)?(sm>.7&&tr<1.5?c3:c2):en(3.,4.)?(raya>.5?vec3(1.,.99,.96):vec3(.98,.30,.36)):en(5.,6.)?c1:en(7.,9.)?c3:es(k,10.)?c4:es(k,11.)?vec3(.09,.07,.2):es(k,12.)?mix(c3,vec3(1.,.36,.42),.55):es(k,13.)?vec3(.55,.08,.16):es(k,14.)?c3*vec3(.93,.80,.78):es(k,15.)?vec3(1.):en(16.,19.)||es(k,22.)||es(k,24.)?c4:es(k,20.)?vec3(.16,.15,.30):es(k,21.)?(raya>.5?vec3(1.,.82,.13):vec3(.16,.62,.96)):es(k,23.)?vec3(.08,.07,.18):es(k,25.)?(tr>3.5?mix(raya>.5?vec3(1.,.82,.2):vec3(.45,.38,1.),raya>.5?vec3(1.,.35,.55):vec3(.3,.9,.75),step(.5,fract(position.y*5.+atan(position.z,position.x)*.32))):vec3(.98,.20,.32)):en(26.,27.)?vec3(1.):es(k,28.)?vec3(.13,.12,.24):es(k,29.)?vec3(1.,.22,.34):es(k,40.)?(raya>.5?vec3(.10,.80,.62):vec3(1.,.42,.32)):es(k,41.)?(raya>.5?vec3(1.,.80,.15):vec3(.95,.25,.45)):es(k,42.)?(tr<2.5?vec3(.78,.50,.26):vec3(.20,.36,.85)):es(k,43.)?vec3(1.,.97,.88):es(k,44.)?mix(c2,c1,.75):es(k,45.)?vec3(.2):es(k,46.)?(sm<.3?vec3(1.,.27,.42):sm<.6?vec3(1.,.82,.13):vec3(.30,.72,1.)):es(k,47.)?vec3(.95):es(k,48.)?vec3(.12,.12,.2):es(k,49.)?vec3(.92,.66,.32):es(k,50.)?vec3(1.,.66,.78):es(k,51.)?vec3(.5):es(k,52.)?vec3(1.,.93,.6):es(k,54.)?vec3(1.,.86,.45):es(k,55.)?vec3(.72,.52,.3):es(k,56.)?mix(c1,vec3(1.),step(.5,fract(position.y*9.))):es(k,57.)?vec3(1.,.25,.38):es(k,58.)?vec3(.86,.22,.32):es(k,67.)?c1:es(k,68.)?vec3(.11,.1,.16):vec3(.68,.70,.75);
 vE=en(11.,15.)?.35:es(k,52.)?1.:0.;
 #endif
 float an=a.w+giro, cs=cos(an), sn=sin(an); p*=b.w; p=vec3(p.x*cs+p.z*sn,p.y,-p.x*sn+p.z*cs)+a.xyz; vN=vec3(n.x*cs+n.z*sn,n.y,-n.x*sn+n.z*cs); gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }`;
export const FSM = `uniform vec3 amb; uniform float night; varying vec3 vC, vN; varying float vE; void main(){
 #ifdef TINTA
 gl_FragColor=vec4(vC*(1.-.45*night),1.);
 #else
 float s=dot(normalize(vN),normalize(vec3(-.6,.7,.45))), t=.80+.20*smoothstep(-.12,-.04,s)+.13*smoothstep(.62,.70,s); vec3 l=t*amb*(1.+.75*night)+vec3(.30,.21,.12)*night; gl_FragColor=vec4(mix(vC*l,vC,vE),1.);
 #endif
}`;

const az = Math.random, uno = l => l[az() * l.length | 0];
const ANDA = [0, 0, 0, 1, 1, 2, 3, 3, 4, 5, 5, 6, 6], SITIO = [10, 10, 11, 12, 12, 13, 14, 15, 16, 17, 17, 18, 19], CORRO = [17, 17, 17, 14, 14, 10, 12, 13, 11, 19];
// peinado y complemento, uno por persona
export const aspecto = (A, noche) => { const f = az(); return [az() * 10 | 0, f < .2 ? 1 : f < .34 ? (A.frio ? 2 : 1) : f < .44 ? (noche ? 0 : 3) : f < .5 ? 4 : A.frio && f < .75 ? 2 : 0, 0, az()]; };
// cada pocos segundos cambian de gesto; quien pasea, a veces se para a hacer el payaso
const PREP = [23, 23, 23, 23, 24, 17, 10, 22, 12, 14], FIESTA = [12, 12, 12, 15, 16, 11, 11, 20, 20, 20, 21, 21, 21, 22, 22, 24, 24, 14, 13, 10], ANDAF = [1, 1, 6, 6, 6, 4, 2, 5];
export function gesto(p, dt, nv) {
  if (p.modo === 'fila' || p.pose > .5) { const v = p.ge !== 0; p.ge = 0; return v; } p.gt = (p.gt ?? 0) - dt; if (p.gt > 0) return false; const camina = p.modo === 'calle' || p.modo === 'vaiven' || p.modo === 'visita'; p.v0 ??= p.v;
  const t = nv?.t ?? null; if (t !== null && t >= -3600 && t < 21600) { // Nochevieja: antes preparan los cohetes y luego, fiesta
    const ya = t >= 0, para = p.modo === 'calle' && !p.para && az() < .62; p.para = para ? 1 : 0; p.ge = camina && !para ? uno(ya ? ANDAF : ANDA) : uno(ya ? FIESTA : PREP); if (ya && p.ge === 20) window.BideBatCohete?.(p.x, p.z, p.deck); p.gt = camina && !para ? 4 + az() * 6 : 5 + az() * 6; if (!ya && p.gt > -t) p.gt = Math.max(.2, -t + az() * .6); p.v = p.v0; return true; }
  if (p.modo === 'calle' && !p.para && az() < .16) { p.para = 1; p.ge = uno(SITIO); p.gt = 3 + az() * 3; } else { p.para = 0; p.ge = uno(camina ? ANDA : p.modo === 'corro' ? CORRO : SITIO); p.gt = 5 + az() * 9; } p.v = p.ge === 4 && p.modo === 'calle' ? 2.7 : p.v0; return true;
}
