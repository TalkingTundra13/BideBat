// Monta public/ a partir de src/. Uso: npm run build
import { buildSync } from 'esbuild'; import { createHash } from 'crypto'; import fs from 'fs';
const lee = f => fs.readFileSync(f, 'utf8'), comun = { bundle: true, minify: true, charset: 'utf8', target: ['chrome90', 'safari16'], legalComments: 'none' };
buildSync({ ...comun, entryPoints: ['src/extras.js'], outfile: 'public/extras.js' }); buildSync({ ...comun, entryPoints: ['src/web.js'], outfile: 'public/web.js' }); buildSync({ ...comun, entryPoints: ['src/web.css'], outfile: 'public/web.css' }); buildSync({ ...comun, entryPoints: ['src/trenes.js'], outfile: 'public/trenes.js' }); buildSync({ ...comun, format: 'iife', globalName: 'Lector', entryPoints: ['src/lector.js'], outfile: 'public/lector.js' });
// src/mapa/app.js es el mapa ya compilado: se le abre una puerta para que los horarios y el seguimiento puedan usarlo
let s = lee('src/mapa/app.js'); const N = '([\\w$]+)', uno = (p, q) => { const m = s.match(new RegExp(p)); if (!m) throw new Error('No encuentro en el mapa: ' + q); return m.slice(1); };
const [escena] = uno(`\\.renderOrder=4,${N}\\.add\\(${N}\\)`, 'escena'), [malla, geom, attr, basico] = uno(`=new ${N}\\(new ${N}\\(\\)\\.setAttribute\\(\`position\`,new ${N}\\([\\w$]+,3\\)\\),new ${N}\\(\\{color:\`#2f7bff\``, 'marcador');
const [aw, vec, suelo] = uno(`=\\[?${N}\\([\\w$]+,[\\w$]+\\);if\\([\\w$]+&&Math\\.hypot[^;]*;[\\w$]+=new ${N}\\([\\w$]+,${N}\\([\\w$]+,[\\w$]+\\)\\+3,`, 'proyección'), [lim] = uno(`\\.x>${N}\\[0\\]&&[\\w$]+\\.x<[\\w$]+\\[2\\]`, 'límites');
const [ctl, cam] = uno(`[,\\s]${N}=new [\\w$]+\\(${N},\\$\\(\`#gl\`\\)\\)`, 'cámara'), [, grupo] = uno(`([\\w$]+)=new ${N},\\1\\.add\\(new [\\w$]+\\(new [\\w$]+\\([\\w$]+,[\\w$]+,[\\w$]+\\*1\\.7,6\\)`, 'grupo');
const [vuela] = uno(`${N}\\(\\{t:[\\w$]+\\.getCenter\\(new`, 'vuelo'), [nota] = uno(`${N}\\(\`Próximamente para más ciudades\`\\)`, 'avisos'), [modo] = uno(`\\+\\+,${N}&&\\1\\.move\\(`, 'modo'), [cambia] = uno(`function ${N}\\(e,t=!0\\)\\{if\\(e===[\\w$]+\\)return;${modo}\\?\\.shut\\(\\)`, 'cambio de modo');
const ancla = '}let gn=new K,q=new K,_n='; if (s.split(ancla).length !== 2) throw new Error('No encuentro dónde enganchar');
s = s.replace(ancla, () => `}(window.oficial??={}).mapa={escena:${escena},cam:${cam},ctl:${ctl},toWorld:${aw},suelo:${suelo},limites:${lim},vuela:e=>${vuela}(e),nota:e=>${nota}(e),modo(){return ${modo}},cambiaModo:e=>${cambia}(e),toca:()=>${ctl}.dispatchEvent({type:\`start\`}),az:()=>Math.atan2(${cam}.position.x-${ctl}.target.x,${cam}.position.z-${ctl}.target.z),T:{Group:${grupo},Mesh:${malla},BufferGeometry:${geom},Float32BufferAttribute:${attr},MeshBasicMaterial:${basico},Vector3:${vec}}};${ancla.slice(1)}`);
// retoques al mapa ya compilado; si alguno deja de encajar, la compilación se para
const cambia1 = (que, de, a, n = 1) => { const c = s.split(de).length - 1; if (c !== n) throw new Error(`Mapa: «${que}» sale ${c} veces`); s = s.replaceAll(de, () => a); };
// la estación, en su coordenada oficial: antes se arrastraba hasta 11-20 m de la calle más cercana. La calle solo da la orientación
cambia1('sitio de la estación', 'return{x:r-s*l,z:i-c*l,ux:a,uz:o,nx:s,nz:c,path:u}', 'return{x:e,z:t,ux:a,uz:o,nx:s,nz:c,path:u}');
// paradas de bus como las del tren: icono redondo y cartel azul. Si no cabe el nombre queda el icono; si tampoco cabe, espera
cambia1('icono', '${this.rail?`<i>${h5}</i>`:``}<span>', '<i>${this.rail?h5:g5}</i><span>'); cambia1('ancho', 'e.name.length*(this.rail?9.6:8.4)+22', 'e.name.length*9.6+22');
cambia1('estilo', '.sn span{translate:-50% var(--dy,0px);text-overflow:ellipsis;white-space:nowrap;color:#1c1646;background:#fff;border:2.5px solid #0a6fc2;border-radius:10px;width:max-content;max-width:190px;padding:4px 10px 1px;font-size:15.5px;font-weight:800;line-height:1.2;position:absolute;bottom:2px;', '.sn span{translate:-50%;text-overflow:ellipsis;white-space:nowrap;color:#fff;background:#0a6fc2;border:3px solid #1c1646;border-radius:12px;width:max-content;max-width:190px;padding:4px 10px 2px;font-size:16px;font-weight:900;line-height:1.2;position:absolute;bottom:30px;');
cambia1('estilo oscuro', '.dark .sn span{color:#fff;background:#17113a}.negro .sn span{color:#fff;background:#000}', '');
cambia1('hueco', 'let r=this.rail?34:27,i=n.xy[1]-(this.rail?20:15),a=!this.rail&&t(n.xy[0],i,n.w,r)&&!t(n.xy[0],n.xy[1]+n.sink,n.w,r),o=a?n.xy[1]+n.sink:i,s=a||!t(n.xy[0],o,n.w,r);n.e.style.setProperty(`--dy`,a?n.sink+15+`px`:`0px`),n.on=s||this.rail,n.e.classList.toggle(`min`,this.rail&&!s),s?e.push([n.xy[0],o,n.w,r]):this.rail&&e.push([n.xy[0],o,34,34])', 'let r=this.rail?34:66,i=n.xy[1]-(this.rail?20:28),s=!t(n.xy[0],i,n.w,r),o=!s&&(this.rail||!t(n.xy[0],n.xy[1]-11,34,34));n.on=s||o,n.e.classList.toggle(`min`,!s),s?e.push([n.xy[0],i,n.w,r]):o&&e.push([n.xy[0],this.rail?i:n.xy[1]-11,34,34])');
cambia1('distancia', 'let n=this.rail||e<1150,', 'let n=this.rail||e<3200,');
// el terreno acababa en un corte recto a 50 km: la última fila de cada lado se aleja otros 90 km, y el mar con ella
cambia1('borde', 'g.push(n,i?p4(n,r):mb[e*hb+t]*_b,r)', 'g.push(n+(t?t===hb-1?9e4:0:-9e4),i?p4(n,r):mb[e*hb+t]*_b,r+(e?e===gb-1?9e4:0:-9e4))');
cambia1('mar', 'new sf(l,u,8,8).rotateX', 'new sf(l+18e4,u+18e4,8,8).rotateX');
// Lurraldebus de lejos: sin puntos; los carteles por municipio los pone municipios.js
cambia1('puntos', 'update(e,t){this.m.visible=e>1700,', 'update(e,t){this.m.visible=!1,'); cambia1('borde del terreno', 'texture2D(map,vec2((q.x-box.x)/box.z,1.-(q.z-box.y)/box.w))', 'texture2D(map,clamp(vec2((q.x-box.x)/box.z,1.-(q.z-box.y)/box.w),.003,.997))');
cambia1('hueco de la estación', 'smoothstep(34.,80.,distance(c.xy,uF.xy)-c.z)', 'smoothstep(12.,34.,distance(c.xy,uF.xy)-c.z)');
// el botón ES/EU cambia toda la app, no solo los nombres de las estaciones de tren (idioma.js)
cambia1('botón de idioma', 'font-weight:900;display:none!important}[data-modo=tren] #bNom{display:grid!important}', 'font-weight:900}');
cambia1('rótulo de idioma', 'e?`Estaciones en castellano. Pulsa para ver los nombres originales`:`Estaciones con su nombre original. Pulsa para verlas en castellano`', 'e?`Castellano. Euskaraz jartzeko, sakatu`:`Euskara. Pulsa para ponerla en castellano`');
cambia1('cambio de idioma', '$(`#bNom`).onclick=()=>{let e=ct(`nombres`)===`originales`;', '$(`#bNom`).onclick=()=>{if(window.Idioma)return window.Idioma.cambia();let e=ct(`nombres`)===`originales`;');
cambia1('ayuda de idioma', '`En trenes, estaciones en castellano o con su nombre original`', '`Toda la app en castellano o en euskera`');
// los nombres de paradas, barrios, calles y pueblos, en el idioma elegido (nombres.js)
cambia1('nombres de paradas', 'let i=this.N=new ux(t||o5,r);', 'let i=this.N=new ux(t||o5,r);window.Idioma.renombra(i);'); cambia1('nombres de tren', 'x5=e=>e.replace(b5,e=>y5[e])', 'x5=e=>window.Idioma.nombre(e)'); cambia1('cambio de nombres', 't.orig??=t[a],t[a]=e?x5(t.orig):t.orig', 't.orig??=t[a],t[a]=x5(t.orig)');
cambia1('nombres de bicis', 'name:x6(e.name),addr:x6(e.address),', 'name:window.Idioma.nombre(x6(e.name)),addr:window.Idioma.nombre(x6(e.address)),orig:x6(e.name),'); cambia1('buscador de bicis', 'Et(t.d.name+` `+t.d.addr)', 'Et(t.d.name+` `+t.d.addr+` `+t.d.orig)');
cambia1('barrios', 'o.textContent=o.dataset.t=e,', 'o.textContent=o.dataset.t=window.Idioma.eu?e:window.Idioma.nombre(e),'); cambia1('destinos en directo', 'head:mx(e.head||e.name)', 'head:window.Idioma.nombre(mx(e.head||e.name))');
// los edificios los construye edificios.js
{ const [mat] = uno('([\\w$]+)=class extends [\\w$]+\\{constructor\\(e\\)\\{super\\(\\),this\\.isShaderMaterial=!0', 'ShaderMaterial'), [ba] = uno('([\\w$]+)=class extends [\\w$]+\\{constructor\\(e,t,n=!1\\)\\{if\\(super\\(\\),Array\\.isArray\\(e\\)\\)throw TypeError\\(`THREE\\.BufferAttribute', 'BufferAttribute'), [dep] = uno('for\\(let t of ([\\w$]+)\\.triangulateShape\\(h,\\[\\]\\)\\)', 'triangulador'), [ct] = uno('([\\w$]+)=class extends [\\w$]+\\{constructor\\([^)]*\\)\\{super\\([^)]*\\),this\\.isCanvasTexture=!0', 'CanvasTexture');
  const [os] = uno('c=([\\w$]+)\\(n,r\\),l=b\\(e\\.k===1', 'zona oscura');
  cambia1('edificios', 'b4.forEach((e,t)=>{let n=(e.a+e.c)/2,r=(e.b+e.d)/2,i=p4(n,r),a=e.q,', `window.BideBatCiudad({escena:e,edificios:b4,alto:p4,oscuro:${os},foco:s4,env:l4,bajo:w2,x0:Q.x0,z0:Q.z0,ancho:r4,largo:i4,triangula:e=>${dep}.triangulateShape(e.map(e=>new G(...e)),[]),T:{ShaderMaterial:${mat},BufferAttribute:${ba},BufferGeometry:${geom},Mesh:${malla},CanvasTexture:${ct}}}),[].forEach((e,t)=>{let n=(e.a+e.c)/2,r=(e.b+e.d)/2,i=p4(n,r),a=e.q,`); }
