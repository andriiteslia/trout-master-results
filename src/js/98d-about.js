  // ===== Розділ «Про лігу» (98-home.js → secHtml('about')): що таке ліга, як проходить фест, бали, лідерборд, спільнота =====
  // Тексти — тут (переклад у i18n.js). Числа беремо з даних: фести й поріг призу — payload.league, тури й сезон — payload.season.
  var AB_I_BOT = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="8" width="16" height="12" rx="3"/><path d="M12 4v4M9 13h.01M15 13h.01M9.5 16.5h5"/></svg>';
  var AB_I_IG = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.2" cy="6.8" r="1" fill="currentColor" stroke="none"/></svg>';
  var AB_TG = 'https://t.me/troutmasterua', AB_BOT = 'https://t.me/troutmasterua_bot', AB_IG = 'https://instagram.com/troutmasterua', AB_ORG = 'https://t.me/andriiteslia';
  function aboutNums() {
    var s = homeSeason(), lg = leaguePayload();
    var tours = ((s && s.rounds) || []).map(function (r) { return +r.tours || 0; }).filter(Boolean);
    var lo = tours.length ? Math.min.apply(null, tours) : 0, hi = tours.length ? Math.max.apply(null, tours) : 0;
    return {
      season: s && s.name ? s.name : '',
      fests: lg ? lg.fests.length : 4,
      min: lg ? lg.minFests : 3,
      tours: hi ? (lo === hi ? String(hi) : lo + '–' + hi) : '',
      toursN: hi
    };
  }
  function aboutHtml() {
    var n = aboutNums();
    var stat = function (big, label) { return '<div class="ab-stat"><b>' + esc(big) + '</b><span>' + esc(label) + '</span></div>'; };
    var step = function (k, t, d) { return '<li><span class="ab-step__n">' + k + '</span><div><strong>' + t + '</strong><p>' + d + '</p></div></li>'; };
    var pts = function (cls, code, label, p) { return '<li><span class="code ' + cls + '">' + code + '</span><span class="ab-pts__l">' + label + '</span><b>' + p + '</b></li>'; };
    var hero = '<section class="ab-hero ab-a-hero">' +
      (n.season ? '<small>Сезон ' + esc(n.season) + '</small>' : '') +
      '<h2>Ліга турнірів з ловлі форелі</h2>' +
      '<p>TROUT MASTER — серія фестів, де рибалки змагаються один з одним тур за туром. Результати оновлюються наживо, а бали з кожного фесту складаються в загальний лідерборд сезону.</p>' +
      '<div class="ab-stats">' +
        stat(n.fests, plural(n.fests, 'фест за сезон', 'фести за сезон', 'фестів за сезон')) +
        (n.tours ? stat(n.tours, plural(n.toursN, 'тур у фесті', 'тури у фесті', 'турів у фесті')) : '') +
        stat(n.min + ' з ' + n.fests, 'фестів для призу') +
      '</div></section>';
    var steps = '<section class="ab-card ab-a-steps"><h3>Як проходить фест</h3><ol class="ab-steps">' +
      step(1, 'Реєстрація', 'На сайті або в Telegram-боті, поки є вільні місця. Вартість участі й реквізити — на сторінці фесту.') +
      step(2, 'Жеребкування', 'Визначає, з ким і в якому секторі ви ловите в кожному турі. Сектори розташовані на обох берегах водойми.') +
      step(3, 'Тури', 'У кожному турі ви ловите проти одного суперника. Більше риби — перемога, порівну — нічия.') +
      step(4, 'Результати наживо', 'Таблиця, картка учасника й статистика оновлюються після кожного туру — тут і в Telegram-боті.') +
      '</ol></section>';
    var score = '<section class="ab-card"><h3>Бали за тур</h3><ul class="ab-pts">' +
      pts('code-w', 'В', 'Перемога', '3') + pts('code-d', 'РН', 'Рибна нічия', '2') + pts('code-z', 'БН', 'Безрибна нічия', '1') + pts('code-l', 'П', 'Поразка', '0') +
      '</ul><p class="ab-note">Місце у фесті: бали → перемоги → риба.</p></section>';
    var league = '<section class="ab-card ab-league ab-a-league"><h3>Лідерборд сезону</h3>' +
      '<p>За кожен фест — бали за місце, участь і бонуси. Вони складаються в загальний залік сезону.</p>' +
      '<div class="ab-prize"><img src="assets/reel.webp?v=1" alt="" decoding="async" loading="lazy"><div><small>Головний приз сезону</small><b>Shimano Vanquish CE 2500S</b>' +
      '<span>Для тих, хто відвідав ' + n.min + ' з ' + n.fests + ' фестів</span></div></div>' +
      '<button type="button" class="btn2 btn2-dark ab-go" data-sec-go="lb">Відкрити лідерборд</button></section>';
    var link = function (cls, href, label) { return '<a class="btn2 ' + cls + '" href="' + href + '" target="_blank" rel="noopener">' + label + '</a>'; };
    var community = '<section class="ab-card ab-comm ab-a-comm"><h3>Спільнота</h3>' +
      '<p>Анонси фестів, жеребкування й фото — у Telegram-чаті та Instagram.</p>' +
      '<div class="ab-links">' + link('btn2-tg', AB_TG, I_TG + '<span>Telegram-чат</span>') + link('btn2-light', AB_IG, AB_I_IG + '<span>Instagram</span>') +
        (IN_TG ? '' : link('btn2-light', AB_BOT, AB_I_BOT + '<span>Бот @troutmasterua_bot</span>')) + '</div>' +
      '<div class="ab-org"><div><strong>Організатор — Андрій Тесля</strong><span>Питання, співпраця й партнерство</span></div>' +
        link('btn2-dark ab-org__go', AB_ORG, '@andriiteslia') + '</div></section>';
    // Комп: ряд 1 — вступ | спільнота, ряд 2 — «Як проходить фест» і бали | лідерборд.
    // Телефон: вступ, лідерборд, спільнота, «Як проходить фест», бали
    return '<div class="home__col home__col--wide"><div class="ab">' + hero + community +
      '<div class="ab-col ab-left">' + steps + score + '</div>' + league +
      '</div></div>';
  }
