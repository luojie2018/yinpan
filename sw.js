/* 离线缓存：首次打开后整包写入本地，之后完全断网也能用 */
var CACHE = 'yinpan-v1.8.6';

var ASSETS = [
  './',
  './index.html',
  './apk.html',
  './manifest.webmanifest',
  './css/yinpan_app.css',
  './css/yinpan_app.min.css',
  './css/pwa.css',
  './js/qimen_bundle.min.js',
  './js/extra_badges.js',
  './js/gong_detail_data.js',
  './js/qimen_bazi.js',
  './js/qimen_boot.js',
  './js/qimen_chuanren.js',
  './js/qimen_click_tips.js',
  './js/qimen_constants.js',
  './js/qimen_engine_min.js',
  './js/qimen_mingli.js',
  './js/qimen_shensha_tips.js',
  './js/qimen_term_tips.js',
  './js/tyme4j-browser.js',
  './js/yinpan_app.js',
  './js/pwa.js',
  './icons/icon-180.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-1024.png'
];

self.addEventListener('install', function (e) {
  e.waitUntil(
    caches.open(CACHE).then(function (c) {
      return c.addAll(ASSETS).catch(function () {
        // 个别文件缺失不该让整个安装失败
        return Promise.all(ASSETS.map(function (u) {
          return c.add(u).catch(function () {});
        }));
      });
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (k) {
        if (k !== CACHE) return caches.delete(k);
      }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;

  e.respondWith(
    caches.match(req, { ignoreSearch: true }).then(function (hit) {
      if (hit) return hit;
      return fetch(req).then(function (res) {
        // 顺手把新拿到的资源塞进缓存
        var copy = res.clone();
        caches.open(CACHE).then(function (c) { c.put(req, copy); }).catch(function () {});
        return res;
      }).catch(function () {
        if (req.mode === 'navigate') return caches.match('./index.html');
      });
    })
  );
});
