// Простой офлайн-кэш: сначала сеть, при ошибке — кэш.
const CACHE = 'shuaq-v3';
// Пути считаются от папки, где лежит sw.js: так сайт работает и в корне домена, и в /shuaq-web/ на GitHub Pages.
const BASE = new URL('./', self.location).pathname;
self.addEventListener('install', (e) => {
  // картинки (public/emoji) кэшируем сразу: занятия должны работать без интернета
  e.waitUntil(caches.open(CACHE).then(async (c) => {
    await c.addAll([BASE, BASE + 'index.html', BASE + 'manifest.webmanifest', BASE + 'icon.svg']);
    try {
      const list = await (await fetch(BASE + 'emoji/list.json')).json();
      await c.addAll(list.map((f) => BASE + 'emoji/' + f));
    } catch { /* без сети — докэшируются при показе */ }
  }));
  self.skipWaiting();
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))));
  self.clients.claim();
});
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(
    fetch(e.request)
      .then((res) => {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(e.request, copy));
        return res;
      })
      .catch(() => caches.match(e.request).then((r) => r || caches.match(BASE + 'index.html')))
  );
});
