// Primero la red, para tener siempre lo último; si no hay internet, lo guardado.
const C = 'hilvan', L = ['./', 'estilo.css', 'motor.js', 'texto.js', 'ejemplo.js', 'app.js', 'icono.svg', 'manifest.json', 'fuentes/literata.woff2', 'fuentes/literata-italica.woff2', 'fuentes/familjen.woff2'];
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(L)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => { if (e.request.method === 'GET' && new URL(e.request.url).origin === location.origin) e.respondWith(fetch(e.request.url, { cache: 'no-cache' }).then(r => { if (r.ok) { const k = r.clone(); e.waitUntil(caches.open(C).then(c => c.put(e.request, k))); } return r; }).catch(() => caches.match(e.request, { ignoreSearch: true }))); });
