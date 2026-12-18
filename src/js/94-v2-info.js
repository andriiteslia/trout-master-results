  // ===== src/js/94-v2-info.js — «Як доїхати» і «Положення»: плитки під KPI (Telegram; у режимі результатів — лише «Положення», телефон) =====
  // Локація для «Як доїхати» — лише з «Пульта» раунду (payload.venue); не заповнено — плашки «Як доїхати» немає
  function venueCur() {
    var v = (state.payload && state.payload.venue) || null;
    return v && (v.google || (v.lat != null && v.lng != null)) ? v : null;
  }
  var I_PIN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-7-6.1-7-11.5a7 7 0 0 1 14 0C19 14.9 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg>';
  var I_DOC = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3h7l5 5v12a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z"/><path d="M14 3v5h5M9 13h6M9 17h6"/></svg>';
  var I_GO = '<svg class="hlink__go" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>';

  function rulesData() {
    var r = state.payload && state.payload.rules;
    return Array.isArray(r) && r.length ? r : null;
  }
  function renderInfoLinks() {
    var box = document.getElementById('heroLinks');
    if (!box) return;
    var rules = rulesData(), list = isListMode();
    // У режимі результатів (телефон у Telegram) лишається тільки «Положення»
    // Положення показується, якщо його не приховали на «Пульті» (B14) — тоді payload.rules порожнє
    var on = IN_TG && !!state.payload && (list ? (!!venueCur() || !!rules) : !!rules);
    box.hidden = !on;
    box.classList.toggle('m-only', on && !list);
    if (!on) { box.innerHTML = ''; return; }
    var h = '';
    if (!list) {
      h = '<button type="button" class="kpi hlink" data-info="rules">' + I_DOC +
        '<span class="hlink__txt"><b>Положення</b><small>Прочитати</small></span>' + I_GO + '</button>';
      if (box.innerHTML !== h) box.innerHTML = h;
      box.classList.add('hlinks--1');
      return;
    }
    // Широке вікно Telegram: перша плитка — «Оплатити участь» (на телефоні замість неї біла кнопка під плитками)
    if (canPay()) h += '<button type="button" class="kpi hlink hlink--pay d-only" data-info="pay"><img src="assets/icons/paid.webp?v=2" alt="" aria-hidden="true">' +
      '<span class="hlink__txt"><b>Оплатити участь</b><small>' + esc(feeText() ? 'Вартість: ' + feeText() : 'Monobank') + '</small></span>' + I_GO + '</button>';
    if (venueCur()) h += '<button type="button" class="kpi hlink" data-info="map">' + I_PIN +
      '<span class="hlink__txt"><b>Як доїхати</b><small>Навігатор</small></span>' + I_GO + '</button>';
    if (rules) h += '<button type="button" class="kpi hlink" data-info="rules">' + I_DOC +
      '<span class="hlink__txt"><b>Положення</b><small>Прочитати</small></span>' + I_GO + '</button>';
    if (box.innerHTML !== h) box.innerHTML = h;
    box.classList.toggle('hlinks--1', !(venueCur() && rules));
  }

  // ---------- Вибір навігатора ----------
  var mapSheet = document.getElementById('mapSheet');
  function openLinkOut(url) {
    var tg = IN_TG ? tgApp() : null;
    if (tg && typeof tg.openLink === 'function') { tg.openLink(url); return true; }
    return false;
  }
  // Розклад: рядки «8:00 — Реєстрація» → таблиця час / подія
  function schedHtml(items) {
    return '<ol class="rules__sched" translate="no">' + items.map(function (it) {
      var p = schedLine(it);
      if (!p) return '<li class="rules__note">' + esc(it) + '</li>';
      var gap = /хв|год|min|hour|\bh\b/i.test(p[0]);
      return '<li' + (gap ? ' class="is-gap"' : '') + '><span class="rules__time">' + esc(p[0]) + '</span><span>' + esc(p[1]) + '</span></li>';
    }).join('') + '</ol>';
  }
  function isSchedSec(sec) {
    var src = (sec && sec.items) || [];
    return /розклад|програма|регламент дня/i.test((sec && sec.t) || '') ||
      (src.length > 2 && src.filter(schedLine).length >= src.length * 0.6);
  }
  // Розділ «Розклад турніру» з положення (у ENG — перекладений, якщо є): { t, items } або null
  function schedSection() {
    var rules = rulesData();
    if (!rules) return null;
    for (var i = 0; i < rules.length; i++) {
      if (!isSchedSec(rules[i]) || !(rules[i].items || []).length) continue;
      var rEn = state.payload.rulesEn, e = I18N.en && Array.isArray(rEn) && rEn.length === rules.length && rEn[i];
      return e && e.items && e.items.length === rules[i].items.length ? { t: e.t || rules[i].t, items: e.items } : rules[i];
    }
    return null;
  }
  var schedSheet = document.getElementById('schedSheet');
  function openSchedSheet() {
    var s = schedSection();
    if (!s || !schedSheet) return;
    var ev = (state.payload && state.payload.event) || {};
    document.getElementById('schedSub').textContent = String(ev.subtitle || '').split(/\s*[•·|]\s*/).filter(Boolean).slice(0, 2).join(' · ');
    var body = document.getElementById('schedBody');
    body.innerHTML = schedHtml(s.items);
    body.scrollTop = 0;
    document.documentElement.classList.add('sheet-lock');   // сторінка під шторкою не гортається
    schedSheet.hidden = false;
    requestAnimationFrame(function () { schedSheet.classList.add('is-on'); });
    try { var tg = tgApp(); tg && tg.HapticFeedback && tg.HapticFeedback.impactOccurred('light'); } catch (e) { /* */ }
  }
  function closeSchedSheet() {
    if (!schedSheet || schedSheet.hidden) return;
    schedSheet.classList.remove('is-on');
    document.documentElement.classList.remove('sheet-lock');
    setTimeout(function () { schedSheet.hidden = true; }, REDUCED ? 0 : 280);
  }
  // Закривається кнопкою «Закрити» або свайпом униз (тап по тлу не закриває).
  if (schedSheet) {
    schedSheet.addEventListener('click', function (e) { if (e.target.closest('[data-sched="close"]')) closeSchedSheet(); });
    // Свайп униз закриває шторку: вона їде за пальцем; відпустили нижче 90 px (або різкий змах) — закрилась,
    // інакше повертається на місце. Сторінка під шторкою не рухається. Довгий список спершу гортається сам.
    var box = schedSheet.querySelector('.mapsheet__box'), drag = null;
    document.addEventListener('touchstart', function (e) {
      if (schedSheet.hidden) return;
      var b = document.getElementById('schedBody');
      drag = { y0: e.touches[0].clientY, t0: Date.now(), dy: 0, inList: b.contains(e.target) && b.scrollHeight > b.clientHeight + 1, top: b.scrollTop };
    }, { passive: true, capture: true });
    document.addEventListener('touchmove', function (e) {
      if (schedSheet.hidden || !drag) return;
      var b = document.getElementById('schedBody'), dy = e.touches[0].clientY - drag.y0;
      // довгий список, гортаємо всередині — не заважаємо, поки він не дійде до верху
      if (drag.inList && !drag.moving && (dy < 0 || b.scrollTop > 0)) {
        if (dy < 0 && b.scrollTop + b.clientHeight >= b.scrollHeight - 1 && e.cancelable) e.preventDefault();
        return;
      }
      if (e.cancelable) e.preventDefault();
      drag.moving = true; drag.dy = Math.max(0, dy);
      box.style.transition = 'none';
      box.style.transform = 'translateY(' + drag.dy + 'px)';
    }, { passive: false, capture: true });
    document.addEventListener('touchend', function () {
      if (schedSheet.hidden || !drag) return;
      var d = drag; drag = null;
      if (!d.moving) return;
      box.style.transition = ''; box.style.transform = '';
      var fast = d.dy > 40 && d.dy / Math.max(1, Date.now() - d.t0) > 0.6;
      if (d.dy > 90 || fast) closeSchedSheet();
    }, { capture: true });
  }
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeSchedSheet(); });
  var schedBtn = document.getElementById('schedOpen');
  if (schedBtn) schedBtn.addEventListener('click', openSchedSheet);

  function openMapSheet() {
    var V = venueCur();
    if (!V || !mapSheet) return;
    var hasLL = V.lat != null && V.lng != null, ll = hasLL ? V.lat + ',' + V.lng : '', name = V.name || '';
    var urls = {
      google: V.google || 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(ll || name),
      waze: hasLL ? 'https://waze.com/ul?ll=' + ll + '&navigate=yes' : 'https://waze.com/ul?q=' + encodeURIComponent(name) + '&navigate=yes'
    };
    [].forEach.call(mapSheet.querySelectorAll('a[data-map]'), function (a) { a.href = urls[a.getAttribute('data-map')]; });
    document.getElementById('mapName').textContent = name;
    mapSheet.hidden = false;
    requestAnimationFrame(function () { mapSheet.classList.add('is-on'); });
  }
  function closeMapSheet() {
    if (!mapSheet || mapSheet.hidden) return;
    mapSheet.classList.remove('is-on');
    setTimeout(function () { mapSheet.hidden = true; }, REDUCED ? 0 : 280);
  }
  if (mapSheet) mapSheet.addEventListener('click', function (e) {
    var t = e.target.closest('[data-map]');
    if (!t) return;
    var k = t.getAttribute('data-map');
    if (k === 'close') { closeMapSheet(); return; }
    if (openLinkOut(t.href)) e.preventDefault();
    closeMapSheet();
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeMapSheet(); });

  document.getElementById('heroLinks').addEventListener('click', function (e) {
    var b = e.target.closest('[data-info]');
    if (!b) return;
    var k = b.getAttribute('data-info');
    if (k === 'map') openMapSheet();
    else if (k === 'pay') startPay();
    else goRules();
  });

  // ---------- Екран «Положення» (у контейнері статистики) ----------
  function goRules() {
    if (!rulesData()) return;
    state.rulesOpen = true;
    if (state.view === 'stats') { renderStats(); window.scrollTo(0, 0); return; }
    state.regPushed = true;
    try { history.pushState({ tmView: 'stats' }, '', IN_TG ? location.href : viewHash('rules')); } catch (e) { state.regPushed = false; }
    setView('stats');
  }
  // «07:00 — Збір» / «40 хв - Зважування» → [час, подія]; інакше null
  function schedLine(s) {
    var m = String(s).match(/^(\d{1,2}[:.]\d{2}(?:\s*[-–—]\s*\d{1,2}[:.]\d{2})?|\d+\s*(?:хв|год|min(?:utes?)?|h(?:ours?)?)\.?)\s*[-–—:]\s*(.+)$/i);
    return m ? [m[1].replace('.', ':'), m[2]] : null;
  }
  // Посилання в тексті положення робимо клікабельними (текст уже екранований)
  function linkify(h) {
    return h.replace(/https?:\/\/[^\s<]+[^\s<.,;:)!?]/g, function (u) {
      return '<a href="' + u + '" target="_blank" rel="noopener">' + u.replace(/^https?:\/\//, '') + '</a>';
    });
  }
  function renderRules() {
    var rules = rulesData(), ev = (state.payload && state.payload.event) || {};
    document.title = 'Положення | Trout Master';
    if (!rules) { ts.body.innerHTML = emptyState('Положення поки немає', 'Організатор ще не додав його.'); return; }
    var I_BACK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>';
    var h = '<header class="pc-hero ts-hero"><div class="pc-hero__bar">' +
      '<button type="button" class="hero-back pc-back" data-act="back">' + I_BACK + '<span>' + (isListMode() ? 'Учасники' : 'Результати') + '</span></button></div>' +
      '<div class="ts-hero__main"><div class="pc-head__txt"><h1 class="title" id="tsTitle" tabindex="-1">Положення</h1>' +
      '<p class="pc-sub">' + esc([ev.title, ev.subtitle].filter(Boolean).join(' · ')) + '</p></div></div></header>' +
      '<div class="pc-sheet rules">';
    // ENG: положення перекладене в скрипті таблиці (payload.rulesEn); немає перекладу — українською з приміткою.
    // Текст із таблиці не віддаємо словниковому перекладачу сторінки (translate="no") — він дає мішанину з транслітом.
    var rEn = state.payload && state.payload.rulesEn, en = I18N.en && Array.isArray(rEn) && rEn.length === rules.length;
    if (I18N.en && !en) h += '<p class="rules__lang">The rules are available in Ukrainian only.</p>';
    var n = 0;
    rules.forEach(function (sec0, si) {
      var sec = en ? { t: rEn[si].t || sec0.t, items: rEn[si].items && rEn[si].items.length === (sec0.items || []).length ? rEn[si].items : sec0.items } : sec0;
      var items = sec.items || [], src = sec0.items || [];
      var sched = isSchedSec(sec0);
      h += '<section class="card pc-block rules__sec">';
      if (sec.t) h += '<h2 class="pc-h2" translate="no">' + (sched ? '' : '<span class="rules__n">' + (++n) + '</span>') + esc(sec.t) + '</h2>';
      if (sched) {
        h += schedHtml(items);
      } else if (items.length) {
        h += '<ul class="rules__list" translate="no">' + items.map(function (it) { return '<li>' + linkify(esc(it)) + '</li>'; }).join('') + '</ul>';
      }
      h += '</section>';
    });
    if (venueCur()) h += '<button type="button" class="rules__map" data-info="map">' + I_PIN + '<span>Як доїхати · ' + esc(venueCur().name || '') + '</span>' + I_GO + '</button>';
    ts.body.innerHTML = h + '</div>';
  }
  ts.body.addEventListener('click', function (e) {
    if (e.target.closest('[data-info="map"]')) { openMapSheet(); return; }
    var a = e.target.closest('.rules a[href]');
    if (a && openLinkOut(a.href)) e.preventDefault();   // у Telegram — через openLink
  });

  // ---------- Оплата участі: попап з реквізитами (C14) і Monobank ----------
  var paySheet = document.getElementById('paySheet');
  function cardDigits(s) { var m = String(s || '').replace(/[\s-]/g, '').match(/\d{16}/); return m ? m[0] : ''; }
  function openPaySheet() {
    var pl = state.payload || {}, card = String(pl.payCard || ''), num = cardDigits(card);
    var rest = num ? card.replace(/[\d\s-]{16,23}/, '').replace(/^[\s·,—-]+|[\s·,—-]+$/g, '') : card;
    document.getElementById('payCard').innerHTML = num
      ? '<b>' + num.slice(0, 4) + ' **** **** ' + num.slice(-4) + '</b>' + (rest ? '<small>' + esc(rest) + '</small>' : '')   // повністю не показуємо — лише копіюємо
      : '<b class="paycard__txt">' + esc(card) + '</b>';
    var fee = feeText();
    document.getElementById('payFeeS').textContent = fee ? 'Вартість: ' + fee : '';
    document.getElementById('payFeeS').hidden = !fee;
    document.getElementById('payCopyTxt').textContent = 'Скопіювати реквізити';
    paySheet.querySelector('[data-pay="copy"]').classList.remove('is-done');
    paySheet.querySelector('[data-pay="mono"]').href = payUrl();
    paySheet.querySelector('[data-pay="mono"]').hidden = !payUrl();
    paySheet.hidden = false;
    requestAnimationFrame(function () { paySheet.classList.add('is-on'); });
  }
  function closePaySheet() {
    if (!paySheet || paySheet.hidden) return;
    paySheet.classList.remove('is-on');
    setTimeout(function () { paySheet.hidden = true; }, REDUCED ? 0 : 280);
  }
  function copyText(t) {
    if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(t);
    return new Promise(function (res, rej) {
      var ta = document.createElement('textarea'); ta.value = t; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy') ? res() : rej(); } catch (e) { rej(e); }
      ta.remove();
    });
  }
  if (paySheet) paySheet.addEventListener('click', function (e) {
    var t = e.target.closest('[data-pay]');
    if (!t) return;
    var k = t.getAttribute('data-pay');
    if (k === 'close') { closePaySheet(); return; }
    if (k === 'copy') {
      var card = String((state.payload && state.payload.payCard) || ''), num = cardDigits(card) || card;
      copyText(num).then(function () {
        document.getElementById('payCopyTxt').textContent = '✓ Скопійовано';
        t.classList.add('is-done');
        toast(cardDigits(card) ? '✓ Номер картки скопійовано' : '✓ Реквізити скопійовано');
        try { var h = IN_TG && tgApp() && tgApp().HapticFeedback; if (h) h.notificationOccurred('success'); } catch (er) { /* */ }
      }, function () { toast('Не вдалося скопіювати'); });
      return;
    }
    if (k === 'mono') { if (openLinkOut(t.href)) e.preventDefault(); closePaySheet(); }
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closePaySheet(); });

  // ----- Аркуші знизу (.mapsheet): потягнути вниз — закрити (телефон, Telegram) -----
  (function sheetSwipe() {
    var box = null, sy = 0, dy = 0, t0 = 0, on = false, decided = false;
    function closeOf(sheet) { return sheet.querySelector('[data-lg-close], [data-pay="close"], [data-map="close"]'); }
    document.addEventListener('touchstart', function (e) {
      var b = e.target.closest && e.target.closest('.mapsheet:not([hidden]) .mapsheet__box');
      if (!b || e.touches.length !== 1 || window.innerWidth >= 980) return;
      if (b.scrollTop > 0 && !e.target.closest('.lbsheet__grip')) return;   // аркуш прокручено — спершу гортаємо його
      box = b; on = true; decided = false; sy = e.touches[0].clientY; dy = 0; t0 = Date.now();
    }, { passive: true });
    document.addEventListener('touchmove', function (e) {
      if (!on) return;
      var my = e.touches[0].clientY - sy;
      if (!decided) {
        if (Math.abs(my) < 6) return;
        decided = true;
        if (my < 0) { on = false; return; }   // вгору — звичайна прокрутка аркуша
        box.style.transition = 'none';
      }
      dy = Math.max(0, my);
      if (e.cancelable) e.preventDefault();
      box.style.transform = 'translateY(' + dy + 'px)';
    }, { passive: false });
    function end() {
      if (!on) return;
      on = false;
      if (!decided) return;
      var b = box, fast = dy > 40 && dy / Math.max(1, Date.now() - t0) > 0.6;
      b.style.transition = '';
      b.style.transform = '';
      if (dy > Math.min(140, b.offsetHeight * 0.25) || fast) {
        var x = closeOf(b.closest('.mapsheet'));
        if (x) x.click();
      }
    }
    document.addEventListener('touchend', end);
    document.addEventListener('touchcancel', end);
    // Тло під аркушем не прокручується й не тягне сторінку
    document.addEventListener('touchmove', function (e) {
      if (e.target.closest && e.target.closest('.mapsheet:not([hidden]) .mapsheet__bg') && e.cancelable) e.preventDefault();
    }, { passive: false });
  })();
