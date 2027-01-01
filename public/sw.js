// Guarda la app para que abra al instante y sin conexión. Los datos en directo nunca se guardan.
const V = 'bidebat-793762c14daf', FIJOS = ["/","/web.css","/web.js","/plan.js","/tiempo.js","/ciudad.js","/tiendas.json","/app.js","/extras.js","/lector.js","/trenes.js","/manifest.webmanifest","/icono-180.png","/icono-192.png","/icono-512.png"];
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(FIJOS.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('bidebat-') && n !== V).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || /^\/[abfr]\//.test(u.pathname)) return;
  if (e.request.mode === 'navigate') { e.respondWith(fetch(e.request).catch(() => location.hostname.startsWith('dev.') ? Response.error() : caches.match('/'))); return; }
  e.respondWith(caches.open(V).then(c => c.match(e.request)).then(r => r || fetch(e.request)));
});
self.addEventListener('notificationclick', e => {
  const k = e.notification.data?.clave || ''; e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(l => { if (e.action === 'deja') { l.forEach(c => c.postMessage({ deja: true })); return; } if (l[0]) { l[0].postMessage({ abre: k }); return l[0].focus(); } return self.clients.openWindow('/?abre=' + encodeURIComponent(k)); }));
});
