/* Царские бани — service worker v3: html всегда свежий, ассеты — из кэша */
var CACHE = 'cb-v3';
var PRECACHE = [
  './',
  './index.html',
  './admin.html',
  './manifest.webmanifest',
  './icon-192.png',
  './icon-512.png',
  './img/logo-vip.jpg',
  './img/hotel-aframe.jpg',
  './img/billiard-new.jpg',
  './img/slide1.jpg', './img/slide2.jpg', './img/slide3.jpg', './img/slide4.jpg',
  './img/slide5.jpg', './img/slide6.jpg', './img/slide7.jpg', './img/slide8.jpg',
  './img/slide9.jpg',
  './3d/s1/1_1.html', './3d/s2/2_1.html', './3d/s3/3_1.html', './3d/s4/4_1.html',
  './3d/ko1/5_1.html', './3d/ko2/6_1.html', './3d/ko3/7_1.html'
];

self.addEventListener('install', function (e) {
  e.waitUntil(
    caches.open(CACHE).then(function (c) { return c.addAll(PRECACHE); })
      .then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k !== CACHE; })
        .map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  var isFont = /fonts\.(googleapis|gstatic)\.com$/.test(url.hostname);
  if (url.origin !== location.origin && !isFont) return;

  /* html — network-first: всегда свежая версия, кэш как офлайн-фолбэк */
  if (req.mode === 'navigate' || (url.origin === location.origin && /\.html$/.test(url.pathname))) {
    e.respondWith(
      fetch(req).then(function (res) {
        var copy = res.clone();
        caches.open(CACHE).then(function (c) { c.put(req, copy); });
        return res;
      }).catch(function () {
        return caches.match(req).then(function (hit) {
          return hit || caches.match('./index.html');
        });
      })
    );
    return;
  }

  /* картинки, js, шрифты — мгновенно из кэша + тихое обновление в фоне */
  e.respondWith(
    caches.open(CACHE).then(function (cache) {
      var cached = cache.match(req);
      var fresh = fetch(req).then(function (res) {
        if (res && (res.status === 200 || res.type === 'opaque')) cache.put(req, res.clone());
        return res;
      }).catch(function () { return cached; });
      return cached || fresh;
    })
  );
});
