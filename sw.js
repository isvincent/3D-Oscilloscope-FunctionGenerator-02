/* 波形實驗室 Service Worker：離線快取與更新 */
const VERSION = 'v1.0.0';
const CORE_CACHE = `waveform-lab-core-${VERSION}`;
const MEDIA_CACHE = 'waveform-lab-media-v1';

// 安裝時先快取的核心檔案（路徑相對於 sw.js，可部署在 GitHub Pages 子路徑）
const CORE_ASSETS = [
  './',
  './index.html',
  './style.css',
  './app.js',
  './pwa.js',
  './lessons.js',
  './signal.js',
  './scene.js',
  './models.js',
  './favicon.svg',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './icons/apple-touch-icon.png',
  './icons/favicon-32.png',
  './assets/vendor/three.module.min.js',
  './assets/vendor/three.core.min.js',
  './assets/vendor/OrbitControls.js'
];

// 語音檔較大，背景下載；失敗不影響安裝
const MEDIA_ASSETS = [0, 1, 2, 3, 4].map(i => `./assets/guide-${i}.wav`);

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const core = await caches.open(CORE_CACHE);
    await core.addAll(CORE_ASSETS.map(url => new Request(url, { cache: 'reload' })));
    const media = await caches.open(MEDIA_CACHE);
    await Promise.allSettled(MEDIA_ASSETS.map(async url => {
      if (!(await media.match(url))) await media.add(url);
    }));
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keep = new Set([CORE_CACHE, MEDIA_CACHE]);
    for (const key of await caches.keys()) {
      if (key.startsWith('waveform-lab-') && !keep.has(key)) await caches.delete(key);
    }
    await self.clients.claim();
  })());
});

// 頁面按下「立即更新」時跳過等待
self.addEventListener('message', event => {
  if (event.data === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('fetch', event => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // 頁面導覽：網路優先，離線時回到快取首頁
  if (request.mode === 'navigate') {
    event.respondWith((async () => {
      try {
        const fresh = await fetch(request);
        const cache = await caches.open(CORE_CACHE);
        cache.put('./index.html', fresh.clone());
        return fresh;
      } catch {
        return (await caches.match('./index.html')) || (await caches.match('./')) || Response.error();
      }
    })());
    return;
  }

  // 語音檔：快取優先（含 Range 請求時回傳完整檔案）
  if (url.pathname.endsWith('.wav')) {
    event.respondWith((async () => {
      const cache = await caches.open(MEDIA_CACHE);
      const cached = await cache.match(url.href, { ignoreSearch: true });
      if (cached) return cached;
      const response = await fetch(request);
      if (response.status === 200) cache.put(url.href, response.clone());
      return response;
    })());
    return;
  }

  // 其他靜態資源：先回快取，同時在背景更新（stale-while-revalidate）
  event.respondWith((async () => {
    const cache = await caches.open(CORE_CACHE);
    const cached = await cache.match(request, { ignoreSearch: true });
    const network = fetch(request).then(response => {
      if (response.ok) cache.put(request, response.clone());
      return response;
    }).catch(() => cached);
    return cached || network;
  })());
});
