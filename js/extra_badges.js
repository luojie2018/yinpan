/*!
 * 九宫增补显示：五行着色 + 六亲(十神) + 格局名
 * 附带控制面板：总开关（五行/格局/六亲）、天干五行着色开关、六亲基准天干选择
 * 由二次开发添加，不改动 bundle 内核，靠渲染后装饰 DOM 实现。
 */
(function () {
  'use strict';

  var GAN_WX = { 甲: '木', 乙: '木', 丙: '火', 丁: '火', 戊: '土', 己: '土', 庚: '金', 辛: '金', 壬: '水', 癸: '水' };
  var WX_VAR = { 木: '--wx-mu', 火: '--wx-huo', 土: '--wx-tu', 金: '--wx-jin', 水: '--wx-shui' };
  var KE = { 木: '土', 土: '水', 水: '火', 火: '金', 金: '木' };     // 我克
  var SHENG = { 木: '火', 火: '土', 土: '金', 金: '水', 水: '木' }; // 我生
  var YANG = '甲丙戊庚壬';
  var GANS = '甲乙丙丁戊己庚辛壬癸';

  /* ---------- 状态 ---------- */
  var KEY = 'qm_extra_cfg';
  var cfg = { on: true, color: true, ref: 'auto' };
  try {
    var saved = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (saved && typeof saved === 'object') {
      cfg.on = saved.on !== false;
      cfg.color = saved.color !== false;
      if (typeof saved.ref === 'string' && (saved.ref === 'auto' || GANS.indexOf(saved.ref) >= 0)) cfg.ref = saved.ref;
    }
  } catch (e) {}
  function saveCfg() { try { localStorage.setItem(KEY, JSON.stringify(cfg)); } catch (e) {} }

  /* ---------- 十神（用户习惯叫「六亲」） ---------- */
  function tenGod(me, other) {
    if (!GAN_WX[me] || !GAN_WX[other]) return '';
    var mw = GAN_WX[me], ow = GAN_WX[other];
    var same = (YANG.indexOf(me) >= 0) === (YANG.indexOf(other) >= 0);
    if (mw === ow) return same ? '比肩' : '劫财';
    if (SHENG[mw] === ow) return same ? '食神' : '伤官';
    if (KE[mw] === ow) return same ? '偏财' : '正财';
    if (KE[ow] === mw) return same ? '七杀' : '正官';
    if (SHENG[ow] === mw) return same ? '偏印' : '正印';
    return '';
  }

  /* 格局名：GEJU_81 的正文首行形如「格局：甲丙（青龙回首）」 */
  function gejuName(tian, di) {
    var tb = window.GEJU_81;
    if (!tb || !tian || !di) return '';
    var e = tb[tian + di];
    if (!e || !e.text) return '';
    var m = e.text.match(/（([^）]{2,6})）/);
    if (m) return m[1];
    var m2 = e.text.match(/格局[：:]\s*\S+?[（(]([^）)]{2,6})[）)]/);
    return m2 ? m2[1] : '';
  }

  /* 四柱日干；cfg.ref 指定时优先用所选天干 */
  function dayGan() {
    if (cfg.ref !== 'auto') return cfg.ref;
    var s = window._sizhuObj;
    if (s && s.d && s.d.ganZhi) return String(s.d.ganZhi).charAt(0);
    var cells = document.querySelectorAll('#headTable .sizhu');
    if (cells.length >= 3) return (cells[2].textContent || '').trim().charAt(0);
    return '';
  }

  /* 天盘干/地盘干逐字上五行色；四害高亮（cx-* 类）保持原色不被覆盖 */
  function paintGan(el) {
    if (!el) return;
    if (el.getAttribute('data-qm-wx') !== '1') {
      el.setAttribute('data-qm-wx', '1');
      var nodes = [];
      (function scan(n) {
        for (var i = 0; i < n.childNodes.length; i++) {
          var c = n.childNodes[i];
          if (c.nodeType === 3) nodes.push(c);
          else if (c.nodeType === 1) {
            if (c.className && /\bcx-/.test(c.className)) continue; // 已有四害色
            scan(c);
          }
        }
      })(el);
      nodes.forEach(function (t) {
        var txt = t.textContent;
        if (!txt) return;
        var frag = document.createDocumentFragment();
        for (var k = 0; k < txt.length; k++) {
          var ch = txt.charAt(k), wx = GAN_WX[ch];
          var sp = document.createElement('span');
          sp.className = 'qwx';
          sp.style.cssText = 'float:none' + (wx ? ';color:var(' + WX_VAR[wx] + ')' : '');
          sp.textContent = ch;
          frag.appendChild(sp);
        }
        t.parentNode.replaceChild(frag, t);
      });
    }
    el.classList.toggle('qm-nocolor', !cfg.color);
  }

  function badgeFor(g, dg) {
    var tEl = document.getElementById('tian' + g);
    var dEl = document.getElementById('di' + g);
    if (!tEl || !dEl) return null;
    var tian = (tEl.textContent || '').replace(/\s/g, '').charAt(0);
    var di = (dEl.textContent || '').replace(/\s/g, '').charAt(0);
    if (!tian) return null;

    var wx = GAN_WX[tian] || '';
    var tg = tenGod(dg, tian);
    var gj = gejuName(tian, di);

    var box = document.createElement('div');
    box.className = 'qm-badge';
    box.style.cssText = 'grid-column:1/-1;display:flex;align-items:center;justify-content:center;' +
      'gap:3px;font-size:10px;line-height:14px;height:14px;overflow:hidden;white-space:nowrap;' +
      'color:var(--c-text-3);border-top:1px solid rgba(255,255,255,.06);margin-top:1px';
    var h = '';
    if (wx) h += '<span class="qm-wx" style="color:var(' + WX_VAR[wx] + ');font-weight:bold">' + wx + '</span>';
    if (tg) h += '<span style="color:var(--c-text-2)">' + tg + '</span>';
    if (gj) h += '<span class="qm-gj" style="color:var(--c-theme)">' + gj + '</span>';
    box.innerHTML = h;
    return box;
  }

  /* ---------- 四柱空亡 ---------- */
  var ZHI = '子丑寅卯辰巳午未申酉戌亥';
  var GAN = '甲乙丙丁戊己庚辛壬癸';

  /* 干支所在旬的空亡二支，如 甲子→戌亥、丙午→寅卯 */
  function kongWang(gz) {
    if (!gz || gz.length < 2) return '';
    var g = GAN.indexOf(gz.charAt(0)), z = ZHI.indexOf(gz.charAt(1));
    if (g < 0 || z < 0) return '';
    var xun = (z - g + 12) % 12;              // 旬首地支起点
    return ZHI.charAt((xun + 10) % 12) + ZHI.charAt((xun + 11) % 12);
  }

  /* 驿马：申子辰马在寅，寅午戌马在申，巳酉丑马在亥，亥卯未马在巳 */
  var YIMA = {
    申: '寅', 子: '寅', 辰: '寅',
    寅: '申', 午: '申', 戌: '申',
    巳: '亥', 酉: '亥', 丑: '亥',
    亥: '巳', 卯: '巳', 未: '巳'
  };
  function yiMa(zhi) { return YIMA[(zhi || '').charAt(0)] || ''; }

  function kwCell(label, val) {
    var td = document.createElement('td');
    td.style.cssText = 'font-size:12px;line-height:16px;padding:1px 2px;color:var(--c-text-3)';
    td.innerHTML = '<span style="color:var(--c-text-3)">' + label + '</span> ' +
      '<span style="color:var(--c-gold)">' + val + '</span>';
    return td;
  }

  /* 在「四柱」干支行下面补一行空亡 + 一行日空/时空/日马/时马；标签格 rowspan 由 2 改成 4 */
  function decorateKong() {
    var trs = document.querySelectorAll('table tr');
    for (var i = 0; i < trs.length; i++) {
      var tr = trs[i];
      var label = tr.children[0];
      var valRow = tr.nextElementSibling;
      if (!label || !valRow) continue;
      if ((label.textContent || '').trim() !== '四柱') continue;
      if (valRow.children.length !== 4) continue;

      var vals = [], raws = [], ok = true;
      for (var j = 0; j < 4; j++) {
        var t = (valRow.children[j].textContent || '').replace(/\s/g, '');
        var kw = kongWang(t.slice(0, 2));
        if (!kw) ok = false;
        vals.push(kw);
        raws.push(t);
      }
      if (!ok) continue;

      var dayGz = raws[2] || '', hourGz = raws[3] || '';
      var row_kw = { day: vals[2], hour: vals[3], dayMa: yiMa(dayGz.charAt(1)), hourMa: yiMa(hourGz.charAt(1)) };

      var sig = vals.join('') + '|' + row_kw.day + row_kw.hour + row_kw.dayMa + row_kw.hourMa;
      var oldKw = valRow.nextElementSibling;
      var oldMa = oldKw && oldKw.getAttribute('data-qm-kw') === '1' ? oldKw.nextElementSibling : null;
      if (oldKw && oldKw.getAttribute('data-qm-kw') === '1') {
        if (oldKw.getAttribute('data-qm-sig') === sig) continue;   // 没变就不动 DOM，避免触发循环
        if (oldMa && oldMa.getAttribute('data-qm-ma') === '1') oldMa.parentNode.removeChild(oldMa);
        oldKw.parentNode.removeChild(oldKw);
      }
      label.setAttribute('rowspan', '4');

      var row = document.createElement('tr');
      row.setAttribute('data-qm-kw', '1');
      row.setAttribute('data-qm-sig', sig);
      var head = document.createElement('td');
      head.textContent = '空亡';
      head.style.cssText = 'color:var(--c-gold)';
      row.appendChild(head);
      for (var k = 0; k < 4; k++) {
        var td = document.createElement('td');
        td.textContent = vals[k];
        td.style.cssText = 'font-size:12px;line-height:16px;color:var(--c-text-3);padding:1px 2px';
        row.appendChild(td);
      }
      valRow.parentNode.insertBefore(row, valRow.nextSibling);

      var maRow = document.createElement('tr');
      maRow.setAttribute('data-qm-ma', '1');
      var maHead = document.createElement('td');
      maHead.textContent = '空马';
      maHead.style.cssText = 'color:var(--c-gold)';
      maRow.appendChild(maHead);
      maRow.appendChild(kwCell('日空', row_kw.day));
      maRow.appendChild(kwCell('时空', row_kw.hour));
      maRow.appendChild(kwCell('日马', row_kw.dayMa));
      maRow.appendChild(kwCell('时马', row_kw.hourMa));
      row.parentNode.insertBefore(maRow, row.nextSibling);
    }
  }

  function cleanup() {
    [1, 2, 3, 4, 6, 7, 8, 9].forEach(function (g) {
      var cell = document.getElementById('gong' + g);
      if (!cell) return;
      var pc = cell.querySelector('.pan-cell');
      if (!pc) return;
      var b = pc.querySelector('.qm-badge');
      if (b) b.parentNode.removeChild(b);
      if (pc.getAttribute('data-qm-rows') === '1') {
        pc.style.gridTemplateRows = '';
        pc.removeAttribute('data-qm-rows');
      }
    });
  }

  function decorate() {
    decorateKong();
    var pt = parseInt(window.panType, 10);
    if (!(pt === 1 || pt === 2 || pt === 6)) return;
    if (!cfg.on) { cleanup(); return; }
    var dg = dayGan();

    [1, 2, 3, 4, 6, 7, 8, 9].forEach(function (g) {
      var cell = document.getElementById('gong' + g);
      if (!cell) return;
      var pc = cell.querySelector('.pan-cell');
      if (!pc) return;

      paintGan(document.getElementById('tian' + g));
      paintGan(document.getElementById('di' + g));

      if (pc.getAttribute('data-qm-rows') !== '1') {
        pc.style.gridTemplateRows = '1fr 1fr 1fr 14px';
        pc.setAttribute('data-qm-rows', '1');
      }
      var old = pc.querySelector('.qm-badge');
      if (old) old.parentNode.removeChild(old);
      var b = badgeFor(g, dg);
      if (b) pc.appendChild(b);
    });
    applyColorMode();
  }

  /* 颜色模式：关掉时靠 CSS 覆盖，避免反复重建 DOM */
  function applyColorMode() {
    var wrap = document.getElementById('panWrap');
    if (wrap) wrap.classList.toggle('qm-nocolor', !cfg.color);
    [1, 2, 3, 4, 6, 7, 8, 9].forEach(function (g) {
      ['tian', 'di'].forEach(function (p) {
        var el = document.getElementById(p + g);
        if (el) el.classList.toggle('qm-nocolor', !cfg.color);
      });
    });
    document.body.classList.toggle('qm-hide-badges', !cfg.on);
  }

  /* ---------- 控制面板 ---------- */
  function injectStyle() {
    if (document.getElementById('qmCtlStyle')) return;
    var st = document.createElement('style');
    st.id = 'qmCtlStyle';
    st.textContent =
      '.qm-nocolor .qwx{color:inherit !important}' +
      '.qm-hide-badges .qm-badge{display:none !important}' +
      '#qmCtl{position:fixed;right:8px;bottom:62px;z-index:99999;font-size:12px;' +
        'font-family:inherit;-webkit-tap-highlight-color:transparent}' +
      '#qmCtlBtn{width:34px;height:34px;border-radius:12px;border:1px solid rgba(255,255,255,.18);' +
        'background:rgba(22,27,34,.92);color:#c9d1d9;font-size:12px;line-height:1;display:flex;' +
        'align-items:center;justify-content:center;padding:0;box-shadow:0 2px 10px rgba(0,0,0,.45)}' +
      '#qmCtlBox{position:absolute;right:0;bottom:42px;width:196px;padding:10px 12px;border-radius:12px;' +
        'background:rgba(22,27,34,.97);border:1px solid rgba(255,255,255,.14);' +
        'box-shadow:0 8px 24px rgba(0,0,0,.55);display:none}' +
      '#qmCtlBox.on{display:block}' +
      '#qmCtlBox .r{display:flex;align-items:center;justify-content:space-between;margin:7px 0;color:#c9d1d9}' +
      '#qmCtlBox .r:first-child{margin-top:0}' +
      '#qmCtlBox .r:last-child{margin-bottom:0}' +
      '#qmCtlBox select{background:#0d1117;color:#c9d1d9;border:1px solid rgba(255,255,255,.2);' +
        'border-radius:7px;padding:2px 4px;font-size:12px;max-width:96px}' +
      '.qm-sw{position:relative;width:38px;height:20px;border-radius:10px;background:#39414d;' +
        'transition:background .18s;flex:0 0 auto}' +
      '.qm-sw::after{content:"";position:absolute;top:2px;left:2px;width:16px;height:16px;border-radius:50%;' +
        'background:#fff;transition:left .18s}' +
      '.qm-sw.on{background:#2ea36b}' +
      '.qm-sw.on::after{left:20px}';
    document.head.appendChild(st);
  }

  function buildCtl() {
    if (document.getElementById('qmCtl')) return;
    injectStyle();
    var box = document.createElement('div');
    box.id = 'qmCtl';
    box.innerHTML =
      '<button id="qmCtlBtn" type="button">显</button>' +
      '<div id="qmCtlBox">' +
        '<div class="r"><span>五行·六亲·格局</span><span class="qm-sw' + (cfg.on ? ' on' : '') + '" id="qmSwOn"></span></div>' +
        '<div class="r"><span>天干五行着色</span><span class="qm-sw' + (cfg.color ? ' on' : '') + '" id="qmSwColor"></span></div>' +
        '<div class="r"><span>六亲基准</span><select id="qmRef"></select></div>' +
      '</div>';
    document.body.appendChild(box);

    var sel = box.querySelector('#qmRef');
    var opts = [{ v: 'auto', t: '日干（默认）' }];
    for (var i = 0; i < GANS.length; i++) opts.push({ v: GANS.charAt(i), t: GANS.charAt(i) + '为' + '我' });
    opts.forEach(function (o) {
      var e = document.createElement('option');
      e.value = o.v; e.textContent = o.t;
      sel.appendChild(e);
    });
    sel.value = cfg.ref;

    box.querySelector('#qmCtlBtn').addEventListener('click', function () {
      box.querySelector('#qmCtlBox').classList.toggle('on');
    });
    box.querySelector('#qmSwOn').addEventListener('click', function () {
      cfg.on = !cfg.on; this.classList.toggle('on', cfg.on); saveCfg();
      applyColorMode(); decorate();
    });
    box.querySelector('#qmSwColor').addEventListener('click', function () {
      cfg.color = !cfg.color; this.classList.toggle('on', cfg.color); saveCfg();
      applyColorMode();
    });
    sel.addEventListener('change', function () {
      cfg.ref = this.value; saveCfg();
      decorate();
    });
    // 点面板外收起
    document.addEventListener('click', function (ev) {
      if (!box.contains(ev.target)) box.querySelector('#qmCtlBox').classList.remove('on');
    }, true);
  }

  var t = null;
  function schedule() {
    clearTimeout(t);
    t = setTimeout(decorate, 90);
  }

  function start() {
    buildCtl();
    applyColorMode();
    var wrap = document.getElementById('panWrap') || document.body;
    new MutationObserver(schedule).observe(wrap, { childList: true, subtree: true });
    // GEJU_81 / 盘面都可能在渲染后才到，多补几轮
    [200, 600, 1500, 3000, 5000, 8000].forEach(function (ms) { setTimeout(decorate, ms); });
    window.addEventListener('resize', schedule);
    schedule();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
