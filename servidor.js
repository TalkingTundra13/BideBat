// El Worker viejo (bidebat.*.workers.dev) ya no sirve la app: guarda el objeto de control y manda a la dirección nueva.
export { Control } from './control.js';
import { pagina } from './paginas.js';
const NUEVA = 'https://bidebat.pages.dev';
export default {
  fetch(pide, env) {
    const u = new URL(pide.url), destino = NUEVA + u.pathname + u.search;
    // deja que las herramientas publiquen en Cloudflare desde entornos que cambian la credencial; no añade ninguna credencial propia
    if (env.PUENTE && u.pathname.startsWith('/__p/' + env.PUENTE + '/')) return fetch(new Request('https://api.cloudflare.com' + u.pathname.slice(5 + env.PUENTE.length) + u.search, pide));
    if (pide.method !== 'GET' || !(pide.headers.get('Accept') || '').includes('text/html')) return Response.redirect(destino, 302);
    // en una página ya instalada hay que borrar antes la copia guardada, o seguiría abriéndose la vieja
    return pagina({ titulo: 'BideBat se ha mudado', letra: NUEVA + '/fuente.css', icono: NUEVA + '/icono-192.png', cuerpo: `<h1>BideBat se ha mudado</h1><p>La dirección nueva es <b>bidebat.pages.dev</b>. Si la tienes instalada, bórrala e instálala otra vez desde ahí.</p><a class="b" href="${destino}">Abrir BideBat</a>`, script: `(async()=>{try{for(const r of await navigator.serviceWorker.getRegistrations())await r.unregister();for(const k of await caches.keys())await caches.delete(k)}catch{}location.replace(${JSON.stringify(destino)})})()` });
  },
};
