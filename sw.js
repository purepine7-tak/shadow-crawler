// オフライン対応の Service Worker
// - ページ本体（HTML）：ネット優先、繋がらなければキャッシュ（更新がすぐ届くように）
// - それ以外（ハッシュ付き assets・フォント等）：キャッシュ優先、無ければ取得して保存
// 中身の仕組みを変えたときは CACHE_NAME の数字を上げる（古いキャッシュは activate で消える）
const CACHE_NAME = 'shadow-crawler-v2';
const PRECACHE = ['./', './index.html', './manifest.json', './icon.svg'];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(PRECACHE)));
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// 取得できた応答をキャッシュへ保存して返す
async function fetchAndCache(request) {
  const response = await fetch(request);
  if (response.ok || response.type === 'opaque') {
    const cache = await caches.open(CACHE_NAME);
    cache.put(request, response.clone());
  }
  return response;
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  if (request.mode === 'navigate') {
    event.respondWith(
      fetchAndCache(request).catch(async () => (await caches.match(request)) || caches.match('./index.html'))
    );
    return;
  }

  event.respondWith(caches.match(request).then((cached) => cached || fetchAndCache(request)));
});
