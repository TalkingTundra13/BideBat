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
fs.writeFileSync('public/app.js', s);
let h = lee('src/mapa/index.html').replace('<title>CTSS</title>', '<title>BideBat</title>').replace(/<link rel="icon"[^>]*>/, '').replace(/<link rel="apple-touch-icon"[^>]*>/, '').replace(/\s*<script defer src="\.\/app\.js"><\/script>/, '');
h = h.replace('</head>', `<meta name="description" content="Bicis, buses y topos de San Sebastián en directo, en un mapa 3D. App no oficial.">
<link rel="manifest" href="/manifest.webmanifest"><link rel="icon" type="image/png" sizes="192x192" href="/icono-192.png"><link rel="apple-touch-icon" href="/icono-180.png">
<meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="BideBat"><meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<link rel="stylesheet" href="/web.css"><script defer src="/web.js"></script><script defer src="/app.js"></script><script defer src="/extras.js"></script></head>`)
  .replace('Tiempo: Open-Meteo. App no oficial.', 'Tiempo: Open-Meteo. App no oficial.');
// los navegadores guardan los iconos mucho tiempo: si cambia el dibujo, cambia su dirección
const vi = createHash('sha256').update(fs.readFileSync('public/icono-512.png')).digest('hex').slice(0, 8), conV = t => t.replace(/(\/icono-[\w]+\.png)(\?v=\w+)?(?=")/g, `$1?v=${vi}`);
h = conV(h); fs.writeFileSync('public/manifest.webmanifest', conV(lee('public/manifest.webmanifest')));
fs.writeFileSync('public/index.html', h);
const fijos = ['/', '/web.css', '/web.js', '/app.js', '/extras.js', '/lector.js', '/trenes.js', '/manifest.webmanifest', '/icono-180.png', '/icono-192.png', '/icono-512.png'], v = createHash('sha256'); for (const f of fijos) v.update(fs.readFileSync('public' + (f === '/' ? '/index.html' : f))); v.update(lee('src/sw.js'));
fs.writeFileSync('public/sw.js', lee('src/sw.js').replace('__VERSION__', v.digest('hex').slice(0, 12)).replace('__FIJOS__', JSON.stringify(fijos)));
buildSync({ bundle: true, minify: true, charset: 'utf8', format: 'esm', platform: 'neutral', target: 'es2022', external: ['cloudflare:workers'], legalComments: 'none', entryPoints: ['worker.js'], outfile: 'public/_worker.js' });
console.log('public/ listo');