fs.writeFileSync('public/app.js', s);
let h = lee('src/mapa/index.html').replace('<title>CTSS</title>', '<title>BideBat</title>').replace(/<link rel="icon"[^>]*>/, '').replace(/<link rel="apple-touch-icon"[^>]*>/, '').replace(/\s*<script defer src="\.\/app\.js"><\/script>/, '');
h = h.replace('</head>', `<meta name="description" content="Bicis, buses y topos de San Sebastián en directo, en un mapa 3D. App no oficial.">
<link rel="manifest" href="/manifest.webmanifest"><link rel="icon" type="image/png" sizes="192x192" href="/icono-192.png"><link rel="apple-touch-icon" href="/icono-180.png">
<meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="BideBat"><meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<link rel="stylesheet" href="/web.css"><script defer src="/ciudad.js"></script><script defer src="/web.js"></script><script defer src="/app.js"></script><script defer src="/extras.js"></script></head>`)
  .replace('Tiempo: Open-Meteo. App no oficial.', 'Tiempo: Open-Meteo. App no oficial.');
// los navegadores guardan los iconos mucho tiempo: si cambia el dibujo, cambia su dirección
const vi = createHash('sha256').update(fs.readFileSync('public/icono-512.png')).digest('hex').slice(0, 8), conV = t => t.replace(/(\/icono-[\w]+\.png)(\?v=\w+)?(?=")/g, `$1?v=${vi}`);
h = conV(h); fs.writeFileSync('public/manifest.webmanifest', conV(lee('public/manifest.webmanifest')));
fs.writeFileSync('public/index.html', h);
const fijos = ['/', '/web.css', '/web.js', '/ciudad.js', '/tiendas.json', '/app.js', '/extras.js', '/lector.js', '/trenes.js', '/manifest.webmanifest', '/icono-180.png', '/icono-192.png', '/icono-512.png'], v = createHash('sha256'); for (const f of fijos) v.update(fs.readFileSync('public' + (f === '/' ? '/index.html' : f))); v.update(lee('src/sw.js'));
fs.writeFileSync('public/sw.js', lee('src/sw.js').replace('__VERSION__', v.digest('hex').slice(0, 12)).replace('__FIJOS__', JSON.stringify(fijos)));
buildSync({ bundle: true, minify: true, charset: 'utf8', format: 'esm', platform: 'neutral', target: 'es2022', external: ['cloudflare:workers'], legalComments: 'none', entryPoints: ['worker.js'], outfile: 'public/_worker.js' });
console.log('public/ listo');
