/* 時間の貯金 — Service Worker（オフライン対応）
 * アプリ本体はネット優先（つながっていれば常に最新、3秒待っても来なければ保存済みを使う）。
 * Google Fonts は保存済み優先（オフラインでも同じ見た目、取れなければ端末のフォント）。
 * ファイルを増やしたら SHELL に足し、VERSION を上げてください。 */
const VERSION = 'v8';
const CACHE = 'timebank-' + VERSION;
const FONT_CACHE = 'timebank-fonts';
const SHELL = [
  './',
  'index.html',
  'css/style.css',
  'js/app.js',
  'manifest.webmanifest',
  'icons/icon.svg',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/icon-maskable-512.png',
  'icons/apple-touch-icon.png',
  'sounds/chest.mp3',
  'sounds/pachinko.mp3',
  'sounds/kakutei.wav', 'sounds/sfx-coin.wav', 'sounds/sfx-small.wav', 'sounds/sfx-win.wav', 'sounds/sfx-big.wav'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) {
      if (k.startsWith('timebank-') && k !== CACHE && k !== FONT_CACHE) await caches.delete(k);
    }
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin === self.location.origin) e.respondWith(networkFirst(req));
  else if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') e.respondWith(cacheFirst(req));
});

async function networkFirst(req) {
  const cache = await caches.open(CACHE);
  const net = fetch(req).then(res => {
    if (res.ok) cache.put(req, res.clone());
    return res;
  });
  net.catch(() => {}); // 先に保存済みを返したあとで失敗しても警告を出さない
  const saved = async () =>
    (await cache.match(req, { ignoreSearch: true })) ||
    (req.mode === 'navigate' ? await cache.match('./') : undefined);
  try {
    return await Promise.race([net, new Promise((_, ng) => setTimeout(() => ng(new Error('timeout')), 3000))]);
  } catch (err) {
    const hit = await saved();
    if (hit) return hit;
    return net; // 保存済みが無ければネットを待つ（失敗したらそのままエラー）
  }
}

async function cacheFirst(req) {
  const cache = await caches.open(FONT_CACHE);
  const hit = await cache.match(req);
  if (hit) return hit;
  const res = await fetch(req);
  if (res.ok || res.type === 'opaque') cache.put(req, res.clone());
  return res;
}

/* 「自由時間が終わりました」の通知を押したらアプリを開く */
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil((async () => {
    const list = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const c of list) if (c.url.startsWith(self.registration.scope) && 'focus' in c) return c.focus();
    return self.clients.openWindow('./');
  })());
});
