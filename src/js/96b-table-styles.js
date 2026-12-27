  // ===== src/js/96b-table-styles.js — Картинка таблиці в нових стилях (як картка учасника, 90b-story-styles.js) =====
  // 1 «Панк-блискавка», 2 «Глітч-розряд». Класична tableCanvas (96-table-story.js) — запасна, якщо стиль впаде.
  // fmt: 'story' — 1080×1920, 'post' — 1080×1350 (4:5). Дані ті самі: топ-10, подіум 2-1-3, свій рядок нижче 10-го.
  var TS_N = 2;

  function tsData(me) {
    var ev = (state.payload && state.payload.event) || {};
    var rows = tableRows(), top = rows.slice(0, 10);
    var meKey = me ? normName(me) : null;
    var meRow = meKey ? rows.find(function (r) { return normName(r.name) === meKey; }) : null;
    var pod = [2, 1, 3].map(function (p) { return top.find(function (r) { return r.place === p; }); });
    var podOk = pod.every(Boolean);
    var head = tableHeading();
    return {
      en: I18N.en, meKey: meKey, pod: pod, podOk: podOk,
      list: podOk ? top.filter(function (r) { return r.place > 3; }) : top,
      extra: meRow && meRow.place > 10 ? meRow : null,
      head: head, done: head === 'Підсумкова таблиця',
      maxPts: Math.max(1, Math.max.apply(null, top.map(function (r) { return +r.pts || 0; }))),
      title: String(ev.title || 'TROUT MASTER'), sub: String(ev.subtitle || ''), total: rows.length
    };
  }
  function tsMine(T, r) { return !!(T.meKey && normName(r.name) === T.meKey); }
  function tsName(T, r) { var n = T.en ? I18N.translit(r.name) : r.name, p = n.split(/\s+/); return [p[0] || n, p.slice(1).join(' ')]; }
  // Розкладка: шапка, подіум, рядки (висота рядка — щоб заповнити місце до підпису)
  function tsLayout(T, post, H) {
    var L = post
      ? { logoY: 40, logoW: 300, headY: 232, headS: 46, podY: 262, podH: 350, listY: 672, rowMax: 82, gapY: 26, footY: H - 100 }
      : { logoY: 150, logoW: 470, headY: 420, headS: 60, podY: 460, podH: 470, listY: 990, rowMax: 98, gapY: 34, footY: 1630 };
    var n = T.list.length + (T.extra ? 1 : 0);
    L.rowH = Math.min(L.rowMax, Math.floor((L.footY - 20 - L.listY - (T.extra ? L.gapY : 0)) / Math.max(n, 1)));
    return L;
  }
  function tsRows(T, L, fn) {
    T.list.forEach(function (r, i) { fn(r, L.listY + i * L.rowH, i, false); });
    if (T.extra) fn(T.extra, L.listY + T.list.length * L.rowH + L.gapY, T.list.length, true);
  }
  function tsPts(T, r) { return String(r.pts); }

  /* ---------- 1. Панк-блискавка ---------- */
  function tsPunk(c, W, H, T, A, post) {
    var L = tsLayout(T, post, H);
    c.fillStyle = SS.INK; c.fillRect(0, 0, W, H);
    for (var y = 0; y < H; y += 22) for (var x = 0; x < W; x += 22) {
      var a = Math.max(0, Math.min(1, ((x * 0.34 + y * 0.94) / Math.hypot(W, H) - 0.3) / 0.45)) * 0.24;
      if (a > 0.01) { c.beginPath(); c.arc(x, y, 3, 0, Math.PI * 2); c.fillStyle = 'rgba(60,232,112,' + a.toFixed(3) + ')'; c.fill(); }
    }
    var bw = post ? 420 : 520, bh = bw * 90 / 62, bx = W / 2 - bw * 0.42, by = L.podY - 40;
    ssBolt(c, bx, by, bw, bh); c.fillStyle = ssLin(c, bx, by, bx + bw, by + bh, [[0, SS.M], [1, SS.A]]); c.fill();
    ssHead(c, A, T, W / 2, L.logoY, L.logoW);
    // заголовок на білій наліпці
    var hd = (T.en ? I18N.tr(T.head) : T.head).toUpperCase();   // спершу переклад, потім великі літери (інакше — трансліт)
    var hs = ssFit(c, hd, 860, L.headS, 900), hw = c.measureText(hd).width + 56;
    ssRot(c, W / 2, L.headY - hs * 0.34, -2, function () {
      c.fillStyle = '#ffffff'; c.fillRect(-hw / 2, -hs * 0.62 - 14, hw, hs * 1.24 + 28);
      c.fillStyle = SS.INK; c.textAlign = 'center'; ssFont(c, 900, hs); c.fillText(hd, 0, hs * 0.36);
    });
    // подіум 2-1-3: фото, велика цифра з тінню, ім'я, бали на зеленій смузі
    if (T.podOk) {
      var cols = [W / 2 - 330, W / 2, W / 2 + 330];
      T.pod.forEach(function (r, i) {
        var first = r.place === 1, R = (post ? 64 : 84) * (first ? 1.18 : 1), cx = cols[i];
        var cy = L.podY + (post ? (first ? 14 : 48) : (first ? 30 : 70)) + R + 40;
        c.beginPath(); c.arc(cx, cy, R + 8, 0, Math.PI * 2); c.fillStyle = tsMine(T, r) ? SS.A : '#ffffff'; c.fill();
        ssFace(c, A.pod[i], initials(r.name), cx - R, cy - R, R * 2, R * 2, 'circle');
        ssRot(c, cx - R * 0.95, cy - R * 0.7, -8, function () {
          var fs = first ? (post ? 110 : 140) : (post ? 86 : 110);
          c.textAlign = 'center'; ssFont(c, 900, fs);
          c.fillStyle = SS.A; c.fillText(String(r.place), 9, 9); c.fillStyle = SS.INK; c.fillText(String(r.place), 6, 6); c.fillStyle = '#ffffff'; c.fillText(String(r.place), 0, 0);
        });
        var nm = tsName(T, r), ny = cy + R + (post ? 46 : 58);
        c.textAlign = 'center'; c.lineJoin = 'round'; c.strokeStyle = SS.INK; c.lineWidth = 10;
        ssFit(c, nm[0].toUpperCase(), 290, post ? 30 : 36, 900); c.strokeText(nm[0].toUpperCase(), cx, ny); c.fillStyle = '#ffffff'; c.fillText(nm[0].toUpperCase(), cx, ny);
        if (nm[1]) { ssFit(c, nm[1], 290, post ? 24 : 28, 700); c.strokeText(nm[1], cx, ny + (post ? 32 : 38)); c.fillStyle = '#e4e8ee'; c.fillText(nm[1], cx, ny + (post ? 32 : 38)); }
        var pt = tsPts(T, r) + ssT(T, ' БАЛІВ', ' PTS');
        ssFont(c, 900, post ? 26 : 30); var pw = c.measureText(pt).width + 30, ph = post ? 44 : 50, py = ny + (post ? 52 : 62);
        ssRot(c, cx, py + ph / 2, i === 1 ? 2 : -2, function () {
          c.fillStyle = SS.A; c.fillRect(-pw / 2, -ph / 2, pw, ph); c.lineWidth = 3; c.strokeStyle = SS.INK; c.strokeRect(-pw / 2, -ph / 2, pw, ph);
          c.fillStyle = SS.INK; c.textAlign = 'center'; ssFont(c, 900, post ? 26 : 30); c.fillText(pt, 0, (post ? 26 : 30) * 0.36);
        });
      });
    }
    // рядки — «скотч»: зелений квадрат з місцем, ім'я, бали великими
    var x0 = 70, x1 = W - 70;
    c.textAlign = 'right'; ssTrack(c, 3); ssFont(c, 800, post ? 18 : 20); c.fillStyle = '#9aa3b2';
    c.fillText(ssT(T, 'БАЛИ', 'PTS'), x1 - 110, L.listY - 14); c.fillText(ssT(T, 'РИБИ', 'FISH'), x1, L.listY - 14); ssTrack(c, 0);
    tsRows(T, L, function (r, y, i, sep) {
      var h = L.rowH - 10, mine = tsMine(T, r), cy = y + h / 2;
      ssRot(c, W / 2, cy, (i % 2 ? 0.6 : -0.6), function () {
        c.fillStyle = mine ? SS.A : (i % 2 ? '#141619' : '#1b1e22'); c.fillRect(x0 - W / 2, -h / 2, x1 - x0, h);
        if (mine) { c.lineWidth = 3; c.strokeStyle = SS.INK; c.strokeRect(x0 - W / 2, -h / 2, x1 - x0, h); }
      });
      var s = h - 18;
      c.fillStyle = mine ? SS.INK : SS.A; c.fillRect(x0 + 10, cy - s / 2, s, s);
      c.fillStyle = mine ? SS.A : SS.INK; c.textAlign = 'center'; ssFont(c, 900, Math.round(s * 0.52)); c.fillText(String(r.place), x0 + 10 + s / 2, cy + s * 0.19);
      var ar = Math.round(h * 0.36);
      c.beginPath(); c.arc(x0 + s + 46 + ar, cy, ar + 3, 0, Math.PI * 2); c.fillStyle = mine ? SS.INK : '#ffffff'; c.fill();
      ssFace(c, A.rows[i], initials(r.name), x0 + s + 46, cy - ar, ar * 2, ar * 2, 'circle', Math.round(ar * 0.7));
      var nx = x0 + s + 46 + ar * 2 + 22, nm = (T.en ? I18N.translit(r.name) : r.name).toUpperCase();
      c.textAlign = 'left'; c.fillStyle = mine ? SS.INK : '#ffffff'; ssFit(c, nm, x1 - nx - 230, post ? 28 : 32, 900); c.fillText(nm, nx, cy + 11);
      c.textAlign = 'right'; ssFont(c, 900, post ? 36 : 42); c.fillText(tsPts(T, r), x1 - 110, cy + 14);
      c.fillStyle = mine ? SS.INK : '#9aa3b2'; ssFont(c, 700, post ? 24 : 28); c.fillText(r.fish != null ? String(r.fish) : '', x1 - 14, cy + 10);
      if (sep) { c.textAlign = 'center'; c.fillStyle = '#5b6474'; ssFont(c, 900, 34); c.fillText('···', W / 2, y - L.gapY / 2 + 2); }
    });
    ssFmf(c, A.fmf, W - 130, L.podY + (post ? 40 : 30), post ? 130 : 160, 12);
    ssFoot(c, W, H, post, '#ffffff', '#9aa3b2');
  }

  /* ---------- 2. Глітч-розряд ---------- */
  function tsGlitch(c, W, H, T, A, post) {
    var L = tsLayout(T, post, H);
    c.fillStyle = SS.INK; c.fillRect(0, 0, W, H);
    c.fillStyle = 'rgba(255,255,255,0.025)'; for (var y = 0; y < H; y += 6) c.fillRect(0, y, W, 2);
    ssHead(c, A, T, W / 2, L.logoY, L.logoW);
    // заголовок зі зсувом кольорів
    var hd = (T.en ? I18N.tr(T.head) : T.head).toUpperCase();   // спершу переклад, потім великі літери (інакше — трансліт) c.textAlign = 'center';
    var hs = ssFit(c, hd, 700, L.headS, 900);
    c.fillStyle = '#ff3df2'; c.fillText(hd, W / 2 - 5, L.headY); c.fillStyle = SS.M; c.fillText(hd, W / 2 + 5, L.headY);
    c.fillStyle = '#ffffff'; c.fillText(hd, W / 2, L.headY);
    // подіум: фото в пунктирних колах, над ними «розрізані» цифри місць
    if (T.podOk) {
      var cols = [W / 2 - 330, W / 2, W / 2 + 330];
      T.pod.forEach(function (r, i) {
        var first = r.place === 1, R = (post ? 62 : 80) * (first ? 1.2 : 1), cx = cols[i];
        var cy = L.podY + (post ? (first ? 112 : 126) : (first ? 170 : 190)) + R;
        var fs = first ? (post ? 100 : 190) : (post ? 76 : 140);
        c.textAlign = 'center'; ssFont(c, 900, fs);
        var by = cy - R - 14;
        c.fillStyle = '#ff3df2'; c.fillText(String(r.place), cx - 8, by); c.fillStyle = SS.M; c.fillText(String(r.place), cx + 8, by);
        c.save(); c.shadowColor = SS.A; c.shadowBlur = 40; c.fillStyle = '#ffffff'; c.fillText(String(r.place), cx, by); c.restore();
        c.fillStyle = SS.A; c.fillRect(cx - fs * 0.45, by - fs * 0.42, fs * 0.9, 8);
        c.beginPath(); c.arc(cx, cy, R + 6, 0, Math.PI * 2); c.setLineDash([14, 9]); c.lineWidth = 5; c.strokeStyle = tsMine(T, r) ? '#ffffff' : SS.A; c.stroke(); c.setLineDash([]);
        ssFace(c, A.pod[i], initials(r.name), cx - R + 6, cy - R + 6, R * 2 - 12, R * 2 - 12, 'circle');
        var nm = tsName(T, r), ny = cy + R + (post ? 44 : 54);
        c.save(); c.translate(cx, ny); c.transform(1, 0, -0.14, 1, 0, 0);
        c.textAlign = 'center'; c.fillStyle = '#ffffff'; ssFit(c, nm[0].toUpperCase(), 290, post ? 30 : 36, 900); c.fillText(nm[0].toUpperCase(), 0, 0);
        if (nm[1]) { c.fillStyle = '#c9ced8'; ssFit(c, nm[1].toUpperCase(), 290, post ? 22 : 26, 800); c.fillText(nm[1].toUpperCase(), 0, post ? 30 : 36); }
        c.restore();
        c.textAlign = 'center'; c.fillStyle = SS.A; ssTrack(c, 2); ssFont(c, 900, post ? 24 : 28);
        c.fillText(tsPts(T, r) + ssT(T, ' БАЛІВ', ' PTS') + (r.fish != null ? ' · ' + r.fish + ssT(T, ' РИБ', ' FISH') : ''), cx, ny + (post ? 66 : 80)); ssTrack(c, 0);
      });
    }
    // рядки: місце, ім'я і «розряд» — неонова смужка балів (довжина — від лідера)
    var x0 = 70, x1 = W - 70;
    c.textAlign = 'right'; ssTrack(c, 3); ssFont(c, 800, post ? 18 : 20); c.fillStyle = '#9aa3b2';
    c.fillText(ssT(T, 'БАЛИ', 'PTS'), x1 - 90, L.listY - 14); c.fillText(ssT(T, 'РИБИ', 'FISH'), x1, L.listY - 14); ssTrack(c, 0);
    tsRows(T, L, function (r, y, i, sep) {
      var h = L.rowH - 10, mine = tsMine(T, r), cy = y + h / 2;
      if (sep) { c.textAlign = 'center'; c.fillStyle = '#5b6474'; ssFont(c, 900, 34); c.fillText('···', W / 2, y - L.gapY / 2 + 2); }
      if (mine) { c.strokeStyle = SS.A; c.lineWidth = 2; c.setLineDash([10, 8]); c.strokeRect(x0 - 12, y - 4, x1 - x0 + 24, h + 8); c.setLineDash([]); }
      c.textAlign = 'left'; ssFont(c, 900, post ? 40 : 48);
      c.fillStyle = '#ff3df2'; c.fillText(String(r.place), x0 - 3, cy + 15); c.fillStyle = SS.M; c.fillText(String(r.place), x0 + 3, cy + 15);
      c.fillStyle = '#ffffff'; c.fillText(String(r.place), x0, cy + 15);
      var nx = x0 + 90, nm = (T.en ? I18N.translit(r.name) : r.name).toUpperCase();
      c.save(); c.translate(nx, cy - 6); c.transform(1, 0, -0.14, 1, 0, 0);
      c.fillStyle = mine ? SS.A : '#ffffff'; ssFit(c, nm, x1 - nx - 220, post ? 26 : 30, 900); c.fillText(nm, 0, 0); c.restore();
      var bx = nx, bwMax = x1 - nx - 220, bw = Math.max(8, bwMax * (+r.pts || 0) / T.maxPts), byy = cy + 12;
      c.fillStyle = 'rgba(255,255,255,0.06)'; c.fillRect(bx, byy, bwMax, 10);
      c.save(); c.shadowColor = SS.A; c.shadowBlur = 14; c.fillStyle = ssLin(c, bx, 0, bx + bw, 0, [[0, SS.M], [1, SS.A]]); c.fillRect(bx, byy, bw, 10); c.restore();
      c.textAlign = 'right'; c.fillStyle = '#ffffff'; ssFont(c, 900, post ? 38 : 44); c.fillText(tsPts(T, r), x1 - 90, cy + 15);
      c.fillStyle = '#9aa3b2'; ssFont(c, 700, post ? 22 : 26); c.fillText(r.fish != null ? String(r.fish) : '', x1, cy + 11);
    });
    ssFmf(c, A.fmf, W - 90, L.headY - (post ? 14 : 20), post ? 100 : 130, 8);
    ssFoot(c, W, H, post, '#ffffff', '#9aa3b2');
  }

  var TS_DRAW = { 1: tsPunk, 2: tsGlitch };
  // Таблиця в стилі 1…2; fmt: 'story' | 'post'
  function tableStyled(me, fmt, style) {
    var st = Math.max(1, Math.min(TS_N, style | 0)) || 1;
    var post = fmt === 'post', T = tsData(me);
    return Promise.all([
      loadImg('assets/logo-chrome.svg?v=1').then(function (im) { return im || loadImg('assets/logo-chrome.png?v=1'); }),
      loadImg('assets/partners/fishmefish.svg?v=1'),
      Promise.all((T.podOk ? T.pod : []).map(function (r) { return photoFor(r.name, true); })),
      Promise.all(T.list.concat(T.extra ? [T.extra] : []).map(function (r) { return photoFor(r.name, false); })),
      document.fonts && document.fonts.load ? Promise.all([document.fonts.load('900 80px Fixel'), document.fonts.load('700 30px Fixel')]).catch(function () {}) : null
    ]).then(function (res) {
      var W = 1080, H = post ? 1350 : 1920, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
      var c = cv.getContext('2d');
      if (I18N.en) {
        var _ft = c.fillText.bind(c), _mt = c.measureText.bind(c);
        c.fillText = function (s, x, y, w) { return w == null ? _ft(I18N.tr(String(s)), x, y) : _ft(I18N.tr(String(s)), x, y, w); };
        c.measureText = function (s) { return _mt(I18N.tr(String(s))); };
      }
      c.textBaseline = 'alphabetic';
      TS_DRAW[st](c, W, H, T, { logo: res[0], fmf: res[1], pod: res[2], rows: res[3] }, post);
      return cv;
    });
  }
