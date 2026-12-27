// Lấy bản mới từ mạng trước; khi mất mạng thì dùng bản đã lưu để vẫn mở được ứng dụng.
const CACHE = 'mehao';
const FILES = ['./', 'app.css', 'ui.js', 'banner.js', 'embed.js', 'player.js', 'music.js', 'music-search.js', 'music-view.js', 'video-view.js', 'learn-view.js', 'fun-view.js', 'review.js', 'review-view.js', 'review-sync.js', 'awards.js', 'awards-view.js', 'backup.js', 'app.js', 'update.js', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/nam-moi.svg', 'icons/het-gio.svg'];
self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)));
});
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin || /^\/(api|anh-video)\//.test(url.pathname)) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      const res = await fetch(e.request);
      if (res.ok) await cache.put(e.request, res.clone());
      return res;
    } catch (err) {
      const hit = await cache.match(e.request);
      if (hit) return hit;
      throw err;
    }
  })());
});
