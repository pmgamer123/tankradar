// Tankradar: App offline verfügbar machen, Marken-Logos zwischenspeichern
const C = 'tankradar-v25';
const CORE = ['./', 'index.html', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png', 'vendor/leaflet/leaflet.js', 'vendor/leaflet/leaflet.css'];
self.addEventListener('install', e => { e.waitUntil(caches.open(C).then(c => c.addAll(CORE)).catch(() => {})); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== C).map(x => caches.delete(x)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const u = new URL(e.request.url);
  // Eigene Dateien: immer zuerst frisch laden, offline aus dem Speicher
  // Mitgelieferte Logos: aus dem Speicher, sonst laden
  if (u.origin === location.origin && u.pathname.includes('/logos/') && u.pathname.endsWith('.png')) {
    e.respondWith(caches.match(e.request).then(r => r || fetch(e.request).then(res => { if (res.ok) { const c = res.clone(); caches.open(C).then(x => x.put(e.request, c)); } return res; })));
    return;
  }
  if (u.origin === location.origin) {
    e.respondWith(fetch(e.request, {cache: 'no-cache'}).then(r => { if (r.ok) { const c = r.clone(); caches.open(C).then(x => x.put(e.request, c)); } return r; })
      .catch(() => caches.match(e.request, {ignoreSearch: u.pathname.endsWith('/') || u.pathname.endsWith('index.html')}).then(r => r || (e.request.mode === 'navigate' ? caches.match('index.html') : Response.error()))));
    return;
  }
  // Marken-Logos: aus dem Speicher, sonst laden
  if (u.hostname === 'www.google.com' && u.pathname.startsWith('/s2/favicons')) {
    e.respondWith(caches.match(e.request).then(r => r || fetch(e.request).then(res => { if (res.ok || res.type === 'opaque') { const c = res.clone(); caches.open(C).then(x => x.put(e.request, c)); } return res; })));
  }
});
