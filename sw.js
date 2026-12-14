/* 개미 구구단: 인터넷이 없어도 열리게 하는 저장 도우미 (서비스 워커)
   - 화면(index.html 등)은 늘 인터넷에서 새로 받아 오고, 인터넷이 없을 때만 저장해 둔 것을 보여 줘요.
     그래서 index.html을 새로 올리면 다음에 열 때 바로 바뀌어요.
   - 아이콘과 글꼴은 저장해 둔 걸 먼저 쓰고, 뒤에서 새로 받아 둬요.
   - Firebase(두 패드 연결) 같은 다른 주소로 가는 요청은 건드리지 않아요. */
const CACHE = 'gugudan-v1';
const ROOT = new URL('./', self.location).pathname;
const CORE = ['./', './manifest.webmanifest', './icon-192.png', './icon-512.png', './apple-touch-icon.png'];
const FONT_HOSTS = ['fonts.googleapis.com', 'fonts.gstatic.com'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).catch(() => {}).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
// 주소 뒤의 ?k=코드, ?from=play 는 떼고 같은 화면으로 저장해요
function pageKey(url) {
  const p = url.pathname;
  return (p === ROOT || p === ROOT + 'index.html') ? ROOT : p;
}
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (req.mode === 'navigate' && url.origin === self.location.origin) {
    const key = pageKey(url);
    e.respondWith(fetch(req).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(key, copy)); }
      return res;
    }).catch(() => caches.match(key).then(hit => hit || caches.match(ROOT))));
    return;
  }
  if (url.origin === self.location.origin || FONT_HOSTS.indexOf(url.hostname) >= 0) {
    e.respondWith(caches.match(req).then(hit => {
      const net = fetch(req).then(res => {
        if (res.ok || res.type === 'opaque') { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
        return res;
      }).catch(() => hit || Response.error());
      return hit || net;
    }));
  }
});
