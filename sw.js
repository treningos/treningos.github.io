// Najprv sieť, bez signálu posledná uložená verzia. Dáta používateľa sem nejdú.
const C = 'trening-os', FILES = ['./', 'app.js', 'score.js', 'advice.js', 'cloud.js', 'supabase.js', 'store.js', 'theme.js', 'feed.js', 'exdb.js', 'body.js', 'program.js', 'kcal.js', 'news.json', 'style.css', 'manifest.webmanifest', 'icon.png', 'outfit-latin.woff2', 'outfit-ext.woff2'];
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(r => { if (r.ok) { const k = r.clone(); e.waitUntil(caches.open(C).then(c => c.put(e.request, k))); } return r; }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
