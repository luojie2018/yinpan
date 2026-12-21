/* 离线缓存：首次打开后整包写入本地，之后完全断网也能用 */
var CACHE = 'yinpan-v1.10.15';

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

/* 页面/脚本走「网络优先」：只要在线就一定拿到最新版，断网时回落到缓存。
   图片等静态资源仍走缓存优先，省流量。 */
function networkFirst(req) {
  return fetch(req, { cache: 'no-store' }).then(function (res) {
    if (res && res.status === 200) {
      var copy = res.clone();
      caches.open(CACHE).then(function (c) { c.put(req, copy); }).catch(function () {});
    }
    return res;
  }).catch(function () {
    return caches.match(req, { ignoreSearch: true }).then(function (hit) {
      if (hit) return hit;
      if (req.mode === 'navigate') return caches.match('./index.html');
      return Response.error();
    });
  });
}

function cacheFirst(req) {
  return caches.match(req, { ignoreSearch: true }).then(function (hit) {
    if (hit) return hit;
    return fetch(req).then(function (res) {
      var copy = res.clone();
      caches.open(CACHE).then(function (c) { c.put(req, copy); }).catch(function () {});
      return res;
    }).catch(function () {
      if (req.mode === 'navigate') return caches.match('./index.html');
    });
  });
}

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url;
  try { url = new URL(req.url); } catch (err) { return; }
  if (url.origin !== self.location.origin) return;

  var p = url.pathname;
  var fresh = req.mode === 'navigate' ||
    /\.(html|js|css|webmanifest)$/.test(p) ||
    p === '/' || p.slice(-1) === '/';

  e.respondWith(fresh ? networkFirst(req) : cacheFirst(req));
});
