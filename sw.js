const CACHE_NAME = 'study-assistant-shell-v6';
const CDN_CACHE = 'study-assistant-cdn-v3';
const APP_SHELL = ['./', './index.html', './manifest.json', './icons/icon-192.png', './icons/icon-512.png', './icons/icon-maskable-512.png'];
const CDN_ASSETS = [
  'https://cdn.jsdelivr.net/gh/rastikerdar/vazirmatn@v33.003/Vazirmatn-font-face.css',
  'https://cdn.tailwindcss.com/3.4.17',
  'https://cdn.jsdelivr.net/npm/chart.js@4.5.1/dist/chart.umd.min.js',
  'https://unpkg.com/lucide@0.468.0/dist/umd/lucide.min.js',
  'https://cdnjs.cloudflare.com/ajax/libs/tone/14.8.49/Tone.js'
];
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await cache.addAll(APP_SHELL);
    const cdn = await caches.open(CDN_CACHE);
    await Promise.allSettled(CDN_ASSETS.map(async url => {
      const response = await fetch(new Request(url, {mode:'no-cors', cache:'reload'}));
      if (response && (response.ok || response.type === 'opaque')) await cdn.put(url, response.clone());
    }));
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith('study-assistant-') && ![CACHE_NAME,CDN_CACHE].includes(key)).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) {
    if (!['http:','https:'].includes(url.protocol)) return;
    event.respondWith((async () => {
      const cache = await caches.open(CDN_CACHE);
      const cached = await cache.match(request) || await cache.match(url.href);
      if (cached) return cached;
      try {
        const response = await fetch(request);
        if (response && (response.ok || response.type === 'opaque')) await cache.put(request, response.clone());
        return response;
      } catch (error) {
        return new Response('', {status:503, statusText:'Offline asset unavailable'});
      }
    })());
    return;
  }
  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    try {
      const response = await fetch(request);
      if (response && response.ok) await cache.put(request, response.clone());
      return response;
    } catch (error) {
      const cached = await cache.match(request) || await cache.match('./index.html');
      if (cached) return cached;
      return new Response('آفلاین هستید و نسخه ذخیره‌شده برنامه پیدا نشد.', {status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}});
    }
  })());
});
self.addEventListener('message', event => {
  if (event.data?.type !== 'SHOW_STUDY_NOTIFICATION') return;
  const title = String(event.data.title || 'یادآور مطالعه').slice(0,100);
  const body = String(event.data.body || '').slice(0,240);
  const tag = String(event.data.tag || `study-alarm-${Date.now()}`).slice(0,100);
  event.waitUntil(self.registration.showNotification(title,{body,tag,renotify:true,requireInteraction:true,vibrate:[400,180,400],dir:'rtl',lang:'fa'}));
});
self.addEventListener('notificationclick', event => {
  event.notification.close();
  event.waitUntil((async () => {
    const windows = await clients.matchAll({type:'window',includeUncontrolled:true});
    for (const client of windows) if ('focus' in client) return client.focus();
    if (clients.openWindow) return clients.openWindow('./index.html');
  })());
});
