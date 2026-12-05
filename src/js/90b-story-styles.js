  /* ===== src/js/90b-story-styles.js — картинка «Поділитися»: 5 стилів картки учасника (перемикач 1→5 на екрані «Поділитися») =====
     1 «Панк-блискавка» · 2 «Панк-постер» · 3 «Глітч-розряд» · 4 «Голо-призма» · 5 «Голо full-art».
     Формати: 'story' — 1080×1920, 'wide' — 1440×1080 (допис 4:3). Макети — полотно Claude Design «картка результатів учасника».
     Зелений — з логотипа: м'ятний #40ECB4 → зелений #3CE870. Логотип — assets/logo-chrome.webp (без рядка «ROUND …»). */
  var SS = { A: '#3ce870', M: '#40ecb4', INK: '#0a0a0a', N: 5 };
  var SS_F = 'Fixel, system-ui, sans-serif';

  // Дані для картинки з playerStats(): ім'я двома рядками (прізвище / ім'я), місце з закінченням, бали, риба, тури
  function ssData(st) {
    var ev = (state.payload && state.payload.event) || {};
    var en = I18N.en;
    var name = en ? I18N.translit(st.name) : st.name;
    var parts = String(name || '').trim().split(/\s+/);
    var place = st.played > 0 && st.place ? +st.place : null;
    var total = cardPlayersCount() || null;
    var t = place % 100, dd = place % 10;
    var suf = en ? (place ? I18N.ord(place).replace(/^\d+/, '') : '')
      : (t >= 11 && t <= 19 ? 'те' : ({ 1: 'ше', 2: 'ге', 3: 'тє', 7: 'ме', 8: 'ме' }[dd] || 'те'));
    var rm = /round\s*(\d+)/i.exec(ev.title || '') || /раунд\s*(\d+)/i.exec(ev.title || '');
    var codes = { w: 'В', d: 'РН', z: 'БН', l: 'П' }, codesEn = { w: 'W', d: 'FD', z: 'ND', l: 'L' };
    return {
      en: en,
      sur: parts[0] || '', first: parts.slice(1).join(' '),
      ini: initials(st.name), num: st.num,
      place: place, suf: suf, placeTxt: place ? place + (en ? suf : '-' + suf) : '—', total: total,
      pts: st.points != null ? String(st.points) : '—',
      fish: String(st.fish || 0),
      pct: st.winRate != null ? Math.round(st.winRate * 100) + '%' : '—',
      best: st.best ? String(st.best.fish) : '—',
      played: st.played, toursN: st.tours.length,
      tours: st.tours.map(function (x) { return { code: x.code, fish: x.fish, lbl: x.code ? (en ? codesEn : codes)[x.code] : '·' }; }),
      round: rm ? 'R' + rm[1] : '',
      title: String(ev.title || 'TROUT MASTER'), sub: String(ev.subtitle || '')
    };
  }
  // Підписи українською / англійською (fillText і так перекладає, але тут фрази з числами)
  function ssT(d, ua, en) { return d.en ? en : ua; }
  function ssFont(c, w, size) { c.font = w + ' ' + size + 'px ' + SS_F; }
  function ssFit(c, text, maxW, size, w) { var s = size; ssFont(c, w, s); while (s > 10 && c.measureText(text).width > maxW) { s -= 2; ssFont(c, w, s); } return s; }
  function ssFitLines(c, lines, maxW, size, w) { var s = size; lines.forEach(function (l) { if (l) s = Math.min(s, ssFit(c, l, maxW, size, w)); }); ssFont(c, w, s); return s; }
  function ssTrack(c, px) { try { c.letterSpacing = px + 'px'; } catch (e) { /* */ } }
  function ssRot(c, cx, cy, deg, fn) { c.save(); c.translate(cx, cy); c.rotate(deg * Math.PI / 180); fn(); c.restore(); }
  function ssLin(c, x0, y0, x1, y1, stops) { var g = c.createLinearGradient(x0, y0, x1, y1); stops.forEach(function (s) { g.addColorStop(s[0], s[1]); }); return g; }
  function ssRR(c, x, y, w, h, r) { c.beginPath(); rrect(c, x, y, w, h, r); }
  // Блискавка (макет: viewBox 62×90)
  function ssBolt(c, x, y, w, h) {
    var P = [[38, 0], [6, 50], [26, 50], [14, 90], [58, 32], [36, 32], [50, 0]];
    c.beginPath(); P.forEach(function (p, i) { var px = x + p[0] / 62 * w, py = y + p[1] / 90 * h; i ? c.lineTo(px, py) : c.moveTo(px, py); }); c.closePath();
  }
  // Фото або ініціали; shape: 'circle' | 'rect'
  function ssFace(c, face, ini, x, y, w, h, shape, iniSize) {
    c.save(); c.beginPath();
    if (shape === 'circle') c.arc(x + w / 2, y + h / 2, w / 2, 0, Math.PI * 2); else c.rect(x, y, w, h);
    c.clip();
    if (face) {
      var k = Math.max(w / face.width, h / face.height), fw = face.width * k, fh = face.height * k;
      c.drawImage(face, x + (w - fw) / 2, y + (h - fh) / 2, fw, fh);
    } else {
      c.fillStyle = '#1b1d21'; c.fillRect(x, y, w, h);
      ssFont(c, 800, iniSize || Math.round(w * 0.38)); c.fillStyle = '#ffffff'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText(ini, x + w / 2, y + h / 2 + 2); c.textBaseline = 'alphabetic';
    }
    c.restore();
  }
  // Лого + «назва раунду · дата» під ним
  function ssHead(c, A, d, cx, y, w, color) {
    var h = 0;
    if (A.logo) { h = w * A.logo.height / A.logo.width; c.drawImage(A.logo, cx - w / 2, y, w, h); }
    var line = d.sub ? d.title + ' · ' + d.sub : d.title;
    c.textAlign = 'center'; c.fillStyle = color || '#9aa3b2';
    ssFit(c, line, Math.min(900, w * 2), 26, 600); c.fillText(line, cx, y + h + 44);
  }
  function ssFoot(c, W, H, wide, ink, sub) {
    c.textAlign = 'center';
    if (wide) {
      ssTrack(c, 3); ssFont(c, 800, 22); c.fillStyle = ink;
      c.fillText('РЕЗУЛЬТАТИ Й СТАТИСТИКА · troutmaster.app', W / 2, H - 40); ssTrack(c, 0);
      return;
    }
    ssTrack(c, 4); ssFont(c, 800, 30); c.fillStyle = ink; c.fillText('РЕЗУЛЬТАТИ Й СТАТИСТИКА', W / 2, 1676); ssTrack(c, 0);
    ssFont(c, 500, 30); c.fillStyle = sub; c.fillText('troutmaster.app', W / 2, 1724);
  }
  // Ряд квадратиків турів (В/РН/БН/П); col(t) → [тло, текст, рамка]
  function ssTourChips(c, d, x, y, w, size, gap, col, rots, perRow) {
    var n = d.tours.length, pr = perRow || n, rowsN = Math.ceil(n / pr);
    var g = pr > 1 ? Math.min(gap, (w - pr * size) / (pr - 1)) : 0;
    d.tours.forEach(function (t, i) {
      var r = Math.floor(i / pr), k = i % pr;
      var cx = x + k * (size + g) + size / 2, cy = y + r * (size + 14) + size / 2, cl = col(t);
      ssRot(c, cx, cy, rots ? rots[i % rots.length] : 0, function () {
        c.beginPath(); rrect(c, -size / 2, -size / 2, size, size, size * 0.15);
        c.fillStyle = cl[0]; c.fill(); if (cl[2]) { c.lineWidth = 3; c.strokeStyle = cl[2]; c.stroke(); }
        c.fillStyle = cl[1]; c.textAlign = 'center'; c.textBaseline = 'middle'; ssFont(c, 900, Math.round(size * (t.lbl.length > 1 ? 0.3 : 0.36)));
        c.fillText(t.lbl, 0, 2); c.textBaseline = 'alphabetic';
      });
    });
    return rowsN * size + (rowsN - 1) * 14;
  }

  // Партнер FISH.ME.FISH — «наліпка» з легкою тінню; size — ширина, deg — нахил
  function ssFmf(c, img, cx, cy, size, deg) {
    if (!img) return;
    ssRot(c, cx, cy, deg || 0, function () {
      c.save(); c.shadowColor = 'rgba(0,0,0,0.45)'; c.shadowBlur = size * 0.12; c.shadowOffsetY = size * 0.04;
      c.drawImage(img, -size / 2, -size / 2, size, size); c.restore();
    });
  }

  /* ---------- 1. Панк-блискавка ---------- */
  function ssPunk(c, W, H, d, A, wide) {
    c.fillStyle = SS.INK; c.fillRect(0, 0, W, H);
    // крапки «комікс» по діагоналі
    var L = Math.hypot(W, H);
    for (var y = 0; y < H; y += 22) for (var x = 0; x < W; x += 22) {
      var p = (x * 0.34 + y * 0.94) / L, a = Math.max(0, Math.min(1, (p - 0.3) / 0.45)) * 0.26;
      if (a < 0.01) continue;
      c.beginPath(); c.arc(x, y, 3, 0, Math.PI * 2); c.fillStyle = 'rgba(60,232,112,' + a.toFixed(3) + ')'; c.fill();
    }
    var bx = wide ? 860 : 470, by = wide ? 170 : 370, bw = wide ? 520 : 620, bh = wide ? 760 : 900;
    ssBolt(c, bx, by, bw, bh); c.fillStyle = ssLin(c, bx, by, bx + bw, by + bh, [[0, SS.M], [1, SS.A]]); c.fill();
    ssHead(c, A, d, W / 2, wide ? 46 : 150, wide ? 340 : 470);

    var L1 = wide ? { ax: 80, ay: 250, ar: 190, nx: 300, nmax: 400, py: 690, pmax: 640, sy: 300, sx: 790, sw: 570, ty: 560 }
      : { ax: 80, ay: 460, ar: 210, nx: 320, nmax: 620, py: 950, pmax: 900, sy: 1140, sx: 80, sw: 920, ty: 1430 };
    // аватар + номер
    var ar = L1.ar;
    c.beginPath(); c.arc(L1.ax + ar / 2, L1.ay + ar / 2, ar / 2, 0, Math.PI * 2); c.fillStyle = '#ffffff'; c.fill();
    ssFace(c, A.face, d.ini, L1.ax + 8, L1.ay + 8, ar - 16, ar - 16, 'circle');
    if (d.num) ssRot(c, L1.ax + ar - 10, L1.ay + ar - 22, 8, function () {
      ssFont(c, 900, 28); var tw = c.measureText('№' + d.num).width + 28;
      ssRR(c, -tw / 2, -24, tw, 48, 10); c.fillStyle = SS.A; c.fill();
      c.fillStyle = SS.INK; c.textAlign = 'center'; c.fillText('№' + d.num, 0, 10);
    });
    // ім'я на білій наліпці зі скотчем
    var lines = [d.sur.toUpperCase(), d.first.toUpperCase()].filter(Boolean);
    var fs = ssFitLines(c, lines, L1.nmax, wide ? 50 : 60, 900);
    var lw = Math.max.apply(null, lines.map(function (l) { return c.measureText(l).width; }));
    var sw = lw + 56, sh = lines.length * fs * 1.06 + 36;
    ssRot(c, L1.nx + sw / 2, L1.ay + ar / 2, -3, function () {
      ssRR(c, -sw / 2, -sh / 2, sw, sh, 6); c.fillStyle = '#ffffff'; c.fill();
      ssRot(c, -sw / 2 + 30, -sh / 2 + 2, -24, function () { c.fillStyle = 'rgba(230,236,220,0.6)'; c.fillRect(-48, -17, 96, 34); });
      c.fillStyle = SS.INK; c.textAlign = 'left'; ssFont(c, 900, fs);
      lines.forEach(function (l, i) { c.fillText(l, -sw / 2 + 28, -sh / 2 + 18 + fs * 0.86 + i * fs * 1.06); });
    });
    // «5-ТЕ» з подвійною тінню + смуга «МІСЦЕ З 28»
    var pt = d.placeTxt.toUpperCase();
    var pfs = ssFit(c, pt, L1.pmax - 40, wide ? 220 : 260, 900);
    ssRot(c, L1.ax, L1.py, -4, function () {
      c.textAlign = 'left'; ssTrack(c, -pfs * 0.04); ssFont(c, 900, pfs);
      c.fillStyle = SS.A; c.fillText(pt, 16, 16); c.fillStyle = SS.INK; c.fillText(pt, 12, 12); c.fillStyle = '#ffffff'; c.fillText(pt, 0, 0);
      ssTrack(c, 0);
    });
    var strip = (ssT(d, 'МІСЦЕ', 'PLACE') + (d.total ? ssT(d, ' З ', ' OF ') + d.total : '')).toUpperCase();
    ssFont(c, 900, wide ? 38 : 44); var stw = c.measureText(strip).width + 110, sth = wide ? 72 : 80;
    ssRot(c, L1.ax + 40 + stw / 2, L1.py + 26 + sth / 2 + 10, 2, function () {
      c.fillStyle = ssLin(c, -stw / 2, 0, stw / 2, 0, [[0, SS.M], [1, SS.A]]); c.fillRect(-stw / 2, -sth / 2, stw, sth);
      c.fillStyle = SS.INK; c.textAlign = 'left'; ssFont(c, 900, wide ? 38 : 44); c.fillText(strip, -stw / 2 + 30, sth * 0.18);
      ssBolt(c, stw / 2 - 66, -sth / 2 + 16, 30, sth - 32); c.fill();
    });
    ssFmf(c, A.fmf, wide ? 640 : 880, wide ? L1.py + 30 : L1.py + 40, wide ? 150 : 190, 10);
    // три наліпки
    var stats = [[d.pts, ssT(d, 'БАЛИ', 'POINTS'), '#ffffff', SS.INK, null, -2], [d.fish, ssT(d, 'РИБ', 'FISH'), SS.A, SS.INK, SS.INK, 1.5], [d.pct, ssT(d, 'ПЕРЕМОГ', 'WINS'), SS.INK, '#ffffff', '#ffffff', -1]];
    var cw = (L1.sw - 40) / 3, chh = wide ? 150 : 170;
    stats.forEach(function (s, i) {
      ssRot(c, L1.sx + i * (cw + 20) + cw / 2, L1.sy + chh / 2, s[5], function () {
        ssRR(c, -cw / 2, -chh / 2, cw, chh, 18); c.fillStyle = s[2]; c.fill();
        if (s[4]) { c.lineWidth = s[4] === SS.INK ? 3 : 4; c.strokeStyle = s[4]; c.stroke(); }
        c.fillStyle = s[3]; c.textAlign = 'left';
        ssFit(c, s[0], cw - 52, wide ? 62 : 70, 900); c.fillText(s[0], -cw / 2 + 26, -chh / 2 + (wide ? 82 : 94));
        ssFont(c, 800, wide ? 22 : 26); c.fillText(s[1], -cw / 2 + 26, -chh / 2 + (wide ? 124 : 140));
      });
    });
    ssTourChips(c, d, L1.sx, L1.ty, L1.sw, wide ? Math.min(70, (L1.sw - (Math.ceil(d.tours.length / 2) - 1) * 12) / Math.ceil(d.tours.length / 2)) : Math.min(66, (L1.sw - (d.tours.length - 1) * 8) / d.tours.length), 12, function (t) {
      return t.code === 'w' ? [SS.A, SS.INK, SS.INK] : t.code === 'l' ? [SS.INK, '#7f8794', '#3a3e46'] : t.code ? ['#ffffff', SS.INK, '#ffffff'] : ['#16181c', '#5b6474', '#2a2d33'];
    }, [-4, 3, -2, 5, -3, 2, -5, 4, -1, 3, -4, 2], wide ? Math.ceil(d.tours.length / 2) : 0);
    ssFoot(c, W, H, wide, '#ffffff', '#9aa3b2');
  }

  /* ---------- 2. Панк-постер ---------- */
  function ssPoster(c, W, H, d, A, wide) {
    c.fillStyle = ssLin(c, 0, 0, W * 0.6, H, [[0, SS.M], [0.55, SS.A], [1, SS.A]]); c.fillRect(0, 0, W, H);
    for (var y = 0; y < H * 0.5; y += 20) for (var x = 0; x < W; x += 20) {
      var a = Math.max(0, 1 - (y / (H * 0.5)) - (1 - x / W) * 0.6) * 0.22;
      if (a < 0.01) continue;
      c.beginPath(); c.arc(x, y, 3, 0, Math.PI * 2); c.fillStyle = 'rgba(10,10,10,' + a.toFixed(3) + ')'; c.fill();
    }
    // чорна рвана смуга з логотипом
    var bandH = wide ? 250 : 430;
    ssRot(c, W / 2, bandH / 2 - 40, -3, function () {
      c.beginPath(); c.moveTo(-W / 2 - 80, -bandH); c.lineTo(W / 2 + 80, -bandH); c.lineTo(W / 2 + 80, bandH / 2 + 20);
      for (var k = 0; k <= 16; k++) { var xx = W / 2 + 80 - k * (W + 160) / 16; c.lineTo(xx, bandH / 2 + (k % 2 ? 44 : 16)); }
      c.closePath(); c.fillStyle = SS.INK; c.fill();
    });
    ssHead(c, A, d, W / 2, wide ? 46 : 150, wide ? 340 : 470, '#c9ced8');

    var P = wide ? { fx: 80, fy: 300, fs: 300, rx: 420, ry: 610, rmax: 330, ny: 720, nmax: 640, nfs: 92, sx: 780, sy: 320, sw: 580, ty: 520 }
      : { fx: 80, fy: 520, fs: 380, rx: 490, ry: 930, rmax: 510, ny: 1040, nmax: 920, nfs: 108, sx: 80, sy: 1310, sw: 920, ty: 1500 };
    // фото в чорній рамці з підписом
    ssRot(c, P.fx + P.fs / 2, P.fy + (P.fs + 60) / 2, -2, function () {
      var w = P.fs, h = P.fs + 60;
      c.fillStyle = SS.INK; c.fillRect(-w / 2, -h / 2, w, h);
      ssFace(c, A.face, d.ini, -w / 2 + 12, -h / 2 + 12, w - 24, w - 24, 'rect');
      c.fillStyle = '#ffffff'; c.textAlign = 'center'; ssTrack(c, 4); ssFont(c, 900, 24);
      c.fillText((d.num ? '№ ' + d.num : '') + (d.round ? (d.num ? ' · ' : '') + d.round : ''), 0, h / 2 - 20); ssTrack(c, 0);
    });
    ssFmf(c, A.fmf, P.fx + P.fs - 6, P.fy + 4, wide ? 130 : 170, 12);
    // «5-ТЕ» з вирізаних літер
    var big = d.place ? String(d.place) : '—', isTwo = big.length > 1;
    var x = P.rx, base = P.ry;
    function cut(txt, fs, bg, fg, line, fam, deg, padX) {
      c.font = '900 ' + fs + 'px ' + fam; var tw = c.measureText(txt).width + padX * 2, th = fs * 1.02;
      ssRot(c, x + tw / 2, base - th / 2, deg, function () {
        c.fillStyle = bg; c.fillRect(-tw / 2, -th / 2, tw, th);
        if (line) { c.lineWidth = 6; c.strokeStyle = line; c.strokeRect(-tw / 2 + 3, -th / 2 + 3, tw - 6, th - 6); }
        c.fillStyle = fg; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '900 ' + fs + 'px ' + fam; c.fillText(txt, 0, fs * 0.06); c.textBaseline = 'alphabetic';
      });
      x += tw + 10;
    }
    var bigFs = wide ? (isTwo ? 110 : 140) : (isTwo ? 140 : 200), cutFs = wide ? (isTwo ? 62 : 76) : (isTwo ? 84 : 110);
    cut(big, bigFs, '#ffffff', SS.INK, null, SS_F, -6, 20);
    if (d.place) String(d.suf).toUpperCase().split('').forEach(function (ch, i) {
      cut(ch, cutFs, i % 2 ? '#ffffff' : SS.INK, i % 2 ? SS.INK : '#ffffff', i % 2 ? SS.INK : null, i % 2 ? 'Georgia, serif' : SS_F, i % 2 ? -3 : 5, 14);
    });
    var lbl = (ssT(d, 'місце', 'place') + (d.total ? ssT(d, ' з ', ' of ') + d.total : '')).toUpperCase();
    ssFont(c, 900, 34); var lw = c.measureText(lbl).width + 36;
    var lx = P.rx, ly = base + 30;
    ssRot(c, lx + lw / 2, ly + 28, 2, function () { c.fillStyle = SS.INK; c.fillRect(-lw / 2, -28, lw, 56); c.fillStyle = SS.A; c.textAlign = 'center'; ssFont(c, 900, 34); c.fillText(lbl, 0, 12); });
    // ім'я великими
    var lines = [d.sur.toUpperCase(), d.first.toUpperCase()].filter(Boolean);
    var fs = ssFitLines(c, lines, P.nmax, P.nfs, 900);
    c.fillStyle = SS.INK; c.textAlign = 'left'; ssTrack(c, -fs * 0.03);
    lines.forEach(function (l, i) { c.fillText(l, P.fx, P.ny + fs * 0.8 + i * fs * 0.95 + (wide ? 0 : 30)); });
    ssTrack(c, 0);
    // показники
    var stats = [[d.pts, ssT(d, 'БАЛИ', 'POINTS'), SS.INK, '#ffffff', SS.A, 1.5], [d.fish, ssT(d, 'РИБ', 'FISH'), '#ffffff', SS.INK, SS.INK, -2], [d.pct, ssT(d, 'ПЕРЕМОГ', 'WINS'), SS.INK, '#ffffff', SS.A, 1]];
    var cw = (P.sw - 32) / 3, chh = wide ? 140 : 150;
    stats.forEach(function (s, i) {
      ssRot(c, P.sx + i * (cw + 16) + cw / 2, P.sy + chh / 2, s[5], function () {
        c.fillStyle = s[2]; c.fillRect(-cw / 2, -chh / 2, cw, chh);
        c.textAlign = 'left'; c.fillStyle = s[3]; ssFit(c, s[0], cw - 48, wide ? 60 : 68, 900); c.fillText(s[0], -cw / 2 + 24, -chh / 2 + (wide ? 76 : 84));
        ssTrack(c, 3); ssFont(c, 800, 24); c.fillStyle = s[4]; c.fillText(s[1], -cw / 2 + 24, -chh / 2 + (wide ? 116 : 124)); ssTrack(c, 0);
      });
    });
    // тури на чорній смузі
    var pr = wide ? Math.ceil(d.tours.length / 2) : d.tours.length, size = Math.min(wide ? 76 : 60, (P.sw - 36 - (pr - 1) * 8) / pr);
    var rowsN = Math.ceil(d.tours.length / pr), sh = rowsN * size + (rowsN - 1) * 14 + 32;
    ssRot(c, P.sx + P.sw / 2, P.ty + sh / 2, -1.5, function () { c.fillStyle = SS.INK; c.fillRect(-P.sw / 2, -sh / 2, P.sw, sh); });
    ssTourChips(c, d, P.sx + 18, P.ty + 16, P.sw - 36, size, 8, function (t) {
      return t.code === 'w' ? [SS.A, SS.INK] : t.code === 'l' ? [SS.INK, '#7f8794', '#2a2d33'] : t.code ? ['#ffffff', SS.INK] : ['#1b1d21', '#5b6474'];
    }, null, pr);
    ssFoot(c, W, H, wide, SS.INK, SS.INK);
  }

  /* ---------- 3. Глітч-розряд ---------- */
  function ssGlitch(c, W, H, d, A, wide) {
    if (!wide) return ssGlitchStory(c, W, H, d, A);
    c.fillStyle = SS.INK; c.fillRect(0, 0, W, H);
    c.fillStyle = 'rgba(255,255,255,0.025)'; for (var y = 0; y < H; y += 6) c.fillRect(0, y, W, 2);
    ssHead(c, A, d, W / 2, wide ? 46 : 150, wide ? 340 : 470);
    var G = wide ? { ax: 80, ay: 240, ar: 130, nmax: 520, nfs: 60, nx: 80, ny: 470, sx: 790, sy: 300, sw: 570, ch: 400 }
      : { ax: 80, ay: 420, ar: 150, nmax: 744, nfs: 76, nx: 80, ny: 650, sx: 80, sy: 1150, sw: 920, ch: 260 };
    // аватар у пунктирному колі + ім'я з нахилом
    var cx = G.ax + G.ar / 2, cy = G.ay + G.ar / 2;
    c.beginPath(); c.arc(cx, cy, G.ar / 2 - 3, 0, Math.PI * 2); c.setLineDash([16, 10]); c.lineWidth = 6; c.strokeStyle = SS.A; c.stroke(); c.setLineDash([]);
    ssFace(c, A.face, d.ini, G.ax + 14, G.ay + 14, G.ar - 28, G.ar - 28, 'circle');
    var lines = [d.sur.toUpperCase(), d.first.toUpperCase()].filter(Boolean);
    var fs = ssFitLines(c, lines, G.nmax, G.nfs, 900);
    c.save(); c.translate(G.ax + G.ar + 26, cy); c.transform(1, 0, -0.14, 1, 0, 0);
    c.fillStyle = '#ffffff'; c.textAlign = 'left';
    var top = -(lines.length * fs * 0.98) / 2;
    lines.forEach(function (l, i) { c.fillText(l, 0, top + fs * 0.82 + i * fs * 0.98); });
    c.restore();
    // велика цифра з розщепленням кольорів і глітч-смугами
    var num = d.place ? String(d.place) : '—', nfs = wide ? (num.length > 1 ? 250 : 320) : (num.length > 1 ? 300 : 400);
    ssFont(c, 900, nfs); ssTrack(c, -nfs * 0.05);
    var nw = c.measureText(num).width, base = G.ny + nfs * 0.78;
    c.textAlign = 'left';
    c.fillStyle = '#ff3df2'; c.fillText(num, G.nx - 12, base);
    c.fillStyle = SS.M; c.fillText(num, G.nx + 12, base);
    c.save(); c.shadowColor = SS.A; c.shadowBlur = 60; c.fillStyle = '#ffffff'; c.fillText(num, G.nx, base); c.restore();
    ssTrack(c, 0);
    c.fillStyle = SS.A; c.fillRect(G.nx + 10, G.ny + nfs * 0.3, Math.min(nw + 40, 420), 16);
    c.fillStyle = '#ffffff'; c.fillRect(G.nx + 60, G.ny + nfs * 0.52, Math.min(nw * 0.7, 280), 8);
    // праворуч від цифри: «-ТЕ», «МІСЦЕ», «серед 28 учасників», бали й номер
    var rx = G.nx + nw + 60, ry = G.ny + nfs * 0.12;
    c.fillStyle = SS.A; ssFont(c, 900, wide ? 80 : 96); c.fillText(d.place ? (d.en ? d.suf : '-' + d.suf).toUpperCase() : '', rx, ry + (wide ? 70 : 84));
    c.fillStyle = '#ffffff'; ssFont(c, 900, wide ? 52 : 62); c.fillText(ssT(d, 'МІСЦЕ', 'PLACE'), rx, ry + (wide ? 140 : 166));
    if (d.total) { c.fillStyle = '#9aa3b2'; ssFont(c, 700, wide ? 26 : 32); c.fillText(ssT(d, 'серед ' + d.total + ' учасників', 'of ' + d.total + ' anglers'), rx, ry + (wide ? 186 : 220)); }
    var chipY = ry + (wide ? 214 : 252), pl = (d.pts + ssT(d, ' БАЛИ', ' PTS'));
    ssFont(c, 900, 26); var pw2 = c.measureText(pl).width + 32;
    ssRot(c, rx + pw2 / 2, chipY + 24, -3, function () { c.fillStyle = SS.A; c.fillRect(-pw2 / 2, -24, pw2, 48); c.fillStyle = SS.INK; c.textAlign = 'center'; ssFont(c, 900, 26); c.fillText(pl, 0, 9); });
    if (d.num) {
      var nt = '№' + d.num; ssFont(c, 900, 26); var nw2 = c.measureText(nt).width + 28;
      ssRot(c, rx + pw2 + 12 + nw2 / 2, chipY + 24, 2, function () { c.lineWidth = 3; c.strokeStyle = '#ffffff'; c.strokeRect(-nw2 / 2, -22, nw2, 44); c.fillStyle = '#ffffff'; c.textAlign = 'center'; ssFont(c, 900, 26); c.fillText(nt, 0, 9); });
    }
    ssFmf(c, A.fmf, 560, 880, 140, 8);
    // «Розряд улову»: улов по турах зламаною лінією, що світиться
    c.textAlign = 'left'; c.fillStyle = '#ffffff'; ssFont(c, 900, 30); c.fillText(ssT(d, 'РОЗРЯД УЛОВУ', 'CATCH SURGE'), G.sx, G.sy);
    c.textAlign = 'right'; c.fillStyle = '#9aa3b2'; ssFont(c, 700, 26);
    c.fillText(d.fish + ssT(d, ' риб · ', ' fish · ') + d.pct + ssT(d, ' перемог', ' wins'), G.sx + G.sw, G.sy);
    var n = d.tours.length, cy0 = G.sy + 30, chH = G.ch, mx = Math.max(1, Math.max.apply(null, d.tours.map(function (t) { return t.fish || 0; })));
    var step = n > 1 ? (G.sw - 62) / (n - 1) : 0;
    var pts = d.tours.map(function (t, i) { return [G.sx + 31 + i * step, cy0 + chH - 20 - ((t.fish || 0) / mx) * (chH - 40)]; });
    var played = pts.filter(function (p, i) { return d.tours[i].code; });
    if (played.length > 1) {
      c.save(); c.shadowColor = SS.A; c.shadowBlur = 18; c.lineJoin = 'miter'; c.lineCap = 'square';
      c.beginPath(); played.forEach(function (p, i) { i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); });
      c.strokeStyle = ssLin(c, G.sx, 0, G.sx + G.sw, 0, [[0, SS.M], [1, SS.A]]); c.lineWidth = 9; c.stroke(); c.restore();
      c.beginPath(); played.forEach(function (p, i) { i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); });
      c.strokeStyle = '#ffffff'; c.lineWidth = 2; c.stroke();
    }
    var ly = cy0 + chH + 30;
    d.tours.forEach(function (t, i) {
      var x = pts[i][0];
      c.textAlign = 'center'; c.fillStyle = '#ffffff'; ssFont(c, 900, wide ? 22 : 26); c.fillText(t.code ? String(t.fish) : '·', x, ly);
      var bw = Math.min(54, step - 8), bg = t.code === 'w' ? SS.A : t.code === 'l' ? '#23262b' : t.code ? '#ffffff' : '#16181c';
      c.fillStyle = bg; c.fillRect(x - bw / 2, ly + 12, bw, 34);
      c.fillStyle = t.code === 'l' || !t.code ? '#9aa3b2' : SS.INK; ssFont(c, 900, t.lbl.length > 1 ? 16 : 18); c.fillText(t.lbl, x, ly + 36);
    });
    ssFoot(c, W, H, wide, '#ffffff', '#9aa3b2');
  }

  // Сторіс «Глітч-розряд»: цифра місця на всю ширину з «розрізаними» смугами, рядок показників, розряд улову
  function ssGlitchStory(c, W, H, d, A) {
    c.fillStyle = SS.INK; c.fillRect(0, 0, W, H);
    c.fillStyle = 'rgba(255,255,255,0.025)'; for (var y = 0; y < H; y += 6) c.fillRect(0, y, W, 2);
    ssHead(c, A, d, W / 2, 150, 470);
    // аватар + ім'я + №
    var ax = 80, ay = 390, ar = 150, cy = ay + ar / 2;
    c.beginPath(); c.arc(ax + ar / 2, cy, ar / 2 - 3, 0, Math.PI * 2); c.setLineDash([16, 10]); c.lineWidth = 6; c.strokeStyle = SS.A; c.stroke(); c.setLineDash([]);
    ssFace(c, A.face, d.ini, ax + 14, ay + 14, ar - 28, ar - 28, 'circle');
    var lines = [d.sur.toUpperCase(), d.first.toUpperCase()].filter(Boolean);
    var fs = ssFitLines(c, lines, 720, 70, 900), meta = (d.num ? '№' + d.num : '') + (d.round ? (d.num ? ' · ' : '') + d.round : '');
    var blockH = lines.length * fs * 0.98 + (meta ? 40 : 0);
    c.save(); c.translate(ax + ar + 28, cy - blockH / 2); c.transform(1, 0, -0.14, 1, 0, 0);
    c.fillStyle = '#ffffff'; c.textAlign = 'left';
    lines.forEach(function (l, i) { c.fillText(l, 0, fs * 0.82 + i * fs * 0.98); });
    c.restore();
    if (meta) { c.textAlign = 'left'; c.fillStyle = SS.A; ssTrack(c, 4); ssFont(c, 800, 24); c.fillText(meta, ax + ar + 28, cy + blockH / 2 - 4); ssTrack(c, 0); }
    // цифра на всю ширину: малюємо в окреме полотно, потім «ріжемо» на смуги й зсуваємо
    var num = d.place ? String(d.place) : '—', nfs = 470;   // однакова висота для 1 і 12
    var gw = W, gh = Math.round(nfs * 0.92), g = document.createElement('canvas'); g.width = gw; g.height = gh;
    var gc = g.getContext('2d'); gc.textAlign = 'center'; gc.font = '900 ' + nfs + 'px ' + SS_F; try { gc.letterSpacing = (-nfs * 0.05) + 'px'; } catch (e) { /* */ }
    var gb = Math.round(nfs * 0.8);
    gc.fillStyle = '#ff3df2'; gc.fillText(num, gw / 2 - 14, gb);
    gc.fillStyle = SS.M; gc.fillText(num, gw / 2 + 14, gb);
    gc.save(); gc.shadowColor = SS.A; gc.shadowBlur = 70; gc.fillStyle = '#ffffff'; gc.fillText(num, gw / 2, gb); gc.restore();
    var ny = 580, cuts = [[0, 0.22, 0], [0.22, 0.31, 34], [0.31, 0.52, 0], [0.52, 0.57, -46], [0.57, 0.74, 0], [0.74, 0.8, 24], [0.8, 1, 0]];
    cuts.forEach(function (k) { var sy = Math.round(k[0] * gh), sh = Math.max(1, Math.round((k[1] - k[0]) * gh)); c.drawImage(g, 0, sy, gw, sh, k[2], ny + sy, gw, sh); });
    c.fillStyle = SS.A; c.fillRect(120, ny + gh * 0.31, W - 380, 12);
    c.fillStyle = '#ffffff'; c.fillRect(300, ny + gh * 0.57, W - 520, 6);
    ssFmf(c, A.fmf, W - 150, ny + gh - 120, 170, -8);
    // «-ТЕ МІСЦЕ · серед 28»
    var py = ny + gh + 40, suf = d.place ? (d.en ? d.suf : '-' + d.suf).toUpperCase() + ' ' : '';
    var w1 = (ssFont(c, 900, 84), c.measureText(suf).width), w2 = (ssFont(c, 900, 84), c.measureText(ssT(d, 'МІСЦЕ', 'PLACE')).width);
    var px = (W - w1 - w2) / 2; c.textAlign = 'left';
    c.fillStyle = SS.A; c.fillText(suf, px, py); c.fillStyle = '#ffffff'; c.fillText(ssT(d, 'МІСЦЕ', 'PLACE'), px + w1, py);
    if (d.total) { c.textAlign = 'center'; c.fillStyle = '#9aa3b2'; ssFont(c, 700, 32); c.fillText(ssT(d, 'серед ' + d.total + ' учасників', 'of ' + d.total + ' anglers'), W / 2, py + 52); }
    // показники рядком
    var sy0 = py + 100, sw = (W - 160) / 3;
    c.fillStyle = 'rgba(255,255,255,0.14)'; c.fillRect(80, sy0, W - 160, 2); c.fillRect(80, sy0 + 150, W - 160, 2);
    [[d.pts, ssT(d, 'БАЛИ', 'POINTS')], [d.fish, ssT(d, 'РИБ', 'FISH')], [d.pct, ssT(d, 'ПЕРЕМОГ', 'WINS')]].forEach(function (st2, i) {
      var x = 80 + i * sw + sw / 2;
      if (i) { c.fillStyle = 'rgba(255,255,255,0.14)'; c.fillRect(80 + i * sw, sy0 + 30, 2, 90); }
      c.textAlign = 'center'; c.fillStyle = '#ffffff'; ssFit(c, st2[0], sw - 40, 76, 900); c.fillText(st2[0], x, sy0 + 92);
      c.fillStyle = SS.A; ssTrack(c, 4); ssFont(c, 800, 22); c.fillText(st2[1], x, sy0 + 128); ssTrack(c, 0);
    });
    // розряд улову
    var gy = sy0 + 200, gH = 130, n = d.tours.length, mx = Math.max(1, Math.max.apply(null, d.tours.map(function (t) { return t.fish || 0; })));
    var step = n > 1 ? (W - 160 - 40) / (n - 1) : 0;
    var pts = d.tours.map(function (t, i) { return [100 + i * step, gy + gH - 10 - ((t.fish || 0) / mx) * (gH - 20)]; });
    var played = pts.filter(function (p, i) { return d.tours[i].code; });
    c.textAlign = 'left'; c.fillStyle = '#9aa3b2'; ssTrack(c, 4); ssFont(c, 800, 20); c.fillText(ssT(d, 'РОЗРЯД УЛОВУ', 'CATCH SURGE'), 80, gy - 14); ssTrack(c, 0);
    if (played.length > 1) {
      c.save(); c.shadowColor = SS.A; c.shadowBlur = 18; c.lineJoin = 'miter';
      c.beginPath(); played.forEach(function (p, i) { i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); });
      c.strokeStyle = ssLin(c, 80, 0, W - 80, 0, [[0, SS.M], [1, SS.A]]); c.lineWidth = 8; c.stroke(); c.restore();
      c.beginPath(); played.forEach(function (p, i) { i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); });
      c.strokeStyle = '#ffffff'; c.lineWidth = 2; c.stroke();
    }
    var bw = Math.min(54, step - 8), ly = gy + gH + 14;
    d.tours.forEach(function (t, i) {
      var x = pts[i][0];
      c.fillStyle = t.code === 'w' ? SS.A : t.code === 'l' ? '#23262b' : t.code ? '#ffffff' : '#16181c'; c.fillRect(x - bw / 2, ly, bw, 34);
      c.textAlign = 'center'; c.fillStyle = t.code === 'l' || !t.code ? '#9aa3b2' : SS.INK; ssFont(c, 900, t.lbl.length > 1 ? 15 : 18); c.fillText(t.lbl, x, ly + 24);
    });
    ssFoot(c, W, H, false, '#ffffff', '#9aa3b2');
  }

  /* ---------- спільне для голо-карток ---------- */
  // Розмите сяйво: малюємо на крихітному полотні й розтягуємо (працює й у Safari, де немає ctx.filter)
  function ssAurora(c, W, H, cx, cy, colors, alpha) {
    var s = document.createElement('canvas'), k = 16; s.width = Math.ceil(W / k); s.height = Math.ceil(H / k);
    var g = s.getContext('2d'), x = cx / k, y = cy / k, R = Math.max(s.width, s.height);
    colors.forEach(function (col, i) {
      var ang = i / colors.length * Math.PI * 2, px = x + Math.cos(ang) * R * 0.35, py = y + Math.sin(ang) * R * 0.3;
      var rg = g.createRadialGradient(px, py, 0, px, py, R * 0.55); rg.addColorStop(0, col); rg.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = rg; g.fillRect(0, 0, s.width, s.height);
    });
    c.save(); c.globalAlpha = alpha; c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high'; c.drawImage(s, 0, 0, W, H); c.restore();
  }
  function ssStreaks(c, x, y, w, h, deg, alpha, gap) {
    c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip();
    c.translate(x + w / 2, y + h / 2); c.rotate(deg * Math.PI / 180);
    var D = Math.hypot(w, h);
    for (var k = -D; k < D; k += gap) { c.fillStyle = 'rgba(255,255,255,' + alpha + ')'; c.fillRect(k, -D, gap * 0.15, D * 2); }
    c.restore();
  }
  function ssSparkles(c, pts) { pts.forEach(function (p) { c.beginPath(); c.arc(p[0], p[1], p[2], 0, Math.PI * 2); c.fillStyle = 'rgba(255,255,255,' + (p[3] || 1) + ')'; c.fill(); }); }

  /* ---------- 4. Голо-призма ---------- */
  function ssPrism(c, W, H, d, A, wide) {
    c.fillStyle = '#050605'; c.fillRect(0, 0, W, H);
    ssAurora(c, W, H, W * 0.6, H * 0.45, ['rgba(60,232,112,0.9)', 'rgba(64,236,180,0.8)', 'rgba(124,170,255,0.75)', 'rgba(214,120,255,0.7)', 'rgba(255,140,200,0.6)', 'rgba(240,255,160,0.7)'], 0.5);
    ssStreaks(c, 0, 0, W, H, 35, 0.06, 80);
    ssSparkles(c, [[W * 0.12, H * 0.3, 3], [W * 0.88, H * 0.22, 4], [W * 0.8, H * 0.7, 3], [W * 0.15, H * 0.78, 4], [W * 0.5, H * 0.12, 2, 0.8]]);
    var vg = c.createRadialGradient(W / 2, H * 0.52, Math.min(W, H) * 0.3, W / 2, H * 0.52, Math.max(W, H) * 0.7);
    vg.addColorStop(0, 'rgba(5,6,5,0)'); vg.addColorStop(1, 'rgba(5,6,5,0.85)'); c.fillStyle = vg; c.fillRect(0, 0, W, H);
    ssHead(c, A, d, W / 2, wide ? 46 : 150, wide ? 340 : 470, '#c9ced8');

    var K = wide ? { x: 90, y: 230, w: 1260, h: 720 } : { x: 110, y: 520, w: 860, h: 940 };
    // фольгована рамка
    c.save(); c.shadowColor = 'rgba(0,0,0,0.6)'; c.shadowBlur = 90; c.shadowOffsetY = 30;
    ssRR(c, K.x, K.y, K.w, K.h, 50);
    c.fillStyle = ssLin(c, K.x, K.y, K.x + K.w, K.y + K.h, [[0, '#f4ffe8'], [0.18, SS.A], [0.34, SS.M], [0.5, '#9ab8ff'], [0.64, '#e3a6ff'], [0.8, '#fff3a8'], [1, SS.A]]);
    c.fill(); c.restore();
    var ix = K.x + 12, iy = K.y + 12, iw = K.w - 24, ih = K.h - 24;
    ssRR(c, ix, iy, iw, ih, 40); c.fillStyle = ssLin(c, ix, iy, ix + iw * 0.4, iy + ih, [[0, '#121612'], [1, '#080a08']]); c.fill();
    var pad = 34;
    // вікно з фото
    var win = wide ? { x: ix + pad, y: iy + pad, w: 560, h: ih - pad * 2 } : { x: ix + pad, y: iy + 170, w: iw - pad * 2, h: 470 };
    c.save(); ssRR(c, win.x, win.y, win.w, win.h, 24); c.clip();
    c.fillStyle = ssLin(c, win.x, win.y, win.x + win.w, win.y + win.h, [[0, '#1d3a12'], [0.45, '#0d1a0b'], [1, '#1a1630']]); c.fillRect(win.x, win.y, win.w, win.h);
    c.fillStyle = ssLin(c, win.x, win.y, win.x + win.w, win.y + win.h, [[0.25, 'rgba(255,255,255,0)'], [0.38, 'rgba(180,255,120,0.35)'], [0.46, 'rgba(140,220,255,0.35)'], [0.54, 'rgba(230,160,255,0.30)'], [0.66, 'rgba(255,255,255,0)']]);
    c.fillRect(win.x, win.y, win.w, win.h);
    for (var r = 20; r < win.w * 1.2; r += 18) { c.beginPath(); c.arc(win.x + win.w / 2, win.y + win.h * 1.2, r, 0, Math.PI * 2); c.lineWidth = 2; c.strokeStyle = 'rgba(255,255,255,0.05)'; c.stroke(); }
    var ar = Math.min(300, win.h - 120), ax = win.x + win.w / 2 - ar / 2, ay = win.y + (win.h - ar) / 2;
    c.beginPath(); c.arc(ax + ar / 2, ay + ar / 2, ar / 2, 0, Math.PI * 2); c.fillStyle = '#ffffff'; c.fill();
    ssFace(c, A.face, d.ini, ax + 6, ay + 6, ar - 12, ar - 12, 'circle');
    c.save(); c.shadowColor = 'rgba(60,232,112,0.85)'; c.shadowBlur = 30; c.fillStyle = '#ffffff'; c.textAlign = 'right';
    ssTrack(c, -6); ssFont(c, 900, 150); c.fillText(d.place ? String(d.place) : '', win.x + win.w - 24, win.y + win.h - 22); ssTrack(c, 0); c.restore();
    ssFmf(c, A.fmf, win.x + 90, win.y + win.h - 86, 140, -10);
    var pill = (d.place ? d.placeTxt + ssT(d, ' МІСЦЕ', ' PLACE') : '') + (d.total ? ssT(d, ' · З ', ' · OF ') + d.total : '');
    ssTrack(c, 2); ssFont(c, 800, 22); var plw = c.measureText(pill.toUpperCase()).width + 32;
    ssRR(c, win.x + 22, win.y + 20, plw, 44, 22); c.fillStyle = 'rgba(0,0,0,0.5)'; c.fill();
    c.fillStyle = '#ffffff'; c.textAlign = 'left'; c.fillText(pill.toUpperCase(), win.x + 38, win.y + 50); ssTrack(c, 0);
    c.restore();
    // шапка: ім'я та бали
    var hx = wide ? win.x + win.w + 40 : ix + pad, hw = wide ? ix + iw - pad - hx : iw - pad * 2, hy = iy + pad;
    var lines = [d.sur.toUpperCase(), d.first.toUpperCase()].filter(Boolean);
    var fs = ssFitLines(c, lines, hw - 190, 50, 900);
    c.fillStyle = '#ffffff'; c.textAlign = 'left';
    lines.forEach(function (l, i) { c.fillText(l, hx, hy + fs * 0.86 + i * fs * 1.05); });
    c.textAlign = 'right'; c.fillStyle = SS.A; ssFont(c, 900, 58); c.fillText(d.pts, hx + hw, hy + 56);
    c.fillStyle = '#9aa3b2'; ssFont(c, 800, 20); c.fillText(ssT(d, 'БАЛИ', 'POINTS'), hx + hw, hy + 86);
    // три плитки
    var tilesY = wide ? hy + 190 : win.y + win.h + 24, tw = (hw - 24) / 3, th = 132;
    [[ssT(d, 'Улов', 'Catch'), d.fish], [ssT(d, 'Перемоги', 'Wins'), d.pct], [ssT(d, 'Рекорд', 'Best'), d.best]].forEach(function (s, i) {
      var x = hx + i * (tw + 12);
      ssRR(c, x, tilesY, tw, th, 22); c.fillStyle = 'rgba(255,255,255,0.05)'; c.fill(); c.lineWidth = 2; c.strokeStyle = 'rgba(255,255,255,0.10)'; c.stroke();
      c.fillStyle = SS.A; ssBolt(c, x + 20, tilesY + 22, 16, 22); c.fill();
      c.textAlign = 'left'; c.fillStyle = '#9aa3b2'; ssFont(c, 700, 22); c.fillText(s[0], x + 44, tilesY + 40);
      c.fillStyle = '#ffffff'; ssFit(c, s[1], tw - 40, 52, 900); c.fillText(s[1], x + 20, tilesY + 108);
    });
    // тури + номер картки
    var fy = wide ? tilesY + th + 40 : tilesY + th + 30;
    c.fillStyle = 'rgba(255,255,255,0.08)'; c.fillRect(hx, fy, hw, 2);
    var prw = wide ? Math.ceil(d.tours.length / 2) : d.tours.length, chip = wide ? Math.min(46, (hw - (prw - 1) * 7) / prw) : Math.min(34, (hw - 210 - (prw - 1) * 7) / prw);
    ssTourChips(c, d, hx, fy + 20, wide ? hw : hw - 210, chip, 7, function (t) {
      return t.code === 'w' ? [SS.A, SS.INK] : t.code === 'd' ? ['#5b9bff', SS.INK] : t.code === 'z' ? ['#c9ced8', SS.INK] : t.code ? ['#23262b', '#9aa3b2'] : ['#16181c', '#5b6474'];
    }, null, prw);
    var no = (d.round ? d.round + ' · ' : '') + (d.place ? String(d.place).padStart(3, '0') + '/' + String(d.total || 0).padStart(3, '0') : '');
    c.textAlign = 'right'; c.fillStyle = '#c9ced8'; ssTrack(c, 2); ssFont(c, 800, 22);
    c.fillText(no, hx + hw, wide ? fy + 20 + chip * 2 + 14 + 44 : fy + 20 + chip / 2 + 8); ssTrack(c, 0);
    ssFoot(c, W, H, wide, '#ffffff', '#c9ced8');
  }

  /* ---------- 5. Голо full-art ---------- */
  function ssFullArt(c, W, H, d, A, wide) {
    var bg = c.createRadialGradient(W / 2, 0, 0, W / 2, 0, wide ? 900 : 1100); bg.addColorStop(0, '#1c3a10'); bg.addColorStop(0.7, '#050605'); bg.addColorStop(1, '#050605');
    c.fillStyle = bg; c.fillRect(0, 0, W, H);
    c.save(); c.strokeStyle = 'rgba(60,232,112,0.06)'; c.lineWidth = 2;
    for (var k = -H; k < W + H; k += 46) { c.beginPath(); c.moveTo(k, 0); c.lineTo(k + H, H); c.stroke(); c.beginPath(); c.moveTo(k, 0); c.lineTo(k - H, H); c.stroke(); }
    c.restore();
    ssHead(c, A, d, W / 2, wide ? 46 : 150, wide ? 340 : 470, '#c9ced8');

    var K = wide ? { x: 100, y: 220, w: 1240, h: 740, rot: 1 } : { x: 120, y: 410, w: 840, h: 1180, rot: 2 };
    ssRot(c, K.x + K.w / 2, K.y + K.h / 2, K.rot, function () {
      var x0 = -K.w / 2, y0 = -K.h / 2;
      c.save(); c.shadowColor = 'rgba(0,0,0,0.7)'; c.shadowBlur = 100; c.shadowOffsetY = 40;
      ssRR(c, x0, y0, K.w, K.h, 46);
      c.fillStyle = ssLin(c, x0, y0, x0 + K.w, y0 + K.h, [[0, '#fff7c2'], [0.22, '#c9a640'], [0.45, SS.A], [0.6, '#f0ffd0'], [0.8, SS.M], [1, '#e8c15a']]);
      c.fill(); c.restore();
      var ix = x0 + 10, iy = y0 + 10, iw = K.w - 20, ih = K.h - 20;
      c.save(); ssRR(c, ix, iy, iw, ih, 37); c.clip();
      // фольга: радіальні «пелюстки» темно-зеленого й золота
      var fc = wide ? [ix + iw * 0.28, iy + ih * 0.45] : [ix + iw / 2, iy + ih * 0.38];
      var foil = ['#0b1a07', '#2f6a14', '#0a0f08', '#6d5a14', '#0b1a07', '#1f5a3a'];
      c.fillStyle = '#0b1a07'; c.fillRect(ix, iy, iw, ih);
      var R = Math.hypot(iw, ih);
      for (var i = 0; i < 36; i++) {
        var a0 = i / 36 * Math.PI * 2, a1 = (i + 1) / 36 * Math.PI * 2;
        c.beginPath(); c.moveTo(fc[0], fc[1]); c.arc(fc[0], fc[1], R, a0, a1 + 0.01); c.closePath();
        c.fillStyle = foil[i % foil.length]; c.globalAlpha = 0.55; c.fill();
      }
      c.globalAlpha = 1;
      ssStreaks(c, ix, iy, iw, ih, 30, 0.08, 64);
      c.fillStyle = ssLin(c, ix, iy, ix + iw, iy + ih, [[0.3, 'rgba(255,255,255,0)'], [0.42, 'rgba(200,255,140,0.28)'], [0.48, 'rgba(160,230,255,0.22)'], [0.54, 'rgba(255,230,150,0.22)'], [0.64, 'rgba(255,255,255,0)']]);
      c.fillRect(ix, iy, iw, ih);
      ssSparkles(c, [[ix + iw * 0.2, iy + ih * 0.18, 3], [ix + iw * 0.78, iy + ih * 0.3, 4], [ix + iw * 0.64, iy + ih * 0.12, 2], [ix + iw * 0.3, iy + ih * 0.52, 3]]);
      // плашки зверху
      function pill(txt, x, alignRight) {
        ssTrack(c, 2); ssFont(c, 800, 22); var w = c.measureText(txt).width + 32;
        var px = alignRight ? x - w : x;
        ssRR(c, px, iy + 22, w, 44, 22); c.fillStyle = 'rgba(0,0,0,0.45)'; c.fill();
        c.fillStyle = '#ffffff'; c.textAlign = 'left'; c.fillText(txt, px + 16, iy + 52); ssTrack(c, 0);
      }
      pill(((d.round ? d.round + ' · ' : '') + d.toursN + ssT(d, ' ТУРІВ', ' ROUNDS')).toUpperCase(), ix + 22, false);
      if (d.place) pill(String(d.place).padStart(3, '0') + '/' + String(d.total || 0).padStart(3, '0'), ix + iw - 22, true);
      // фото + медаль з місцем
      var ar = wide ? 360 : 380, ax = fc[0] - ar / 2, ay = wide ? iy + (ih - ar) / 2 : iy + 180;
      c.save(); c.shadowColor = 'rgba(60,232,112,0.45)'; c.shadowBlur = 60;
      c.beginPath(); c.arc(ax + ar / 2, ay + ar / 2, ar / 2, 0, Math.PI * 2); c.fillStyle = '#ffffff'; c.fill(); c.restore();
      ssFace(c, A.face, d.ini, ax + 8, ay + 8, ar - 16, ar - 16, 'circle');
      ssFmf(c, A.fmf, wide ? ix + 120 : ax - 40, wide ? iy + ih - 130 : ay + 40, wide ? 150 : 160, -12);
      if (d.place) {
        var mr = 95, mx = ax + ar - 40, my = ay + ar - 50;
        ssRot(c, mx, my, -8, function () {
          c.save(); c.shadowColor = 'rgba(0,0,0,0.5)'; c.shadowBlur = 30; c.shadowOffsetY = 12;
          c.beginPath(); c.arc(0, 0, mr, 0, Math.PI * 2); c.fillStyle = ssLin(c, -mr, -mr, mr, mr, [[0, '#fff7c2'], [0.45, '#e8c15a'], [1, '#a77f1e']]); c.fill(); c.restore();
          c.beginPath(); c.arc(0, 0, mr - 6, 0, Math.PI * 2); c.fillStyle = ssLin(c, -mr, -mr, mr, mr, [[0, SS.M], [1, SS.A]]); c.fill();
          c.fillStyle = SS.INK; c.textAlign = 'center'; ssTrack(c, -3); ssFont(c, 900, d.place > 9 ? 76 : 96); c.fillText(String(d.place), 0, 22); ssTrack(c, 0);
          ssTrack(c, 3); ssFont(c, 900, 20); c.fillText(ssT(d, 'МІСЦЕ', 'PLACE'), 0, 58); ssTrack(c, 0);
        });
      }
      // нижня панель
      // висота панелі — під вміст (ім'я 1–2 рядки, показники, смужка турів) з запасом знизу
      var pW = wide ? iw * 0.44 - 26 : iw - 44;
      var pLines = [d.sur.toUpperCase(), d.first.toUpperCase()].filter(Boolean);
      var pFs = ssFitLines(c, pLines, pW - 60 - 150, 54, 900);
      var pH = Math.ceil(30 + 40 + pLines.length * pFs * 1.02 + 34 + 128 + 34);
      var P = wide ? { x: ix + iw * 0.56, y: iy + Math.max(80, (ih - pH) / 2 + 24), w: pW, h: pH } : { x: ix + 22, y: iy + ih - 22 - Math.max(380, pH), w: pW, h: Math.max(380, pH) };
      ssRR(c, P.x, P.y, P.w, P.h, 28); c.fillStyle = 'rgba(5,8,5,0.78)'; c.fill(); c.lineWidth = 2; c.strokeStyle = 'rgba(232,193,90,0.35)'; c.stroke();
      var px = P.x + 30, pw = P.w - 60, py = P.y + 30;
      var cap = ((d.place ? d.placeTxt + ssT(d, ' місце', ' place') : '') + (d.total ? ssT(d, ' з ', ' of ') + d.total : '') + (d.num ? ' · №' + d.num : '')).toUpperCase();
      c.textAlign = 'left'; c.fillStyle = '#e8c15a'; ssTrack(c, 3); ssFit(c, cap, pw - 150, 22, 800); c.fillText(cap, px, py + 22); ssTrack(c, 0);
      var lines = [d.sur.toUpperCase(), d.first.toUpperCase()].filter(Boolean);
      var fs = ssFitLines(c, lines, pw - 150, 54, 900);
      c.fillStyle = '#ffffff'; lines.forEach(function (l, i) { c.fillText(l, px, py + 40 + fs * 0.86 + i * fs * 1.02); });
      c.textAlign = 'right'; c.fillStyle = SS.A; ssFont(c, 900, 64); c.fillText(d.pts, px + pw, py + 90);
      c.fillStyle = '#9aa3b2'; ssFont(c, 800, 20); c.fillText(ssT(d, 'БАЛИ', 'POINTS'), px + pw, py + 118);
      var sy = py + 40 + lines.length * fs * 1.02 + 34;
      c.fillStyle = 'rgba(255,255,255,0.1)'; c.fillRect(px, sy, pw, 2);
      [[d.fish, ssT(d, 'риб', 'fish')], [d.pct, ssT(d, 'перемог', 'wins')], [d.best, ssT(d, 'рекорд за тур', 'best round')]].forEach(function (s, i) {
        var x = px + i * pw / 3; c.textAlign = 'left';
        c.fillStyle = '#ffffff'; ssFit(c, s[0], pw / 3 - 16, 44, 900); c.fillText(s[0], x, sy + 62);
        c.fillStyle = '#9aa3b2'; ssFont(c, 700, 20); c.fillText(s[1], x, sy + 92);
      });
      var n = d.tours.length, gw = (pw - (n - 1) * 8) / n, by = sy + 116;
      d.tours.forEach(function (t, i) {
        ssRR(c, px + i * (gw + 8), by, gw, 12, 6);
        c.fillStyle = t.code === 'w' ? SS.A : t.code === 'd' ? '#5b9bff' : t.code === 'z' ? '#c9ced8' : '#2a2e34'; c.fill();
      });
      c.restore();
    });
    ssFoot(c, W, H, wide, '#ffffff', '#c9ced8');
  }

  var SS_DRAW = [ssPunk, ssPoster, ssGlitch, ssPrism, ssFullArt];
  // Картинка учасника в стилі 1…5; fmt: 'story' | 'wide'
  function styledCanvas(st, fmt, style) {
    var wide = fmt === 'wide', photo = PHOTOS[normName(st.name)];
    var draw = SS_DRAW[(Math.max(1, Math.min(SS.N, style | 0)) || 1) - 1];
    return Promise.all([
      loadImg('assets/logo-chrome.webp?v=1').then(function (im) { return im || loadImg('assets/logo-chrome.png?v=1'); }),
      loadImg(photo ? 'assets/players/lg/' + encodeURIComponent(photo) + '?v=' + PHOTO_V : null).then(function (im) { return im || loadImg(photo ? 'assets/players/' + encodeURIComponent(photo) + '?v=' + PHOTO_V : null); }),
      loadImg('assets/partners/fishmefish.svg?v=1'),
      document.fonts && document.fonts.load ? Promise.all([document.fonts.load('900 80px Fixel'), document.fonts.load('700 30px Fixel')]).catch(function () {}) : null
    ]).then(function (r) {
      var W = wide ? 1440 : 1080, H = wide ? 1080 : 1920, cv = document.createElement('canvas');
      cv.width = W; cv.height = H;
      var c = cv.getContext('2d');
      if (I18N.en) {   // англійська: решта підписів перекладається так само, як на сторінці
        var _ft = c.fillText.bind(c), _mt = c.measureText.bind(c);
        c.fillText = function (s, x, y, w) { return w == null ? _ft(I18N.tr(String(s)), x, y) : _ft(I18N.tr(String(s)), x, y, w); };
        c.measureText = function (s) { return _mt(I18N.tr(String(s))); };
      }
      c.textBaseline = 'alphabetic';
      draw(c, W, H, ssData(st), { logo: r[0], face: r[1], fmf: r[2] }, wide);
      return cv;
    });
  }
