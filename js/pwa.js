/* PWA 注册 + iOS 全屏细节（独立文件，避免内联脚本） */
(function () {
  'use strict';

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('./sw.js').catch(function () {});
    });
  }

  // iOS 加到主屏幕后，点击状态栏回到顶部 / 禁用双击缩放带来的抖动
  document.addEventListener('gesturestart', function (e) { e.preventDefault(); });

  // 标记运行模式，便于 CSS 处理刘海与底部指示条
  var standalone = window.navigator.standalone === true ||
    (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches);
  if (standalone) document.documentElement.classList.add('is-standalone');
})();
