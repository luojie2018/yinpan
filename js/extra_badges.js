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
  var cfg = { on: true, color: true, ref: 'auto', an: true, kwD: true, kwH: true };
  try {
    var saved = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (saved && typeof saved === 'object') {
      cfg.on = saved.on !== false;
      cfg.color = saved.color !== false;
      cfg.an = saved.an !== false;
      cfg.kwD = saved.kwD !== false;
      cfg.kwH = saved.kwH !== false;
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

  /* ---------- 暗干（隐干）：地盘干按值符宫→值使宫的偏移转排 ---------- */
  var FZ = [0, 1, 6, 3, 4, 6, 8, 7, 2, 5];   // 宫 → 序
  var ZH = [0, 1, 8, 3, 4, 9, 2, 7, 6];      // 序 → 宫
  var JIAZI = '甲子';                          // 60 甲子起点

  function diGanMap() {
    var d = {}, used = '', missing = '';
    for (var g = 1; g <= 9; g++) {
      var el = document.getElementById('di' + g);
      d[g] = el ? (el.textContent || '').replace(/\s/g, '') : '';
      if (g !== 5 && d[g]) used += d[g].charAt(0);
    }
    var palette = '戊己庚辛壬癸丁丙乙';
    for (var i = 0; i < palette.length; i++) {
      if (used.indexOf(palette.charAt(i)) < 0) { missing = palette.charAt(i); break; }
    }
    if (missing) d[5] = d[5] || missing;
    return d;
  }

  function gongWhere(idPrefix, val) {
    if (!val) return 0;
    for (var g = 1; g <= 9; g++) {
      if (g === 5) continue;
      var el = document.getElementById(idPrefix + g);
      if (!el) continue;
      var t = (el.textContent || '').replace(/\s/g, '');
      if (t && t.indexOf(val) === 0) return g;
    }
    return 0;
  }

  function shiZhuGz() {
    var cells = document.querySelectorAll('#headTable .sizhu');
    if (cells.length >= 4) return (cells[3].textContent || '').replace(/\s/g, '');
    return '';
  }

  /* 时柱干支在 60 甲子中的序号（伏吟重排用） */
  function jiaziIndex(gz) {
    var g = GAN.indexOf((gz || '').charAt(0)), z = ZHI.indexOf((gz || '').charAt(1));
    if (g < 0 || z < 0) return 0;
    for (var n = 0; n < 60; n++) if (n % 10 === g && n % 12 === z) return n;
    return 0;
  }

  /* 返回 {gong: 暗干字串}；数据不全时返回 null */
  function anGanMap() {
    var zfEl = document.getElementById('zhiFu'), zsEl = document.getElementById('zhiShi');
    var sgg = gongWhere('xing', ((zfEl && zfEl.textContent) || '').trim());
    /* 值符为「天禽」（寄中宫）时按星名找不到，改用「符」所在的宫位定位 */
    if (!sgg) sgg = gongWhere('shen', '符');
    var mg = gongWhere('men', ((zsEl && zsEl.textContent) || '').trim());
    var d = diGanMap();
    if (!sgg || !mg || !d[1]) return null;

    var ag = {}, i, j, vA = FZ[sgg] - FZ[mg];
    for (i = 1; i < 9; i++) {
      j = i + vA;
      while (j < 1) j += 8;
      while (j > 8) j -= 8;
      ag[ZH[i]] = d[ZH[j]] || '';
    }
    ag[5] = '';

    /* 伏吟局：坎宫暗干、天盘干、地盘干三者同字时整盘重排 */
    var t1El = document.getElementById('tian1');
    var tian1 = ((t1El && t1El.textContent) || '').replace(/\s/g, '').charAt(0);
    var a1 = (ag[1] || '').charAt(0), d1 = (d[1] || '').charAt(0);
    if (tian1 && a1 === tian1 && a1 === d1) {
      var LQ = [0, 4, 5, 6, 7, 8, 9, 3, 2, 1];
      var hCyl = jiaziIndex(shiZhuGz());
      var isY = (document.getElementById('yinYang') || {}).textContent === '阴';
      var v6 = hCyl % 10;
      if (v6 === 0) v6 = LQ[Math.floor(hCyl / 10) + 1];
      var j6 = 1;
      for (; j6 < 10; j6++) if (v6 === LQ[j6]) break;
      v6 = isY ? j6 + 4 : j6 - 4;
      for (i = 1; i < 10; i++) {
        var gg = isY ? v6 - i + 1 : v6 + i - 1;
        while (gg < 1) gg += 9;
        while (gg > 9) gg -= 9;
        ag[i] = GANS.charAt(LQ[gg]);
      }
      if ((ag[1] || '').charAt(0) === tian1) {
        var gan2 = (ag[2] || '').charAt(0);
        for (j6 = 1; j6 < 10; j6++) if (gan2 === GANS.charAt(LQ[j6])) break;
        v6 = isY ? j6 + 4 : j6 - 4;
        for (i = 1; i < 10; i++) {
          var g2 = isY ? v6 - i + 1 : v6 + i - 1;
          while (g2 < 1) g2 += 9;
          while (g2 > 9) g2 -= 9;
          ag[i] = GANS.charAt(LQ[g2]);
        }
      }
      ag[2] = (ag[2] || '') + (ag[5] || '');
      ag[5] = '';
    }
    return ag;
  }

  function badgeFor(g, dg, ag) {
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
    box.style.cssText = 'grid-column:1/-1;display:flex;flex-direction:column;align-items:center;' +
      'justify-content:center;gap:0;font-size:10px;line-height:14px;overflow:hidden;white-space:nowrap;' +
      'color:var(--c-text-3);border-top:1px solid rgba(255,255,255,.06);margin-top:1px';

    var h = '<div class="qm-badge-l1" style="display:flex;gap:3px;align-items:center;cursor:pointer" ' +
      'onclick="event.stopPropagation();window.__qmAnGeju&&window.__qmAnGeju(' + g + ',event)">';
    if (wx) h += '<span class="qm-wx" style="color:var(' + WX_VAR[wx] + ');font-weight:bold">' + wx + '</span>';
    if (tg) h += '<span style="color:var(--c-text-2)">' + tg + '</span>';
    if (gj) h += '<span class="qm-gj" style="color:var(--c-theme)">' + gj + '</span>';
    h += '</div>';

    /* 第二行：暗干 + 暗干格局（暗干临本宫地盘干） */
    if (cfg.an && ag) {
      var an = ag.charAt(0);
      if (GAN_WX[an]) {
        var agj = gejuName(an, di);
        h += '<div class="qm-badge-l2" style="display:flex;gap:3px;align-items:center;cursor:pointer" ' +
          'onclick="event.stopPropagation();window.__qmAnGeju&&window.__qmAnGeju(' + g + ',event)">' +
          '<span style="color:var(--c-text-3);font-size:9px">暗</span>' +
          '<span class="qm-wx" style="color:var(' + WX_VAR[GAN_WX[an]] + ');font-weight:bold">' + an + '</span>' +
          (agj ? '<span class="qm-agj" style="color:var(--c-theme);opacity:.85">' + agj + '</span>' : '') +
          '</div>';
      }
    }
    /* 第三行：本宫的空亡 / 驿马（日空、日马、时空、时马） */
    var km = kmText(g);
    if (km) {
      h += '<div class="qm-km" style="display:flex;gap:2px;align-items:center;justify-content:center;' +
        'font-size:9px;line-height:12px;opacity:.95">' + km + '</div>';
    }
    box.innerHTML = h;
    bindBadgeTap(box, g);
    return box;
  }

  /* 宫格内部可能有覆盖层吃掉点击，改为文档级按坐标命中角标区域 */
  var tapInstalled = false;
  var rectCache = null;      // 角标屏幕坐标缓存：避免每次点击都强制重排
  function bindBadgeTap(box, g) {
    box.setAttribute('data-qm-g', g);
    if (tapInstalled) return;
    tapInstalled = true;
    var lastTap = 0;
    function hitBox(x, y) {
      var list = rectCache;
      if (!list) {
        var els = document.querySelectorAll('.qm-badge[data-qm-g]');
        list = [];
        for (var k = 0; k < els.length; k++) {
          list.push({ g: els[k].getAttribute('data-qm-g'), r: els[k].getBoundingClientRect() });
        }
        rectCache = list;
      }
      for (var i = 0; i < list.length; i++) {
        var r = list[i].r;
        if (x >= r.left - 6 && x <= r.right + 6 && y >= r.top - 8 && y <= r.bottom + 8) return list[i];
      }
      return null;
    }
    function handle(ev) {
      /* 刚关闭后的冷却期：把所有事件就地吞掉，防止关闭动作穿透到下面宫格，
         触发内核「宫位详解」弹窗，也防止角标被立刻重新点开 */
      if (Date.now() < coolUntil) {
        ev.stopPropagation();
        if (ev.cancelable) ev.preventDefault();
        return;
      }
      if (anModal) {
        var card = anModal.querySelector('.qm-an-card');
        if (card && card.contains(ev.target)) return;   // 卡片内的点击（关闭按钮等）正常放行
        ev.stopPropagation();                            // 卡片外的点击：吞掉，绝不让它落到宫格上
        if (ev.cancelable) ev.preventDefault();
        /* 刚打开的那次手势，后面跟来的 pointerup/touchend 只吞不关 */
        if (Date.now() - modalOpenedAt < 500) return;
        /* 卡片外（遮罩）的 touchend 负责关闭；click 只吞不关，避免一次点击触发两次 */
        if (ev.type !== 'click' && typeof anModal.__qmClose === 'function') anModal.__qmClose(ev);
        return;
      }
      var x, y;
      if (ev.changedTouches && ev.changedTouches.length) {
        x = ev.changedTouches[0].clientX; y = ev.changedTouches[0].clientY;
      } else if (ev.touches && ev.touches.length) {
        x = ev.touches[0].clientX; y = ev.touches[0].clientY;
      } else {
        x = ev.clientX; y = ev.clientY;
      }
      if (typeof x !== 'number') return;
      var b = hitBox(x, y);
      if (!b) return;
      ev.stopPropagation();
      if (ev.cancelable) ev.preventDefault();
      var now = Date.now();
      if (now - lastTap < 500) return;
      lastTap = now;
      showAnGeju(b.g, ev);
    }
    /* 在 touchstart/pointerdown 就抢先接管：内核宫格的 onclick 在 touchstart 之后的
       冒泡路径上，晚一步就会连带弹出「宫位详解」，所以必须在按下瞬间拦掉 */
    document.addEventListener('touchstart', handle, true);
    document.addEventListener('pointerdown', handle, true);
    document.addEventListener('touchend', handle, true);
    document.addEventListener('click', handle, true);
  }

  /* ---------- 四柱空亡 ---------- */
  var ZHI = '子丑寅卯辰巳午未申酉戌亥';
  var GAN = '甲乙丙丁戊己庚辛壬癸';
  var KM = null;   /* 日空/日马/时空/时马 当前值 */
  /* 地支所属宫位（阴盘：坎1子、坤2未申、震3卯、巽4辰巳、乾6戌亥、兑7酉、艮8丑寅、离9午） */
  var ZHI_GONG = { 子: 1, 丑: 8, 寅: 8, 卯: 3, 辰: 4, 巳: 4, 午: 9, 未: 2, 申: 2, 酉: 7, 戌: 6, 亥: 6 };

  function kmText(g) {
    /* 日柱/时柱空亡不再写文字，改为在宫位里画「○」圈（见 paintMaOutside） */
    return '';
  }
  function kmTextInner(g) {
    if (!KM) return '';
    function hitOf(zhis) {
      var h = '';
      for (var i = 0; i < (zhis || '').length; i++) if (ZHI_GONG[zhis.charAt(i)] === g) h += zhis.charAt(i);
      return h;
    }
    var dK = cfg.kwD ? hitOf(KM.day) : '';
    var hK = cfg.kwH ? hitOf(KM.hour) : '';
    var parts = [];
    /* 日柱空亡、时柱空亡各自单独标出，不再合并成一个「空」，避免看不出哪个是日柱的 */
    if (dK) parts.push(['日空', dK, '#d7ba6a']);
    if (hK) parts.push(['时空', hK, '#8fb6d9']);
    var out = [];
    for (var i = 0; i < parts.length; i++) {
      out.push('<span style="color:' + parts[i][2] + '">' + parts[i][0] + parts[i][1] + '</span>');
    }
    return out.join('<span style="color:var(--c-text-3)">·</span>');
  }

  /* 面板/信息条的开关状态同步 */
  function syncCtlSwitches() {
    var a = document.getElementById('qmSwKd'), b = document.getElementById('qmSwKh');
    if (a) a.classList.toggle('on', !!cfg.kwD);
    if (b) b.classList.toggle('on', !!cfg.kwH);
  }

  /* 四柱表里「日空/日马」「时空/时马」两格随开关显示或隐藏 */
  function syncKmCells() {
    var cells = document.querySelectorAll('td[data-qm-part]');
    for (var i = 0; i < cells.length; i++) {
      var p = cells[i].getAttribute('data-qm-part');
      var show = p === 'd' ? cfg.kwD : (p === 'h' ? cfg.kwH : true);
      cells[i].style.display = show ? '' : 'none';
    }
  }

  /* 盘面下方一条「日空:戌亥,日马:亥 ⊙  时空:申酉,时马:申 ⊙」 */
  function buildKongBar() {
    injectStyle();
    var wrap = document.getElementById('panWrap');
    if (!wrap || !wrap.parentNode) return;
    var bar = document.getElementById('qmKmBar');
    if (!bar) {
      bar = document.createElement('div');
      bar.id = 'qmKmBar';
      bar.style.cssText = 'display:flex;flex-wrap:wrap;gap:4px 18px;align-items:center;' +
        'padding:6px 10px 4px;font-size:12px;line-height:20px;color:var(--c-text-2,#c9d1d9)' +
        ';-webkit-tap-highlight-color:transparent';
      wrap.parentNode.insertBefore(bar, wrap.nextSibling);
      /* 贴到盘面正下方：插在「颜色说明」之后、功能按钮组之前 */
      var tip = document.getElementById('Tip');
      if (tip && tip.parentNode) tip.parentNode.insertBefore(bar, tip.nextSibling);
    }
    if (!KM) { bar.style.display = 'none'; return; }
    bar.style.display = 'flex';
    var sig = KM.day + '|' + KM.dayMa + '|' + KM.hour + '|' + KM.hourMa + '|' + (cfg.kwD ? 1 : 0) + (cfg.kwH ? 1 : 0);
    if (bar.getAttribute('data-qm-sig') === sig) return;
    bar.setAttribute('data-qm-sig', sig);
    bar.innerHTML =
      '<span style="display:inline-flex;align-items:center;gap:7px">' +
        '<span' + (cfg.kwD ? '' : ' style="opacity:.45"') + '>日空:' + KM.day + '，日马:' + KM.dayMa + '</span>' +
        '<span class="qm-sw' + (cfg.kwD ? ' on' : '') + '" data-qm-km="d"></span>' +
      '</span>' +
      '<span style="display:inline-flex;align-items:center;gap:7px">' +
        '<span' + (cfg.kwH ? '' : ' style="opacity:.45"') + '>时空:' + KM.hour + '，时马:' + KM.hourMa + '</span>' +
        '<span class="qm-sw' + (cfg.kwH ? ' on' : '') + '" data-qm-km="h"></span>' +
      '</span>';
    var sws = bar.querySelectorAll('[data-qm-km]');
    for (var i = 0; i < sws.length; i++) {
      sws[i].addEventListener('click', function (ev) {
        ev.stopPropagation();
        if (ev.cancelable) ev.preventDefault();
        if (this.getAttribute('data-qm-km') === 'd') cfg.kwD = !cfg.kwD; else cfg.kwH = !cfg.kwH;
        saveCfg(); syncKmCells(); syncCtlSwitches(); decorate(); buildKongBar();
      });
    }
  }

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

  function kwCell(label, val, part) {
    var td = document.createElement('td');
    td.setAttribute('data-qm-part', part || '');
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
      KM = { day: vals[2], hour: vals[3], dayMa: yiMa(dayGz.charAt(1)), hourMa: yiMa(hourGz.charAt(1)) };
      /* 四柱表里不再插「空亡 / 空马」两行，信息统一放到盘面下方的信息条和宫格角标里 */
      var extra = valRow.nextElementSibling;
      while (extra && (extra.getAttribute('data-qm-kw') === '1' || extra.getAttribute('data-qm-ma') === '1')) {
        var nx = extra.nextElementSibling;
        extra.parentNode.removeChild(extra);
        extra = nx;
      }
      if (label.getAttribute('rowspan') === '4') label.setAttribute('rowspan', '2');
    }
  }

  /* ---------- 驿马画到宫格外面（日马 / 时马 各标各的） ---------- */
  var MA_LAYER = null;
  var MA_POS = { 4: [0, 0], 9: [0, 1], 2: [0, 2], 3: [1, 0], 7: [1, 2], 8: [2, 0], 1: [2, 1], 6: [2, 2] };
  function paintMaOutside() {
    var showD = cfg.kwD && KM, showH = cfg.kwH && KM;
    if (!showD && !showH) {
      if (MA_LAYER && MA_LAYER.parentNode) MA_LAYER.parentNode.removeChild(MA_LAYER);
      MA_LAYER = null;
      return;
    }
    var gl = 0, gt = 0, gr = 0, gb = 0, first = true, rects = {};
    for (var g in MA_POS) {
      var cell = document.getElementById('gong' + g);
      if (!cell) continue;
      var r = cell.getBoundingClientRect();
      if (!r.width) continue;
      rects[g] = r;
      gl = first ? r.left : Math.min(gl, r.left);
      gt = first ? r.top : Math.min(gt, r.top);
      gr = first ? r.right : Math.max(gr, r.right);
      gb = first ? r.bottom : Math.max(gb, r.bottom);
      first = false;
    }
    if (first) return;
    if (!MA_LAYER || !MA_LAYER.parentNode) {
      MA_LAYER = document.createElement('div');
      MA_LAYER.id = 'qmMaLayer';
      MA_LAYER.style.cssText = 'position:fixed;left:0;top:0;width:0;height:0;z-index:99997;pointer-events:none';
      document.body.appendChild(MA_LAYER);
    }
    var html = '', groups = {}, order = [];
    /* 每条标记 = 小角标（日/时） + 同样大小的「马」大字 */
    function line(pr, ch, color) {
      return '<span style="display:block;line-height:24px;height:24px;white-space:nowrap;color:' + color + '">' +
        '<span style="font-size:10px;font-weight:700;vertical-align:8px;opacity:.95">' + pr + '</span>' +
        '<span style="font-size:18px;font-weight:800">' + ch + '</span></span>';
    }
    function add(pr, ch, zhi, color) {
      var g2 = ZHI_GONG[zhi];
      if (!rects[g2] || !MA_POS[g2]) return;
      if (!groups[g2]) { groups[g2] = []; order.push(g2); }
      var key = pr + ch;
      for (var k = 0; k < groups[g2].length; k++) if (groups[g2][k][0] === key) return;
      groups[g2].push([key, line(pr, ch, color)]);
    }
    if (KM) {
      if (cfg.kwD && KM.dayMa) add('日', '马', KM.dayMa, '#e06c75');
      if (cfg.kwH && KM.hourMa) add('时', '马', KM.hourMa, '#e5a24b');
    }
    for (var oi = 0; oi < order.length; oi++) {
      var gp = order[oi], rc = rects[gp], pos = MA_POS[gp];
      var body = '';
      for (var li = 0; li < groups[gp].length; li++) body += groups[gp][li][1];
      var n = groups[gp].length, ih = 24;
      var x, y, align, ta;
      if (pos[0] === 0) {
        /* 上排：贴宫格上沿外侧，与所在宫居中对齐，多条向上叠 */
        x = (rc.left + rc.right) / 2;
        y = Math.max(gt - n * ih - 1, 0);
        align = '-50%,0'; ta = 'center';
      } else if (pos[0] === 2) {
        /* 下排：贴宫格下沿外侧，左右角分别靠宫格左右边 */
        y = Math.min(gb + 3, window.innerHeight - n * ih - 50);
        if (pos[1] === 0) { x = gl; align = '0,0'; ta = 'left'; }
        else if (pos[1] === 2) { x = gr; align = '-100%,0'; ta = 'right'; }
        else { x = (rc.left + rc.right) / 2; align = '-50%,0'; ta = 'center'; }
      } else {
        /* 中排：贴宫格左右两侧，垂直居中 */
        if (pos[1] === 0) {
          x = gl < 44 ? 3 : gl - 4;
          align = gl < 44 ? '0,0' : '-100%,0'; ta = 'right';
        } else {
          x = (window.innerWidth - gr) < 44 ? window.innerWidth - 3 : gr + 4;
          align = (window.innerWidth - gr) < 44 ? '-100%,0' : '0,0'; ta = 'left';
        }
        y = Math.max((rc.top + rc.bottom) / 2 - n * ih / 2, gt - 4);
      }
      html += '<span style="position:absolute;left:' + x + 'px;top:' + y + 'px;transform:translate(' + align + ');' +
        'text-align:' + ta + '">' + body + '</span>';
    }
    /* 日柱 / 时柱空亡：在宫位里画跟内核一样的「○」圈，日空金、时空蓝；一个宫只画一个，带日/时小角标 */
    var kongSet = {}, kongOrder = [];
    function addKong(pr, zhis, color) {
      for (var i = 0; i < (zhis || '').length; i++) {
        var g3 = ZHI_GONG[zhis.charAt(i)];
        if (!rects[g3]) continue;
        if (!kongSet[g3]) { kongSet[g3] = {}; kongOrder.push(g3); }
        if (kongSet[g3][pr]) continue;
        kongSet[g3][pr] = '<span style="display:inline-block;white-space:nowrap;color:' + color + '">' +
          '<span style="font-size:9px;font-weight:700;vertical-align:3px;opacity:.95">' + pr + '</span>' +
          '<span style="font-size:15px;font-weight:700;line-height:16px">○</span></span>';
      }
    }
    if (KM) {
      if (cfg.kwD) addKong('日', KM.day, '#d7ba6a');
      if (cfg.kwH) addKong('时', KM.hour, '#8fb6d9');
    }
    /* 内核的○是 #kongN，编号与宫位号并不对应，按「落在哪个宫」来配 */
    var kongEls = [];
    for (var ke = 0; ke < 9; ke++) {
      var el2 = document.getElementById('kong' + (ke + 1));
      if (el2 && (el2.textContent || '').indexOf('○') >= 0) kongEls.push(el2.getBoundingClientRect());
    }
    for (var ki = 0; ki < kongOrder.length; ki++) {
      var kg = kongOrder[ki], krc = rects[kg], set = kongSet[kg];
      var body2 = (set['日'] || '') + (set['时'] || '');
      var bx = krc.right - 12, by = krc.top + 5, hit = null;
      for (var hh = 0; hh < kongEls.length; hh++) {
        var rr = kongEls[hh];
        if (rr.left >= krc.left - 4 && rr.right <= krc.right + 4 && rr.top >= krc.top - 4 && rr.top <= krc.bottom) { hit = rr; break; }
      }
      if (hit) { bx = hit.left - 2; by = hit.top; }
      html += '<span style="position:absolute;left:' + bx + 'px;top:' + by + 'px;transform:translate(-100%,0);white-space:nowrap">' + body2 + '</span>';
    }
    MA_LAYER.innerHTML = html;
    MA_LAYER.style.display = 'block';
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
        pc.style.gridTemplateRows = pc.querySelector('.qm-state-row') ? '1fr 1fr 1fr auto' : '';
        pc.removeAttribute('data-qm-rows');
      }
    });
    if (MA_LAYER && MA_LAYER.parentNode) MA_LAYER.parentNode.removeChild(MA_LAYER);
    MA_LAYER = null;
  }

  /* ---------- 十二长生状态：改到独立一行，避免压住天干地支 ---------- */
  var STATE_HOOKED = false;
  function syncStateRow(sr) {
    if (!sr) return;
    var txt = (sr.textContent || '').replace(/\s/g, '');
    sr.style.display = txt ? 'flex' : 'none';
  }
  function syncAllStateRows() {
    var l = document.querySelectorAll('.qm-state-row');
    for (var i = 0; i < l.length; i++) syncStateRow(l[i]);
  }
  function hookShowState() {
    if (STATE_HOOKED || typeof window.showState !== 'function') return;
    STATE_HOOKED = true;
    var orig = window.showState;
    window.showState = function () {
      var r = orig.apply(this, arguments);
      setTimeout(syncAllStateRows, 0);
      return r;
    };
  }
  function layoutStates() {
    [1, 2, 3, 4, 6, 7, 8, 9].forEach(function (g) {
      var cell = document.getElementById('gong' + g);
      if (!cell) return;
      var pc = cell.querySelector('.pan-cell');
      if (!pc) return;
      var st = document.getElementById('stateTian' + g);
      var sd = document.getElementById('stateDi' + g);
      if (!st || !sd) return;
      var sr = pc.querySelector('.qm-state-row');
      if (!sr) {
        sr = document.createElement('div');
        sr.className = 'qm-state-row';
        sr.style.cssText = 'grid-column:1/-1;display:flex;justify-content:space-between;' +
          'align-items:center;gap:6px;font-size:9px;line-height:12px;color:var(--c-text-3);' +
          'padding:0 2px;white-space:nowrap;overflow:hidden';
        var bd = pc.querySelector('.qm-badge');
        if (bd) pc.insertBefore(sr, bd); else pc.appendChild(sr);
      }
      var s1 = 'position:static;float:none;width:auto;height:auto;margin:0;padding:0;' +
        'font-size:9px!important;line-height:12px!important;color:var(--c-text-3)';
      st.style.cssText = s1;
      sd.style.cssText = s1 + ';text-align:right';
      if (st.parentNode !== sr) sr.appendChild(st);
      if (sd.parentNode !== sr) sr.appendChild(sd);
      syncStateRow(sr);
    });
  }

  function decorate() {
    if (busy) return;
    busy = true;
    try { decorateInner(); } finally { busy = false; }
  }

  var busy = false;

  function decorateInner() {
    decorateKong();
    buildKongBar();
    var pt = parseInt(window.panType, 10);
    if (!(pt === 1 || pt === 2 || pt === 6)) return;
    hookShowState();
    layoutStates();
    if (!cfg.on) { cleanup(); return; }
    var dg = dayGan();
    var ag = cfg.an ? anGanMap() : null;

    [1, 2, 3, 4, 6, 7, 8, 9].forEach(function (g) {
      var cell = document.getElementById('gong' + g);
      if (!cell) return;
      var pc = cell.querySelector('.pan-cell');
      if (!pc) return;

      paintGan(document.getElementById('tian' + g));
      paintGan(document.getElementById('di' + g));

      if (pc.getAttribute('data-qm-rows') !== '1') {
        pc.style.gridTemplateRows = '1fr 1fr 1fr auto';
        pc.setAttribute('data-qm-rows', '1');
      }
      /* 内容没变就不重建 DOM —— 否则每次 MutationObserver 回调都改 DOM，
         会自己触发自己，页面一直空转（表现为按钮发卡） */
      var tEl = document.getElementById('tian' + g);
      var dEl = document.getElementById('di' + g);
      var sig = ((tEl ? tEl.textContent : '') + '|' + (dEl ? dEl.textContent : '') +
        '|' + (ag ? (ag[g] || '') : '') + '|' + dg + '|' +
        (cfg.color ? 1 : 0) + '|' + (cfg.an ? 1 : 0) + '|' + (cfg.kwD ? 1 : 0) + (cfg.kwH ? 1 : 0) +
        '|' + (KM ? (KM.day + KM.hour + KM.dayMa + KM.hourMa) : '')).replace(/\s/g, '');
      var old = pc.querySelector('.qm-badge');
      if (old && old.getAttribute('data-qm-sig') === sig) return;
      if (old) old.parentNode.removeChild(old);
      var b = badgeFor(g, dg, ag ? ag[g] : '');
      if (b) { b.setAttribute('data-qm-sig', sig); pc.appendChild(b); }
    });
    rectCache = null;
    applyColorMode();
    paintMaOutside();
  }

  /* 颜色模式：关掉时靠 CSS 覆盖，避免反复重建 DOM */
  var lastColorMode = null;
  function applyColorMode() {
    var key = (cfg.color ? 1 : 0) + '' + (cfg.on ? 1 : 0);
    if (key === lastColorMode) return;
    lastColorMode = key;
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
      /* 只隐藏内核那个红色「马」字本身（.cx-horse），它的父容器 #maN 还承担布局，不能隐藏 */
      '.cx-horse{display:none !important}' +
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
        '<div class="r"><span>暗干·暗格局</span><span class="qm-sw' + (cfg.an ? ' on' : '') + '" id="qmSwAn"></span></div>' +
        '<div class="r"><span>日空·日马</span><span class="qm-sw' + (cfg.kwD ? ' on' : '') + '" id="qmSwKd"></span></div>' +
        '<div class="r"><span>时空·时马</span><span class="qm-sw' + (cfg.kwH ? ' on' : '') + '" id="qmSwKh"></span></div>' +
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
    box.querySelector('#qmSwAn').addEventListener('click', function () {
      cfg.an = !cfg.an; this.classList.toggle('on', cfg.an); saveCfg();
      decorate();
    });
    box.querySelector('#qmSwKd').addEventListener('click', function () {
      cfg.kwD = !cfg.kwD; this.classList.toggle('on', cfg.kwD); saveCfg();
      syncKmCells(); decorate(); buildKongBar();
    });
    box.querySelector('#qmSwKh').addEventListener('click', function () {
      cfg.kwH = !cfg.kwH; this.classList.toggle('on', cfg.kwH); saveCfg();
      syncKmCells(); decorate(); buildKongBar();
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
    rectCache = null;
    t = setTimeout(decorate, 90);
  }

  /* ---------- 暗干格局详解弹窗（自绘，不依赖内核弹窗） ---------- */
  function plainText(txt) {
    if (!txt) return '';
    var lines = String(txt).split(/\n+/), out = '';
    for (var i = 0; i < lines.length; i++) {
      var line = lines[i].trim();
      if (!line) { out += '<div style="height:6px"></div>'; continue; }
      out += '<p style="margin:3px 0;line-height:1.9;text-indent:2em">' + line + '</p>';
    }
    return out;
  }

  function anGejuData(g) {
    var ag = anGanMap();
    if (!ag) return null;
    var an = (ag[g] || '').charAt(0);
    var dEl = document.getElementById('di' + g);
    var di = dEl ? (dEl.textContent || '').replace(/\s/g, '').charAt(0) : '';
    var tEl = document.getElementById('tian' + g);
    var tian = tEl ? (tEl.textContent || '').replace(/\s/g, '').charAt(0) : '';
    if (!GAN_WX[an] || !GAN_WX[di]) return null;
    return { an: an, di: di, tian: tian, key: an + di, keyT: tian + di };
  }

  function ganSpan(ch) {
    if (!GAN_WX[ch]) return ch || '';
    return '<span style="color:var(' + WX_VAR[GAN_WX[ch]] + ')">' + ch + '</span>';
  }

  /* 单段格局正文 */
  function gejuBlock(headHTML, subHTML, key) {
    var tb = window.GEJU_81 || {};
    var e = tb[key];
    var s = headHTML + subHTML;
    if (e && e.text) s += plainText(e.text);
    else s += '<p style="margin:8px 0;color:var(--c-text-4)">' +
      (window.GEJU_81 ? '该组合无对应格局记录（甲为值符，隐于旬首之下）' : '格局详解加载中…') + '</p>';
    return s;
  }

  function anGejuHTML(g) {
    var d = anGejuData(g);
    if (!d) return '<p style="margin:8px 0">本宫无暗干数据</p>';
    var sep = '<hr style="border:0;border-top:1px dashed rgba(255,255,255,.18);margin:14px 0">';

    var s = '<div style="font-size:16px;font-weight:bold;margin-bottom:8px">第' + g + '宫 格局详解</div>';

    /* ① 天盘干 + 地盘干（明格局） */
    if (d.tian) {
      s += gejuBlock(
        '<div style="font-size:15px;font-weight:bold">天盘格局：' + ganSpan(d.tian) + ganSpan(d.di) + '</div>',
        '<div style="color:var(--c-text-4);margin:2px 0 8px">天盘 ' + d.tian + ' 加 地盘 ' + d.di + '</div>',
        d.keyT
      );
    }

    /* ② 暗干 + 地盘干（暗格局） */
    s += sep;
    s += gejuBlock(
      '<div style="font-size:15px;font-weight:bold">暗干格局：' + ganSpan(d.an) + ganSpan(d.di) + '</div>',
      '<div style="color:var(--c-text-4);margin:2px 0 8px">暗干 ' + d.an + ' 加 地盘 ' + d.di + '</div>',
      d.key
    );

    /* ③ 暗干本身取象 */
    var gf = window.GAN_FULL && window.GAN_FULL[d.an];
    if (gf && gf.text) {
      s += sep;
      s += '<div style="font-weight:bold;margin-bottom:4px">暗干 ' + d.an + ' 取象</div>' + plainText(gf.text);
    }
    return s;
  }

  var anModal = null;
  var coolUntil = 0;         // 弹窗关闭后的冷却截止时间（此期间吞掉全部事件）
  var modalOpenedAt = 0;     // 弹窗刚打开的瞬间，用来吞掉同一次手势剩下的 pointerup/touchend
  function showAnGeju(g, ev) {
    if (ev) { ev.stopPropagation(); ev.preventDefault(); }
    if (anModal) {
      if (anModal.__qmUnshield) { try { anModal.__qmUnshield(); } catch (x) {} }
      if (anModal.parentNode) anModal.parentNode.removeChild(anModal);
      anModal = null;
    }
    var box = document.createElement('div');
    box.style.cssText = 'position:fixed;left:0;top:0;right:0;bottom:0;background:rgba(0,0,0,.55);' +
      'z-index:100000;display:flex;align-items:center;justify-content:center;' +
      '-webkit-tap-highlight-color:transparent';
    box.innerHTML = '<div class="qm-an-card" style="position:relative;background:var(--c-bg,#161b22);' +
      'border-radius:12px;border:1px solid rgba(255,255,255,.16);padding:12px 16px 16px;max-width:520px;' +
      'width:90vw;max-height:80vh;overflow-y:auto;-webkit-overflow-scrolling:touch;font-size:13px;' +
      'line-height:1.9;color:var(--c-text,#e6edf3);box-shadow:0 10px 40px rgba(0,0,0,.6)">' +
      '<div style="position:sticky;top:0;z-index:6;display:flex;justify-content:flex-end;' +
      'background:var(--c-bg,#161b22);padding:0 0 4px;margin:-4px 0 2px">' +
      '<span class="qm-an-close" role="button" aria-label="关闭" style="width:34px;height:34px;' +
      'line-height:32px;text-align:center;border-radius:50%;background:rgba(255,255,255,.10);' +
      'border:1px solid rgba(255,255,255,.16);cursor:pointer;font-size:20px;color:var(--c-text,#e6edf3);' +
      'display:block;flex:0 0 auto;touch-action:manipulation;-webkit-user-select:none;user-select:none">' +
      '&times;</span></div>' +
      '<div class="qm-an-body">' + anGejuHTML(g) + '</div>' +
      '<div style="margin-top:14px;text-align:center">' +
      '<span class="qm-an-close2" role="button" style="display:inline-block;padding:6px 30px;border-radius:18px;' +
      'border:1px solid rgba(255,255,255,.2);color:var(--c-text-2,#c9d1d9);font-size:13px;cursor:pointer">关闭</span>' +
      '</div></div>';
    document.body.appendChild(box);
    anModal = box;
    modalOpenedAt = Date.now();
    box.__qmClose = closeIt;

    var unshield = function () {};
    function closeIt(e) {
      if (e) { e.stopPropagation(); if (e.cancelable) e.preventDefault(); }
      coolUntil = Date.now() + 700;   // 关闭后 700ms 内所有事件就地吞掉，防止穿透到宫格
      if (!box.parentNode) return;
      if (anModal === box) anModal = null;
      /* 不要立刻删：紧接着那次 click 还要靠这层遮罩挡一下，300ms 后再移除并撤掉拦截 */
      box.style.transition = 'opacity .12s linear';
      box.style.opacity = '0';
      box.setAttribute('data-qm-closing', '1');
      setTimeout(function () {
        if (box.parentNode) box.parentNode.removeChild(box);
        unshield();
      }, 300);
    }
    /* 遮罩/卡片以外的一切触摸，在 document 捕获阶段直接拦掉：
       既用来关闭弹窗，也保证这次点击不会再落到下面的宫格上（否则会顺手弹出内核宫位详解） */
    var card = box.querySelector('.qm-an-card');
    var shieldOff = false;
    function shield(ev) {
      if (shieldOff) return;
      if (Date.now() - modalOpenedAt < 500) {   // 打开弹窗的那一次手势，剩余事件只吞不关
        ev.stopPropagation();
        if (ev.cancelable) ev.preventDefault();
        return;
      }
      var t = ev.target;
      if (card && (t === card || card.contains(t))) return;   // 卡片内部正常处理
      ev.stopPropagation();
      if (ev.cancelable) ev.preventDefault();
      if (ev.type === 'touchend' || ev.type === 'click' || ev.type === 'pointerup') closeIt(ev);
    }
    var shieldTypes = ['touchstart', 'touchend', 'pointerdown', 'pointerup', 'click'];
    ['touchstart', 'touchend', 'pointerdown', 'pointerup', 'click'].forEach(function (t) {
      window.addEventListener(t, shield, true);
      document.addEventListener(t, shield, true);
    });
    unshield = function () {
      if (shieldOff) return;
      shieldOff = true;
      shieldTypes.forEach(function (t) {
        window.removeEventListener(t, shield, true);
        document.removeEventListener(t, shield, true);
      });
    };
    box.__qmUnshield = unshield;
    /* 关闭按钮：click 之外再挂 touchend，iOS 上更稳 */
    var btns = box.querySelectorAll('.qm-an-close, .qm-an-close2');
    for (var bi = 0; bi < btns.length; bi++) {
      (function (b) {
        b.addEventListener('touchend', function (e) { e.stopPropagation(); closeIt(e); }, { passive: false });
        b.addEventListener('click', function (e) { closeIt(e); });
      })(btns[bi]);
    }

    if (!window.GEJU_81) {
      var n = 0;
      var timer = setInterval(function () {
        n++;
        if (window.GEJU_81 || n > 40 || !anModal) { clearInterval(timer); }
        if (!window.GEJU_81 || !anModal) return;
        var body = anModal.querySelector('.qm-an-body');
        if (body) body.innerHTML = anGejuHTML(g);
        clearInterval(timer);
      }, 250);
    }
  }

  function start() {
    buildCtl();
    applyColorMode();
    if (window.__QM_DBG3 && typeof window.onGongShortPress === 'function' && !window.__qmWrapGong) {
      window.__qmWrapGong = 1;
      var origGong = window.onGongShortPress;
      window.onGongShortPress = function (g) {
        console.log('QMDBG onGongShortPress(' + g + ') ' + (new Error().stack || '').split('\n').slice(1, 4).join(' <- '));
        return origGong.apply(this, arguments);
      };
    }
    window.__qmAnGeju = showAnGeju;
    /* 内核的 81 格局数据是点宫时才懒加载的，不点宫角标就没有格局名。
       这里主动预载一次，让角标一出来就带「格局 / 暗格局」。 */
    (function preloadGeju() {
      if (window.GEJU_81) return;
      var s = document.createElement('script');
      s.src = 'js/gong_detail_data.js';
      s.async = true;
      s.onload = function () { try { rectCache = null; decorate(); } catch (e) {} };
      document.head.appendChild(s);
    })();
    if (window.__QM_DBG3) setTimeout(function () {
      try {
        console.log('QMDBG cfg=' + JSON.stringify(cfg));
        console.log('QMDBG zf=' + ((document.getElementById('zhiFu') || {}).textContent) + '|zs=' + ((document.getElementById('zhiShi') || {}).textContent));
        console.log('QMDBG anMap=' + JSON.stringify(anGanMap()));
        var b = document.querySelector('.qm-badge');
        console.log('QMDBG badge=' + (b ? b.innerHTML.replace(/</g, '‹') : 'none'));
        console.log('QMDBG km=' + JSON.stringify(KM));
      } catch (e) { console.log('QMDBG err ' + e.message); }
    }, 6000);
    var wrap = document.getElementById('panWrap') || document.body;
    new MutationObserver(function () {
      if (busy) return;   // 自己改 DOM 引起的回调，忽略掉
      schedule();
    }).observe(wrap, { childList: true, subtree: true });
    // GEJU_81 / 盘面都可能在渲染后才到，多补几轮
    [200, 600, 1500, 3000, 5000, 8000].forEach(function (ms) { setTimeout(decorate, ms); });
    window.addEventListener('resize', schedule);
    window.addEventListener('scroll', function () { rectCache = null; paintMaOutside(); }, { passive: true });
    schedule();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
