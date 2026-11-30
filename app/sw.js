// وثيق: يجعل المنصة قابلة للتثبيت كتطبيق، ويحفظ واجهتها لتفتح بسرعة.
// بيانات المكتب لا تُحفظ هنا أبدًا؛ تأتي دائمًا مباشرة من الخادم.
const CACHE = 'wathiq-shell-v5';
const SHELL = ['./', './index.html', './app.js?v=5', './manifest.webmanifest', './icon-192.png', './icon-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== self.location.origin) return; // لا نتدخل في طلبات قاعدة البيانات
  e.respondWith(fetch(e.request).then(r => { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); return r; })
    .catch(() => caches.match(e.request).then(r => r || caches.match('./index.html'))));
});
