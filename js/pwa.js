/* PWA 注册 + 自动更新 + iOS 全屏细节（独立文件，避免内联脚本） */
(function () {
  'use strict';

  // 版本号：每次改前端资源时改这里，页面检测到不一致会自动重载一次
  var BUILD = '1.10.16';
  var KEY = 'qm_build';

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).then(function (reg) {
        try { reg.update(); } catch (e) {}
        setInterval(function () { try { reg.update(); } catch (e) {} }, 60 * 60 * 1000);
      }).catch(function () {});

      // 新 SW 接管后自动刷新一次，避免「还是老样子」
      var reloading = false;
      navigator.serviceWorker.addEventListener('controllerchange', function () {
        if (reloading) return;
        reloading = true;
        location.reload();
      });
    });
  }

  // 版本兜底：本地记录的 build 与当前不一致（说明资源更新过）→ 重载一次
  try {
    var prev = localStorage.getItem(KEY);
    if (prev && prev !== BUILD && !sessionStorage.getItem('qm_reloaded')) {
      sessionStorage.setItem('qm_reloaded', '1');
      localStorage.setItem(KEY, BUILD);
      location.reload();
      return;
    }
    localStorage.setItem(KEY, BUILD);
    setTimeout(function () { sessionStorage.removeItem('qm_reloaded'); }, 5000);
  } catch (e) {}

  // iOS 加到主屏幕后，点击状态栏回到顶部 / 禁用双击缩放带来的抖动
  document.addEventListener('gesturestart', function (e) { e.preventDefault(); });

  // 标记运行模式，便于 CSS 处理刘海与底部指示条
  var standalone = window.navigator.standalone === true ||
    (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches);
  if (standalone) document.documentElement.classList.add('is-standalone');
})();
