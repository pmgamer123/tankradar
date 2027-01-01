// Tankradar: App offline verfügbar machen, Marken-Logos zwischenspeichern
const C = 'tankradar-v135';
const CORE = [
  './',
  'index.html',
  'style.css',
  'app.js',
  'i18n-en.js',
  'manifest.webmanifest',
  'icon-180.png',
  'icon-192.png',
  'icon-512.png',
  'vendor/leaflet/leaflet.js',
  'vendor/leaflet/leaflet.css',
];
self.addEventListener('install', e => {
  e.waitUntil(
    caches
      .open(C)
      .then(c => c.addAll(CORE))
      .catch(() => {})
  );
  self.skipWaiting();
});
self.addEventListener('activate', e => {
  e.waitUntil(
    caches
      .keys()
      .then(k => Promise.all(k.filter(x => x !== C).map(x => caches.delete(x))))
      .then(() => self.clients.claim())
  );
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const u = new URL(e.request.url);
  // Eigene Dateien: immer zuerst frisch laden, offline aus dem Speicher
  // Mitgelieferte Logos: aus dem Speicher, sonst laden
  if (u.origin === location.origin && u.pathname.includes('/logos/') && u.pathname.endsWith('.png')) {
    e.respondWith(
      caches.match(e.request).then(
        r =>
          r ||
          fetch(e.request).then(res => {
            if (res.ok) {
              const c = res.clone();
              caches.open(C).then(x => x.put(e.request, c));
            }
            return res;
          })
      )
    );
    return;
  }
  // Seitenaufruf (App öffnen / neu laden): frisch aus dem Netz, sonst aus dem Speicher – nie eine leere Seite.
  // Safari zeigt eine weiße Seite, wenn eine Antwort des Service Workers umgeleitet wurde – deshalb sauber kopieren.
  if (e.request.mode === 'navigate') {
    e.respondWith(
      fetch(e.request)
        .then(r => {
          if (!r.ok) throw 0;
          const clean = r.redirected
            ? new Response(r.body, { status: r.status, statusText: r.statusText, headers: r.headers })
            : r;
          const c = clean.clone();
          caches.open(C).then(x => x.put('index.html', c));
          return clean;
        })
        .catch(() =>
          caches
            .match('index.html', { ignoreSearch: true })
            .then(r => r || caches.match('./', { ignoreSearch: true }))
            .then(
              r =>
                r ||
                new Response(
                  '<!DOCTYPE html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><body style="font:17px -apple-system,sans-serif;text-align:center;padding:30vh 24px;color:#333"><b>Tankradar ist gerade offline</b><p>Prüf deine Verbindung und öffne die App noch einmal.</p><button onclick="location.reload()" style="font:inherit;padding:10px 20px;border-radius:12px;border:0;background:#007aff;color:#fff">Neu laden</button>',
                  { headers: { 'Content-Type': 'text/html; charset=utf-8' } }
                )
            )
        )
    );
    return;
  }
  if (u.origin === location.origin) {
    e.respondWith(
      fetch(e.request, { cache: 'no-cache' })
        .then(r => {
          if (r.ok) {
            const c = r.clone();
            caches.open(C).then(x => x.put(e.request, c));
          }
          return r;
        })
        .catch(() =>
          caches
            .match(e.request, { ignoreSearch: u.pathname.endsWith('/') || u.pathname.endsWith('index.html') })
            .then(r => r || (e.request.mode === 'navigate' ? caches.match('index.html') : Response.error()))
        )
    );
    return;
  }
  // Marken-Logos: aus dem Speicher, sonst laden
  if (u.hostname === 'www.google.com' && u.pathname.startsWith('/s2/favicons')) {
    e.respondWith(
      caches.match(e.request).then(
        r =>
          r ||
          fetch(e.request).then(res => {
            if (res.ok || res.type === 'opaque') {
              const c = res.clone();
              caches.open(C).then(x => x.put(e.request, c));
            }
            return res;
          })
      )
    );
  }
});
// Preis-Wecker: Tippen auf die Mitteilung öffnet die Tankstelle
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const id = e.notification.data?.id,
    url = id ? `./?st=${encodeURIComponent(id)}` : './';
  e.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(cs => {
      for (const c of cs) {
        if ('focus' in c) {
          c.postMessage({ open: id });
          return c.focus();
        }
      }
      return self.clients.openWindow(url);
    })
  );
});
