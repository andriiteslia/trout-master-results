/* Зібрано з src/js командою node tools/build.js (стиснуто) — правте модулі там, а не цей файл. */
(function () {
'use strict';
/* src/js/00-core.js */
var I18N = window.TM_I18N || { en: false, tr: function (s) { return s; }, translit: function (s) { return s; }, plural: function () { return null; } };
(function autoUpdate() {
var me = document.currentScript && /[?&]v=([\w.-]+)/.exec(document.currentScript.src);
var MY_V = me ? me[1] : null;
if (!MY_V || !window.fetch) return;
var busy = false;
function check() {
if (busy || document.hidden) return;
busy = true;
fetch((SITE_ROOT || '/') + 'version.json?_=' + Date.now(), { cache: 'no-store' })
.then(function (r) { return r.ok ? r.json() : null; })
.then(function (j) {
var v = j && typeof j.v === 'string' && /^[\w.-]+$/.test(j.v) ? j.v : null;
if (!v || v === MY_V) return;
var key = 'tm:reloadedTo';
try { if (sessionStorage.getItem(key) === v) return; sessionStorage.setItem(key, v); } catch (e) {   }
var q = location.search.replace(/([?&])v=[^&]*&?/, '$1').replace(/[?&]$/, '');
location.replace(location.pathname + (q ? q + '&' : '?') + 'v=' + encodeURIComponent(v) + location.hash);
})
.catch(function () {   })
.then(function () { busy = false; });
}
setTimeout(check, 3000);
setInterval(check, 5 * 60 * 1000);
document.addEventListener('visibilitychange', function () { if (!document.hidden) check(); });
})();
var IN_TG = /tgWebApp/.test(location.hash + location.search) || !!window.TelegramWebviewProxy;
var SEC_PATH = { lb: 'leaderboard', partners: 'partners', about: 'about' };
function secOfPath(p) { for (var k in SEC_PATH) if (new RegExp('/' + SEC_PATH[k] + '/?$').test(p)) return k; return null; }
var PATH_SEC = secOfPath(location.pathname);
var ROUND_PATH_RE = /\/r(\d+)(?:\/(stats|rules|p\d+))?\/?$/;
var PATH_DEEP = (function (m) { return m ? { n: +m[1], sub: m[2] || null } : null; })(ROUND_PATH_RE.exec(location.pathname));
var SITE_ROOT = PATH_SEC ? location.pathname.replace(/[^/]+\/?$/, '') :
PATH_DEEP ? location.pathname.replace(ROUND_PATH_RE, '/') : location.pathname.replace(/[^/]*$/, '');
function roundUrl(n, sub) { return SITE_ROOT + 'r' + n + (sub ? '/' + sub : ''); }
function secUrl(sec) { return SITE_ROOT + (SEC_PATH[sec] || ''); }
(function initTelegram() {
if (!IN_TG) return;
document.documentElement.classList.add('tg');
var s = document.createElement('script');
s.src = 'https://telegram.org/js/telegram-web-app.js';
s.onload = function () {
var tg = window.Telegram && window.Telegram.WebApp;
if (!tg) return;
var at = function (v) { try { return tg.isVersionAtLeast(v); } catch (e) { return false; } };
try { tg.ready(); } catch (e) {   }
try { if (window.TM_I18N && window.TM_I18N.syncCloud) window.TM_I18N.syncCloud(); } catch (e) {   }
try { tg.expand(); } catch (e) {   }
try { if (at('7.7')) tg.disableVerticalSwipes(); } catch (e) {   }
try {
if (at('8.0') && /^(ios|android)$/.test(tg.platform) && !tg.isFullscreen) tg.requestFullscreen();
} catch (e) {   }
try {
if (at('6.1')) { tg.setHeaderColor('#080808'); tg.setBackgroundColor('#080808'); }
if (at('7.10')) tg.setBottomBarColor('#f4f6f8');
} catch (e) {   }
try { if (at('6.1') && tg.BackButton) document.documentElement.classList.add('tg-back'); } catch (e) {   }
try { document.dispatchEvent(new Event('tm-tg-ready')); } catch (e) {   }
};
document.head.appendChild(s);
var frame = 0;
function updateStuck() {
frame = 0;
var tb = document.querySelector('.topbar');
var main = null;
[].some.call(document.querySelectorAll('.pc-sheet'), function (x) { if (x.getClientRects().length) { main = x; return true; } return false; });
if (!main) { var hm = document.querySelector('.home:not([hidden]) .home__inner'); if (hm && hm.getClientRects().length) main = hm; }
main = main || document.querySelector('.main');
if (!tb || !main) return;
var top = parseFloat(getComputedStyle(tb).paddingTop) || 0;
var mr = main.getBoundingClientRect(), stuck = mr.top <= top + 0.5;
document.documentElement.classList.toggle('tg-stuck', stuck);
document.documentElement.classList.toggle('tg-past', stuck && mr.bottom <= top + 24);
}
function schedule() { if (!frame) frame = requestAnimationFrame(updateStuck); }
window.addEventListener('scroll', schedule, { passive: true });
window.addEventListener('resize', schedule);
s.addEventListener('load', schedule);
document.addEventListener('DOMContentLoaded', schedule);
})();
var CFG = Object.assign({ API_URL: '', HEADER_ROWS: 2, REFRESH_SECONDS: 20 }, window.RESULTS_CONFIG || {});
var API = String(CFG.API_URL || '').trim();
var DEMO = !API;
var SOURCE = DEMO ? 'demo.json' : API;
var HEADER_ROWS = Math.max(1, parseInt(CFG.HEADER_ROWS, 10) || 2);
var REFRESH_MS = Math.max(10, Number(CFG.REFRESH_SECONDS) || 20) * 1000;
var CALM_REFRESH_MS = 60000;
var FETCH_TIMEOUT_MS = 15000;
var CODES = { 'В': 'code-w', 'П': 'code-l', 'РН': 'code-d', 'БН': 'code-z' };
var LS = { data: 'tm2:data:' + SOURCE, sel: 'tm:selected', tab: 'tm:tab', hero: 'tm:hero' };
var store = {
get: function (k, d) {
try { var v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; }
},
set: function (k, v) {
try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {   }
}
};
var $ = function (id) { return document.getElementById(id); };
var el = {
status: $('status'), statusText: $('statusText'),
title: $('title'), subtitle: $('subtitle'), notice: $('notice'),
tabs: $('tabs'), board: $('board'), info: $('info')
};
var state = {
payload: null,
models: [],
fromCache: false,
tab: null,
selected: new Set(store.get(LS.sel, []).slice(-1)),
cmpKey: null,
cmpOpen: false,
legacyMulti: store.get(LS.sel, []).length > 1,
moves: {},
changed: {},
changeTime: 0,
error: null,
lastTry: 0,
loading: false,
timer: null
};
/* src/js/10-model.js */
var NUM_RE = /^[-+−]?\d+(?:[.,]\d+)?\s*%?$/;
function isNum(v) { return NUM_RE.test(String(v).trim()); }
function esc(s) {
return String(s == null ? '' : s)
.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
.replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}
function fmtTime(iso) {
if (!iso) return '';
var d = new Date(iso);
if (isNaN(d)) return '';
var t = d.toLocaleTimeString('uk-UA', { hour: '2-digit', minute: '2-digit' });
if (isToday(d)) return t;
return d.getDate() + ' ' + MONTHS[d.getMonth()] + ' ' + t;
}
var MONTHS = ['січ.', 'лют.', 'бер.', 'кві.', 'тра.', 'чер.', 'лип.', 'сер.', 'вер.', 'жов.', 'лис.', 'гру.'];
function isToday(d) { return d.toDateString() === new Date().toDateString(); }
function plural(n, one, few, many) {
if (I18N.en) { var en = I18N.plural(n, one, few, many); if (en) return en; }
var a = Math.abs(n) % 100, b = a % 10;
if (a > 10 && a < 20) return many;
if (b > 1 && b < 5) return few;
if (b === 1) return one;
return many;
}
function parseSheet(sheet) {
var raw = Array.isArray(sheet.values) ? sheet.values : [];
var merges = Array.isArray(sheet.merges) ? sheet.merges : [];
var hidden = new Set(sheet.hiddenCols || []);
var W = 0;
raw.forEach(function (row) { if (row && row.length > W) W = row.length; });
var grid = raw.map(function (row) {
var out = [];
for (var c = 0; c < W; c++) out.push(row && row[c] != null ? String(row[c]).trim() : '');
return out;
});
var owner = {};
merges.forEach(function (m) {
for (var r = m.r; r < m.r + m.rs; r++) for (var c = m.c; c < m.c + m.cs; c++) owner[r + ',' + c] = m;
});
var hv = function (r, c) {
var m = owner[r + ',' + c];
if (m) return (grid[m.r] && grid[m.r][m.c]) || '';
return (grid[r] && grid[r][c]) || '';
};
var spanW = function (r, c) { var m = owner[r + ',' + c]; return m ? m.cs : 1; };
var hr = parseInt(sheet.headerRows, 10) > 0 ? parseInt(sheet.headerRows, 10) : HEADER_ROWS;
var he = Math.min(hr, grid.length);
var body = grid.slice(he);
var cols = [];
var prevGroup = null;
for (var c = 0; c < W; c++) {
var labels = [];
for (var h = 0; h < he; h++) {
var v = hv(h, c);
if (v && labels[labels.length - 1] !== v) labels.push(v);
}
var group = null;
var label = labels[labels.length - 1] || '';
if (he >= 2) {
var top = hv(0, c);
if (top && (spanW(0, c) > 1 || labels.length > 1)) group = top;
else if (!top && prevGroup && labels.length) group = prevGroup;
if (group) label = labels.filter(function (x) { return x !== group; }).join(' ') || '';
}
prevGroup = group;
var hasData = labels.length > 0 || body.some(function (row) { return row[c] !== ''; });
if (hidden.has(c) || !hasData) continue;
cols.push({ c: c, label: label, group: group });
}
var numRatio = function (ci) {
var n = 0, tot = 0;
body.forEach(function (row) { var v = row[ci]; if (v !== '') { tot++; if (isNum(v)) n++; } });
return tot ? n / tot : 0;
};
cols.forEach(function (k) { k.numeric = numRatio(k.c) >= 0.6; });
var placeCol = cols.length && !cols[0].group && (cols[0].numeric || /^(#|№|місце)/i.test(cols[0].label)) ? cols[0] : null;
var nameCol = cols.find(function (k) { return k !== placeCol && !k.group && !k.numeric; }) || null;
if (placeCol) placeCol.role = 'place';
if (nameCol) nameCol.role = 'name';
var prev = null;
cols.forEach(function (k) {
if (k.group && (!prev || prev.group !== k.group)) k.gstart = true;
prev = k;
});
cols.forEach(function (k) {
if (k.group && !k.gstart && /^(бали|місце)/i.test(k.label)) k.sep = true;
});
var seen = {};
var rows = [];
body.forEach(function (cells) {
var name = nameCol ? cells[nameCol.c] : cells.filter(Boolean).join(' ');
if (!name) return;
var key = name;
if (seen[key]) key = key + ' #' + (++seen[key]); else seen[key] = 1;
var place = placeCol ? parseInt(cells[placeCol.c], 10) : NaN;
rows.push({ cells: cells, key: key, place: isNaN(place) ? null : place });
});
return { name: sheet.name || 'Аркуш', cols: cols, rows: rows, placeCol: placeCol, nameCol: nameCol };
}
function diff(oldModels, newModels) {
var moves = {}, changed = {}, any = false;
newModels.forEach(function (m) {
var old = oldModels.find(function (o) { return o.name === m.name; });
if (!old) return;
var byKey = {};
old.rows.forEach(function (row) { byKey[row.key] = row; });
var mv = {}, ch = {};
m.rows.forEach(function (row) {
var p = byKey[row.key];
if (!p) return;
if (row.place != null && p.place != null && row.place !== p.place) mv[row.key] = p.place - row.place;
var cc = [];
m.cols.forEach(function (k) { if ((p.cells[k.c] || '') !== (row.cells[k.c] || '')) cc.push(k.c); });
if (cc.length) { ch[row.key] = cc; any = true; }
});
moves[m.name] = mv;
changed[m.name] = ch;
});
return { moves: moves, changed: changed, any: any };
}
/* src/js/20-render.js */
function currentModel() {
if (!state.models.length) return null;
return state.models.find(function (x) { return x.name === state.tab; }) || state.models[0];
}
function cellHtml(k, row, opts) {
var v = row.cells[k.c] || '';
var cls = [];
if (k.gstart || k.sep) cls.push('gstart');
if (opts.flash && opts.flash.indexOf(k.c) !== -1) cls.push('flash');
if (k.role === 'place') {
cls.push('c-place');
var mvHtml = '';
if (opts.move) {
var n = Math.abs(opts.move);
var dir = opts.move > 0 ? 'up' : 'down';
var txt = (opts.move > 0 ? 'піднявся на ' : 'опустився на ') + n + ' ' + plural(n, 'місце', 'місця', 'місць');
mvHtml = '<span class="mv ' + dir + '" title="' + txt + '"><span aria-hidden="true">' + (opts.move > 0 ? '▲' : '▼') + n + '</span><span class="visually-hidden">, ' + txt + '</span></span>';
}
return '<td class="' + cls.join(' ') + '"><span class="pn">' + esc(v) + '</span>' + mvHtml + '</td>';
}
if (k.role === 'name') {
cls.push('c-name');
return '<td class="' + cls.join(' ') + '"><button type="button" class="nm" data-key="' + esc(row.key) +
'" aria-pressed="' + opts.sel + '">' + esc(v) + '</button></td>';
}
var code = CODES[v.toUpperCase()];
var inner = code ? '<span class="code ' + code + '">' + esc(v) + '</span>' : esc(v);
return '<td class="' + cls.join(' ') + '">' + inner + '</td>';
}
function skeletonRows() {
var w = [62, 48, 70, 54, 66, 44, 58];
return '<div class="skel" role="status" aria-live="polite"><span class="visually-hidden">Завантаження результатів…</span>' +
w.map(function (x) { return '<div class="skel__row" aria-hidden="true"><i class="skel__dot"></i><i class="skel__bar" style="width:' + x + '%"></i><i class="skel__num"></i></div>'; }).join('') +
'</div>';
}
function renderTable() {
var m = currentModel();
var prevScroller = el.board.querySelector('.bs');
var scrollX = prevScroller ? prevScroller.scrollLeft : 0;
el.board.classList.remove('is-wide', 'is-compact');
if (!m) {
el.board.innerHTML = state.error
? '<div class="empty"><strong>Не вдалося завантажити результати</strong>Сторінка повторить спробу автоматично.</div>'
: skeletonRows();
return;
}
if (!m.rows.length) {
el.board.innerHTML = '<div class="empty"><strong>Результатів ще немає</strong>Таблиця з’явиться тут, щойно судді внесуть перші дані.</div>';
return;
}
var cols = m.cols;
var hasGroups = cols.some(function (k) { return k.group; });
var h1 = '', h2 = '';
for (var i = 0; i < cols.length;) {
var k = cols[i];
if (!k.group) {
var cls = k.role === 'place' ? 'c-place' : k.role === 'name' ? 'c-name' : '';
var lbl = k.role === 'place' && (!k.label || k.label === '#')
? '<span aria-hidden="true">#</span><span class="visually-hidden">Номер</span>' : esc(k.label);
h1 += '<th scope="col" class="' + cls + '"' + (hasGroups ? ' rowspan="2"' : '') + '>' + lbl + '</th>';
i++;
continue;
}
var j = i;
while (j < cols.length && cols[j].group === k.group && (j === i || !cols[j].gstart)) j++;
h1 += '<th scope="colgroup" colspan="' + (j - i) + '" class="grp gstart">' + esc(k.group) + '</th>';
for (var x = i; x < j; x++) {
h2 += '<th scope="col"' + (x === i || cols[x].sep ? ' class="gstart"' : '') + '>' + esc(cols[x].label) + '</th>';
}
i = j;
}
var thead = '<thead><tr class="h1">' + h1 + '</tr>' + (hasGroups ? '<tr class="h2">' + h2 + '</tr>' : '') + '</thead>';
var medals = /^результат$/i.test(m.name.trim()) && m.placeCol && m.rows.some(function (row) {
return cols.some(function (k) {
return k.numeric && k.role !== 'place' && parseFloat(String(row.cells[k.c]).replace(',', '.')) > 0;
});
});
var flashOn = Date.now() - state.changeTime < 3500;
var moves = (state.payload && state.payload.showMoves === false) ? {} : (state.moves[m.name] || {});
var changed = state.changed[m.name] || {};
var pl = state.payload || {};
var seats = parseInt(pl.seats, 10);
var isList = pl.mode === 'Список учасників' || /учасник/i.test(m.name);
var reserveAt = isList && seats > 0 && m.rows.length > seats ? seats : -1;
var body = m.rows.map(function (row, idx) {
var sel = isSel(row.key);
var opts = { sel: sel, move: moves[row.key] || 0, flash: flashOn ? changed[row.key] : null };
var rc = [];
if (sel) rc.push('is-sel');
if (medals && row.place >= 1 && row.place <= 3) rc.push('medal medal-' + row.place);
var sep = idx === reserveAt
? '<tr class="reserve-sep"><th scope="rowgroup" colspan="' + cols.length + '"><span>Резерв</span></th></tr>' : '';
return sep + '<tr data-key="' + esc(row.key) + '"' + (rc.length ? ' class="' + rc.join(' ') + '"' : '') + '>' +
cols.map(function (k) { return cellHtml(k, row, opts); }).join('') + '</tr>';
}).join('');
el.board.innerHTML =
'<div class="bh"><table class="t-head"></table></div>' +
'<div class="bs"><table class="t-body">' + thead + '<tbody>' + body + '</tbody></table></div>';
var headBox = el.board.querySelector('.bh');
var scroller = el.board.querySelector('.bs');
var tHead = headBox.firstChild;
var tBody = scroller.firstChild;
var cells = tBody.tBodies[0].rows[0].cells;
var widths = Array.prototype.map.call(cells, function (c) { return c.getBoundingClientRect().width; });
var total = widths.reduce(function (a, w) { return a + w; }, 0);
var colgroup = '<colgroup>' + widths.map(function (w) { return '<col style="width:' + w + 'px">'; }).join('') + '</colgroup>';
var theadEl = tBody.tHead;
tBody.insertAdjacentHTML('afterbegin', colgroup);
tHead.innerHTML = colgroup;
tHead.appendChild(theadEl);
[tHead, tBody].forEach(function (t) { t.style.tableLayout = 'fixed'; t.style.width = total + 'px'; });
el.board.classList.toggle('is-wide', total > scroller.clientWidth + 1);
el.board.style.setProperty('--pw', widths[0] + 'px');
scroller.scrollLeft = scrollX;
headBox.scrollLeft = scroller.scrollLeft;
}
function renderStatus(pulse) {
var p = state.payload;
var s, text;
el.status.hidden = DEMO;
if (DEMO) { s = 'demo'; text = ''; }
else if (state.error) { s = p ? 'stale' : 'error'; text = 'Немає зв’язку'; }
else if (!p || state.fromCache) { s = 'load'; text = 'Завантаження…'; }
else {
s = 'live';
var at = p.changedAt || p.generatedAt;
text = 'Оновлено ' + (isToday(new Date(at)) ? '\u2013 ' : '') + fmtTime(at);
}
el.status.dataset.state = s;
var mw = s === 'live' && text.match(/^(Оновлено (?:\u2013 )?)(.*)$/);
if (mw) el.statusText.innerHTML = '<span class="st-w">' + esc(mw[1]) + '</span>' + esc(mw[2]);
else el.statusText.textContent = text;
el.status.setAttribute('aria-label', text);
if (pulse && s === 'live') {
el.status.classList.remove('is-pulse');
void el.status.offsetWidth;
el.status.classList.add('is-pulse');
}
var notice = '';
if (DEMO) {
notice = '';
} else if (state.error && p) {
notice = 'Не вдається отримати свіжі дані (' + esc(state.error) + '). Показано результати станом на ' +
esc(fmtTime(p.changedAt || p.generatedAt)) + '. Сторінка повторить спробу автоматично.';
} else if (state.error) {
notice = 'Не вдалося завантажити результати: ' + esc(state.error) + '. Сторінка повторить спробу автоматично.';
}
el.notice.innerHTML = notice;
el.notice.hidden = !notice;
}
function renderAll() {
renderInfo();
renderHeader();
renderTabs();
renderBoard();
renderReg();
if (state.view === 'card') renderCard();
if (state.view === 'stats') renderStats();
if (state.view === 'home') renderHome();
revealFocusRow();
celebrateFinal();
}
/* src/js/30-data.js */
function applyPayload(p, opts) {
opts = opts || {};
var same = state.payload && p.hash && state.payload.hash === p.hash;
if (same && !state.fromCache) {
state.payload.generatedAt = p.generatedAt;
return false;
}
var models = (p.sheets || []).map(parseSheet);
if (state.models.length && !state.fromCache && !opts.cached) {
var d = diff(state.models, models);
state.moves = d.moves;
state.changed = d.changed;
state.changeTime = d.any ? Date.now() : 0;
}
state.payload = p;
if (p && p.event && I18N.setEvent) I18N.setEvent(p.event);
state.models = models;
state.fromCache = !!opts.cached;
if (!opts.cached) store.set(LS.data, p);
return true;
}
function fetchJson(url) {
var ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, FETCH_TIMEOUT_MS) : null;
var sep = url.indexOf('?') === -1 ? '?' : '&';
return fetch(url + sep + '_=' + Date.now(), { cache: 'no-store', signal: ctrl ? ctrl.signal : undefined })
.then(function (res) {
if (!res.ok) throw new Error('сервер відповів ' + res.status);
return res.json();
})
.catch(function (err) {
if (err && err.name === 'AbortError') throw new Error('сервер не відповідає');
if (err instanceof SyntaxError) throw new Error('неправильна відповідь сервера');
if (err && /fetch|network|load failed/i.test(err.message)) throw new Error('немає інтернету або сервер недоступний');
throw err;
})
.finally(function () { if (timer) clearTimeout(timer); });
}
function load() {
if (state.loading) return;
state.loading = true;
state.lastTry = Date.now();
clearTimeout(state.timer);
var early = window.__tmEarly;
window.__tmEarly = null;
var req = early ? early.catch(function () { return fetchJson(SOURCE); }) : fetchJson(SOURCE);
req
.then(function (p) {
if (!p || p.ok === false) throw new Error((p && p.error) || 'порожня відповідь');
if (HOME && HOME.live) {
if (!HOME.live.payload || HOME.live.payload.hash !== p.hash) HOME.next = p;
state.lastLoad = { ok: true, changed: false };
return;
}
var changed = applyPayload(p);
state.lastLoad = { ok: true, changed: !!changed };
state.error = null;
if (changed) renderAll();
openWantedPlayer();
renderStatus(true);
})
.catch(function (err) {
state.error = (err && err.message) || 'невідома помилка';
state.lastLoad = { ok: false };
renderStatus(false);
if (!state.models.length) renderBoard();
})
.finally(function () {
state.loading = false;
schedule();
try { window.dispatchEvent(new Event('tm:loaded')); } catch (e) {   }
});
}
function schedule() {
clearTimeout(state.timer);
if (DEMO || document.hidden) return;
state.timer = setTimeout(load, pollMs());
}
function pollMs() {
if (!state.payload || state.error || (HOME && HOME.live)) return REFRESH_MS;
var calm = isListMode() || tournamentDone();
return calm ? Math.max(REFRESH_MS, CALM_REFRESH_MS) : REFRESH_MS;
}
/* src/js/40-events.js */
el.tabs.addEventListener('click', function (e) {
var b = e.target.closest('[data-tab]');
if (!b) return;
if (b.getAttribute('aria-selected') === 'true') return;
var next = b.getAttribute('data-tab');
smoothSwap(function () {
state.tab = next;
var sc = el.board.querySelector('.bs');
if (sc) sc.scrollLeft = 0;
renderTabs();
renderBoard();
var cur = el.tabs.querySelector('[aria-selected="true"]');
if (cur) cur.focus({ preventScroll: true });
});
});
function smoothSwap(fn) {
var root = document.documentElement;
if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) { fn(); return; }
if (!document.startViewTransition || (window.matchMedia && window.matchMedia('(max-width: 979px)').matches)) {
fn();
var bd = el.board; bd.classList.remove('tab-in'); void bd.offsetWidth; bd.classList.add('tab-in');
clearTimeout(bd._tin); bd._tin = setTimeout(function () { bd.classList.remove('tab-in'); }, 260);
return;
}
root.classList.add('vt-tabs');
var t;
try { t = document.startViewTransition(fn); } catch (e) { root.classList.remove('vt-tabs'); fn(); return; }
var done = function () { root.classList.remove('vt-tabs'); };
t.finished.then(done, done);
}
el.tabs.addEventListener('keydown', function (e) {
if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
var tabs = Array.prototype.slice.call(el.tabs.querySelectorAll('[role="tab"]'));
var i = tabs.indexOf(document.activeElement);
if (i === -1) return;
tabs[(i + (e.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length].click();
e.preventDefault();
});
function selectOnly(key) {
state.cmpKey = null;
state.selected = new Set(key ? [key] : []);
store.set(LS.sel, Array.from(state.selected));
if (typeof renderReg === 'function' && reg) renderReg();
}
el.board.addEventListener('click', function (e) {
var tr = e.target.closest('.r[data-key], tbody tr[data-key]');
if (!tr) return;
tapRow(tr.getAttribute('data-key'));
Array.prototype.forEach.call(el.board.querySelectorAll('[data-key]'), function (row) {
var on = isSel(row.getAttribute('data-key'));
row.classList.toggle('is-sel', on);
if (row.hasAttribute('aria-selected')) row.setAttribute('aria-selected', String(on));
var btn = row.querySelector('button.nm');
if (btn) btn.setAttribute('aria-pressed', String(on));
});
});
var syncFrame = 0;
el.board.addEventListener('scroll', function (e) {
if (!e.target.classList || !e.target.classList.contains('bs')) return;
if (syncFrame) return;
syncFrame = requestAnimationFrame(function () {
syncFrame = 0;
var bs = el.board.querySelector('.bs'), bh = el.board.querySelector('.bh');
if (bs && bh) bh.scrollLeft = bs.scrollLeft;
});
}, { capture: true, passive: true });
el.board.addEventListener('wheel', function (e) {
if (!e.target.closest || !e.target.closest('.bh') || Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
var bs = el.board.querySelector('.bs');
if (bs) { bs.scrollLeft += e.deltaX; e.preventDefault(); }
}, { passive: false });
var resizeTimer = null;
window.addEventListener('resize', function () {
clearTimeout(resizeTimer);
resizeTimer = setTimeout(renderBoard, 150);
});
document.addEventListener('visibilitychange', function () {
if (document.hidden) { clearTimeout(state.timer); return; }
if (Date.now() - state.lastTry > 5000) load(); else schedule();
});
window.addEventListener('online', function () { load(); });
/* src/js/45-reg-setup.js */
var IN_TG = document.documentElement.classList.contains('tg');
var reg = {
root: $('reg'), back: $('regBack'), title: $('regTitle'), event: $('regEvent'),
form: $('regForm'), name: $('fName'), phone: $('fPhone'), nameErr: $('fNameErr'), phoneErr: $('fPhoneErr'),
alert: $('regAlert'), submit: $('regSubmit'), done: $('regDone'), doneText: $('regDoneText'),
toList: $('regToList'), closed: $('regClosed'), closedBack: $('regClosedBack'),
bar: $('regbar'), open: $('regOpen'), live: $('regLive'),
timer: $('regTimer'), timerTxt: $('regTimerTxt'), timerSr: $('regTimerSr')
};
/* src/js/50-card.js */
var pc = {
root: $('pcard'), body: $('pcBody'), back: $('pcBack'),
open: $('cardOpen'), openText: $('cardOpenText')
};
var RES_CODES = { 'В': 'w', 'П': 'l', 'РН': 'd', 'БН': 'z' };
var RES_TEXT = { w: 'Перемога', l: 'Поразка', d: 'Рибна нічия', z: 'Безрибна нічия' };
function normName(v) { return String(v || '').replace(/\s+/g, ' ').trim().toLowerCase(); }
function selectedPlayerName() {
var k = Array.from(state.selected)[0];
return k ? String(k).replace(/ #\d+$/, '') : null;
}
function num(v) { var n = parseFloat(String(v == null ? '' : v).replace(',', '.').replace(/[^\d.\-]/g, '')); return isNaN(n) ? null : n; }
function fmt1(v) { return (Math.round(v * 10) / 10).toString().replace('.', I18N.en ? '.' : ','); }
function fishWord(n) { return plural(Math.round(n), 'риба', 'риби', 'риб'); }
var toursCache = { payload: null, data: null };
function toursData() {
var p = state.payload;
if (toursCache.payload === p) return toursCache.data;
var data = null;
var sh = p && (p.sheets || []).find(function (x) { return (x.values || [])[0] && x.values[0].some(function (v) { return /^тур\s*1$/i.test(String(v).trim()); }); });
if (sh) {
var v = sh.values, top = v[0], sub = v[1] || [];
var tourCols = [];
top.forEach(function (h, c) { var m = String(h).trim().match(/^тур\s*(\d+)$/i); if (m) tourCols.push({ n: +m[1], c: c }); });
var nameCol = -1;
for (var c = 0; c < top.length; c++) if (/учасник/i.test(String(top[c]))) { nameCol = c; break; }
if (nameCol < 0) nameCol = 1;
var findSub = function (re) { for (var c = 0; c < sub.length; c++) if (re.test(String(sub[c]).trim())) return c; return -1; };
var lastTour = tourCols.length ? tourCols[tourCols.length - 1].c + 1 : 0;
var findSum = function (re) { for (var c = lastTour + 1; c < sub.length; c++) if (re.test(String(sub[c]).trim())) return c; return -1; };
var col = { points: findSum(/^бали/i), place: findSum(/^місце/i), fish: findSum(/^риб/i) };
var byName = {}, sums = tourCols.map(function () { return { fish: 0, n: 0 }; });
v.slice(parseInt(sh.headerRows, 10) || 2).forEach(function (r) {
var name = String(r[nameCol] || '').trim();
if (!name) return;
var tours = tourCols.map(function (tc, i) {
var code = RES_CODES[String(r[tc.c] || '').trim().toUpperCase()] || null;
var fish = code ? (num(r[tc.c + 1]) || 0) : null;
if (code) { sums[i].fish += fish; sums[i].n++; }
return { n: tc.n, code: code, fish: fish };
});
byName[normName(name)] = {
name: name, tours: tours,
points: col.points >= 0 ? num(r[col.points]) : null,
place: col.place >= 0 ? num(r[col.place]) : null
};
});
var totalFish = 0, totalN = 0;
sums.forEach(function (x) { totalFish += x.fish; totalN += x.n; });
data = {
rounds: tourCols.length, byName: byName,
tourAvg: sums.map(function (x) { return x.n ? x.fish / x.n : null; }),
totalFish: totalFish, avgPerTour: totalN ? totalFish / totalN : null
};
}
toursCache = { payload: p, data: data };
return data;
}
function drawData() { var d = state.payload && state.payload.draw; return d && d.players ? d : null; }
function drawPlayer(name) {
var d = drawData(), key = normName(name);
return d ? d.players.find(function (x) { return normName(x.name) === key; }) || null : null;
}
function hasCardData(name) {
var t = toursData();
return !!drawPlayer(name) || !!(t && t.byName[normName(name)]);
}
var secCache = { payload: null, data: null };
function tournamentSectors() {
if (secCache.payload === state.payload) return secCache.data;
var t = toursData(), d = drawData(), list = null;
if (t && d) {
var acc = {};
d.players.forEach(function (pl) {
var me = t.byName[normName(pl.name)];
if (!me) return;
pl.t.forEach(function (x, i) {
var r = me.tours[i];
if (!x[0] || !r || !r.code) return;
var a = acc[x[0]] || (acc[x[0]] = { sector: x[0], fish: 0, n: 0 });
a.fish += r.fish; a.n++;
});
});
list = Object.keys(acc).map(function (k) { var a = acc[k]; return { sector: a.sector, avg: a.fish / a.n, fish: a.fish, n: a.n }; });
list.sort(function (a, b) { return b.avg - a.avg || a.sector - b.sector; });
if (list.length < 2) list = null;
}
secCache = { payload: state.payload, data: list };
return list;
}
function playerStats(name) {
var t = toursData(), d = drawData();
var me = t ? t.byName[normName(name)] : null;
var dp = drawPlayer(name);
var byNum = {};
if (d) d.players.forEach(function (x) { byNum[x.n] = x; });
var rounds = Math.max(me ? me.tours.length : 0, dp ? dp.t.length : 0);
var tours = [];
for (var i = 0; i < rounds; i++) {
var res = me && me.tours[i] ? me.tours[i] : { n: i + 1, code: null, fish: null };
var dr = dp && dp.t[i] ? dp.t[i] : [null, null];
var opp = dr[1] && byNum[dr[1]] ? byNum[dr[1]] : null;
var oppRes = opp && t && t.byName[normName(opp.name)] ? t.byName[normName(opp.name)].tours[i] : null;
tours.push({
n: i + 1, sector: dr[0], oppNum: dr[1], oppName: opp ? opp.name : null,
code: res.code, fish: res.fish,
oppFish: res.code && oppRes && oppRes.code ? oppRes.fish : null,
avg: t ? t.tourAvg[i] : null
});
}
var played = tours.filter(function (x) { return x.code; });
var cnt = { w: 0, d: 0, z: 0, l: 0 };
played.forEach(function (x) { cnt[x.code]++; });
var fish = played.reduce(function (a, x) { return a + x.fish; }, 0);
var streak = 0, cur = 0;
played.forEach(function (x) { cur = x.code === 'w' ? cur + 1 : 0; if (cur > streak) streak = cur; });
var best = null;
played.forEach(function (x) { if (!best || x.fish > best.fish) best = x; });
var sec = {};
played.forEach(function (x) { if (!x.sector) return; (sec[x.sector] = sec[x.sector] || []).push(x); });
var secList = Object.keys(sec).map(function (k) {
var arr = sec[k], sum = arr.reduce(function (a, x) { return a + x.fish; }, 0);
return { sector: +k, avg: sum / arr.length, times: arr.length, tours: arr.map(function (x) { return x.n; }) };
});
secList.sort(function (a, b) { return b.avg - a.avg || a.sector - b.sector; });
var meet = { w: [], d: [], z: [], l: [] };
played.forEach(function (x) { if (x.oppName) meet[x.code].push(x); });
return {
name: me ? me.name : (dp ? dp.name : name), num: dp ? dp.n : null, side: dp ? dp.side : '',
tours: tours, played: played.length, cnt: cnt, fish: fish,
points: me ? me.points : null, place: me ? me.place : null,
winRate: played.length ? cnt.w / played.length : null,
avg: played.length ? fish / played.length : null,
tAvg: t ? t.avgPerTour : null,
share: t && t.totalFish ? fish / t.totalFish : null, totalFish: t ? t.totalFish : 0,
best: best, streak: streak,
secBest: secList.length > 1 ? secList[0] : null, secWorst: secList.length > 1 ? secList[secList.length - 1] : null,
meet: meet, hasResults: !!me, hasDraw: !!dp,
vsOpp: (function () {
var mine = 0, theirs = 0, n = 0;
played.forEach(function (x) { if (x.oppFish != null) { mine += x.fish; theirs += x.oppFish; n++; } });
return n ? { mine: mine, theirs: theirs, n: n } : null;
})(),
nextTour: tours.find(function (x) { return !x.code; }) || null
};
}
function cardOrder() {
var s = standingsRows();
var list = s ? s.rows.map(function (r) { return { key: r.key, name: r.name }; }) : [];
if (!list.length) { var t = toursData(); if (t) list = Object.keys(t.byName).map(function (k) { return { key: t.byName[k].name, name: t.byName[k].name }; }); }
return list.filter(function (x) { return hasCardData(x.name); });
}
function cardNav(name) {
var list = cardOrder(), i = -1;
list.forEach(function (x, j) { if (normName(x.name) === normName(name)) i = j; });
return { prev: i > 0 ? list[i - 1] : null, next: i >= 0 && i < list.length - 1 ? list[i + 1] : null };
}
function cardPlayersCount() {
var s = standingsRows();
if (s) return s.rows.length;
var t = toursData();
return t ? Object.keys(t.byName).length : 0;
}
/* src/js/55-effects.js */
var countedCard = '';
var REDUCED = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
function countUp(els, ms) {
if (REDUCED || !els || !els.length) return;
ms = ms || 900;
var items = [];
[].forEach.call(els, function (el) {
[].forEach.call(el.childNodes, function (n) {
if (n.nodeType !== 3 || !/\d/.test(n.nodeValue)) return;
var parts = [], re = /(\d+(?:[.,]\d+)?)/g, last = 0, m, src = n.nodeValue;
while ((m = re.exec(src))) {
parts.push(src.slice(last, m.index));
var txt = m[1], dec = (txt.split(/[.,]/)[1] || '').length;
parts.push({ to: parseFloat(txt.replace(',', '.')), dec: dec, sep: txt.indexOf(',') !== -1 ? ',' : '.' });
last = m.index + txt.length;
}
parts.push(src.slice(last));
items.push({ node: n, parts: parts });
});
});
if (!items.length) return;
var t0 = null;
function frame(ts) {
if (t0 === null) t0 = ts;
var k = Math.min(1, (ts - t0) / ms), e = 1 - Math.pow(1 - k, 3);
items.forEach(function (it) {
if (!it.node.isConnected) return;
it.node.nodeValue = it.parts.map(function (p) {
if (typeof p === 'string') return p;
var v = p.to * e;
return (p.dec ? v.toFixed(p.dec) : String(Math.round(v))).replace('.', p.sep);
}).join('');
});
if (k < 1) requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
}
function confetti(from) {
if (REDUCED) return;
var cv = document.createElement('canvas'), dpr = Math.min(2, window.devicePixelRatio || 1);
var W = window.innerWidth, H = window.innerHeight;
cv.className = 'confetti'; cv.width = W * dpr; cv.height = H * dpr;
document.body.appendChild(cv);
var c = cv.getContext('2d'); c.scale(dpr, dpr);
var r = from && from.getBoundingClientRect ? from.getBoundingClientRect() : null;
var ox = r ? r.left + r.width / 2 : W / 2, oy = r ? r.top + r.height / 2 : H * 0.28;
var COLORS = ['#f5c542', '#e8b931', '#76b12d', '#4a9112', '#ffffff', '#5b8fe0', '#e0675c'];
var parts = [];
for (var i = 0; i < 150; i++) {
var a = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.1, sp = 7 + Math.random() * 9;
parts.push({
x: ox, y: oy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 2,
w: 6 + Math.random() * 6, h: 4 + Math.random() * 6, rot: Math.random() * 6.28, vr: (Math.random() - 0.5) * 0.35,
col: COLORS[i % COLORS.length], round: Math.random() < 0.25
});
}
var t0 = null, DUR = 2600;
(function frame(ts) {
if (t0 === null) t0 = ts;
var k = (ts - t0) / DUR;
c.clearRect(0, 0, W, H);
parts.forEach(function (p) {
p.vx *= 0.985; p.vy = p.vy * 0.985 + 0.32; p.x += p.vx; p.y += p.vy; p.rot += p.vr;
c.save(); c.globalAlpha = Math.max(0, 1 - Math.max(0, k - 0.7) / 0.3);
c.translate(p.x, p.y); c.rotate(p.rot); c.fillStyle = p.col;
if (p.round) { c.beginPath(); c.arc(0, 0, p.w / 2.4, 0, 6.28); c.fill(); }
else c.fillRect(-p.w / 2, -p.h / 2, p.w, p.h * Math.abs(Math.cos(p.rot * 2)) + 1);
c.restore();
});
if (k < 1) requestAnimationFrame(frame); else cv.remove();
})(performance.now());
}
function glow(el) {
if (!el) return;
el.classList.remove('is-glow'); void el.offsetWidth; el.classList.add('is-glow');
setTimeout(function () { el.classList.remove('is-glow'); }, 2600);
}
function tournamentDone() {
var S = tournamentStats();
return !!(S && S.rounds && S.played >= S.rounds);
}
function onceOnDevice(k) {
try { if (localStorage.getItem(k)) return false; localStorage.setItem(k, '1'); return true; } catch (e) { return true; }
}
function finKey() { var ev = state.payload && state.payload.event; return 'tm:fin:' + ((ev && ev.title) || '') + '|' + ((ev && ev.subtitle) || ''); }
function celebrateFinal() {
if (state.view !== 'list' || isListMode() || !tournamentDone()) return;
var m = currentModel();
if (!m || !/результат/i.test(m.name)) return;
if (!onceOnDevice(finKey())) return;
setTimeout(function () {
var p1 = v2.side && !v2.side.hidden ? v2.side.querySelector('.p1') : null;
var row1 = el.board.querySelector('.rk-row.medal-1 .pc');
var tour = document.querySelector('.kpi.k-tour .kpi__v');
confetti(p1 && p1.offsetWidth ? p1.querySelector('.podium__av') || p1 : tour && tour.offsetWidth ? tour : row1);
glow(p1 && p1.offsetWidth ? p1.querySelector('.podium__bar') : row1);
}, 450);
}
function growCharts(root) {
if (REDUCED || !root) return;
[].forEach.call(root.querySelectorAll('.pc-chart'), function (svg) {
var i = 0;
[].forEach.call(svg.querySelectorAll('rect.bar, rect.bar-t'), function (r) { r.style.animationDelay = (i++ * 45) + 'ms'; });
var j = 0;
[].forEach.call(svg.querySelectorAll('text.val'), function (t) { t.style.animationDelay = (250 + j++ * 45) + 'ms'; });
svg.classList.add('grow');
});
}
var grownStats = false;
/* src/js/56-card-render.js */
function cardSkeleton() {
var bar = function (w, h, mt) { return '<i class="skel__bar" style="width:' + w + ';' + (h ? 'height:' + h + 'px;' : '') + (mt ? 'margin-top:' + mt + 'px' : '') + '"></i>'; };
return '<div class="pc-skel" role="status" aria-live="polite"><span class="visually-hidden">Завантаження картки…</span>' +
'<header class="pc-hero"><div class="pc-hero__bar">' +
'<button type="button" class="hero-back pc-back" data-act="back"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg><span class="l-m">Назад</span><span class="l-d">До підсумку</span></button></div>' +
'<div class="pc-hero__main" aria-hidden="true"><div class="pc-ava pc-ava--ini skel__dot"></div>' +
'<div class="pc-head__txt">' + bar('min(320px, 60vw)', 30) + bar('min(200px, 40vw)', 14, 14) + '</div></div></header>' +
'<div class="pc-sheet" aria-hidden="true"><section class="card pc-block">' + skeletonRows() + '</section></div></div>';
}
function emptyState(title, text) {
return '<div class="pc-sheet empty-sheet"><div class="card empty empty-state" role="status">' +
'<img class="empty-state__fish" src="assets/fish.webp?v=2" alt="" width="640" height="296" decoding="async">' +
'<strong>' + esc(title) + '</strong><span>' + esc(text) + '</span>' +
'<button type="button" class="btn btn-primary empty-state__btn" data-act="back">На головну</button></div></div>';
}
function renderCard() {
wantShareImg();
if (state.cardPending) { pc.body.innerHTML = cardSkeleton(); return; }
if (state.cmpOpen) { renderCompare(); return; }
var name = selectedPlayerName();
if (!name || !hasCardData(name)) { pc.body.innerHTML = emptyState('Учасника не знайдено', 'Можливо, дані щойно оновились. Виберіть учасника в таблиці, щоб відкрити його картку.'); return; }
var st = playerStats(name);
var sideL = /^л/i.test(st.side) ? 'Л' : /^п/i.test(st.side) ? 'П' : '';
var sideWord = sideL === 'Л' ? 'ліва' : sideL === 'П' ? 'права' : '';
var ev = (state.payload && state.payload.event) || {};
document.title = st.name + ' | Trout Master';
var started = st.played > 0;
var medal = started && st.place >= 1 && st.place <= 3 ? ' medal-' + st.place : '';
var h = '';
var nav = cardNav(name);
var total = cardPlayersCount();
var placeTxt = started && st.place ? st.place + ' місце' + (total ? ' з ' + total : '') : '';
var chips = [st.num ? '№ ' + st.num : '', sideWord ? sideWord.charAt(0).toUpperCase() + sideWord.slice(1) + ' сторона сектору' : ''].filter(Boolean);
var I_BACK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>';
var I_NEXT = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>';
var I_SHARE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V3M7 8l5-5 5 5M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"/></svg>';
var I_STORY = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="2.5" width="12" height="19" rx="3"/><path d="M12 7v6M9 10l3-3 3 3"/></svg>';
h += '<header class="pc-hero"><div class="pc-hero__bar">' +
'<button type="button" class="hero-back pc-back" data-act="back">' + I_BACK + '<span class="l-m">Назад</span><span class="l-d">До підсумку</span></button>' +
'<span class="pc-hero__acts">' +
(nav.prev ? '<button type="button" class="pc-ibtn d-only" data-act="prev" aria-label="Попередній учасник: ' + esc(nav.prev.name) + '">' + I_BACK + '</button>' : '') +
(nav.next ? '<button type="button" class="pc-ibtn d-only" data-act="next" aria-label="Наступний учасник: ' + esc(nav.next.name) + '">' + I_NEXT + '</button>' : '') +
(started ? '<button type="button" class="pc-sharestory d-only" data-act="story">' + I_STORY + '<span>Поділитися результатом</span></button>' : '') +
'<button type="button" class="pc-share d-only" data-act="share" aria-label="Поділитися карткою">' + I_SHARE + '<span>Поділитися карткою</span></button>' +
'</span></div>' +
'<div class="pc-hero__main">' +
(photoOf(st.name)
? '<div class="pc-ava" aria-hidden="true"><img src="assets/players/lg/' + encodeURIComponent(photoOf(st.name)) + '?v=' + PHOTO_V + '" alt="" decoding="async" onerror="this.onerror=null;this.src=this.src.replace(\'/lg/\',\'/\')">' +
(started && st.place ? '<span class="pc-place pc-place--badge' + medal + '">' + st.place + '</span>' : '') + '</div>'
: '<div class="pc-ava pc-ava--ini" aria-hidden="true"><span class="pc-ini">' + esc(initials(st.name)) + '</span>' +
(started && st.place ? '<span class="pc-place pc-place--badge' + medal + '">' + st.place + '</span>' : '') + '</div>') +
'<div class="pc-head__txt"><h1 class="title" id="pcTitle" tabindex="-1">' + esc(st.name) + '</h1>' +
'<p class="pc-sub m-only">' + [st.num ? '№ ' + st.num : '', sideWord ? sideWord + ' сторона сектору' : '', placeTxt].filter(Boolean)
.map(function (t) { return '<span style="white-space:nowrap">' + esc(t) + '</span>'; }).join(' · ') + '</p>' +
'<p class="pc-chips d-only">' + chips.map(function (c) { return '<span class="chip">' + esc(c) + '</span>'; }).join('') +
(placeTxt ? '<span class="chip chip-place' + medal + '">' + esc(placeTxt) + '</span>' : '') +
(ev.title ? '<span class="chip chip-plain">' + esc(ev.title) + '</span>' : '') + '</p>' +
'</div>' +
'<button type="button" class="pc-share pc-share--m m-only" data-act="share" aria-label="Поділитися карткою">' + I_SHARE + '</button>' +
'</div></header><div class="pc-sheet">';
if (started) {
var diff = st.vsOpp ? st.vsOpp.mine - st.vsOpp.theirs : null;
h += '<div class="pc-k">' +
'<div class="pk"><span class="pk__l">Бали</span><span class="pk__v">' + (st.points != null ? st.points : '—') + '</span>' +
'<span class="pk__wdl" role="img" aria-label="' + st.cnt.w + ' перемог, ' + st.cnt.d + ' рибних нічиїх, ' + st.cnt.z + ' безрибних, ' + st.cnt.l + ' поразок">' +
['w', 'd', 'z', 'l'].map(function (c) { return st.cnt[c] ? '<i class="fl-' + c + '" style="flex:' + st.cnt[c] + '"></i>' : ''; }).join('') + '</span>' +
'<span class="pk__s d-only">' + st.cnt.w + ' В · ' + st.cnt.d + ' РН · ' + st.cnt.z + ' БН · ' + st.cnt.l + ' П</span></div>' +
'<div class="pk"><span class="pk__l">Улов</span><span class="pk__v">' + st.fish + ' <small>' + fishWord(st.fish) + '</small></span>' +
'<span class="pk__s">' + (st.avg != null ? fmt1(st.avg) + ' за тур' : '') + '<span class="d-only">' + (st.tAvg != null ? ' · в середньому по турніру ' + fmt1(st.tAvg) : '') + '</span></span></div>' +
(st.vsOpp ? '<div class="pk"><span class="pk__l">Проти суперників</span><span class="pk__v pk__v--sm">' + st.vsOpp.mine + ' : ' + st.vsOpp.theirs + '</span>' +
'<span class="pk__badge ' + (diff > 0 ? 'is-up' : diff < 0 ? 'is-down' : '') + '">' + (diff > 0 ? '+' : '') + diff + '<span class="d-only"> ' + fishWord(Math.abs(diff)) + '</span></span></div>' : gapTile(st)) +
'<div class="pk"><span class="pk__l">Перемоги</span><span class="pk__v pk__v--sm">' + Math.round(st.winRate * 100) + '%</span>' +
'<span class="pk__s">' + (st.streak ? '<span class="l-m">серія — ' + st.streak + ' ' + plural(st.streak, 'тур', 'тури', 'турів') + '</span><span class="l-d">найдовша серія — ' + st.streak + ' ' + plural(st.streak, 'тур', 'тури', 'турів') + ' поспіль</span>' : st.cnt.w + ' з ' + st.played) + '</span></div>' +
'</div>' +
'<div class="pc-storybar m-only"><button type="button" class="btn pc-storybtn" data-act="story">' + I_STORY +
'<span class="btn__text">Поділитися результатом</span></button></div>';
} else {
h += '<p class="info pc-note">Турнір ще не почався. Тут уже видно жеребкування, а статистика з’явиться після перших турів.</p>';
}
var L = [], R = [];
L.push([1, '<section class="card pc-block"><h2 class="pc-h2">Тури</h2>' +
'<div class="pc-tour pc-tour--head" aria-hidden="true"><span>' + (I18N.en ? '#' : 'Тур') + '</span><span>Сектор</span><span>Суперник</span><span class="pc-tour__res">Результат</span></div>' +
'<ol class="pc-tours">' +
st.tours.map(function (x) {
var next = st.nextTour === x && started;
var res = x.code
? '<span class="code ' + ({ w: 'code-w', l: 'code-l', d: 'code-d', z: 'code-z' })[x.code] + '" title="' + RES_TEXT[x.code] + '">' +
({ w: 'В', l: 'П', d: 'РН', z: 'БН' })[x.code] + '</span>' +
'<span class="pc-score">' + x.fish + (x.oppFish != null ? ' : ' + x.oppFish : '') + '</span>'
: '<span class="pc-wait">' + (next ? 'наступний' : 'очікується') + '</span>';
return '<li class="pc-tour' + (x.code ? '' : ' is-wait') + (next ? ' is-next' : '') + '">' +
'<span class="pc-tour__n"><span class="visually-hidden">Тур </span><span class="hm-sec__b">' + x.n + '</span></span>' +
'<span class="pc-tour__sec">' + (x.sector ? '<span class="visually-hidden">сектор </span><b>' + x.sector + '</b>' +
(sideL ? '<span class="pc-side" aria-hidden="true">' + sideL + '</span><span class="visually-hidden">, ' + sideWord + ' сторона</span>' : '') : '') + '</span>' +
'<span class="pc-tour__opp">' + (x.oppName ? '<span class="pc-num">№' + x.oppNum + '</span> ' + esc(x.oppName) : (x.oppNum ? '№' + x.oppNum : '')) + '</span>' +
'<span class="pc-tour__res">' + res + '</span>' +
(x.code ? '<span class="visually-hidden">, ' + RES_TEXT[x.code] + ', ' + x.fish + ' ' + fishWord(x.fish) +
(x.oppFish != null ? ' проти ' + x.oppFish : '') + '</span>' : '') +
'</li>';
}).join('') + '</ol></section>']);
if (started) {
R.push([2, '<section class="card pc-block"><h2 class="pc-h2">Улов по турах</h2>' + chartSvg(st) +
'<p class="pc-legend"><span class="lg-bar"></span>улов учасника <span class="lg-line"></span>середній улов у турі</p></section>']);
var stand = standings(), myPlaces = stand && stand.byName[normName(st.name)];
if (myPlaces && myPlaces.length > 1) {
var tCount = Object.keys(toursData().byName).length;
R.push([3, '<section class="card pc-block"><h2 class="pc-h2">Місце по турах</h2>' + placeSvg(myPlaces, tCount) +
'<p class="pc-legend">Місце після кожного туру: бали (В 3, РН 2, БН 1, П 0), при рівних — більше перемог, далі більше риби</p></section>']);
}
var rows = [];
rows.push(stat('Відсоток перемог', Math.round(st.winRate * 100) + '%', st.cnt.w + ' з ' + st.played + ' ' + plural(st.played, 'туру', 'турів', 'турів')));
if (st.vsOpp) rows.push(stat('Сумарно проти суперників', st.vsOpp.mine + ' : ' + st.vsOpp.theirs,
'різниця ' + (st.vsOpp.mine - st.vsOpp.theirs > 0 ? '+' : '') + (st.vsOpp.mine - st.vsOpp.theirs) + ' ' + fishWord(Math.abs(st.vsOpp.mine - st.vsOpp.theirs))));
rows.push(stat('Середній улов за тур', fmt1(st.avg) + ' ' + fishWord(st.avg), st.tAvg != null ? 'по турніру в середньому ' + fmt1(st.tAvg) : ''));
if (st.share != null) rows.push(stat('Частка від усієї риби', fmt1(st.share * 100) + '%', st.fish + ' з ' + st.totalFish + ' ' + fishWord(st.totalFish) + ' турніру'));
if (st.best) rows.push(stat('Найкращий тур', 'Тур ' + st.best.n, st.best.fish + ' ' + fishWord(st.best.fish) + (st.best.sector ? ', сектор ' + st.best.sector : '')));
rows.push(stat('Найдовша серія перемог', st.streak ? st.streak + ' ' + plural(st.streak, 'тур', 'тури', 'турів') + ' поспіль' : '—', ''));
if (st.secBest) rows.push(stat('Найуловистіший сектор', 'Сектор ' + st.secBest.sector, secText(st.secBest)));
if (st.secWorst) rows.push(stat('Найслабший сектор', 'Сектор ' + st.secWorst.sector, secText(st.secWorst)));
var ts = tournamentSectors(), tRows = [];
if (ts) {
var tb = ts[0], tw = ts[ts.length - 1];
tRows.push(stat('Найуловистіший сектор турніру', 'Сектор ' + tb.sector, [tSecText(tb), mySecText(tb.sector)]));
tRows.push(stat('Найслабший сектор турніру', 'Сектор ' + tw.sector, [tSecText(tw), mySecText(tw.sector)]));
}
R.push([4, '<section class="card pc-block"><h2 class="pc-h2">Статистика</h2><dl class="pc-stats">' + rows.join('') + '</dl>' +
(tRows.length ? '<h3 class="pc-h3">По турніру</h3><dl class="pc-stats">' + tRows.join('') + '</dl>' : '') + '</section>']);
var groups = [['w', 'Обіграно'], ['d', 'Рибна нічия'], ['z', 'Безрибна нічия'], ['l', 'Програно']].filter(function (g) { return st.meet[g[0]].length; });
if (groups.length) {
L.push([5, '<section class="card pc-block"><h2 class="pc-h2">Особисті зустрічі</h2>' + groups.map(function (g) {
return '<div class="pc-meet"><span class="pc-meet__k c-' + g[0] + '">' + g[1] + ' (' + st.meet[g[0]].length + ')</span><ul class="pc-chips">' +
st.meet[g[0]].map(function (x) { return '<li>' + esc(x.oppName) + ' <span>' + x.fish + ':' + (x.oppFish != null ? x.oppFish : '?') + '</span></li>'; }).join('') +
'</ul></div>';
}).join('') + '</section>']);
}
}
pc.body.innerHTML = h + twoCols(L, R) + '</div>';
if (state.view === 'card' && countedCard !== name) {
countedCard = name;
countUp(pc.body.querySelectorAll('.pc-k .pk__v, .pc-k .pk__badge'));
growCharts(pc.body);
if (started && st.place >= 1 && st.place <= 3 && tournamentDone() && isMine(name)) {
var ck = finKey() + ':card:' + normName(name);
if (onceOnDevice(ck)) setTimeout(function () {
var badge = pc.body.querySelector('.pc-hero .pc-place');
confetti(pc.body.querySelector('.pc-hero .pc-ava') || badge);
glow(badge);
}, 350);
}
}
function tile(label, val, unit) {
return '<div class="pc-tile"><span class="pc-tile__label">' + label + '</span><span class="pc-tile__val">' + esc(val) +
(unit ? ' <small>' + unit + '</small>' : '') + '</span></div>';
}
function stat(k, v, sub) {
var subs = (Array.isArray(sub) ? sub : [sub]).filter(Boolean);
return '<div class="pc-stat"><dt>' + k + '</dt><dd><b>' + esc(v) + '</b>' +
subs.map(function (x, i) { return '<span' + (i ? ' class="pc-stat__me"' : '') + '>' + esc(x) + '</span>'; }).join('') + '</dd></div>';
}
function mySecText(sector) {
var mine = st.tours.filter(function (x) { return x.code && x.sector === sector; });
if (!mine.length) return st.nextTour ? 'Учасник у цьому секторі ще не рибалив' : 'Учасник у цьому секторі не рибалив';
var f = mine.reduce(function (a, x) { return a + x.fish; }, 0);
return 'Улов учасника тут: ' + f + ' ' + fishWord(f) + ' (' + (mine.length > 1 ? 'тури ' : 'тур ') +
mine.map(function (x) { return x.n; }).join(', ') + ')';
}
function tSecText(x) {
return 'в середньому ' + fmt1(x.avg) + ' ' + fishWord(x.avg) + ' на учасника за тур (' + x.fish + ' ' + fishWord(x.fish) + ' усього)';
}
function secText(x) {
return x.times > 1 ? 'в середньому ' + fmt1(x.avg) + ' ' + fishWord(x.avg) + ' (' + x.times + ' тури)' : fmt1(x.avg) + ' ' + fishWord(x.avg) + ' (тур ' + x.tours[0] + ')';
}
}
/* src/js/57-compare.js */
function keyName(k) { return k ? String(k).replace(/ #\d+$/, '') : null; }
function canCompare() {
return !isListMode() && statsReady() && !(state.payload && state.payload.showCard === false);
}
function isSel(key) {
return state.selected.has(key) || (!!state.cmpKey && state.cmpKey === key && canCompare());
}
function cmpPair() {
if (!state.cmpKey || !canCompare()) return null;
var a = selectedPlayerName(), b = keyName(state.cmpKey);
if (!a || !b || normName(a) === normName(b) || !hasCardData(a) || !hasCardData(b)) return null;
return [a, b];
}
function tapRow(key) {
var prim = Array.from(state.selected)[0] || null;
if (prim && canCompare() && !hasCardData(keyName(prim))) prim = null;
if (!canCompare() || !prim) { selectOnly(prim === key ? null : key); return; }
if (key === prim) { selectOnly(state.cmpKey || null); return; }
if (key === state.cmpKey) { state.cmpKey = null; renderReg(); return; }
state.cmpKey = key;
renderReg();
}
function goCompare() {
if (!cmpPair()) return;
state.cmpOpen = true;
if (state.view === 'card') { renderCard(); window.scrollTo(0, 0); return; }
goCard();
}
function renderCompare() {
var pair = cmpPair();
if (!pair) { state.cmpOpen = false; renderCard(); return; }
var A = playerStats(pair[0]), B = playerStats(pair[1]);
var total = cardPlayersCount();
document.title = 'Порівняння | Trout Master';
function ava(st) {
var medal = st.place >= 1 && st.place <= 3 ? ' medal-' + st.place : '';
var badge = st.place ? '<span class="pc-place pc-place--badge' + medal + '">' + st.place + '</span>' : '';
var ph = photoOf(st.name);
return ph
? '<div class="pc-ava cmp-ava" aria-hidden="true"><img src="assets/players/lg/' + encodeURIComponent(ph) + '?v=' + PHOTO_V + '" alt="" decoding="async" onerror="this.onerror=null;this.src=this.src.replace(\'/lg/\',\'/\')">' + badge + '</div>'
: '<div class="pc-ava pc-ava--ini cmp-ava" aria-hidden="true"><span class="pc-ini">' + esc(initials(st.name)) + '</span>' + badge + '</div>';
}
function side(st) {
var sub = [st.place ? st.place + ' місце' + (total ? ' з ' + total : '') : '', st.num ? '№ ' + st.num : ''].filter(Boolean).join(' · ');
return '<div class="cmp-p">' + ava(st) + '<span class="cmp-nm">' + esc(st.name) + '</span>' +
(sub ? '<span class="cmp-sub">' + esc(sub) + '</span>' : '') + '</div>';
}
var score = { a: 0, b: 0, tie: 0, n: 0 };
function row(label, a, b, o) {
o = o || {};
var win = null;
if (o.dir && a != null && b != null) {
score.n++;
if (a === b) { win = 'tie'; score.tie++; }
else { win = (o.dir === 'high' ? a > b : a < b) ? 'a' : 'b'; score[win]++; }
}
var show = o.fmt || function (v) { return String(v); };
var cell = function (v, who, sub) {
return '<span class="cmp-v cmp-v--' + who + (win === who ? ' is-win' : '') + '">' +
'<b>' + (v == null ? '—' : esc(show(v))) + '</b>' + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</span>';
};
var bar = '';
if (o.bar !== false && a != null && b != null && a >= 0 && b >= 0 && a + b > 0) {
var pa = Math.round(a / (a + b) * 1000) / 10;
bar = '<span class="cmp-bar" aria-hidden="true">' +
'<i class="cmp-bar__a' + (win === 'a' ? ' is-win' : '') + (win ? '' : ' is-neutral') + '" style="flex:' + pa + ' 1 0"></i>' +
'<i class="cmp-bar__b' + (win === 'b' ? ' is-win' : '') + (win ? '' : ' is-neutral') + '" style="flex:' + (Math.round((100 - pa) * 10) / 10) + ' 1 0"></i></span>';
}
var sr = win === 'a' ? ', краще: ' + A.name : win === 'b' ? ', краще: ' + B.name : win === 'tie' ? ', порівну' : '';
return '<div class="cmp-row' + (o.dir ? '' : ' is-info') + '" role="group" aria-label="' + esc(label + sr) + '">' +
cell(a, 'a', o.subA) + '<span class="cmp-l">' + esc(label) + '</span>' + cell(b, 'b', o.subB) + bar + '</div>';
}
var pct = function (v) { return Math.round(v * 100) + '%'; };
var pct1 = function (v) { return fmt1(v * 100) + '%'; };
var diff = function (st) { return st.vsOpp ? st.vsOpp.mine - st.vsOpp.theirs : null; };
var signed = function (v) { return (v > 0 ? '+' : '') + v; };
var main = [
row('Бали', A.points, B.points, { dir: 'high' }),
row('Перемоги', A.cnt.w, B.cnt.w, { dir: 'high' }),
row('Рибні нічиї', A.cnt.d, B.cnt.d, {}),
row('Безрибні нічиї', A.cnt.z, B.cnt.z, {}),
row('Поразки', A.cnt.l, B.cnt.l, { dir: 'low' }),
row('Улов', A.fish, B.fish, { dir: 'high', subA: fishWord(A.fish), subB: fishWord(B.fish) }),
row('Проти суперників', diff(A), diff(B), {
dir: 'high', bar: false, fmt: signed,
subA: A.vsOpp ? A.vsOpp.mine + ' : ' + A.vsOpp.theirs : '', subB: B.vsOpp ? B.vsOpp.mine + ' : ' + B.vsOpp.theirs : ''
})
].join('');
var stats = [
row('Відсоток перемог', A.winRate, B.winRate, { dir: 'high', fmt: pct, subA: A.cnt.w + ' з ' + A.played, subB: B.cnt.w + ' з ' + B.played }),
row('Середній улов за тур', A.avg, B.avg, { dir: 'high', fmt: fmt1 }),
row('Частка від усієї риби', A.share, B.share, { dir: 'high', fmt: pct1 }),
row('Найкращий тур', A.best ? A.best.fish : null, B.best ? B.best.fish : null, {
dir: 'high', subA: A.best ? 'тур ' + A.best.n : '', subB: B.best ? 'тур ' + B.best.n : ''
}),
row('Найдовша серія перемог', A.streak, B.streak, { dir: 'high' }),
row('Найуловистіший сектор', A.secBest ? A.secBest.sector : null, B.secBest ? B.secBest.sector : null, {
bar: false, fmt: function (v) { return 'Сектор ' + v; },
subA: A.secBest ? fmt1(A.secBest.avg) + ' за тур' : '', subB: B.secBest ? fmt1(B.secBest.avg) + ' за тур' : ''
}),
row('Найслабший сектор', A.secWorst ? A.secWorst.sector : null, B.secWorst ? B.secWorst.sector : null, {
bar: false, fmt: function (v) { return 'Сектор ' + v; },
subA: A.secWorst ? fmt1(A.secWorst.avg) + ' за тур' : '', subB: B.secWorst ? fmt1(B.secWorst.avg) + ' за тур' : ''
})
].join('');
var lead = score.a > score.b ? A : score.b > score.a ? B : null;
var gap = [];
if (A.points != null && B.points != null && A.points !== B.points) gap.push(Math.abs(A.points - B.points) + ' ' + plural(Math.abs(A.points - B.points), 'бал', 'бали', 'балів'));
if (A.fish !== B.fish) gap.push(Math.abs(A.fish - B.fish) + ' ' + fishWord(Math.abs(A.fish - B.fish)));
var sumTxt = lead
? esc(lead.name) + ' — краще у ' + Math.max(score.a, score.b) + ' з ' + score.n + ' ' + plural(score.n, 'показника', 'показників', 'показників')
: 'Порівну: по ' + score.a + ' ' + plural(score.a, 'кращому показнику', 'кращих показники', 'кращих показників');
var upper = A.place && B.place && A.place !== B.place ? (A.place < B.place ? A : B) : null;
var noteTxt = 'Перевага в показниках не означає вищого місця: його вирішують бали за перемоги в турах.' +
(lead && upper && lead !== upper ? ' Тому вище в таблиці — ' + esc(upper.name) + '.' : '');
var I_INFO = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 7.5v.5"/></svg>';
var I_BACK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>';
var meets = A.tours.filter(function (x) { return x.oppName && normName(x.oppName) === normName(B.name); });
var h2h = '';
if (meets.length) {
var wa = 0, wb = 0;
var DRAW = { d: 'рибна нічия', z: 'безрибна нічия' };
var mrows = meets.map(function (x) {
var bt = B.tours[x.n - 1] || {};
var bf = x.oppFish != null ? x.oppFish : (bt.code ? bt.fish : null);
var win = x.code === 'w' ? 'a' : x.code === 'l' ? 'b' : null;
if (win === 'a') wa++; else if (win === 'b') wb++;
var sec = x.sector ? 'сектор ' + x.sector : '';
var sub = !x.code ? 'ще попереду' : DRAW[x.code] || '';
var cell = function (v, who) {
return '<span class="cmp-v cmp-v--' + who + (win === who ? ' is-win' : '') + '"><b>' + (v == null ? '—' : v) + '</b></span>';
};
var sr = !x.code ? ', ще попереду' : win ? ', переміг ' + (win === 'a' ? A.name : B.name) + ', ' + x.fish + ' : ' + bf : ', ' + DRAW[x.code] + ', ' + x.fish + ' : ' + bf;
return '<div class="cmp-row cmp-meet' + (x.code ? '' : ' is-wait') + '" role="group" aria-label="' + esc('Тур ' + x.n + sr) + '">' +
cell(x.code ? x.fish : null, 'a') +
'<span class="cmp-l"><span class="cmp-meet__t">Тур ' + x.n + '</span>' +
([sec, sub].filter(Boolean).length ? '<small>' + esc([sec, sub].filter(Boolean).join(' · ')) + '</small>' : '') + '</span>' +
cell(x.code ? bf : null, 'b') + '</div>';
}).join('');
var played = meets.filter(function (x) { return x.code; }).length;
h2h = '<section class="card pc-block cmp-h2h"><h2 class="pc-h2">Особисті зустрічі' +
(played > 1 ? '<span class="cmp-h2h__tally" aria-label="' + esc('Перемоги між собою ' + wa + ' : ' + wb) + '">' +
'<b class="' + (wa > wb ? 'is-win' : '') + '">' + wa + '</b> : <b class="' + (wb > wa ? 'is-win' : '') + '">' + wb + '</b></span>' : '') +
'</h2><div class="cmp-rows">' + mrows + '</div></section>';
}
pc.body.innerHTML =
'<header class="pc-hero cmp-hero"><div class="pc-hero__bar">' +
'<button type="button" class="hero-back pc-back" data-act="back">' + I_BACK + '<span class="l-m">Назад</span><span class="l-d">До підсумку</span></button></div>' +
'<h1 class="visually-hidden" id="cmpTitle" tabindex="-1">Порівняння: ' + esc(A.name) + ' і ' + esc(B.name) + '</h1>' +
'<div class="cmp-duel">' + side(A) + '<span class="cmp-vs" aria-hidden="true">VS</span>' + side(B) + '</div>' +
'</header>' +
'<div class="pc-sheet"><div class="cmp-wrap">' +
'<section class="card pc-block cmp-sum" aria-label="Підсумок порівняння">' +
'<div class="cmp-score" aria-hidden="true"><b class="' + (score.a > score.b ? 'is-win' : '') + '">' + score.a + '</b><span>:</span>' +
'<b class="' + (score.b > score.a ? 'is-win' : '') + '">' + score.b + '</b></div>' +
'<p class="cmp-sum__t">' + sumTxt + (score.tie ? ', порівну — ' + score.tie : '') + '</p>' +
(gap.length ? '<p class="cmp-sum__s">Різниця: ' + esc(gap.join(' · ')) + '</p>' : '') +
'<p class="cmp-sum__note">' + I_INFO + '<span>' + noteTxt + '</span></p>' +
'</section>' + h2h +
'<div class="cmp-cols">' +
'<section class="card pc-block"><h2 class="pc-h2">Основне</h2><div class="cmp-rows">' + main + '</div></section>' +
'<section class="card pc-block"><h2 class="pc-h2">Статистика</h2><div class="cmp-rows">' + stats + '</div></section>' +
'</div>' +
'</div></div>';
var k = 'cmp:' + pair.join('|');
if (countedCard !== k) {
countedCard = k;
countUp(pc.body.querySelectorAll('.cmp-v b, .cmp-score b'), 800);
pc.body.classList.remove('cmp-anim'); void pc.body.offsetWidth; pc.body.classList.add('cmp-anim');
}
}
/* src/js/60-stats.js */
var POINTS = { w: 3, d: 2, z: 1, l: 0 };
var standCache = { payload: null, data: null };
function standings() {
if (standCache.payload === state.payload) return standCache.data;
var t = toursData(), out = null;
if (t) {
var names = Object.keys(t.byName);
var acc = {};
names.forEach(function (k) { acc[k] = { p: 0, w: 0, f: 0 }; });
out = { byName: {}, rounds: t.rounds };
names.forEach(function (k) { out.byName[k] = []; });
for (var i = 0; i < t.rounds; i++) {
var anyPlayed = false;
names.forEach(function (k) {
var r = t.byName[k].tours[i];
if (r && r.code) { acc[k].p += POINTS[r.code]; acc[k].f += r.fish; if (r.code === 'w') acc[k].w++; anyPlayed = true; }
});
if (!anyPlayed) break;
var order = names.slice().sort(function (a, b) { return acc[b].p - acc[a].p || acc[b].w - acc[a].w || acc[b].f - acc[a].f; });
var place = 0, prev = null;
order.forEach(function (k, idx) {
if (!prev || acc[k].p !== acc[prev].p || acc[k].w !== acc[prev].w || acc[k].f !== acc[prev].f) place = idx + 1;
out.byName[k].push(place);
prev = k;
});
}
}
if (out) Object.keys(out.byName).forEach(function (k) {
var arr = out.byName[k], official = t.byName[k].place;
if (arr.length && official > 0) arr[arr.length - 1] = official;
});
standCache = { payload: state.payload, data: out };
return out;
}
var tsCache = { payload: null, data: null };
function tournamentStats() {
if (tsCache.payload === state.payload) return tsCache.data;
var t = toursData(), d = drawData(), data = null;
if (t) {
var names = Object.keys(t.byName);
var played = [], totals = [], cnt = { w: 0, l: 0, d: 0, z: 0 }, entries = 0;
for (var i = 0; i < t.rounds; i++) {
var f = 0, n = 0;
names.forEach(function (k) { var r = t.byName[k].tours[i]; if (r && r.code) { f += r.fish; n++; cnt[r.code]++; entries++; } });
totals.push(n ? { fish: f, n: n, avg: f / n } : null);
if (n) played.push(i);
}
if (played.length) {
var bestCatch = null, streak = null, dry = null, fishTop = [];
var byNum = {};
if (d) d.players.forEach(function (x) { byNum[normName(x.name)] = x; });
names.forEach(function (k) {
var me = t.byName[k], dp = byNum[k];
var cur = 0, best = 0, dryN = 0, fishSum = 0;
me.tours.forEach(function (r, i) {
if (!r.code) { cur = 0; return; }
fishSum += r.fish;
var hit = { name: me.name, tour: i + 1, sector: dp && dp.t[i] ? dp.t[i][0] : null };
if (!bestCatch || r.fish > bestCatch.fish) bestCatch = { fish: r.fish, who: [hit] };
else if (r.fish === bestCatch.fish) bestCatch.who.push(hit);
cur = r.code === 'w' ? cur + 1 : 0;
if (cur > best) best = cur;
if (r.code === 'w' && dp && dp.t[i] && dp.t[i][1]) {
var opp = d.players.find(function (x) { return x.n === dp.t[i][1]; });
var orow = opp && t.byName[normName(opp.name)];
var or = orow && orow.tours[i];
if (or && or.code && or.fish === 0) dryN++;
}
});
if (best && (!streak || best > streak.n)) streak = { n: best, who: [me.name] };
else if (best && streak && best === streak.n) streak.who.push(me.name);
if (dryN && (!dry || dryN > dry.n)) dry = { n: dryN, who: [me.name] };
else if (dryN && dry && dryN === dry.n) dry.who.push(me.name);
fishTop.push({ name: me.name, fish: fishSum, place: me.place });
});
fishTop.sort(function (a, b) { return b.fish - a.fish || (a.place || 99) - (b.place || 99); });
var heat = null;
if (d) {
var sectors = {};
d.players.forEach(function (pl) {
var me = t.byName[normName(pl.name)];
pl.t.forEach(function (x, i) {
if (!x[0]) return;
var row = sectors[x[0]] || (sectors[x[0]] = { sector: x[0], cells: [], fish: 0, n: 0 });
var r = me && me.tours[i];
if (r && r.code) {
row.cells[i] = (row.cells[i] || 0) + r.fish;
row.fish += r.fish; row.n++;
}
});
});
var secN = +(state.payload && state.payload.sectors) || 0;
for (var sk = 1; sk <= secN; sk++) if (!sectors[sk]) sectors[sk] = { sector: sk, cells: [], fish: 0, n: 0 };
var list = Object.keys(sectors).map(function (k) { var r = sectors[k]; r.avg = r.n ? r.fish / r.n : null; return r; });
list.sort(function (a, b) { return a.sector - b.sector; });
var max = 0;
list.forEach(function (r) { r.cells.forEach(function (v) { if (v > max) max = v; }); });
heat = { rows: list, max: max };
}
data = {
rounds: t.rounds, played: played.length, players: names.length,
totals: totals, totalFish: t.totalFish, avg: t.avgPerTour,
cnt: cnt, entries: entries,
battles: Math.round(entries / 2), battlesPlanned: Math.floor(names.length / 2) * t.rounds,
bestCatch: bestCatch, streak: streak, dry: dry, fishTop: fishTop.slice(0, 5), heat: heat
};
}
}
tsCache = { payload: state.payload, data: data };
return data;
}
function twoCols(L, R) {
function col(items) {
return '<div class="pc-col">' + items.map(function (x) { return '<div class="pc-cell" style="order:' + x[0] + '">' + x[1] + '</div>'; }).join('') + '</div>';
}
return '<div class="pc-cols' + (R.length ? '' : ' is-single') + '">' + col(L) + col(R) + '</div>';
}
function statsReady() { return !!tournamentStats(); }
var ts = { root: $('tstats'), body: $('tsBody'), back: $('tsBack'), open: $('statsOpen') };
function renderStats() {
if (state.rulesOpen) { renderRules(); return; }
var S = tournamentStats();
var ev = (state.payload && state.payload.event) || {};
document.title = 'Статистика | Trout Master';
if (!S) { ts.body.innerHTML = emptyState('Статистики поки немає', 'Вона з’явиться після перших зіграних турів.'); return; }
var sub = [S.players + ' ' + plural(S.players, 'учасник', 'учасники', 'учасників'),
S.played < S.rounds ? 'після ' + S.played + ' з ' + S.rounds + ' турів' : 'усі ' + S.rounds + ' турів'];
var best = null;
(S.totals || []).forEach(function (x, i) { if (x && (!best || x.fish > best.fish)) best = { n: i + 1, fish: x.fish }; });
var I_BACK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>';
var I_TABLE = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2.5"/><path d="M3 9.5h18M3 14.5h18M9 9.5V20"/></svg>';
var home = hasHome();
var backTxt = isListMode() ? 'Учасники' : 'Підсумок';
var h = '<header class="pc-hero ts-hero' + (home ? ' ts-hero--home' : '') + '"><div class="pc-hero__bar' + (home ? '' : ' m-only') + '">' +
'<button type="button" class="hero-back pc-back" data-act="back">' + I_BACK +
(home ? '<span class="l-m">' + backTxt + '</span><span class="l-d">Результати</span>' : '<span>' + backTxt + '</span>') + '</button></div>' +
'<div class="ts-hero__main"><div class="pc-head__txt"><h1 class="title" id="tsTitle" tabindex="-1">Статистика</h1>' +
'<p class="pc-sub">' + esc([ev.title].concat(sub).filter(Boolean).join(' · ')) + '</p></div>' +
'<button type="button" class="btn2 btn2-dark d-only" data-act="back">' + I_TABLE + '<span>Результати</span></button></div>' +
'<div class="kpis kpis--2">' +
kpi('d-only', 'Турів зіграно', 'Турів', S.played + ' <small>/ ' + S.rounds + '</small>') +
kpi('', 'Батлів зіграно', 'Батлів', S.battles + ' <small>/ ' + S.battlesPlanned + '</small>') +
kpi('', 'Усього риби', 'Усього риби', fmtInt(S.totalFish)) +
kpi('', 'Середній улов', 'Середній улов', fmt1(S.avg) + ' <small class="l-d">на учасника за тур</small>') +
(best ? kpi('m-only', 'Найкращий тур', 'Найкращий тур', best.n + ' <small>· ' + best.fish + ' ' + fishWord(best.fish) + '</small>') : '') +
'</div></header><div class="pc-sheet">';
var L = [], R = [];
L.push([2, '<section class="card pc-block"><h2 class="pc-h2">Улов по турах</h2>' + tourBars(S) +
'<p class="pc-legend">Скільки риби спіймали всі учасники за тур</p></section>']);
var bh = bumpHtml();
if (bh) L.push([2, bh]);
if (S.heat && S.heat.rows.length) {
L.push([3, '<div id="pondWrap">' + pondHtml(S) + '</div>']);
R.push([4, heatHtml(S)]);
}
var rec = [];
if (S.bestCatch) rec.push(recRow('Найбільший улов за тур', S.bestCatch.fish + ' ' + fishWord(S.bestCatch.fish),
S.bestCatch.who.map(function (x) { return [x.name, 'тур ' + x.tour + (x.sector ? ', сектор ' + x.sector : '')]; })));
if (S.streak) rec.push(recRow('Найдовша серія перемог', S.streak.n + ' ' + plural(S.streak.n, 'тур', 'тури', 'турів') + ' поспіль',
S.streak.who.map(function (n) { return [n, '']; })));
if (S.dry) rec.push(recRow('Найбільше «сухих» перемог', S.dry.n + ' ' + plural(S.dry.n, 'перемога', 'перемоги', 'перемог'),
S.dry.who.map(function (n) { return [n, '']; }), 'суперник не спіймав жодної риби'));
if (rec.length) R.push([5, '<section class="card pc-block"><h2 class="pc-h2">Рекорди</h2><dl class="pc-stats">' + rec.join('') + '</dl></section>']);
R.push([6, '<section class="card pc-block"><h2 class="pc-h2">Топ за уловом</h2><ol class="ts-top">' +
S.fishTop.map(function (x, i) {
return '<li><span class="ts-top__n">' + (i + 1) + '</span><span class="ts-top__name">' + esc(x.name) + '</span>' +
'<span class="ts-top__fish">' + x.fish + ' <small>' + fishWord(x.fish) + '</small></span>' +
(x.place ? '<span class="ts-top__place">' + x.place + ' місце</span>' : '') + '</li>';
}).join('') + '</ol><p class="pc-legend">Поруч — місце за балами</p></section>']);
var parts = [['w', 'Перемоги'], ['l', 'Поразки'], ['d', 'Рибні нічиї'], ['z', 'Безрибні нічиї']];
R.push([7, '<section class="card pc-block"><h2 class="pc-h2">Результати турів</h2>' +
'<p class="pc-legend ts-share__note">' + S.battles + ' ' + plural(S.battles, 'батл', 'батли', 'батлів') + ': у кожному один учасник виграє, а другий програє, або обидва грають унічию</p>' +
'<div class="ts-share" role="img" aria-label="' +
parts.map(function (p) { return p[1] + ' ' + pct(S.cnt[p[0]]); }).join(', ') + '">' +
parts.map(function (p) { return S.cnt[p[0]] ? '<span class="ts-share__seg seg-' + p[0] + '" style="flex:' + S.cnt[p[0]] + '"></span>' : ''; }).join('') +
'</div><ul class="ts-share__legend">' +
parts.map(function (p) { return '<li><span class="sw seg-' + p[0] + '"></span>' + p[1] + ' <b>' + pct(S.cnt[p[0]]) + '</b> <small>(' + S.cnt[p[0]] + ')</small></li>'; }).join('') +
'</ul></section>']);
ts.body.innerHTML = h + twoCols(L, R) + '</div>';
bumpInit();
if (!grownStats && state.view === 'stats') { grownStats = true; growCharts(ts.body); }
function pct(n) { return S.entries ? Math.round(n / S.entries * 100) + '%' : '—'; }
function tsTile(label, valHtml) {
return '<div class="pc-tile"><span class="pc-tile__label">' + label + '</span><span class="pc-tile__val">' + valHtml + '</span></div>';
}
function recRow(k, v, who, note) {
return '<div class="pc-stat ts-rec"><dt>' + k + '</dt><dd><b>' + esc(v) + '</b>' +
(note ? '<span>' + esc(note) + '</span>' : '') +
'<ul class="ts-who">' + who.map(function (w) {
return '<li><span class="ts-who__n">' + esc(w[0]) + '</span>' + (w[1] ? '<span class="ts-who__m">' + esc(w[1]) + '</span>' : '') + '</li>';
}).join('') + '</ul></dd></div>';
}
}
function tourBars(S) {
var n = S.rounds, W = 320, H = 130, top = 14, bottom = 22, gap = 4, max = 1;
S.totals.forEach(function (x) { if (x && x.fish > max) max = x.fish; });
var bw = (W - gap * (n - 1)) / n, ph = H - top - bottom;
var out = '<svg class="pc-chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Улов по турах">' +
'<line x1="0" x2="' + W + '" y1="' + (top + ph) + '" y2="' + (top + ph) + '" class="ax"/>';
S.totals.forEach(function (x, i) {
var x0 = i * (bw + gap);
if (x) {
var hh = Math.max(x.fish > 0 ? 2 : 0, x.fish / max * ph);
out += '<rect x="' + x0 + '" y="' + (top + ph - hh) + '" width="' + bw + '" height="' + hh + '" rx="2" class="bar-t"><title>Тур ' + (i + 1) + ': ' + x.fish + '</title></rect>' +
'<text x="' + (x0 + bw / 2) + '" y="' + (top + ph - hh - 3) + '" class="val">' + x.fish + '</text>';
} else {
out += '<rect x="' + (x0 + 0.5) + '" y="' + (top + ph - 8) + '" width="' + (bw - 1) + '" height="8" rx="2" class="bar-wait"/>';
}
out += '<text x="' + (x0 + bw / 2) + '" y="' + (H - 6) + '" class="lbl">' + (i + 1) + '</text>';
});
return out + '</svg>';
}
function heatHtml(S) {
var max = S.heat.max || 1;
var bestAvg = -1, worstAvg = Infinity;
S.heat.rows.forEach(function (r) { if (r.avg != null) { if (r.avg > bestAvg) bestAvg = r.avg; if (r.avg < worstAvg) worstAvg = r.avg; } });
var head = '<div class="hm-row hm-axis"><span></span><span class="hm-axis__t" style="grid-column: 2 / span ' + S.rounds + '">Тури →</span><span></span></div>' +
'<div class="hm-row hm-head"><span class="hm-sec hm-sec--h" title="Сектор">Сек.</span>';
for (var i = 0; i < S.rounds; i++) head += '<span class="hm-cell hm-th">' + (i + 1) + '</span>';
head += '<span class="hm-avg">Сер.</span></div>';
var rows = S.heat.rows.map(function (r) {
var cells = '';
for (var i = 0; i < S.rounds; i++) {
var v = r.cells[i];
if (v == null) { cells += '<span class="hm-cell hm-empty"></span>'; continue; }
var k = v / max;
var bg = heatColor(k);
cells += '<span class="hm-cell" style="background:' + bg + ';color:' + (k > 0.55 ? '#fff' : 'var(--text)') + '" title="Сектор ' + r.sector + ', тур ' + (i + 1) + ': ' + v + '">' + v + '</span>';
}
var mark = r.avg === bestAvg ? ' hm-best' : r.avg === worstAvg ? ' hm-worst' : '';
return '<div class="hm-row"><span class="hm-sec"><span class="hm-sec__b">' + r.sector + '</span></span>' + cells +
'<span class="hm-avg' + mark + '">' + (r.avg != null ? r.avg.toFixed(1).replace('.', ',') : '—') + '</span></div>';
}).join('');
return '<section class="card pc-block"><h2 class="pc-h2">Карта секторів</h2>' +
'<p class="pc-legend hm-note"><b>Рядок — сектор, колонка — тур.</b> У клітинці — скільки риби спіймали в цьому секторі за тур (обидва береги разом). «Сер.» — середній улов на учасника за тур у секторі.</p>' +
'<div class="hm" style="--hm-n:' + S.rounds + '" role="img" aria-label="Карта секторів: улов по секторах і турах">' + head + rows + '</div>' +
'<div class="hm-scale"><span>мало</span><i style="background:linear-gradient(90deg,' + heatColor(0) + ',' + heatColor(0.5) + ',' + heatColor(1) + ')"></i><span>багато</span></div></section>';
}
state.pondTour = 'all';
function pondHtml(S) {
var rows = S.heat.rows, bySec = {};
rows.forEach(function (r) { bySec[r.sector] = r; });
var N = Math.max(+(state.payload && state.payload.sectors) || 0, rows.reduce(function (m, r) { return Math.max(m, r.sector); }, 0));
var half = Math.ceil(N / 2);
var split = state.payload && state.payload.sectorsSplit;
if (split && +split[0] + +split[1] === N) half = +split[1];
var cols = Math.max(half, N - half);
var tour = state.pondTour;
if (tour !== 'all' && !S.totals[tour]) tour = state.pondTour = 'all';
var val = function (r) {
if (!r) return null;
if (tour === 'all') return r.avg;
var v = r.cells[tour];
return v == null ? null : v;
};
var max = 0, min = Infinity;
for (var s1 = 1; s1 <= N; s1++) { var v1 = val(bySec[s1]); if (v1 != null) { max = Math.max(max, v1); min = Math.min(min, v1); } }
var fmtV = function (v) { return tour === 'all' ? v.toFixed(1).replace('.', ',') : String(v); };
var tile = function (sec) {
var r = bySec[sec], v = val(r);
if (v == null) return '<div class="pond-sec is-empty"><b>' + sec + '</b><span>—</span></div>';
var k = max > min ? (v - min) / (max - min) : 0.5;
var light = k > 0.55;
var tag = v === max && max > min ? ' is-top' : v === min && max > min ? ' is-low' : '';
return '<div class="pond-sec' + tag + '" style="background:' + heatColor(k) + ';color:' + (light ? '#fff' : 'var(--text)') + '" title="Сектор ' + sec + ': ' + fmtV(v) + '">' +
'<b>' + sec + '</b><span>' + fmtV(v) + '</span></div>';
};
var top = '', bottom = '';
for (var i = N; i > half; i--) top += tile(i);
for (var j = 1; j <= half; j++) bottom += tile(j);
var chips = '<button type="button" class="pond-chip" data-pond="all" aria-pressed="' + (tour === 'all') + '">Усі тури</button>' +
S.totals.map(function (x, i) {
return '<button type="button" class="pond-chip" data-pond="' + i + '" aria-pressed="' + (tour === i) + '"' + (x ? '' : ' disabled') + '>' + (i + 1) + '</button>';
}).join('');
var caption = tour === 'all'
? 'Колір і число — середній улов на учасника за тур у секторі за весь турнір.'
: 'Тур ' + (tour + 1) + ': скільки риби спіймали в секторі (обидва учасники разом).';
return '<section class="card pc-block"><h2 class="pc-h2">Карта водойми</h2>' +
'<div class="pond-chips" role="group" aria-label="Тур для карти">' + chips + '</div>' +
'<div class="pond" style="--pond-n:' + cols + '" role="img" aria-label="Карта водойми: ' + caption + '">' +
(top ? '<div class="pond-row pond-row--top">' + top + '</div>' : '') +
'<div class="pond-water"><span>водойма</span></div>' +
(bottom ? '<div class="pond-row">' + bottom + '</div>' : '') +
'</div><p class="pc-legend">' + caption + ' <span class="pond-key"><i class="is-top"></i>найкращий <i class="is-low"></i>найслабший</span></p></section>';
}
document.addEventListener('click', function (e) {
var b = e.target.closest && e.target.closest('[data-pond]');
if (!b || b.disabled) return;
var v = b.getAttribute('data-pond');
state.pondTour = v === 'all' ? 'all' : +v;
var wrap = document.getElementById('pondWrap'), S = tournamentStats();
if (wrap && S && S.heat) {
wrap.innerHTML = pondHtml(S);
var cur = wrap.querySelector('[data-pond="' + v + '"]');
if (cur) cur.focus();
}
});
function heatColor(k) {
k = Math.max(0, Math.min(1, k));
var a = [238, 246, 252], b = [111, 168, 220], c = [13, 63, 107];
var from = k < 0.5 ? a : b, to = k < 0.5 ? b : c, t = k < 0.5 ? k * 2 : (k - 0.5) * 2;
return 'rgb(' + from.map(function (v, i) { return Math.round(v + (to[i] - v) * t); }).join(',') + ')';
}
function placeSvg(places, players) {
var n = places.length, W = 320, H = 130, top = 12, bottom = 22, left = 22, right = 8, pad = 10;
var maxP = Math.max(players, 2);
var x = function (i) { return left + pad + (n > 1 ? i * (W - left - right - pad) / (n - 1) : (W - left - right - pad) / 2); };
var y = function (p) { return top + (p - 1) / (maxP - 1) * (H - top - bottom); };
var out = '<svg class="pc-chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Місце після кожного туру: ' + places.join(', ') + '">';
[1, Math.ceil(maxP / 2), maxP].forEach(function (p) {
out += '<line x1="' + left + '" x2="' + (W - right) + '" y1="' + y(p) + '" y2="' + y(p) + '" class="grid"/>' +
'<text x="' + (left - 6) + '" y="' + (y(p) + 3) + '" class="lbl lbl-y">' + p + '</text>';
});
out += '<polyline points="' + places.map(function (p, i) { return x(i).toFixed(1) + ',' + y(p).toFixed(1); }).join(' ') + '" class="place-line"/>';
places.forEach(function (p, i) {
out += '<circle cx="' + x(i) + '" cy="' + y(p) + '" r="3" class="place-dot"><title>Після туру ' + (i + 1) + ': ' + p + ' місце</title></circle>' +
'<text x="' + x(i) + '" y="' + (y(p) - 7) + '" class="val' + (i === n - 1 ? ' val-last' : '') + '">' + p + '</text>' +
'<text x="' + x(i) + '" y="' + (H - 6) + '" class="lbl">' + (i + 1) + '</text>';
});
return out + '</svg>';
}
function chartSvg(st) {
var n = st.tours.length, W = 320, H = 130, top = 14, bottom = 22, gap = 4;
var max = 1;
st.tours.forEach(function (x) { if (x.fish > max) max = x.fish; if (x.avg > max) max = x.avg; });
var bw = (W - gap * (n - 1)) / n, ph = H - top - bottom;
var y = function (v) { return top + ph - (v / max) * ph; };
var out = '<svg class="pc-chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Улов по турах">';
out += '<line x1="0" x2="' + W + '" y1="' + (top + ph) + '" y2="' + (top + ph) + '" class="ax"/>';
st.tours.forEach(function (x, i) {
var x0 = i * (bw + gap);
if (x.code) {
var hh = Math.max(x.fish > 0 ? 2 : 0, (x.fish / max) * ph);
out += '<rect x="' + x0 + '" y="' + (top + ph - hh) + '" width="' + bw + '" height="' + hh + '" rx="2" class="bar bar-' + x.code + '"><title>Тур ' + x.n + ': ' + x.fish + '</title></rect>';
out += '<text x="' + (x0 + bw / 2) + '" y="' + (top + ph - hh - 3) + '" class="val">' + x.fish + '</text>';
} else {
out += '<rect x="' + (x0 + 0.5) + '" y="' + (top + ph - 8) + '" width="' + (bw - 1) + '" height="8" rx="2" class="bar-wait"/>';
}
out += '<text x="' + (x0 + bw / 2) + '" y="' + (H - 6) + '" class="lbl">' + x.n + '</text>';
});
var pts = [];
st.tours.forEach(function (x, i) {
if (x.code && x.avg != null) pts.push((i * (bw + gap) + bw / 2).toFixed(1) + ',' + y(x.avg).toFixed(1));
});
if (pts.length > 1) out += '<polyline points="' + pts.join(' ') + '" class="avg-line"/>';
else if (pts.length === 1) {
var c = pts[0].split(',');
out += '<line x1="' + (+c[0] - bw / 2) + '" x2="' + (+c[0] + bw / 2) + '" y1="' + c[1] + '" y2="' + c[1] + '" class="avg-line"/>';
}
return out + '</svg>';
}
var PREFIX = '+380 ';
state.view = 'list';
state.regDone = null;
state.regTried = false;
state.regSending = false;
state.regPushed = false;
state.focusKey = null;
function regDeadline() {
var d = state.payload && state.payload.regDeadline ? new Date(state.payload.regDeadline) : null;
return d && !isNaN(d) ? d : null;
}
function regOpenNow() {
if (!(state.payload && state.payload.registration === true)) return false;
var d = regDeadline();
return !d || Date.now() < d.getTime();
}
/* src/js/70-reg-timer.js */
function pad2(n) { return (n < 10 ? '0' : '') + n; }
function fmtLeft(ms) {
var t = Math.max(0, Math.floor(ms / 1000));
var d = Math.floor(t / 86400), h = Math.floor(t % 86400 / 3600), m = Math.floor(t % 3600 / 60), sec = t % 60;
return (d ? d + ' д ' : '') + pad2(h) + ':' + pad2(m) + ':' + pad2(sec);
}
var timerId = null;
function kTimerHtml(ms) {
var t = Math.max(0, Math.floor(ms / 1000));
var d = Math.floor(t / 86400), h = Math.floor(t % 86400 / 3600), m = Math.floor(t % 3600 / 60), sec = t % 60;
var U = I18N.en ? { d: ['d', 'd'], h: ['h', 'h'], m: ['min', 'm'], s: ['s', 's'] } : { d: ['д', 'д'], h: ['год', 'г'], m: ['хв', 'хв'], s: ['с', 'с'] };
var parts = d ? [[d, U.d[0], U.d[1]], [h, U.h[0], U.h[1]], [pad2(m), U.m[0], U.m[1]]] : [[h, U.h[0], U.h[1]], [pad2(m), U.m[0], U.m[1]], [pad2(sec), U.s[0], U.s[1]]];
if (d) parts.push([pad2(sec), U.s[0], U.s[1], ' d-only']);
return '<span class="visually-hidden">' + (d ? d + ' д ' : '') + h + ' год ' + m + ' хв</span>' + parts.map(function (x, i) {
return '<span class="tt' + (i === 2 ? ' tt-3' : '') + (x[3] || '') + '" aria-hidden="true"><b>' + x[0] + '</b><span class="l-d">' + x[1] + '</span><span class="l-m">' + x[2] + '</span></span>';
}).join('');
}
var startTimerId = null;
function renderStartTimer() {
var el = document.getElementById('sTimer'), s = el && daysToStart();
if (!el || !s) { clearInterval(startTimerId); startTimerId = null; return; }
var left = s.at.getTime() - Date.now();
if (left <= 0) { clearInterval(startTimerId); startTimerId = null; renderKpis(); return; }
el.innerHTML = kTimerHtml(left);
if (!startTimerId) startTimerId = setInterval(renderStartTimer, 1000);
}
function renderTimer() {
renderStartTimer();
var d = regDeadline();
var on = !!d && regOpenNow() && (state.view === 'list' || state.view === 'reg');
reg.timer.hidden = !on;
if (!on) { clearInterval(timerId); timerId = null; return; }
var left = d.getTime() - Date.now();
if (left <= 0) { clearInterval(timerId); timerId = null; renderReg(); renderKpis(); return; }
reg.timerTxt.innerHTML = 'до кінця ' + fmtLeft(left).replace(/\d/g, '<span class="dg">$&</span>');
['kTimer', 'rTimer'].forEach(function (id) { var kt = document.getElementById(id); if (kt) kt.innerHTML = kTimerHtml(left); });
var sr = 'Реєстрація триває до ' + d.getDate() + ' ' + MONTHS[d.getMonth()] + ' ' +
d.toLocaleTimeString('uk-UA', { hour: '2-digit', minute: '2-digit' });
if (reg.timerSr.textContent !== sr) reg.timerSr.textContent = sr;
if (!timerId) timerId = setInterval(renderTimer, 1000);
}
setInterval(function () {
var d = regDeadline();
if (state.view === 'reg' && d && Date.now() >= d.getTime() && !reg.form.hidden && !state.regSending) renderReg();
}, 1000);
function renderReg() {
var isReg = state.view === 'reg';
var isList = state.view === 'list';
var html = document.documentElement;
html.classList.toggle('view-reg', isReg);
html.classList.toggle('view-card', state.view === 'card');
html.classList.remove('deep-wait');
html.classList.remove('home-wait');
html.classList.toggle('view-stats', state.view === 'stats');
html.classList.toggle('view-home', state.view === 'home');
if (HOME) HOME.root.hidden = state.view !== 'home';
var listHome = isList && hasHome();
html.classList.toggle('list-home', listHome);
var hb = document.querySelector('#heroBack span');
if (hb) hb.textContent = listHome ? 'Усі раунди' : 'Назад';
ts.root.hidden = state.view !== 'stats';
reg.root.hidden = !isReg;
pc.root.hidden = state.view !== 'card';
var showReg = isList && regOpenNow();
var showStats = isList && !showReg && statsReady();
var showSched = isList && !showReg && !showStats && !!schedSection();
var player = isList ? selectedPlayerName() : null;
var cardOn = !(state.payload && state.payload.showCard === false);
var showCard = cardOn && !!player && hasCardData(player);
var other = showReg || showStats || showSched;
var sbtn = document.getElementById('schedOpen');
if (sbtn) sbtn.hidden = !showSched;
reg.open.hidden = !showReg;
ts.open.hidden = !showStats;
pc.open.hidden = !showCard;
var pair = showCard ? cmpPair() : null;
pc.open.classList.toggle('is-cmp', !!pair);
pc.openText.textContent = pair ? (other ? 'Порівняти' : 'Порівняти учасників') : other ? 'Картка учасника' : 'Картка учасника · ' + player;
pc.open.classList.toggle('btn-primary', !other);
pc.open.classList.toggle('btn-secondary', other);
reg.bar.classList.toggle('two', other && showCard);
var showHomeBtn = isList && hasHome() && !other && !showCard;
var hbtn = document.getElementById('homeOpen');
if (hbtn) hbtn.hidden = !showHomeBtn;
var showBar = other || showCard || showHomeBtn;
reg.bar.hidden = !showBar;
reg.bar.classList.remove('solo');
html.classList.remove('has-partner-solo');
reg.live.hidden = !showReg;
renderTimer();
html.classList.toggle('has-regbar', showBar);
if (typeof v2 !== 'undefined' && v2) renderChrome();
renderLeagueNav();
if (!isReg) return;
var ev = (state.payload && state.payload.event) || {};
var line = [ev.title, ev.subtitle].filter(Boolean).join(' • ');
reg.event.textContent = line;
reg.event.hidden = !line;
document.title = 'Реєстрація | Trout Master';
var closed = !state.regDone && !!state.payload && !regOpenNow();
reg.form.hidden = !!state.regDone || closed;
reg.done.hidden = !state.regDone;
reg.closed.hidden = !closed;
if (state.regDone) {
reg.doneText.innerHTML = '<strong>' + esc(state.regDone.name) + '</strong>, ви в списку учасників' +
(state.regDone.number ? ' під номером ' + esc(state.regDone.number) : '') + '.';
}
}
function tgBack(show) {
var tg = window.Telegram && window.Telegram.WebApp;
if (!tg || !tg.BackButton) return;
try {
if (!tg.isVersionAtLeast('6.1')) return;
tg.BackButton.offClick(goBack);
if (show) { tg.BackButton.onClick(goBack); tg.BackButton.show(); } else tg.BackButton.hide();
} catch (e) {   }
}
var stuckFrame = 0;
function markStuckHeads() {
stuckFrame = 0;
var tbar = IN_TG ? document.querySelector('.topbar') : null;
var capTop = tbar ? parseFloat(getComputedStyle(tbar).paddingTop) || 0 : 0;
[].forEach.call(document.querySelectorAll('.pcard .pc-tour--head, .tg .rk-head, .tg .plist-head, .tg .tgrid-hd, .lb-sticky'), function (hd) {
if (!hd.offsetParent) return;
var prev = hd.previousElementSibling, natural;
if (prev && prev.offsetParent) natural = prev.getBoundingClientRect().bottom + (parseFloat(getComputedStyle(prev).marginBottom) || 0);
else { var par = hd.parentElement; natural = par.getBoundingClientRect().top + (parseFloat(getComputedStyle(par).borderTopWidth) || 0) + (parseFloat(getComputedStyle(par).paddingTop) || 0); }
var r = hd.getBoundingClientRect().top;
hd.classList.toggle('is-stuck', r > natural + 0.5);
if (IN_TG) hd.classList.toggle('over-cap', r >= capTop + 11.5);
});
if (IN_TG && state.view === 'reg' && reg.form.offsetParent) {
reg.form.classList.toggle('over-cap', reg.form.getBoundingClientRect().top >= capTop + 11.5);
}
}
window.addEventListener('scroll', function () { if (!stuckFrame) stuckFrame = requestAnimationFrame(markStuckHeads); }, { passive: true });
var formLift = { spacer: 0 };
function setFormSpacer(px) {
formLift.spacer = Math.max(0, Math.ceil(px));
var m = document.querySelector('.main');
if (m) m.style.paddingBottom = formLift.spacer ? 'calc(' + formLift.spacer + 'px + 112px)' : '';
}
function liftForm() {
if (state.view !== 'reg' || window.innerWidth >= 980 || reg.form.hidden || !reg.form.offsetParent) return;
var tgTop = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--tg-top')) || 0;
if (IN_TG) {
var tb = document.querySelector('.topbar');
tgTop = tb ? parseFloat(getComputedStyle(tb).paddingTop) || 0 : 0;
}
var target = reg.form.getBoundingClientRect().top + window.scrollY - (tgTop + 12);
var room = document.documentElement.scrollHeight - window.innerHeight;
if (target > room) setFormSpacer(formLift.spacer + target - room);
var smooth = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
try { window.scrollTo({ top: target, behavior: smooth ? 'smooth' : 'auto' }); } catch (e) { window.scrollTo(0, target); }
}
reg.name.addEventListener('focus', function () {
liftForm();
setTimeout(liftForm, 350);
});
function setView(v) {
if (state.view === v) return;
state.view = v;
if (v !== 'card' && state.cardPending) { state.cardPending = false; state.wantPlayer = null; }
if (v !== 'card') { countedCard = ''; state.cmpOpen = false; }
if (v !== 'stats') { grownStats = false; state.rulesOpen = false; }
if (formLift.spacer) setFormSpacer(0);
renderReg();
tgBack(v !== rootView());
window.scrollTo(0, 0);
if (v === 'stats') {
renderStats();
var hs = document.getElementById('tsTitle');
if (hs) { try { hs.focus({ preventScroll: true }); } catch (e) { hs.focus(); } }
} else if (v === 'card') {
renderCard();
var h = document.getElementById('pcTitle');
if (h) { try { h.focus({ preventScroll: true }); } catch (e) { h.focus(); } }
} else if (v === 'home') {
renderHome();
renderStatus(false);
var ht = document.getElementById('homeTitle');
if (ht && state.payload) { try { ht.focus({ preventScroll: true }); } catch (e) {   } }
} else if (v === 'reg') {
renderHeader();
try { reg.title.focus({ preventScroll: true }); } catch (e) { reg.title.focus(); }
if (!DEMO && state.payload) load();
} else {
renderHeader();
renderBoard();
el.tabs._seg = null; slideTabs();
revealFocusRow();
}
}
function goReg() {
if (state.view === 'reg') return;
state.regDone = null;
state.regPushed = true;
try { history.pushState({ tmView: 'reg' }, '', IN_TG ? location.href : SITE_ROOT + '#register'); } catch (e) { state.regPushed = false; }
setView('reg');
}
function goCard() {
if (state.view === 'card') return;
state.regPushed = true;
var nm = selectedPlayerName(), dpc = nm && drawData() ? drawData().players.find(function (x) { return normName(x.name) === normName(nm); }) : null;
try { history.pushState({ tmView: 'card' }, '', IN_TG ? location.href : viewHash(dpc ? 'p' + dpc.n : null)); } catch (e) { state.regPushed = false; }
setView('card');
}
function goStats() {
if (state.view === 'stats' && state.rulesOpen) { state.rulesOpen = false; renderStats(); renderChrome(); window.scrollTo(0, 0); return; }
if (state.view === 'stats') return;
state.regPushed = true;
try { history.pushState({ tmView: 'stats' }, '', IN_TG ? location.href : viewHash('stats')); } catch (e) { state.regPushed = false; }
setView('stats');
}
function goList() {
if (state.view === 'list') return;
if (state.regPushed && history.state && history.state.tmView === state.view) { history.back(); return; }
try { history.replaceState({ tmView: 'list', round: HOME.n || null }, '', IN_TG ? location.href : viewHash(null)); } catch (e) {   }
setView('list');
}
window.addEventListener('hashchange', function () {
if (takeHashPlayer()) return;
if (location.hash !== '#register' || state.view === 'reg') return;
state.regDone = null;
state.regPushed = false;
try { history.replaceState({ tmView: 'reg' }, '', location.href); } catch (e) {   }
setView('reg');
});
document.addEventListener('tm-tg-ready', function () { if (state.view !== rootView()) tgBack(true); });
/* src/js/80-telegram.js */
(function pullToRefresh() {
if (!IN_TG) return;
var GO = 72, MAX = 110, COOLDOWN = 3000;
var ind = null, sy = 0, sx = 0, dy = 0, on = false, decided = false, armed = false, busy = false, lastAt = 0;
function indicator() {
if (ind) return ind;
ind = document.createElement('div');
ind.className = 'ptr';
ind.setAttribute('aria-hidden', 'true');
ind.innerHTML = '<svg class="ptr__arrow" viewBox="0 0 24 24"><path d="M12 5v13M6 12l6 6 6-6"/></svg><span class="ptr__spin"></span>';
document.body.appendChild(ind);
return ind;
}
function paint(d) {
var i = indicator(), k = Math.min(d, MAX) / MAX;
i.classList.add('is-dragging');
i.style.opacity = String(Math.min(1, k * 1.8));
i.style.transform = 'translate(-50%, ' + (Math.min(d, MAX) * 0.55 - 44) + 'px) rotate(' + (armed ? 180 : 0) + 'deg)';
var nowArmed = d >= GO;
if (nowArmed !== armed) {
armed = nowArmed;
i.classList.toggle('is-armed', armed);
i.style.transform = 'translate(-50%, ' + (Math.min(d, MAX) * 0.55 - 44) + 'px) rotate(' + (armed ? 180 : 0) + 'deg)';
if (armed) try { window.Telegram.WebApp.HapticFeedback.selectionChanged(); } catch (e) {   }
}
}
function hide() {
if (!ind) return;
ind.classList.remove('is-dragging', 'is-armed', 'is-busy');
ind.style.opacity = '0';
ind.style.transform = 'translate(-50%, -44px)';
}
function refresh() {
var i = indicator();
busy = true; lastAt = Date.now();
i.classList.remove('is-dragging', 'is-armed');
i.classList.add('is-busy');
i.style.opacity = '1';
i.style.transform = 'translate(-50%, 16px)';
try { window.Telegram.WebApp.HapticFeedback.impactOccurred('light'); } catch (e) {   }
var t0 = Date.now();
if (!state.loading) load();
var iv = setInterval(function () {
if (state.loading || Date.now() - t0 < 700) return;
clearInterval(iv);
busy = false;
try { window.Telegram.WebApp.HapticFeedback.notificationOccurred(state.error ? 'error' : 'success'); } catch (e) {   }
hide();
}, 100);
}
document.addEventListener('touchstart', function (e) {
if (busy || e.touches.length !== 1 || (window.scrollY || document.documentElement.scrollTop) > 0) return;
if (document.querySelector('.mapsheet:not([hidden])')) return;
var t = e.touches[0];
if (t.clientX <= 28) return;
on = true; decided = false; armed = false; sy = t.clientY; sx = t.clientX; dy = 0;
}, { passive: true });
document.addEventListener('touchmove', function (e) {
if (!on) return;
var t = e.touches[0], my = t.clientY - sy, mx = t.clientX - sx;
if (!decided) {
if (Math.abs(my) < 8 && Math.abs(mx) < 8) return;
decided = true;
if (my <= 0 || Math.abs(mx) > Math.abs(my) || (window.scrollY || 0) > 0) { on = false; return; }
}
dy = Math.max(0, my);
if (e.cancelable) e.preventDefault();
paint(dy);
}, { passive: false });
document.addEventListener('touchend', function () {
if (!on) return;
on = false;
if (decided && dy >= GO && Date.now() - lastAt > COOLDOWN) refresh(); else hide();
armed = false;
}, { passive: true });
document.addEventListener('touchcancel', function () { if (on) { on = false; if (!busy) hide(); } }, { passive: true });
})();
(function edgeSwipeBack() {
if (!IN_TG) return;
var EDGE = 28, GO = 72, MAX = 96;
var ind = null, sx = 0, sy = 0, dx = 0, on = false, decided = false, armed = false;
function indicator() {
if (ind) return ind;
ind = document.createElement('div');
ind.className = 'swipe-back';
ind.setAttribute('aria-hidden', 'true');
ind.innerHTML = '<svg viewBox="0 0 24 24"><path d="M15 6l-6 6 6 6"/></svg>';
document.body.appendChild(ind);
return ind;
}
function paint(x, y) {
var i = indicator(), k = Math.min(x, MAX) / MAX;
i.classList.add('is-dragging');
i.style.top = y + 'px';
i.style.transform = 'translate(' + (Math.min(x, MAX) * 0.6 - 44) + 'px, -50%) scale(' + (0.6 + 0.4 * k) + ')';
i.style.opacity = String(Math.min(1, k * 1.6));
var nowArmed = x >= GO;
if (nowArmed !== armed) {
armed = nowArmed;
i.classList.toggle('is-armed', armed);
if (armed) try { window.Telegram.WebApp.HapticFeedback.selectionChanged(); } catch (e) {   }
}
}
function reset() {
on = decided = armed = false; dx = 0;
if (ind) { ind.classList.remove('is-armed', 'is-dragging'); ind.style.opacity = '0'; ind.style.transform = 'translate(-44px, -50%) scale(0.6)'; }
}
document.addEventListener('touchstart', function (e) {
if (state.view === rootView() || e.touches.length !== 1) return;
if (document.querySelector('.mapsheet:not([hidden])')) return;
var t = e.touches[0];
if (t.clientX > EDGE) return;
on = true; decided = false; sx = t.clientX; sy = t.clientY; dx = 0;
}, { passive: true });
document.addEventListener('touchmove', function (e) {
if (!on) return;
var t = e.touches[0], mx = t.clientX - sx, my = t.clientY - sy;
if (!decided) {
if (Math.abs(mx) < 8 && Math.abs(my) < 8) return;
decided = true;
if (mx <= 0 || Math.abs(my) > Math.abs(mx)) { on = false; return; }
}
dx = Math.max(0, mx);
if (e.cancelable) e.preventDefault();
paint(dx, t.clientY);
}, { passive: false });
function end() {
if (!on) return;
var go = decided && dx >= GO;
reset();
if (go) goBack();
}
document.addEventListener('touchend', end, { passive: true });
document.addEventListener('touchcancel', function () { reset(); }, { passive: true });
})();
var LS_AUTO = 'tm:autoSel';
function isMine(name) {
var n = normName(name);
return (state.myNames || []).some(function (x) { return normName(x) === n; });
}
function applyMyNames(names) {
state.myNames = names.slice();
var done = store.get(LS_AUTO, []);
if (state.selFromLink) { names.forEach(function (n) { if (done.indexOf(n) === -1) done.push(n); }); store.set(LS_AUTO, done.slice(-50)); return; }
if (state.legacyMulti && names.length) {
state.legacyMulti = false;
names.forEach(function (n) { if (done.indexOf(n) === -1) done.push(n); });
store.set(LS_AUTO, done.slice(-50));
if (!state.selected.has(names[0])) { selectOnly(names[0]); if (state.models.length) renderBoard(); }
return;
}
var pick = null;
names.forEach(function (n) {
if (done.indexOf(n) !== -1) return;
done.push(n);
if (!pick) pick = n;
});
store.set(LS_AUTO, done.slice(-50));
if (!pick || state.selected.has(pick)) return;
selectOnly(pick);
if (state.models.length) renderBoard();
}
function whoAmI() {
var tg = window.Telegram && window.Telegram.WebApp;
if (DEMO || !tg || !tg.initData) return;
fetch(API, {
method: 'POST',
headers: { 'Content-Type': 'text/plain;charset=utf-8' },
body: JSON.stringify({ action: 'whoami', tg: tg.initData })
}).then(function (r) { return r.ok ? r.json() : null; })
.then(function (res) {
if (res && res.ok && res.canWrite === true) state.canWrite = true;
if (res && res.ok && Array.isArray(res.names)) { applyMyNames(res.names); renderPay(); }
nbarReady();
})
.catch(function () { nbarReady();   });
}
document.addEventListener('tm-tg-ready', whoAmI);
function deviceId() {
var id = store.get('tm:vid', null);
if (typeof id !== 'string' || !/^[a-z0-9]{8,40}$/.test(id)) {
id = '';
try {
var b = new Uint8Array(12);
crypto.getRandomValues(b);
for (var i = 0; i < b.length; i++) id += ('0' + b[i].toString(16)).slice(-2);
} catch (e) {
while (id.length < 24) id += Math.random().toString(36).slice(2);
id = id.slice(0, 24);
}
store.set('tm:vid', id);
}
return id;
}
function webVisit() {
if (DEMO || IN_TG) return;
var id = deviceId();
try {
fetch(API, {
method: 'POST',
headers: { 'Content-Type': 'text/plain;charset=utf-8' },
body: JSON.stringify({ action: 'visit', vid: id }),
keepalive: true
}).catch(function () {   });
} catch (e) {   }
}
setTimeout(webVisit, 2500);
var LS_WRITE = 'tm:writeOk';
function tgApp() { return window.Telegram && window.Telegram.WebApp; }
function canOfferNotify() {
var tg = tgApp();
if (DEMO || !tg || !tg.initData || typeof tg.requestWriteAccess !== 'function') return false;
try { if (!tg.isVersionAtLeast('6.9')) return false; } catch (e) { return false; }
var u = tg.initDataUnsafe && tg.initDataUnsafe.user;
if (u && u.allows_write_to_pm) return false;
return !state.canWrite && !store.get(LS_WRITE, false);
}
function renderNotify(mode) {
var nb = $('regNotify'), ok = $('regNotifyOk'), toList = $('regToList');
nb.hidden = mode !== 'offer';
ok.hidden = mode !== 'ok';
toList.classList.remove('btn-primary');
toList.classList.add('btn-secondary');
}
function sendWriteAccess(granted) {
var tg = tgApp();
if (!tg || !tg.initData) return;
fetch(API, {
method: 'POST',
headers: { 'Content-Type': 'text/plain;charset=utf-8' },
body: JSON.stringify({ action: 'writeAccess', tg: tg.initData, granted: granted })
}).catch(function () {   });
}
$('regNotifyBtn').addEventListener('click', function () {
var tg = tgApp();
if (!tg) return;
try {
tg.requestWriteAccess(function (granted) {
if (granted) {
state.canWrite = true;
store.set(LS_WRITE, true);
renderNotify('ok');
sendWriteAccess(true);
} else {
renderNotify('none');
}
});
} catch (e) { renderNotify('none'); }
});
function trackPartner(name) {
if (DEMO || !name) return;
var tg = tgApp();
var body = JSON.stringify({
action: 'pclick', partner: name,
dev: window.matchMedia && window.matchMedia('(min-width: 980px)').matches ? 'Комп' : 'Телефон',
vid: deviceId(), tg: (IN_TG && tg && tg.initData) || ''
});
try {
fetch(API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: body, keepalive: true })
.catch(function () {   });
} catch (e) {   }
}
['chatWeb', 'regChat', 'chatHome'].forEach(function (id) {
var a = document.getElementById(id);
if (!a) return;
a.addEventListener('click', function (e) {
var tg = tgApp();
if (!IN_TG || !tg || typeof tg.openTelegramLink !== 'function') return;
e.preventDefault();
tg.openTelegramLink(a.href);
});
});
(function () {
['partner', 'partnerWeb', 'partnerHome'].forEach(function (id) {
var a = document.getElementById(id);
if (!a) return;
a.addEventListener('click', function (e) {
trackPartner(a.getAttribute('data-partner'));
var tg = tgApp();
if (!IN_TG || !tg || typeof tg.openTelegramLink !== 'function') return;
e.preventDefault();
try { tg.HapticFeedback && tg.HapticFeedback.impactOccurred('light'); } catch (er) {   }
tg.openTelegramLink(a.href);
});
});
})();
(function () {
var f = document.getElementById('siteFoot'), root = document.documentElement, raf = 0;
if (!f) return;
var check = function () {
raf = 0;
var barTop = innerHeight;
[document.getElementById('regbar'), document.querySelector('.view-card .pc-storybar'), document.getElementById('tabbar')].forEach(function (bar) {
if (!bar || bar.hidden || !bar.offsetHeight) return;
barTop = Math.min(barTop, bar.getBoundingClientRect().top + 24);
});
root.classList.toggle('foot-in', f.getBoundingClientRect().top < barTop);
};
var on = function () { if (!raf) raf = requestAnimationFrame(check); };
window.addEventListener('scroll', on, { passive: true });
window.addEventListener('resize', on);
if (window.ResizeObserver) new ResizeObserver(on).observe(document.body);
on();
})();
(function () {
var f = document.getElementById('siteFoot');
if (!f) return;
var y = document.getElementById('footYear');
if (y) y.textContent = String(Math.max(2026, new Date().getFullYear()));
f.addEventListener('click', function (e) {
var a = e.target.closest && e.target.closest('a[href]');
if (!a) return;
if (a.hasAttribute('data-partner')) trackPartner(a.getAttribute('data-partner'));
var tg = tgApp();
if (!IN_TG || !tg) return;
if (/^https:\/\/t\.me\//.test(a.href) && typeof tg.openTelegramLink === 'function') { e.preventDefault(); tg.openTelegramLink(a.href); }
else if (/^https?:/.test(a.href) && typeof tg.openLink === 'function') { e.preventDefault(); tg.openLink(a.href); }
});
})();
var LS_NBAR = 'tm:nbarHideUntil', LS_NBAR_REG = 'tm:nbarRegHideUntil', nbarOk = false;
function nbarIsReg() { return !!(state.myNames && state.myNames.length); }
function nbarSnooze() {
if (nbarIsReg()) store.set(LS_NBAR_REG, Date.now() + 2 * 864e5);
else store.set(LS_NBAR, Date.now() + 14 * 864e5);
}
function nbarReady() { nbarOk = true; renderNbar(); }
function renderNbar() {
var el = $('nbar');
if (!el || el.classList.contains('is-done')) return;
var isReg = nbarIsReg();
var hideUntil = Number(store.get(isReg ? LS_NBAR_REG : LS_NBAR, 0)) || 0;
el.hidden = !(nbarOk && IN_TG && canOfferNotify() && Date.now() > hideUntil);
el.classList.toggle('nbar--reg', isReg);
var txt = isReg
? '<b>Ви в списку учасників</b><small>Увімкніть сповіщення — надішлемо жеребкування, нагадування й ваші результати</small>'
: '<b>Результати — у Telegram</b><small>Бот напише ваше місце й підсумки після турніру</small>';
if ($('nbarTxt').getAttribute('data-k') !== String(isReg)) { $('nbarTxt').innerHTML = txt; $('nbarTxt').setAttribute('data-k', String(isReg)); }
$('nbarGo').textContent = isReg ? 'Увімкнути сповіщення' : 'Отримувати результати';
}
$('nbarX').addEventListener('click', function () {
nbarSnooze();
renderNbar();
});
$('nbarGo').addEventListener('click', function () {
var tg = tgApp();
if (!tg) return;
try {
tg.requestWriteAccess(function (granted) {
if (granted) {
state.canWrite = true;
store.set(LS_WRITE, true);
sendWriteAccess(true);
var el = $('nbar');
el.classList.add('is-done');
$('nbarTxt').innerHTML = nbarIsReg()
? '<b>🔔 Готово!</b><small>Жеребкування, нагадування й результати прийдуть у Telegram</small>'
: '<b>🔔 Готово!</b><small>Результати прийдуть у Telegram</small>';
setTimeout(function () { el.hidden = true; el.classList.remove('is-done'); $('nbarTxt').removeAttribute('data-k'); }, 2600);
} else {
nbarSnooze();
renderNbar();
}
});
} catch (e) {   }
});
window.addEventListener('popstate', function (e) {
if (takeHashPlayer()) return;
if (e.state && e.state.tmView === 'home') { HOME.pushed = false; HOME.sec = e.state.sec || secOfPath(location.pathname) || 'tours'; showHome(); return; }
if (hasHome() && (!e.state || !e.state.tmView) && !location.hash && !ROUND_PATH_RE.test(location.pathname)) { HOME.pushed = false; HOME.sec = secOfPath(location.pathname) || 'tours'; showHome(); return; }
if (e.state && e.state.tmView === 'list' && hasHome()) {
var want = e.state.round || null;
if (want !== HOME.n) { if (want) enterArchive(want); else leaveArchive(); renderAll(); }
}
var v = e.state && /^(reg|card|stats)$/.test(e.state.tmView) ? e.state.tmView : 'list';
if (v === 'card' && !selectedPlayerName()) v = 'list';
if (v === 'list') state.regPushed = false;
setView(v);
});
function revealFocusRow() {
if (!state.focusKey || state.view !== 'list') return;
var rows = el.board.querySelectorAll('[data-key]');
for (var i = 0; i < rows.length; i++) {
if (rows[i].getAttribute('data-key') === state.focusKey) {
rows[i].scrollIntoView({ block: 'center' });
state.focusKey = null;
return;
}
}
}
/* src/js/85-reg-form.js */
function localDigits(raw) {
var v = String(raw || '');
var d = v.replace(/\D/g, '');
if (/^\s*\+/.test(v)) {
if (d.indexOf('380') === 0) d = d.slice(3);
else d = d.replace(/^3?8?0?/, '');
} else if (d.indexOf('380') === 0 && d.length >= 12) d = d.slice(3);
else if (d.indexOf('80') === 0 && d.length >= 11) d = d.slice(2);
else if (d.charAt(0) === '0' && d.length >= 10) d = d.slice(1);
return d.slice(0, 9);
}
function formatLocal(d) {
var parts = [d.slice(0, 2), d.slice(2, 5), d.slice(5, 7), d.slice(7, 9)].filter(Boolean);
return PREFIX + parts.join(' ');
}
function caretAfter(formatted, k) {
if (k <= 0) return PREFIX.length;
var seen = 0;
for (var i = PREFIX.length; i < formatted.length; i++) {
if (/\d/.test(formatted.charAt(i)) && ++seen === k) return i + 1;
}
return formatted.length;
}
function applyMask(keepCaret) {
var inp = reg.phone;
var raw = inp.value;
var atEnd = inp.selectionStart == null || inp.selectionStart >= raw.length;
var d = localDigits(raw);
var before = 0;
if (keepCaret && !atEnd) {
var all = raw.replace(/\D/g, '').length;
var head = raw.slice(0, inp.selectionStart).replace(/\D/g, '').length;
before = Math.max(0, Math.min(d.length, head - (all - d.length)));
}
var out = formatLocal(d);
if (inp.value !== out) inp.value = out;
var pos = keepCaret && !atEnd ? caretAfter(out, before) : out.length;
try { if (document.activeElement === inp) inp.setSelectionRange(pos, pos); } catch (e) {   }
}
reg.phone.addEventListener('focus', function () {
var empty = !localDigits(reg.phone.value);
if (empty) reg.phone.value = PREFIX;
setTimeout(function () {
var inp = reg.phone;
if (document.activeElement !== inp) return;
try {
if (empty) inp.setSelectionRange(inp.value.length, inp.value.length);
else if (inp.selectionStart < PREFIX.length && inp.selectionEnd <= PREFIX.length) inp.setSelectionRange(PREFIX.length, PREFIX.length);
} catch (e) {   }
}, 0);
});
reg.phone.addEventListener('blur', function () {
if (!localDigits(reg.phone.value)) reg.phone.value = '';
if (state.regTried) validate(false);
});
reg.phone.addEventListener('keydown', function (e) {
var a = reg.phone.selectionStart, b = reg.phone.selectionEnd;
if (e.key === 'Backspace' && a === b && a <= PREFIX.length) { e.preventDefault(); return; }
if (e.key === 'Backspace' && a === b && reg.phone.value.charAt(a - 1) === ' ') {
try { reg.phone.setSelectionRange(a - 1, a - 1); } catch (x) {   }
}
if (e.key === 'Delete' && b <= PREFIX.length - 1) e.preventDefault();
});
reg.phone.addEventListener('input', function () {
applyMask(true);
if (state.regTried) validate(false);
});
reg.name.addEventListener('input', function () { if (state.regTried) validate(false); });
reg.name.addEventListener('blur', function () {
reg.name.value = reg.name.value.replace(/\s+/g, ' ').trim();
if (state.regTried) validate(false);
});
var WORD_RE = /^[A-Za-zЀ-ӿ]+(?:[-'’ʼ][A-Za-zЀ-ӿ]+)*$/;
function nameError(v) {
var s = String(v).replace(/\s+/g, ' ').trim();
if (!s) return 'Вкажіть прізвище та ім’я.';
var words = s.split(' ');
if (!words.every(function (w) { return WORD_RE.test(w); })) return 'Використовуйте лише літери, дефіс та апостроф.';
if (words.length < 2 || words.some(function (w) { return w.length < 2; })) return 'Вкажіть і прізвище, і ім’я, наприклад: Шевченко Тарас.';
if (words.length > 4 || s.length > 60) return 'Задовге ім’я. Вкажіть лише прізвище та ім’я.';
return '';
}
function phoneError(v) {
var d = localDigits(v);
if (!d) return 'Вкажіть номер телефону.';
if (d.charAt(0) === '0') return 'Перевірте номер: після +380 не може йти 0.';
if (d.length < 9) return 'Номер неповний: після +380 потрібно ввести 9 цифр.';
return '';
}
function normalizeName(v) {
return String(v || '').replace(/[\u2018\u2019\u02BC`]/g, '\u2019').replace(/\s+/g, ' ').trim().split(' ').map(function (w) {
if (w !== w.toLowerCase() && w !== w.toUpperCase()) return w;
return w.toLowerCase().replace(/(^|[-\u2019'])(\S)/g, function (m, x, y) { return x + y.toUpperCase(); });
}).join(' ');
}
function setFieldError(inp, box, msg) {
box.textContent = msg;
box.hidden = !msg;
if (msg) inp.setAttribute('aria-invalid', 'true'); else inp.removeAttribute('aria-invalid');
}
function validate(focus) {
var ne = nameError(reg.name.value);
var pe = phoneError(reg.phone.value);
setFieldError(reg.name, reg.nameErr, ne);
setFieldError(reg.phone, reg.phoneErr, pe);
if (focus) { if (ne) reg.name.focus(); else if (pe) reg.phone.focus(); }
return !ne && !pe;
}
function updateRegReady() {
var ok = !nameError(reg.name.value) && !phoneError(reg.phone.value);
reg.submit.classList.toggle('is-idle', !ok);
}
reg.form.addEventListener('input', updateRegReady);
reg.name.addEventListener('blur', updateRegReady);
reg.phone.addEventListener('blur', updateRegReady);
updateRegReady();
function showAlert(msg) {
reg.alert.textContent = msg || '';
reg.alert.hidden = !msg;
}
function setSending(on) {
state.regSending = on;
reg.submit.disabled = on;
reg.form.setAttribute('aria-busy', String(on));
reg.name.readOnly = on;
reg.phone.readOnly = on;
reg.submit.classList.toggle('is-loading', on);
reg.submit.querySelector('.btn__text').textContent = on ? 'Надсилаємо…' : 'Підтвердити реєстрацію';
}
function sendRegistration(body) {
if (DEMO) {
return new Promise(function (res) { setTimeout(function () { res({ ok: true, number: 0, name: body.name }); }, 600); });
}
var ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, 30000) : null;
return fetch(API, {
method: 'POST',
headers: { 'Content-Type': 'text/plain;charset=utf-8' },
body: JSON.stringify(body),
signal: ctrl ? ctrl.signal : undefined
}).then(function (r) {
if (!r.ok) throw new Error('status ' + r.status);
return r.json();
}).finally(function () { if (timer) clearTimeout(timer); });
}
reg.form.addEventListener('submit', function (e) {
e.preventDefault();
if (state.regSending) return;
state.regTried = true;
showAlert('');
reg.name.value = reg.name.value.replace(/\s+/g, ' ').trim();
if (!validate(true)) return;
var body = {
action: 'register',
name: normalizeName(reg.name.value),
phone: '+380' + localDigits(reg.phone.value),
website: reg.form.elements.website.value,
tg: (window.Telegram && window.Telegram.WebApp && window.Telegram.WebApp.initData) || ''
};
setSending(true);
sendRegistration(body)
.then(function (res) {
if (!res || res.ok !== true) {
var msg = (res && res.error) || 'Не вдалося зареєструватися. Спробуйте ще раз.';
if (res && res.code === 'name') setFieldError(reg.name, reg.nameErr, msg);
else if (res && res.code === 'phone') setFieldError(reg.phone, reg.phoneErr, msg);
else showAlert(msg);
if (res && res.code === 'closed' && state.payload) { state.payload.registration = false; renderReg(); }
return;
}
var name = res.name || body.name;
state.regDone = { name: name, number: res.number };
selectOnly(name);
var auto = store.get(LS_AUTO, []);
if (auto.indexOf(name) === -1) { auto.push(name); store.set(LS_AUTO, auto.slice(-50)); }
state.focusKey = name;
reg.form.reset();
updateRegReady();
state.regTried = false;
renderReg();
renderNotify(canOfferNotify() ? 'offer' : 'none');
try { reg.done.focus({ preventScroll: true }); } catch (x) { reg.done.focus(); }
load();
})
.catch(function () {
showAlert('Не вдалося надіслати заявку. Перевірте інтернет і спробуйте ще раз.');
})
.finally(function () { setSending(false); });
});
reg.open.addEventListener('click', goReg);
pc.open.addEventListener('click', function () { if (cmpPair()) goCompare(); else goCard(); });
pc.back.addEventListener('click', goList);
pc.body.addEventListener('click', function (e) {
var b = e.target.closest('[data-act]');
if (!b) return;
var act = b.getAttribute('data-act');
if (act === 'back') { goList(); return; }
if (act === 'prev' || act === 'next') {
var nav = cardNav(selectedPlayerName() || ''), to = nav[act];
if (!to) return;
selectOnly(to.key);
renderCard();
var h = document.getElementById('pcTitle');
if (h) { try { h.focus({ preventScroll: true }); } catch (x) { h.focus(); } }
return;
}
if (act === 'story') { openStory(selectedPlayerName()); return; }
if (act === 'share') {
var nm = selectedPlayerName(), dp = nm ? drawPlayer(nm) : null;
shareLink(shareUrl(dp && dp.n), (nm || 'Учасник') + ': картка учасника TROUT MASTER', 'Відкрити картку');
}
});
ts.open.addEventListener('click', goStats);
ts.back.addEventListener('click', goList);
ts.body.addEventListener('click', function (e) { if (e.target.closest('[data-act="back"]')) goList(); });
document.addEventListener('touchstart', function () {}, { passive: true });
reg.back.addEventListener('click', goList);
reg.toList.addEventListener('click', goList);
reg.closedBack.addEventListener('click', goList);
if (location.hash === '#player' || location.hash === '#stats') {
try { history.replaceState({ tmView: 'list' }, '', SITE_ROOT + location.search); } catch (e) {   }
}
var wantReg = /^#register$/.test(location.hash) || /tgWebAppStartParam=register(&|$)/.test(location.hash + location.search);
/* src/js/90-v2-photos-story.js */
var v2 = {
hero: $('hero'), pill: $('heroPill'), kpis: $('kpis'), share: $('shareBtn'),
heroStats: $('heroStats'), heroReg: $('heroReg'), topnav: $('topnav'), navList: $('navList'), navStats: $('navStats'),
bcard: $('bcard'), bTitle: $('boardTitle'), bSub: $('boardSub'), legend: $('legend'), search: $('search'), searchBox: $('searchBox'),
selbar: $('selbar'), selPlace: $('selPlace'), selName: $('selName'), selCard: $('selCard'), selClear: $('selClear'), selLbl: $('selLbl'), selPlace2: $('selPlace2'), selCardText: $('selCardText'),
side: $('side'), toast: $('toast')
};
var SHARE_URL = 'https://t.me/troutmasterua_bot?startapp';
var WEB_URL = 'https://troutmaster.app/';
function shareUrl(n) {
var tg = window.Telegram && window.Telegram.WebApp;
var t = typeof roundTag === 'function' ? roundTag() : null;
var code = t ? 'r' + t + (n ? '-p' + n : '') : (n ? 'p' + n : '');
if (tg && tg.initData) return code ? SHARE_URL + '=' + code : SHARE_URL;
if (t) return WEB_URL + 'r' + t + (n ? '/p' + n : '');
return code ? WEB_URL + '#' + code : WEB_URL;
}
window.__tmShareUrl = function () { return shareUrl(state.selected && drawData() ? (drawData().players.find(function (x) { return normName(x.name) === normName(selectedPlayerName()); }) || {}).n : null); };
var ZEBRA = true;
var RC = { w: ['В', 'Перемога'], d: ['РН', 'Рибна нічия'], z: ['БН', 'Безрибна нічия'], l: ['П', 'Поразка'] };
state.query = '';
function isListMode() {
var p = state.payload;
return !!p && (p.mode === 'Список учасників' ||
(!p.mode && (p.sheets || []).length === 1 && /учасник/i.test(p.sheets[0].name || '')));
}
function tabLabel(name) { return /результат/i.test(name) ? 'Підсумок' : /^тур/i.test(String(name).trim()) ? 'По турах' : name; }
function initials(n) { if (I18N.en) n = I18N.translit(n); return String(n || '').split(/\s+/).filter(Boolean).slice(0, 2).map(function (s) { return s.charAt(0); }).join('').toUpperCase(); }
var PHOTO_V = 14;
var PHOTOS = store.get('tm:photos', null) || {};
function photoOf(name) {
var k = normName(name);
return PHOTOS[k] || PHOTOS[k.replace(/\s*\(?[^()\s]*\)$/, '').replace(/\s*\([^()]*\)$/, '').trim()] || '';
}
var IMG_OK = {};
(store.get('tm:imgok', []) || []).forEach(function (u) { IMG_OK[u] = 1; });
var imgOkT = 0;
document.addEventListener('load', function (e) {
var t = e.target;
if (!t || t.tagName !== 'IMG') return;
t.classList.add('ld');
var w = t.closest && t.closest('.hb-wait, .av--fade');
if (w) w.classList.remove('hb-wait', 'av--fade');
if (t.parentNode && t.parentNode.classList && /\b(hc-ban|hx-th)\b/.test(t.parentNode.className)) t.parentNode.classList.add('has-img');
var u = t.getAttribute('src');
if (u && !IMG_OK[u]) {
IMG_OK[u] = 1;
clearTimeout(imgOkT);
imgOkT = setTimeout(function () { store.set('tm:imgok', Object.keys(IMG_OK).slice(-200)); }, 500);
}
}, true);
function avatarHtml(name) {
var f = photoOf(name);
var src = f ? 'assets/players/' + encodeURIComponent(f) + '?v=' + PHOTO_V : '';
return '<span class="av' + (f ? ' av--ph' + (IMG_OK[src] ? '' : ' av--fade') : '') + '" aria-hidden="true">' + esc(initials(name)) +
(f ? '<img src="' + src + '" alt="" decoding="async"' + (IMG_OK[src] ? '' : ' loading="lazy"') + '>' : '') + '</span>';
}
document.addEventListener('error', function (e) {
var t = e.target;
if (t && t.tagName === 'IMG' && t.parentNode && t.parentNode.classList && t.parentNode.classList.contains('av')) {
t.parentNode.classList.remove('av--ph'); t.remove();
}
}, true);
fetch('assets/players/players.json?v=' + Math.floor(Date.now() / 600000), { cache: 'no-cache' })
.then(function (r) { return r.ok ? r.json() : {}; })
.then(function (m) {
if (!m || typeof m !== 'object' || !Object.keys(m).length) return;
if (JSON.stringify(m) === JSON.stringify(PHOTOS)) return;
PHOTOS = m;
store.set('tm:photos', m);
if (state.view === 'home' && typeof renderHome === 'function') try { renderHome(); } catch (e) {   }
if (state.models && state.models.length) { renderBoard(); try { renderSide(); } catch (e) {   } }
if (state.view === 'card' && typeof renderCard === 'function') try { renderCard(); } catch (e) {   }
})
.catch(function () {   });
function colBy(m, re) { return m.cols.find(function (k) { return k.role !== 'name' && k.role !== 'place' && re.test(k.label); }) || null; }
function fmtInt(n) { return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, I18N.en ? ',' : ' '); }
function matchQuery(name) {
var q = state.query.trim().toLowerCase();
if (!q) return true;
if (String(name).toLowerCase().indexOf(q) !== -1) return true;
return I18N.en && I18N.translit(String(name)).toLowerCase().indexOf(q) !== -1;
}
function resultsModel() { return state.models.find(function (m) { return /результат/i.test(m.name); }) || null; }
function placeByName() {
var m = resultsModel(), map = {};
if (m) m.rows.forEach(function (r) { map[normName(r.cells[m.nameCol ? m.nameCol.c : 1])] = r; });
return map;
}
function playedTours(t) { return t ? t.tourAvg.filter(function (x) { return x != null; }).length : 0; }
function tourTotals(t) {
var s = [];
if (!t) return s;
for (var i = 0; i < t.rounds; i++) s.push(null);
Object.keys(t.byName).forEach(function (k) {
t.byName[k].tours.forEach(function (x, i) { if (x.code) s[i] = (s[i] || 0) + x.fish; });
});
return s;
}
function standingsRows() {
var m = resultsModel();
if (!m || !m.nameCol) return null;
var cPts = colBy(m, /^бали/i), cWin = colBy(m, /^(виграш|перемог)/i), cFish = colBy(m, /^риб/i);
if (!cPts) return null;
var t = toursData();
var moves = (state.payload && state.payload.showMoves === false) ? {} : (state.moves[m.name] || {});
return {
model: m, fishLabel: cFish ? cFish.label : '',
rows: m.rows.map(function (row) {
var name = row.cells[m.nameCol.c];
var me = t ? t.byName[normName(name)] : null;
var cnt = { w: 0, d: 0, z: 0, l: 0 }, form = [];
if (me) me.tours.forEach(function (x) { if (x.code) { cnt[x.code]++; form.push(x.code); } });
var dp = drawPlayer(name);
return {
key: row.key, name: name, place: row.place, move: moves[row.key] || 0,
pts: num(row.cells[cPts.c]), wins: cWin ? num(row.cells[cWin.c]) : (me ? cnt.w : null),
fish: cFish ? num(row.cells[cFish.c]) : null, cnt: me ? cnt : null, form: form.slice(-5), num: dp ? dp.n : null
};
})
};
}
function loadImg(src) {
return new Promise(function (res) {
if (!src) return res(null);
var im = new Image();
im.onload = function () { res(im); };
im.onerror = function () { res(null); };
im.src = src;
});
}
function rrect(ctx, x, y, w, h, r) {
ctx.beginPath();
if (ctx.roundRect) ctx.roundRect(x, y, w, h, r);
else { ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
}
function sqPath(ctx, x, y, w, h, r, n) {
n = n || 4.2; r = Math.min(r, w / 2, h / 2);
var steps = 18, pts = [];
function corner(cx, cy, sx, sy, from) {
for (var i = 0; i <= steps; i++) {
var t = (from + i / steps) * Math.PI / 2;
var ct = Math.cos(t), st = Math.sin(t);
pts.push([cx + sx * r * Math.sign(ct) * Math.pow(Math.abs(ct), 2 / n), cy + sy * r * Math.sign(st) * Math.pow(Math.abs(st), 2 / n)]);
}
}
var q = [];
for (var i = 0; i <= steps; i++) { var t = i / steps * Math.PI / 2; q.push([Math.pow(Math.cos(t), 2 / n), Math.pow(Math.sin(t), 2 / n)]); }
ctx.beginPath();
q.forEach(function (p, i) { var px = x + w - r + r * p[0], py = y + r - r * p[1]; i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); });
q.slice().reverse().forEach(function (p) { ctx.lineTo(x + r - r * p[0], y + r - r * p[1]); });
q.forEach(function (p) { ctx.lineTo(x + r - r * p[0], y + h - r + r * p[1]); });
q.slice().reverse().forEach(function (p) { ctx.lineTo(x + w - r + r * p[0], y + h - r + r * p[1]); });
ctx.closePath();
}
function boxBlur(ctx, w, h, r, passes) {
var im = ctx.getImageData(0, 0, w, h), a = im.data, b = new Float32Array(a.length), t = new Float32Array(a.length);
for (var i = 0; i < a.length; i++) b[i] = a[i];
function pass(src, dst, horiz) {
var len = horiz ? w : h, lines = horiz ? h : w;
for (var l = 0; l < lines; l++) for (var ch = 0; ch < 4; ch++) {
var sum = 0, idx = function (k) { k = k < 0 ? 0 : k >= len ? len - 1 : k; return ((horiz ? l * w + k : k * w + l) * 4) + ch; };
for (var k = -r; k <= r; k++) sum += src[idx(k)];
for (var k2 = 0; k2 < len; k2++) {
dst[idx(k2)] = sum / (2 * r + 1);
sum += src[idx(k2 + r + 1)] - src[idx(k2 - r)];
}
}
}
for (var p = 0; p < passes; p++) { pass(b, t, true); pass(t, b, false); }
for (var j = 0; j < a.length; j++) a[j] = b[j];
ctx.putImageData(im, 0, 0);
}
function fitText(ctx, text, maxW, size, weight) {
var s = size;
do { ctx.font = weight + ' ' + s + 'px Fixel, system-ui, sans-serif'; s -= 1; } while (ctx.measureText(text).width > maxW && s > 12);
}
function storyCanvas(st, fmt) {
var wide = fmt === 'wide';
var ev = (state.payload && state.payload.event) || {};
var photo = photoOf(st.name);
var total = cardPlayersCount();
var F = 'Fixel, system-ui, sans-serif';
return Promise.all([
loadImg('assets/logo.svg?v=3'),
loadImg(photo ? 'assets/players/lg/' + encodeURIComponent(photo) + '?v=' + PHOTO_V : null).then(function (im) { return im || loadImg(photo ? 'assets/players/' + encodeURIComponent(photo) + '?v=' + PHOTO_V : null); }),
loadImg('assets/fish.webp?v=2'),
document.fonts && document.fonts.load ? Promise.all([document.fonts.load('700 80px Fixel'), document.fonts.load('500 30px Fixel')]).catch(function () {}) : null
]).then(function (r) {
var logo = r[0], face = r[1], fish = r[2];
var W = wide ? 1440 : 1080, H = wide ? 1080 : 1920, cv = document.createElement('canvas');
cv.width = W; cv.height = H;
var c = cv.getContext('2d');
if (I18N.en) {
var _ft = c.fillText.bind(c), _mt = c.measureText.bind(c);
c.fillText = function (s, x, y, w) { return w == null ? _ft(I18N.tr(String(s)), x, y) : _ft(I18N.tr(String(s)), x, y, w); };
c.measureText = function (s) { return _mt(I18N.tr(String(s))); };
}
var track = function (px) { try { c.letterSpacing = px + 'px'; } catch (e) {   } };
var font = function (w, size) { c.font = w + ' ' + size + 'px ' + F; };
var place = st.played > 0 ? st.place : null;
var accent = place === 1 ? '#e8c35a' : place === 2 ? '#c9d0da' : place === 3 ? '#d79a6a' : '#8fd12a';
var L = wide
? { cx: 400, logoW: 280, logoY: 112, titleY: 262, subY: 302, photoY: 500, R: 122, nameY: 722, nameW: 660, nameS: 62, placeY: 776,
px: 780, py: 210, pw: 580, ph: 560, footY: 952, botY: 998, footX: W / 2, glowX: 400, glowY: 470, fishX: W - 980, fishY: 640, fishW: 960 }
: { cx: W / 2, logoW: 340, logoY: 150, titleY: 326, subY: 370, photoY: 600, R: 118, nameY: 838, nameW: 920, nameS: 78, placeY: 896,
px: 90, py: 980, pw: W - 180, ph: 560, footY: 1676, botY: 1724, footX: W / 2, glowX: W / 2, glowY: 560, fishX: W - 1180 - 10, fishY: 1240, fishW: 1180 };
c.fillStyle = '#08090a'; c.fillRect(0, 0, W, H);
var g = c.createRadialGradient(L.glowX, L.glowY, 20, L.glowX, L.glowY, wide ? 700 : 820);
g.addColorStop(0, 'rgba(118,177,29,0.16)'); g.addColorStop(0.3, 'rgba(118,177,29,0.10)'); g.addColorStop(0.6, 'rgba(118,177,29,0.04)'); g.addColorStop(1, 'rgba(118,177,29,0)');
c.fillStyle = g; c.fillRect(0, 0, W, H);
if (fish) {
var fh = L.fishW * fish.height / fish.width;
c.globalAlpha = 0.07; c.drawImage(fish, L.fishX, L.fishY, L.fishW, fh); c.globalAlpha = 1;
}
var glass = null;
try {
var gm = 80, gs = 6, gx = L.px - gm, gy = L.py - gm, gw = L.pw + gm * 2, gh = L.ph + gm * 2;
glass = document.createElement('canvas'); glass.width = Math.round(gw / gs); glass.height = Math.round(gh / gs);
var gc = glass.getContext('2d'); gc.imageSmoothingEnabled = true; gc.imageSmoothingQuality = 'high';
gc.drawImage(cv, gx, gy, gw, gh, 0, 0, glass.width, glass.height);
boxBlur(gc, glass.width, glass.height, 5, 3);
glass._x = gx; glass._y = gy; glass._w = gw; glass._h = gh;
} catch (e) { glass = null; }
try {
var img = c.getImageData(0, 0, W, H), px8 = img.data;
for (var k = 0; k < px8.length; k += 4) {
var n = (Math.random() + Math.random() - 1) * 5;
px8[k] += n; px8[k + 1] += n; px8[k + 2] += n;
}
c.putImageData(img, 0, 0);
} catch (e) {   }
c.textAlign = 'center'; c.textBaseline = 'alphabetic';
if (logo) { var lh = L.logoW * 306 / 1020; c.drawImage(logo, L.cx - L.logoW / 2, L.logoY, L.logoW, lh); }
track(5); font(500, wide ? 24 : 26); c.fillStyle = '#9aa3b2';
var title = String(ev.title || 'TROUT MASTER').toUpperCase();
fitText(c, title, wide ? 640 : 900, wide ? 24 : 26, 500); c.fillText(title, L.cx, L.titleY);
track(0);
if (ev.subtitle) { c.fillStyle = '#6b7380'; fitText(c, ev.subtitle, wide ? 660 : 900, wide ? 26 : 28, 400); c.fillText(ev.subtitle, L.cx, L.subY); }
var cx = L.cx, cy = L.photoY, R = L.R;
c.beginPath(); c.arc(cx, cy, R + 14, 0, Math.PI * 2); c.lineWidth = 3; c.strokeStyle = accent; c.stroke();
c.save(); c.beginPath(); c.arc(cx, cy, R, 0, Math.PI * 2); c.clip();
if (face) c.drawImage(face, cx - R, cy - R, R * 2, R * 2);
else {
c.fillStyle = '#16181c'; c.fillRect(cx - R, cy - R, R * 2, R * 2);
font(600, 84); c.fillStyle = '#d0d5dd'; c.textBaseline = 'middle'; c.fillText(initials(st.name), cx, cy + 4); c.textBaseline = 'alphabetic';
}
c.restore();
if (place) {
var bx = cx + (R + 14) * 0.7071, by = cy + (R + 14) * 0.7071, br = 34;
c.beginPath(); c.arc(bx, by, br + 6, 0, Math.PI * 2); c.fillStyle = '#08090a'; c.fill();
c.beginPath(); c.arc(bx, by, br, 0, Math.PI * 2); c.fillStyle = accent; c.fill();
font(700, place > 9 ? 30 : 36); c.fillStyle = '#0b0c0e'; c.textBaseline = 'middle'; c.fillText(String(place), bx, by + 2); c.textBaseline = 'alphabetic';
}
c.fillStyle = '#ffffff'; track(-1); fitText(c, st.name, L.nameW, L.nameS, 700); c.fillText(st.name, cx, L.nameY); track(0);
if (place) {
var pt = place + ' місце' + (total ? ' з ' + total : '');
track(1); font(500, wide ? 30 : 32); c.fillStyle = accent; c.fillText(pt, cx, L.placeY); track(0);
}
var stats = [
['БАЛИ', st.points != null ? String(st.points) : '—', st.cnt.w + 'В · ' + st.cnt.d + 'РН · ' + st.cnt.z + 'БН · ' + st.cnt.l + 'П'],
['УЛОВ', String(st.fish), fishWord(st.fish) + (st.avg != null ? ' · ' + fmt1(st.avg) + ' за тур' : '')],
['ПЕРЕМОГИ', st.winRate != null ? Math.round(st.winRate * 100) + '%' : '—', st.streak ? 'серія ' + st.streak + ' ' + plural(st.streak, 'тур', 'тури', 'турів') : st.cnt.w + ' з ' + st.played],
st.vsOpp
? ['ПРОТИ СУПЕРНИКІВ', st.vsOpp.mine + ':' + st.vsOpp.theirs, (st.vsOpp.mine - st.vsOpp.theirs > 0 ? '+' : '') + (st.vsOpp.mine - st.vsOpp.theirs) + ' ' + fishWord(Math.abs(st.vsOpp.mine - st.vsOpp.theirs))]
: ['НАЙКРАЩИЙ ТУР', st.best ? String(st.best.fish) : '—', st.best ? fishWord(st.best.fish) + ' · тур ' + st.best.n : '']
];
var px = L.px, py = L.py, pw = L.pw, ph = L.ph, cw = pw / 2, ch = ph / 2;
if (glass) try {
c.save(); sqPath(c, px, py, pw, ph, 64); c.clip();
c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
c.drawImage(glass, glass._x, glass._y, glass._w, glass._h);
c.restore();
} catch (e) {   }
sqPath(c, px, py, pw, ph, 64);
c.fillStyle = 'rgba(255,255,255,0.075)'; c.fill();
var sheen = c.createLinearGradient(px, py, px + pw, py + ph);
sheen.addColorStop(0, 'rgba(255,255,255,0.06)'); sheen.addColorStop(0.45, 'rgba(255,255,255,0.01)');
sheen.addColorStop(0.55, 'rgba(0,0,0,0)'); sheen.addColorStop(1, 'rgba(0,0,0,0.16)');
c.fillStyle = sheen; c.fill();
try {
var pd = c.getImageData(px, py, pw, ph), d8 = pd.data;
for (var q = 0; q < d8.length; q += 4) { var nn = (Math.random() + Math.random() - 1) * 4; d8[q] += nn; d8[q + 1] += nn; d8[q + 2] += nn; }
var tmp = document.createElement('canvas'); tmp.width = pw; tmp.height = ph; tmp.getContext('2d').putImageData(pd, 0, 0);
c.save(); sqPath(c, px, py, pw, ph, 64); c.clip(); c.drawImage(tmp, px, py); c.restore();
} catch (e) {   }
sqPath(c, px, py, pw, ph, 64);
c.lineWidth = 2; c.strokeStyle = 'rgba(255,255,255,0.16)'; c.stroke();
c.strokeStyle = 'rgba(255,255,255,0.08)'; c.lineWidth = 1.5;
c.beginPath(); c.moveTo(px + cw, py + 36); c.lineTo(px + cw, py + ph - 36); c.moveTo(px + 36, py + ch); c.lineTo(px + pw - 36, py + ch); c.stroke();
stats.forEach(function (t, i) {
var x = px + (i % 2) * cw + (wide ? 40 : 48), y = py + Math.floor(i / 2) * ch, inner = cw - (wide ? 80 : 96);
c.textAlign = 'left';
track(wide ? 2 : 3); fitText(c, t[0], inner, 22, 500); c.fillStyle = '#7d8696'; c.fillText(t[0], x, y + 72); track(0);
c.fillStyle = '#ffffff'; track(-1); fitText(c, t[1], inner, wide ? 62 : 68, 650); c.fillText(t[1], x, y + 160); track(0);
if (t[2]) { c.fillStyle = '#8a93a3'; fitText(c, t[2], inner, wide ? 24 : 26, 400); c.fillText(t[2], x, y + 206); }
c.textAlign = 'center';
});
track(4); font(500, 22); c.fillStyle = '#6b7380'; c.fillText('РЕЗУЛЬТАТИ Й СТАТИСТИКА', L.footX, L.footY); track(0);
font(600, 36); c.fillStyle = '#9bd83a'; c.fillText('troutmaster.app', L.footX, L.botY);
return cv;
});
}
var story = { el: null, url: null, file: null };
function closeStory() {
if (story.el) story.el.hidden = true;
if (story.url) { try { URL.revokeObjectURL(story.url); } catch (e) {   } story.url = null; }
document.documentElement.classList.remove('story-open');
}
function storyCaption(st) {
var url = shareUrl(st.num), en = I18N.en, name = en ? I18N.translit(st.name) : st.name;
var place = st.played > 0 && st.place ? st.place : null;
if (en) {
return name + (place ? ' — ' + I18N.ord(place) + ' place, ' + st.points + ' pts' : '') + ' at TROUT MASTER 🎣\nStats: ' + url;
}
var t = place % 100, d = place % 10;
var ua = place + '-' + (t >= 11 && t <= 19 ? 'те' : ({ 1: 'ше', 2: 'ге', 3: 'тє', 7: 'ме', 8: 'ме' }[d] || 'те'));
return name + (place ? ' — ' + ua + ' місце, ' + st.points + ' ' + plural(Number(st.points) || 0, 'бал', 'бали', 'балів') : '') +
' на TROUT MASTER 🎣\nСтатистика: ' + url;
}
function openStory(name, kind) {
kind = kind === 'table' ? 'table' : 'card';
if (kind === 'card' && !name) return;
var st = name ? playerStats(name) : null;
if (!story.el) {
story.el = document.createElement('div');
story.el.className = 'story';
story.el.setAttribute('role', 'dialog');
story.el.setAttribute('aria-modal', 'true');
story.el.setAttribute('aria-label', 'Поділитися результатом');
story.el.innerHTML = '<div class="story__box">' +
'<div class="story__fmt story__kind" role="radiogroup" aria-label="Що на картинці">' +
'<button type="button" role="radio" data-kind="card" aria-checked="true">Картка</button>' +
'<button type="button" role="radio" data-kind="table" aria-checked="false">Таблиця</button></div>' +
'<div class="story__img"><span class="story__spin" aria-hidden="true"></span></div>' +
'<div class="story__row"><div class="story__fmt" role="radiogroup" aria-label="Формат картинки">' +
'<button type="button" role="radio" data-fmt="story" aria-checked="true">Сторіс 9:16</button>' +
'<button type="button" role="radio" data-fmt="wide" aria-checked="false"><span class="fmt-c">Допис 4:3</span><span class="fmt-t">Допис 4:5</span></button></div>' +
'<button type="button" class="story__style" aria-label="Стиль картки 1 з 5"><span>1</span></button></div>' +
'<p class="story__hint" hidden>Утримуй картинку, щоб зберегти її. Якщо не виходить — відкрий апку в браузері.</p>' +
'<div class="story__acts"><button type="button" class="btn btn-secondary story__close">Закрити</button>' +
'<a class="btn btn-secondary story__save" download>Зберегти</a>' +
'<button type="button" class="btn btn-primary story__share">Поділитися</button></div></div>';
document.body.appendChild(story.el);
story.el.addEventListener('click', function (e) { if (e.target === story.el || e.target.closest('.story__close')) closeStory(); });
document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && story.el && !story.el.hidden) closeStory(); });
story.el.querySelector('.story__kind').addEventListener('click', function (e) {
var b = e.target.closest('[data-kind]');
if (!b || b.getAttribute('data-kind') === story.kind) return;
story.kind = b.getAttribute('data-kind');
renderStory();
});
story.el.querySelector('.story__fmt:not(.story__kind)').addEventListener('click', function (e) {
var b = e.target.closest('[data-fmt]');
if (!b || b.getAttribute('data-fmt') === story.fmt) return;
story.fmt = b.getAttribute('data-fmt');
try { localStorage.setItem('tm:storyFmt', story.fmt); } catch (x) {   }
renderStory();
});
story.el.querySelector('.story__style').addEventListener('click', function () {
if (story.kind === 'table') {
story.tstyle = story.tstyle % TS_N + 1;
try { localStorage.setItem('tm:tableStyle', String(story.tstyle)); } catch (x) {   }
} else {
story.style = story.style % SS.N + 1;
try { localStorage.setItem('tm:storyStyle', String(story.style)); } catch (x) {   }
}
renderStory();
});
story.el.querySelector('.story__share').addEventListener('click', function () {
if (!story.file) return;
navigator.share({ files: [story.file], title: 'TROUT MASTER', text: story.kind === 'table' ? tableCaption() : storyCaption(story.st) }).catch(function () {   });
});
}
story.st = st;
story.me = name || null;
story.kind = kind;
story.el.querySelector('.story__kind').hidden = !(name && canShareTable());
story.el.querySelector('.story__kind')._seg = null;
if (!story.fmt) { try { story.fmt = localStorage.getItem('tm:storyFmt') || 'story'; } catch (x) { story.fmt = 'story'; } }
if (!story.tstyle) { try { story.tstyle = Math.min(TS_N, Math.max(1, parseInt(localStorage.getItem('tm:tableStyle'), 10) || 1)); } catch (x) { story.tstyle = 1; } }
if (!story.style) { try { story.style = Math.min(SS.N, Math.max(1, parseInt(localStorage.getItem('tm:storyStyle'), 10) || 1)); } catch (x) { story.style = 1; } }
story.el.hidden = false;
story.el.querySelector('.story__fmt:not(.story__kind)')._seg = null;
document.documentElement.classList.add('story-open');
renderStory();
}
function renderStory() {
var st = story.st, fmt = story.fmt === 'wide' ? 'wide' : 'story', isTable = story.kind === 'table';
[].forEach.call(story.el.querySelectorAll('[data-fmt]'), function (b) { b.setAttribute('aria-checked', String(b.getAttribute('data-fmt') === fmt)); });
[].forEach.call(story.el.querySelectorAll('[data-kind]'), function (b) { b.setAttribute('aria-checked', String(b.getAttribute('data-kind') === story.kind)); });
story.el.classList.toggle('is-table', isTable);
var fmtBox = story.el.querySelector('.story__fmt:not(.story__kind)'), kindBox = story.el.querySelector('.story__kind');
segSlide(fmtBox, '[aria-checked="true"]');
if (!kindBox.hidden) segSlide(kindBox, '[aria-checked="true"]');
story.el.setAttribute('aria-label', isTable ? 'Поділитися таблицею' : 'Поділитися результатом');
var styleBtn = story.el.querySelector('.story__style');
var sNow = isTable ? story.tstyle : story.style, sMax = isTable ? TS_N : SS.N;
if (styleBtn.firstChild.textContent !== String(sNow)) {
styleBtn.firstChild.textContent = String(sNow);
styleBtn.classList.remove('is-tick'); void styleBtn.offsetWidth; styleBtn.classList.add('is-tick');
}
styleBtn.setAttribute('aria-label', (isTable ? 'Стиль таблиці ' : 'Стиль картки ') + sNow + ' з ' + sMax);
var box = story.el.querySelector('.story__img');
box.classList.toggle('is-wide', fmt === 'wide' && !isTable);
box.classList.toggle('is-post', fmt === 'wide' && isTable);
box.innerHTML = '<span class="story__spin" aria-hidden="true"></span>';
if (story.url) { try { URL.revokeObjectURL(story.url); } catch (e) {   } story.url = null; }
var token = story.token = (story.token || 0) + 1;
(isTable ? tableStyled(story.me, fmt === 'wide' ? 'post' : 'story', story.tstyle).catch(function () { return tableCanvas(story.me, fmt === 'wide' ? 'post' : 'story'); })
: styledCanvas(st, fmt, story.style).catch(function () { return storyCanvas(st, fmt); })).then(function (cv) {
cv.toBlob(function (blob) {
if (!blob || token !== story.token) return;
var fname = isTable ? 'trout-master-table' + (fmt === 'wide' ? '-4x5' : '-story') + '-' + story.tstyle + '.png'
: 'trout-master-' + (st.num || 'result') + (fmt === 'wide' ? '-4x3' : '-story') + '-' + story.style + '.png';
story.file = typeof File === 'function' ? new File([blob], fname, { type: 'image/png' }) : null;
story.url = URL.createObjectURL(blob);
box.innerHTML = '<img alt="' + (isTable ? esc(tableHeading()) : 'Результат: ' + esc(st.name)) + '" src="' + story.url + '">';
var canShare = !!(story.file && navigator.canShare && navigator.share && navigator.canShare({ files: [story.file] }));
story.el.querySelector('.story__share').hidden = !canShare;
var save = story.el.querySelector('.story__save');
save.href = story.url; save.setAttribute('download', fname);
save.classList.toggle('story__save--main', !canShare);
save.hidden = IN_TG && canShare;
story.el.querySelector('.story__hint').hidden = canShare || !IN_TG;
}, 'image/png');
});
}
function gapTile(st) {
var sr = standingsRows();
if (!sr || st.points == null) return '';
var rows = sr.rows.filter(function (r) { return r.pts != null && r.place; })
.sort(function (a, b) { return a.place - b.place; });
var me = rows.find(function (r) { return normName(r.name) === normName(st.name); });
if (!me || rows.length < 2) return '';
var pts = function (n) { return plural(Math.abs(n), 'бал', 'бали', 'балів'); };
var lbl, val, sub;
if (me.place === 1) {
var second = rows.find(function (r) { return r !== me && r.place > 1; }) || rows.find(function (r) { return r !== me; });
var lead = me.pts - second.pts;
lbl = 'Відрив'; val = (lead > 0 ? '+' : '') + lead;
sub = lead > 0 ? 'від ' + second.place + '-го місця' : 'стільки ж балів у ' + second.place + '-го місця';
} else {
var leader = rows[0];
var toLead = leader.pts - me.pts;
lbl = 'До 1-го місця'; val = (toLead > 0 ? '\u2212' : '') + toLead;
var above = rows.filter(function (r) { return r.place < me.place && r.pts > me.pts; }).pop();
var below = rows.find(function (r) { return r.place > me.place && r.pts < me.pts; });
if (above && above.place > 1) sub = '\u2212' + (above.pts - me.pts) + ' до ' + above.place + '-го місця';
else if (below) sub = '+' + (me.pts - below.pts) + ' від ' + below.place + '-го місця';
else sub = '';
}
return '<div class="pk"><span class="pk__l">' + lbl + '</span><span class="pk__v pk__v--sm">' + val +
' <small>' + pts(+String(val).replace(/[^0-9]/g, '')) + '</small></span>' +
(sub ? '<span class="pk__s">' + esc(sub) + '</span>' : '') + '</div>';
}
function totalFish() {
var t = toursData();
if (t && t.totalFish) return t.totalFish;
var s = standingsRows();
if (s && s.fishLabel) { var n = num(s.fishLabel); if (n) return n; }
return null;
}
/* src/js/90b-story-styles.js */
var SS = { A: '#3ce870', M: '#40ecb4', INK: '#0a0a0a', N: 5 };
var SS_F = 'Fixel, system-ui, sans-serif';
function ssData(st) {
var ev = (state.payload && state.payload.event) || {};
var en = I18N.en;
var name = en ? I18N.translit(st.name) : st.name;
var parts = String(name || '').trim().split(/\s+/);
var place = st.played > 0 && st.place ? +st.place : null;
var total = cardPlayersCount() || null;
var rm = /round\s*(\d+)/i.exec(ev.title || '') || /раунд\s*(\d+)/i.exec(ev.title || '');
var codes = { w: 'В', d: 'РН', z: 'БН', l: 'П' }, codesEn = { w: 'W', d: 'FD', z: 'ND', l: 'L' };
return {
en: en,
sur: parts[0] || '', first: parts.slice(1).join(' '),
ini: initials(st.name), num: st.num,
place: place, placeTxt: place ? String(place) : '—'    , total: total,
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
function ssT(d, ua, en) { return d.en ? en : ua; }
function ssFont(c, w, size) { c.font = w + ' ' + size + 'px ' + SS_F; }
function ssFit(c, text, maxW, size, w) { var s = size; ssFont(c, w, s); while (s > 10 && c.measureText(text).width > maxW) { s -= 2; ssFont(c, w, s); } return s; }
function ssFitLines(c, lines, maxW, size, w) { var s = size; lines.forEach(function (l) { if (l) s = Math.min(s, ssFit(c, l, maxW, size, w)); }); ssFont(c, w, s); return s; }
function ssTrack(c, px) { try { c.letterSpacing = px + 'px'; } catch (e) {   } }
function ssRot(c, cx, cy, deg, fn) { c.save(); c.translate(cx, cy); c.rotate(deg * Math.PI / 180); fn(); c.restore(); }
function ssLin(c, x0, y0, x1, y1, stops) { var g = c.createLinearGradient(x0, y0, x1, y1); stops.forEach(function (s) { g.addColorStop(s[0], s[1]); }); return g; }
function ssRR(c, x, y, w, h, r) { c.beginPath(); rrect(c, x, y, w, h, r); }
function ssBolt(c, x, y, w, h) {
var P = [[38, 0], [6, 50], [26, 50], [14, 90], [58, 32], [36, 32], [50, 0]];
c.beginPath(); P.forEach(function (p, i) { var px = x + p[0] / 62 * w, py = y + p[1] / 90 * h; i ? c.lineTo(px, py) : c.moveTo(px, py); }); c.closePath();
}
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
ssTrack(c, 3); ssFont(c, 800, 24); c.fillStyle = ink; c.fillText('РЕЗУЛЬТАТИ Й СТАТИСТИКА', W / 2, H - 62); ssTrack(c, 0);
ssFont(c, 500, 24); c.fillStyle = sub; c.fillText('troutmaster.app', W / 2, H - 26);
return;
}
ssTrack(c, 4); ssFont(c, 800, 30); c.fillStyle = ink; c.fillText('РЕЗУЛЬТАТИ Й СТАТИСТИКА', W / 2, 1676); ssTrack(c, 0);
ssFont(c, 500, 30); c.fillStyle = sub; c.fillText('troutmaster.app', W / 2, 1724);
}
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
function ssFmf(c, img, cx, cy, size, deg) {
if (!img) return;
ssRot(c, cx, cy, deg || 0, function () {
c.save(); c.shadowColor = 'rgba(0,0,0,0.45)'; c.shadowBlur = size * 0.12; c.shadowOffsetY = size * 0.04;
c.drawImage(img, -size / 2, -size / 2, size, size); c.restore();
});
}
function ssPunk(c, W, H, d, A, wide) {
c.fillStyle = SS.INK; c.fillRect(0, 0, W, H);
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
: { ax: 80, ay: 460, ar: 210, nx: 320, nmax: 620, py: 990, pmax: 900, sy: 1170, sx: 80, sw: 920, ty: 1450 };
var ar = L1.ar;
c.beginPath(); c.arc(L1.ax + ar / 2, L1.ay + ar / 2, ar / 2, 0, Math.PI * 2); c.fillStyle = '#ffffff'; c.fill();
ssFace(c, A.face, d.ini, L1.ax + 8, L1.ay + 8, ar - 16, ar - 16, 'circle');
if (d.num) ssRot(c, L1.ax + ar - 10, L1.ay + ar - 22, 8, function () {
ssFont(c, 900, 28); var tw = c.measureText('№' + d.num).width + 28;
ssRR(c, -tw / 2, -24, tw, 48, 10); c.fillStyle = SS.A; c.fill();
c.fillStyle = SS.INK; c.textAlign = 'center'; c.fillText('№' + d.num, 0, 10);
});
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
var pt = d.placeTxt.toUpperCase();
var pfs = ssFit(c, pt, L1.pmax - 40, wide ? 300 : 360, 900);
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
function ssPoster(c, W, H, d, A, wide) {
c.fillStyle = ssLin(c, 0, 0, W * 0.6, H, [[0, SS.M], [0.55, SS.A], [1, SS.A]]); c.fillRect(0, 0, W, H);
for (var y = 0; y < H * 0.5; y += 20) for (var x = 0; x < W; x += 20) {
var a = Math.max(0, 1 - (y / (H * 0.5)) - (1 - x / W) * 0.6) * 0.22;
if (a < 0.01) continue;
c.beginPath(); c.arc(x, y, 3, 0, Math.PI * 2); c.fillStyle = 'rgba(10,10,10,' + a.toFixed(3) + ')'; c.fill();
}
var bandH = wide ? 250 : 430;
ssRot(c, W / 2, bandH / 2 - 40, -3, function () {
c.beginPath(); c.moveTo(-W / 2 - 80, -bandH); c.lineTo(W / 2 + 80, -bandH); c.lineTo(W / 2 + 80, bandH / 2 + 20);
for (var k = 0; k <= 16; k++) { var xx = W / 2 + 80 - k * (W + 160) / 16; c.lineTo(xx, bandH / 2 + (k % 2 ? 44 : 16)); }
c.closePath(); c.fillStyle = SS.INK; c.fill();
});
ssHead(c, A, d, W / 2, wide ? 46 : 150, wide ? 340 : 470, '#c9ced8');
var P = wide ? { fx: 80, fy: 300, fs: 300, rx: 420, ry: 610, rmax: 330, ny: 720, nmax: 640, nfs: 92, sx: 780, sy: 320, sw: 580, ty: 520 }
: { fx: 80, fy: 520, fs: 380, rx: 490, ry: 930, rmax: 510, ny: 1040, nmax: 920, nfs: 108, sx: 80, sy: 1310, sw: 920, ty: 1500 };
ssRot(c, P.fx + P.fs / 2, P.fy + (P.fs + 60) / 2, -2, function () {
var w = P.fs, h = P.fs + 60;
c.fillStyle = SS.INK; c.fillRect(-w / 2, -h / 2, w, h);
ssFace(c, A.face, d.ini, -w / 2 + 12, -h / 2 + 12, w - 24, w - 24, 'rect');
c.fillStyle = '#ffffff'; c.textAlign = 'center'; ssTrack(c, 4); ssFont(c, 900, 24);
c.fillText((d.num ? '№ ' + d.num : '') + (d.round ? (d.num ? ' · ' : '') + d.round : ''), 0, h / 2 - 20); ssTrack(c, 0);
});
ssFmf(c, A.fmf, P.fx + P.fs - 6, P.fy + 4, wide ? 130 : 170, 12);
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
var lbl = (ssT(d, 'місце', 'place') + (d.total ? ssT(d, ' з ', ' of ') + d.total : '')).toUpperCase();
ssFont(c, 900, 34); var lw = c.measureText(lbl).width + 36;
var lx = P.rx, ly = base + 30;
ssRot(c, lx + lw / 2, ly + 28, 2, function () { c.fillStyle = SS.INK; c.fillRect(-lw / 2, -28, lw, 56); c.fillStyle = SS.A; c.textAlign = 'center'; ssFont(c, 900, 34); c.fillText(lbl, 0, 12); });
var lines = [d.sur.toUpperCase(), d.first.toUpperCase()].filter(Boolean);
var fs = ssFitLines(c, lines, P.nmax, P.nfs, 900);
c.fillStyle = SS.INK; c.textAlign = 'left'; ssTrack(c, -fs * 0.03);
lines.forEach(function (l, i) { c.fillText(l, P.fx, P.ny + fs * 0.8 + i * fs * 0.95 + (wide ? 0 : 30)); });
ssTrack(c, 0);
var stats = [[d.pts, ssT(d, 'БАЛИ', 'POINTS'), SS.INK, '#ffffff', SS.A, 1.5], [d.fish, ssT(d, 'РИБ', 'FISH'), '#ffffff', SS.INK, SS.INK, -2], [d.pct, ssT(d, 'ПЕРЕМОГ', 'WINS'), SS.INK, '#ffffff', SS.A, 1]];
var cw = (P.sw - 32) / 3, chh = wide ? 140 : 150;
stats.forEach(function (s, i) {
ssRot(c, P.sx + i * (cw + 16) + cw / 2, P.sy + chh / 2, s[5], function () {
c.fillStyle = s[2]; c.fillRect(-cw / 2, -chh / 2, cw, chh);
c.textAlign = 'left'; c.fillStyle = s[3]; ssFit(c, s[0], cw - 48, wide ? 60 : 68, 900); c.fillText(s[0], -cw / 2 + 24, -chh / 2 + (wide ? 76 : 84));
ssTrack(c, 3); ssFont(c, 800, 24); c.fillStyle = s[4]; c.fillText(s[1], -cw / 2 + 24, -chh / 2 + (wide ? 116 : 124)); ssTrack(c, 0);
});
});
var pr = wide ? Math.ceil(d.tours.length / 2) : d.tours.length, size = Math.min(wide ? 76 : 60, (P.sw - 36 - (pr - 1) * 8) / pr);
var rowsN = Math.ceil(d.tours.length / pr), sh = rowsN * size + (rowsN - 1) * 14 + 32;
ssRot(c, P.sx + P.sw / 2, P.ty + sh / 2, -1.5, function () { c.fillStyle = SS.INK; c.fillRect(-P.sw / 2, -sh / 2, P.sw, sh); });
ssTourChips(c, d, P.sx + 18, P.ty + 16, P.sw - 36, size, 8, function (t) {
return t.code === 'w' ? [SS.A, SS.INK] : t.code === 'l' ? [SS.INK, '#7f8794', '#2a2d33'] : t.code ? ['#ffffff', SS.INK] : ['#1b1d21', '#5b6474'];
}, null, pr);
ssFoot(c, W, H, wide, SS.INK, SS.INK);
}
function ssGlitch(c, W, H, d, A, wide) {
if (!wide) return ssGlitchStory(c, W, H, d, A);
c.fillStyle = SS.INK; c.fillRect(0, 0, W, H);
c.fillStyle = 'rgba(255,255,255,0.025)'; for (var y = 0; y < H; y += 6) c.fillRect(0, y, W, 2);
ssHead(c, A, d, W / 2, wide ? 46 : 150, wide ? 340 : 470);
var G = wide ? { ax: 80, ay: 240, ar: 130, nmax: 520, nfs: 60, nx: 80, ny: 470, sx: 790, sy: 300, sw: 570, ch: 400 }
: { ax: 80, ay: 420, ar: 150, nmax: 744, nfs: 76, nx: 80, ny: 650, sx: 80, sy: 1150, sw: 920, ch: 260 };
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
var rx = G.nx + nw + 60, ry = G.ny + nfs * 0.2;
c.fillStyle = SS.A; ssFont(c, 900, wide ? 72 : 86); c.fillText(ssT(d, 'МІСЦЕ', 'PLACE'), rx, ry + (wide ? 66 : 80));
if (d.total) { c.fillStyle = '#9aa3b2'; ssFont(c, 700, wide ? 26 : 32); c.fillText(ssT(d, 'серед ' + d.total + ' учасників', 'of ' + d.total + ' anglers'), rx, ry + (wide ? 112 : 132)); }
var chipY = ry + (wide ? 140 : 164), pl = (d.pts + ssT(d, ' БАЛИ', ' PTS'));
ssFont(c, 900, 26); var pw2 = c.measureText(pl).width + 32;
ssRot(c, rx + pw2 / 2, chipY + 24, -3, function () { c.fillStyle = SS.A; c.fillRect(-pw2 / 2, -24, pw2, 48); c.fillStyle = SS.INK; c.textAlign = 'center'; ssFont(c, 900, 26); c.fillText(pl, 0, 9); });
if (d.num) {
var nt = '№' + d.num; ssFont(c, 900, 26); var nw2 = c.measureText(nt).width + 28;
ssRot(c, rx + pw2 + 12 + nw2 / 2, chipY + 24, 2, function () { c.lineWidth = 3; c.strokeStyle = '#ffffff'; c.strokeRect(-nw2 / 2, -22, nw2, 44); c.fillStyle = '#ffffff'; c.textAlign = 'center'; ssFont(c, 900, 26); c.fillText(nt, 0, 9); });
}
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
ssFmf(c, A.fmf, G.sx + G.sw / 2, cy0 + chH / 2 + 20, 130, 8);
d.tours.forEach(function (t, i) {
var x = pts[i][0];
c.textAlign = 'center'; c.fillStyle = '#ffffff'; ssFont(c, 900, wide ? 22 : 26); c.fillText(t.code ? String(t.fish) : '·', x, ly);
var bw = Math.min(54, step - 8), bg = t.code === 'w' ? SS.A : t.code === 'l' ? '#23262b' : t.code ? '#ffffff' : '#16181c';
c.fillStyle = bg; c.fillRect(x - bw / 2, ly + 12, bw, 34);
c.fillStyle = t.code === 'l' || !t.code ? '#9aa3b2' : SS.INK; ssFont(c, 900, t.lbl.length > 1 ? 16 : 18); c.fillText(t.lbl, x, ly + 36);
});
ssFoot(c, W, H, wide, '#ffffff', '#9aa3b2');
}
function ssGlitchStory(c, W, H, d, A) {
c.fillStyle = SS.INK; c.fillRect(0, 0, W, H);
c.fillStyle = 'rgba(255,255,255,0.025)'; for (var y = 0; y < H; y += 6) c.fillRect(0, y, W, 2);
ssHead(c, A, d, W / 2, 150, 470);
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
var num = d.place ? String(d.place) : '—', nfs = 470;
var gw = W, gh = Math.round(nfs * 0.92), g = document.createElement('canvas'); g.width = gw; g.height = gh;
var gc = g.getContext('2d'); gc.textAlign = 'center'; gc.font = '900 ' + nfs + 'px ' + SS_F; try { gc.letterSpacing = (-nfs * 0.05) + 'px'; } catch (e) {   }
var gb = Math.round(nfs * 0.8);
gc.fillStyle = '#ff3df2'; gc.fillText(num, gw / 2 - 14, gb);
gc.fillStyle = SS.M; gc.fillText(num, gw / 2 + 14, gb);
gc.save(); gc.shadowColor = SS.A; gc.shadowBlur = 70; gc.fillStyle = '#ffffff'; gc.fillText(num, gw / 2, gb); gc.restore();
var ny = 580, cuts = [[0, 0.22, 0], [0.22, 0.31, 34], [0.31, 0.52, 0], [0.52, 0.57, -46], [0.57, 0.74, 0], [0.74, 0.8, 24], [0.8, 1, 0]];
cuts.forEach(function (k) { var sy = Math.round(k[0] * gh), sh = Math.max(1, Math.round((k[1] - k[0]) * gh)); c.drawImage(g, 0, sy, gw, sh, k[2], ny + sy, gw, sh); });
c.fillStyle = SS.A; c.fillRect(120, ny + gh * 0.31, W - 380, 12);
c.fillStyle = '#ffffff'; c.fillRect(300, ny + gh * 0.57, W - 520, 6);
ssFmf(c, A.fmf, W - 150, ny + gh - 120, 170, -8);
var py = ny + gh + 40, suf = '';
var w1 = 0, w2 = (ssFont(c, 900, 84), c.measureText(ssT(d, 'МІСЦЕ', 'PLACE')).width);
var px = (W - w1 - w2) / 2; c.textAlign = 'left';
c.fillStyle = SS.A; c.fillText(suf, px, py); c.fillStyle = '#ffffff'; c.fillText(ssT(d, 'МІСЦЕ', 'PLACE'), px + w1, py);
if (d.total) { c.textAlign = 'center'; c.fillStyle = '#9aa3b2'; ssFont(c, 700, 32); c.fillText(ssT(d, 'серед ' + d.total + ' учасників', 'of ' + d.total + ' anglers'), W / 2, py + 52); }
var sy0 = py + 100, sw = (W - 160) / 3;
c.fillStyle = 'rgba(255,255,255,0.14)'; c.fillRect(80, sy0, W - 160, 2); c.fillRect(80, sy0 + 150, W - 160, 2);
[[d.pts, ssT(d, 'БАЛИ', 'POINTS')], [d.fish, ssT(d, 'РИБ', 'FISH')], [d.pct, ssT(d, 'ПЕРЕМОГ', 'WINS')]].forEach(function (st2, i) {
var x = 80 + i * sw + sw / 2;
if (i) { c.fillStyle = 'rgba(255,255,255,0.14)'; c.fillRect(80 + i * sw, sy0 + 30, 2, 90); }
c.textAlign = 'center'; c.fillStyle = '#ffffff'; ssFit(c, st2[0], sw - 40, 76, 900); c.fillText(st2[0], x, sy0 + 92);
c.fillStyle = SS.A; ssTrack(c, 4); ssFont(c, 800, 22); c.fillText(st2[1], x, sy0 + 128); ssTrack(c, 0);
});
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
function ssPrism(c, W, H, d, A, wide) {
c.fillStyle = '#050605'; c.fillRect(0, 0, W, H);
ssAurora(c, W, H, W * 0.6, H * 0.45, ['rgba(60,232,112,0.9)', 'rgba(64,236,180,0.8)', 'rgba(124,170,255,0.75)', 'rgba(214,120,255,0.7)', 'rgba(255,140,200,0.6)', 'rgba(240,255,160,0.7)'], 0.5);
ssStreaks(c, 0, 0, W, H, 35, 0.06, 80);
ssSparkles(c, [[W * 0.12, H * 0.3, 3], [W * 0.88, H * 0.22, 4], [W * 0.8, H * 0.7, 3], [W * 0.15, H * 0.78, 4], [W * 0.5, H * 0.12, 2, 0.8]]);
var vg = c.createRadialGradient(W / 2, H * 0.52, Math.min(W, H) * 0.3, W / 2, H * 0.52, Math.max(W, H) * 0.7);
vg.addColorStop(0, 'rgba(5,6,5,0)'); vg.addColorStop(1, 'rgba(5,6,5,0.85)'); c.fillStyle = vg; c.fillRect(0, 0, W, H);
ssHead(c, A, d, W / 2, wide ? 46 : 150, wide ? 340 : 470, '#c9ced8');
var K = wide ? { x: 90, y: 230, w: 1260, h: 720 } : { x: 110, y: 520, w: 860, h: 940 };
c.save(); c.shadowColor = 'rgba(0,0,0,0.6)'; c.shadowBlur = 90; c.shadowOffsetY = 30;
ssRR(c, K.x, K.y, K.w, K.h, 50);
c.fillStyle = ssLin(c, K.x, K.y, K.x + K.w, K.y + K.h, [[0, '#f4ffe8'], [0.18, SS.A], [0.34, SS.M], [0.5, '#9ab8ff'], [0.64, '#e3a6ff'], [0.8, '#fff3a8'], [1, SS.A]]);
c.fill(); c.restore();
var ix = K.x + 12, iy = K.y + 12, iw = K.w - 24, ih = K.h - 24;
ssRR(c, ix, iy, iw, ih, 40); c.fillStyle = ssLin(c, ix, iy, ix + iw * 0.4, iy + ih, [[0, '#121612'], [1, '#080a08']]); c.fill();
var pad = 34;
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
var pill = (d.place ? ssT(d, 'МІСЦЕ ', 'PLACE ') + d.place : '') + (d.total ? ssT(d, ' З ', ' OF ') + d.total : '');
ssTrack(c, 2); ssFont(c, 800, 22); var plw = c.measureText(pill.toUpperCase()).width + 32;
ssRR(c, win.x + 22, win.y + 20, plw, 44, 22); c.fillStyle = 'rgba(0,0,0,0.5)'; c.fill();
c.fillStyle = '#ffffff'; c.textAlign = 'left'; c.fillText(pill.toUpperCase(), win.x + 38, win.y + 50); ssTrack(c, 0);
c.restore();
var hx = wide ? win.x + win.w + 40 : ix + pad, hw = wide ? ix + iw - pad - hx : iw - pad * 2, hy = iy + pad;
var lines = [d.sur.toUpperCase(), d.first.toUpperCase()].filter(Boolean);
var fs = ssFitLines(c, lines, hw - 190, 50, 900);
c.fillStyle = '#ffffff'; c.textAlign = 'left';
lines.forEach(function (l, i) { c.fillText(l, hx, hy + fs * 0.86 + i * fs * 1.05); });
c.textAlign = 'right'; c.fillStyle = SS.A; ssFont(c, 900, 58); c.fillText(d.pts, hx + hw, hy + 56);
c.fillStyle = '#9aa3b2'; ssFont(c, 800, 20); c.fillText(ssT(d, 'БАЛИ', 'POINTS'), hx + hw, hy + 86);
var tilesY = wide ? hy + 190 : win.y + win.h + 24, tw = (hw - 24) / 3, th = 132;
[[ssT(d, 'Улов', 'Catch'), d.fish], [ssT(d, 'Перемоги', 'Wins'), d.pct], [ssT(d, 'Рекорд', 'Best'), d.best]].forEach(function (s, i) {
var x = hx + i * (tw + 12);
ssRR(c, x, tilesY, tw, th, 22); c.fillStyle = 'rgba(255,255,255,0.05)'; c.fill(); c.lineWidth = 2; c.strokeStyle = 'rgba(255,255,255,0.10)'; c.stroke();
c.fillStyle = SS.A; ssBolt(c, x + 20, tilesY + 22, 16, 22); c.fill();
c.textAlign = 'left'; c.fillStyle = '#9aa3b2'; ssFont(c, 700, 22); c.fillText(s[0], x + 44, tilesY + 40);
c.fillStyle = '#ffffff'; ssFit(c, s[1], tw - 40, 52, 900); c.fillText(s[1], x + 20, tilesY + 108);
});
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
function pill(txt, x, alignRight) {
ssTrack(c, 2); ssFont(c, 800, 22); var w = c.measureText(txt).width + 32;
var px = alignRight ? x - w : x;
ssRR(c, px, iy + 22, w, 44, 22); c.fillStyle = 'rgba(0,0,0,0.45)'; c.fill();
c.fillStyle = '#ffffff'; c.textAlign = 'left'; c.fillText(txt, px + 16, iy + 52); ssTrack(c, 0);
}
pill(((d.round ? d.round + ' · ' : '') + d.toursN + ssT(d, ' ТУРІВ', ' ROUNDS')).toUpperCase(), ix + 22, false);
if (d.place) pill(String(d.place).padStart(3, '0') + '/' + String(d.total || 0).padStart(3, '0'), ix + iw - 22, true);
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
var pW = wide ? iw * 0.44 - 26 : iw - 44;
var pLines = [d.sur.toUpperCase(), d.first.toUpperCase()].filter(Boolean);
var pFs = ssFitLines(c, pLines, pW - 60 - 150, 54, 900);
var pH = Math.ceil(30 + 40 + pLines.length * pFs * 1.02 + 34 + 128 + 34);
var P = wide ? { x: ix + iw * 0.56, y: iy + Math.max(80, (ih - pH) / 2 + 24), w: pW, h: pH } : { x: ix + 22, y: iy + ih - 22 - Math.max(380, pH), w: pW, h: Math.max(380, pH) };
ssRR(c, P.x, P.y, P.w, P.h, 28); c.fillStyle = 'rgba(5,8,5,0.78)'; c.fill(); c.lineWidth = 2; c.strokeStyle = 'rgba(232,193,90,0.35)'; c.stroke();
var px = P.x + 30, pw = P.w - 60, py = P.y + 30;
var cap = ((d.place ? ssT(d, 'місце ', 'place ') + d.place : '') + (d.total ? ssT(d, ' з ', ' of ') + d.total : '') + (d.num ? ' · №' + d.num : '')).toUpperCase();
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
function styledCanvas(st, fmt, style) {
var wide = fmt === 'wide', photo = photoOf(st.name);
var draw = SS_DRAW[(Math.max(1, Math.min(SS.N, style | 0)) || 1) - 1];
return Promise.all([
loadImg('assets/logo-chrome.svg?v=1').then(function (im) { return im || loadImg('assets/logo-chrome.png?v=1'); }),
loadImg(photo ? 'assets/players/lg/' + encodeURIComponent(photo) + '?v=' + PHOTO_V : null).then(function (im) { return im || loadImg(photo ? 'assets/players/' + encodeURIComponent(photo) + '?v=' + PHOTO_V : null); }),
loadImg('assets/partners/fishmefish.svg?v=1'),
document.fonts && document.fonts.load ? Promise.all([document.fonts.load('900 80px Fixel'), document.fonts.load('700 30px Fixel')]).catch(function () {}) : null
]).then(function (r) {
var W = wide ? 1440 : 1080, H = wide ? 1080 : 1920, cv = document.createElement('canvas');
cv.width = W; cv.height = H;
var c = cv.getContext('2d');
if (I18N.en) {
var _ft = c.fillText.bind(c), _mt = c.measureText.bind(c);
c.fillText = function (s, x, y, w) { return w == null ? _ft(I18N.tr(String(s)), x, y) : _ft(I18N.tr(String(s)), x, y, w); };
c.measureText = function (s) { return _mt(I18N.tr(String(s))); };
}
c.textBaseline = 'alphabetic';
draw(c, W, H, ssData(st), { logo: r[0], face: r[1], fmf: r[2] }, wide);
return cv;
});
}
/* src/js/91-v2-hero-side.js */
var ICON_CAL = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>';
var ICON_PIN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21Z"/><circle cx="12" cy="9.5" r="2.5"/></svg>';
function renderHeader() {
var p = state.payload;
var ev = (p && p.event) || {};
var title = ev.title || (p && p.title) || 'Результати';
el.title.textContent = state.view === 'reg' ? 'Реєстрація' : title;
var parts = String(ev.subtitle || '').split(/\s*[•·]\s*/).filter(Boolean);
el.subtitle.innerHTML = parts.map(function (s, i) {
return '<span>' + (i === 0 ? ICON_CAL : i === 1 ? ICON_PIN : '') + esc(s) + '</span>';
}).join('');
el.subtitle.hidden = !parts.length;
if (state.view === 'list' || !state.view) document.title = title + ' | Trout Master';
renderChrome();
}
var MONTHS_FULL = ['січня', 'лютого', 'березня', 'квітня', 'травня', 'червня', 'липня', 'серпня', 'вересня', 'жовтня', 'листопада', 'грудня'];
function deadlineText(d) {
return d.getDate() + ' ' + MONTHS_FULL[d.getMonth()] + ', ' + d.toLocaleTimeString('uk-UA', { hour: '2-digit', minute: '2-digit' });
}
function seatsInfo() {
var p = state.payload || {}, m = isListMode() ? state.models[0] : null;
if (!m) return null;
return { n: m.rows.length, seats: parseInt(p.seats, 10) || 0 };
}
function seatsBar(si) {
var pct = si.seats ? Math.min(100, Math.round(si.n / si.seats * 100)) : 0;
return '<span class="sbar" role="img" aria-label="' + si.n + ' з ' + si.seats + ' місць зайнято"><span style="width:' + pct + '%"></span></span>';
}
function renderFill() {
var box = document.getElementById('fillCard'), si = seatsInfo(), d = regDeadline();
var on = !!si && si.seats > 0 && state.view === 'list';
box.hidden = !on;
if (!on) return;
box.innerHTML = '<div class="fillcard__row"><b>Заповнено ' + Math.min(si.n, si.seats) + ' з ' + si.seats + ' ' + plural(si.seats, 'місця', 'місць', 'місць') + '</b>' +
(d && regOpenNow() ? '<span>до ' + esc(deadlineText(d)) + '</span>' : '') + '</div>' + seatsBar(si);
}
function renderRegExtras() {
var box = document.getElementById('regSeats'), si = seatsInfo(), d = regDeadline(), open = regOpenNow();
var on = state.view === 'reg' && !!si && open && !state.regDone;
box.hidden = !on;
var note = document.getElementById('regBotNote');
if (note) note.hidden = !(state.view === 'reg' && IN_TG && open && !state.regDone);
var feeEl = document.getElementById('regFee'), fee = feeText();
if (feeEl) {
feeEl.hidden = !fee;
if (fee) {
feeEl.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="6" width="18" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/><path d="M6.5 9.5v5M17.5 9.5v5"/></svg>' +
'<span>Вартість участі — ' + esc(fee) + '</span>';
}
}
if (!on) return;
var free = si.seats ? si.seats - si.n : 0;
var h = '<div class="seats__row"><b>Зареєстровано ' + si.n + (si.seats ? ' з ' + si.seats : '') + '</b>' +
(si.seats ? (free > 0 ? '<span class="ok">ще ' + free + ' ' + plural(free, 'місце', 'місця', 'місць') + '</span>' : '<span class="warn">далі — резерв</span>') : '') + '</div>' +
(si.seats ? seatsBar(si) : '');
if (d) h += '<div class="seats__timer"><span>До закриття</span><span class="ttiles" id="rTimer"></span></div>';
box.innerHTML = h;
renderTimer();
}
function renderChrome() {
renderTableShare();
var p = state.payload;
var list = isListMode();
var t = toursData();
var pill = '', pillOn = false;
if (p && list) {
var open = regOpenNow(), d = regDeadline();
pill = open ? 'Триває реєстрація' + (d ? ' · до ' + deadlineText(d) : '') : 'Реєстрацію закрито';
pillOn = open;
} else if (t) {
var pl = playedTours(t);
pill = pl >= t.rounds ? '' : pl ? 'Зіграно ' + pl + ' з ' + t.rounds + ' турів' : '';
pillOn = pl > 0 && pl < t.rounds;
}
v2.pill.innerHTML = pill ? '<i aria-hidden="true"></i>' + esc(pill) : '';
v2.pill.hidden = !pill;
v2.pill.classList.toggle('is-live', pillOn);
renderKpis();
renderFill();
renderRegExtras();
var stats = statsReady();
v2.heroStats.hidden = !stats || list;
v2.heroReg.hidden = !(list && regOpenNow());
v2.topnav.hidden = !p || !stats || hasHome();
v2.navList.textContent = list ? 'Учасники' : 'Результати';
v2.navStats.hidden = !stats;
v2.navList.setAttribute('aria-current', state.view === 'list' ? 'page' : 'false');
v2.navStats.setAttribute('aria-current', state.view === 'stats' && !state.rulesOpen ? 'page' : 'false');
segSlide(v2.topnav, '[aria-current="page"]');
renderSide();
renderSelbar();
}
function kpi(cls, label, labelM, valHtml, extra) {
return '<div class="kpi ' + cls + '"><span class="kpi__l"><span class="l-d">' + label + '</span><span class="l-m">' + (labelM || label) + '</span></span>' +
'<span class="kpi__v">' + valHtml + '</span>' + (extra || '') + '</div>';
}
var START_HOUR = 8;
function daysToStart() {
var ev = state.payload && state.payload.event, sub = String((ev && ev.subtitle) || '');
var m = sub.match(new RegExp('(\\d{1,2})\\s+(' + MONTHS_FULL.join('|') + ')', 'i'));
if (!m) return null;
var now = new Date(), today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
var d = new Date(now.getFullYear(), MONTHS_FULL.indexOf(m[2].toLowerCase()), parseInt(m[1], 10));
if (d - today < -60 * 864e5) d.setFullYear(d.getFullYear() + 1);
var days = Math.round((d - today) / 864e5);
if (days < 0) return null;
var v = days === 0 ? 'Сьогодні' : days === 1 ? 'Завтра'
: days + ' <small>' + plural(days, 'день', 'дні', 'днів') + '</small>';
d.setHours(START_HOUR, 0, 0, 0);
return { v: v, days: days, at: d, date: m[1] + ' ' + m[2].toLowerCase() };
}
function feeText() {
var fee = String((state.payload && state.payload.fee) || '').trim();
if (/^\d[\d\s]*$/.test(fee)) fee = fee.replace(/\s/g, '').replace(/\B(?=(\d{3})+$)/g, '\u00a0') + '\u00a0грн';
return fee;
}
var CFG_PAY_URL = String(CFG.PAY_URL || '').trim();
function payUrl() {
var u = String((state.payload && state.payload.payUrl) || '').trim();
return /^https:\/\//.test(u) ? u : CFG_PAY_URL;
}
function isPaidMe() {
var paid = {}, mine = state.myNames || [];
((state.payload && state.payload.paid) || []).forEach(function (n) { paid[normName(n)] = 1; });
return mine.length > 0 && mine.every(function (n) { return paid[normName(n)]; });
}
function canPay() { return !!((payUrl() || (state.payload && state.payload.payCard)) && state.payload && state.payload.payOn !== false && isListMode() && !isPaidMe()); }
function startPay(e) {
if (state.payload && state.payload.payCard) { if (e) e.preventDefault(); openPaySheet(); return; }
var tg = IN_TG ? tgApp() : null;
if (tg && typeof tg.openLink === 'function') { if (e) e.preventDefault(); tg.openLink(payUrl()); }
else if (!e) window.open(payUrl(), '_blank', 'noopener');
}
function renderPay() {
var box = document.getElementById('payBox');
if (!box) return;
var on = canPay();
box.hidden = !on;
if (!on) return;
var btn = document.getElementById('payBtn');
if (btn.getAttribute('href') !== payUrl()) btn.setAttribute('href', payUrl());
var fee = feeText(), f = document.getElementById('payFee');
f.hidden = !fee;
if (fee) f.innerHTML = '<span>Вартість: ' + esc(fee) + '</span>';
}
(function () {
var btn = document.getElementById('payBtn');
if (btn) btn.addEventListener('click', startPay);
})();
function renderKpis() {
renderPay();
renderInfoLinks();
var p = state.payload, h = '';
if (!p) {
v2.kpis.innerHTML = state.error ? '' : [0, 1, 2].map(function (i) {
return '<div class="kpi skel-kpi" aria-hidden="true"><i class="skel__bar" style="width:46%"></i><i class="skel__bar skel__bar--lg" style="width:32%"></i></div>';
}).join('');
return;
}
if (isListMode()) {
var m = state.models[0], n = m ? m.rows.length : 0, seats = parseInt(p.seats, 10) || 0;
var pct = seats ? Math.min(100, Math.round(n / seats * 100)) : 0;
h += kpi('', 'Зареєстровано', 'Учасників', n + (seats ? ' <small>/ ' + seats + '</small>' : ''),
seats ? '<span class="kpi__bar" role="img" aria-label="' + n + ' з ' + seats + ' місць зайнято"><span style="width:' + pct + '%"></span></span>' : '');
var start = regOpenNow() ? null : daysToStart();
var soon = start && start.days <= 1 && Date.now() < start.at.getTime();
if (seats && start) {
h += start.days <= 1
? kpi('k-green', 'Старт', 'Старт', start.v, '<span class="kpi__s l-d">' + esc(start.date) + ', ' + START_HOUR + ':00</span>')
: kpi('k-green', 'До старту', 'До старту', start.v, '<span class="kpi__s l-d">' + esc(start.date) + '</span>');
} else if (seats) {
h += n < seats
? kpi('k-green', 'Вільних місць', 'Вільно', (seats - n) + ' <small class="l-m">' + plural(seats - n, 'місце', 'місця', 'місць') + '</small>', '<span class="kpi__s l-d">далі — резерв</span>')
: kpi('', 'Резерв', 'Резерв', (n - seats) + ' <small>' + plural(n - seats, 'учасник', 'учасники', 'учасників') + '</small>', '<span class="kpi__s l-d">усі місця зайняті</span>');
}
if (regOpenNow() && regDeadline()) h += kpi('k-dark', 'До закриття реєстрації', 'До закриття', '<span id="kTimer"></span>');
else if (seats && soon) h += kpi('k-dark', 'До старту', 'До старту', '<span id="sTimer"></span>');
else if (!regOpenNow()) h += kpi('k-dark k-closed', 'Реєстрація', 'Реєстрація', 'Закрита');
v2.kpis.innerHTML = h;
v2.kpis.hidden = false;
renderTimer();
return;
}
var s = standingsRows(), t = toursData();
var lead = s && s.rows.find(function (r) { return r.place === 1; });
var started = s && s.rows.some(function (r) { return r.pts > 0; });
if (lead && started) {
var finished = t && playedTours(t) >= t.rounds;
h += kpi('k-dark d-only', finished ? 'Переможець' : 'Лідер', finished ? 'Переможець' : 'Лідер', esc(lead.name), '<span class="kpi__s">' + [
lead.pts != null ? lead.pts + ' ' + plural(lead.pts, 'бал', 'бали', 'балів') : '',
lead.wins != null ? lead.wins + ' ' + plural(lead.wins, 'перемога', 'перемоги', 'перемог') : '',
lead.fish != null ? lead.fish + ' ' + fishWord(lead.fish) : ''].filter(Boolean).join(' · ') + '</span>');
}
if (t) {
var pl = playedTours(t);
h += kpi('k-tour', 'Турів зіграно', 'Тур', pl + ' <small>/ ' + t.rounds + '</small>',
'<span class="kpi__bar d-only"><span style="width:' + Math.round(pl / t.rounds * 100) + '%"></span></span>');
}
var tf = totalFish();
if (tf != null) {
var tot = tourTotals(t), mx = Math.max.apply(null, tot.map(function (x) { return x || 0; }).concat([1]));
var spark = t && playedTours(t) > 1 ? '<span class="spark d-only" aria-hidden="true">' + tot.map(function (x) {
return '<i style="height:' + (x ? Math.max(2, Math.round(x / mx * 30)) : 0) + 'px"></i>';
}).join('') + '</span>' : '';
var secs = t && playedTours(t) ? tournamentSectors() : null;
var secLine = secs && secs.length > 1 ? '<span class="kpi__s d-only">Найуловистіший сектор: <b>' + secs[0].sector + '</b></span>' : '';
h += kpi(spark ? 'k-spark' : '', 'Усього риби', 'Риби', fmtInt(tf), spark + secLine);
}
if (t && t.avgPerTour != null) h += kpi('d-only', 'Середній улов', 'Середній', fmt1(t.avgPerTour), '<span class="kpi__s">риби на учасника за тур</span>');
var m0 = resultsModel() || state.models[0];
if (m0) h += kpi('m-only', 'Учасників', 'Учасників', String(m0.rows.length));
v2.kpis.innerHTML = h;
v2.kpis.hidden = !h;
}
function renderSide() {
var s = !isListMode() && state.view === 'list' ? standingsRows() : null;
var m = currentModel();
var on = !!s && !!m && /результат/i.test(m.name) && s.rows.some(function (r) { return r.pts > 0; });
v2.side.hidden = !on;
document.documentElement.classList.toggle('has-side', on);
if (!on) { v2.side.innerHTML = ''; return; }
var top3 = [2, 1, 3].map(function (pl) { return s.rows.find(function (r) { return r.place === pl; }); });
var h = '';
if (top3.every(Boolean)) {
h += '<div class="scard"><h3>Подіум</h3><div class="podium">' + top3.map(function (r) {
return '<div class="podium__col p' + r.place + '">' + avatarHtml(r.name).replace('class="av', 'class="av podium__av') +
'<span class="podium__name">' + esc(r.name) + '</span>' +
'<span class="podium__bar">' + r.place + '</span><span class="podium__pts">' + r.pts + ' ' + plural(r.pts, 'бал', 'бали', 'балів') + '</span></div>';
}).join('') + '</div></div>';
}
var byFish = s.rows.filter(function (r) { return r.fish != null; }).slice().sort(function (a, b) { return b.fish - a.fish; }).slice(0, 3);
if (byFish.length) {
var mx = byFish[0].fish || 1;
h += '<div class="scard"><h3>Найбільше риби</h3>' + byFish.map(function (r) {
return '<div class="ftop"><span class="ftop__row"><b>' + esc(r.name) + '</b><span>' + r.fish + ' <small>' + fishWord(r.fish) + '</small></span></span>' +
'<span class="ftop__bar"><span style="width:' + Math.round(r.fish / mx * 100) + '%"></span></span></div>';
}).join('') + '</div>';
}
h += '<div class="scard"><h3>Як рахуються бали</h3><ul class="pts-legend">' +
'<li><span class="code code-w">В</span>перемога — 3</li><li><span class="code code-d">РН</span>рибна нічия — 2</li>' +
'<li><span class="code code-z">БН</span>безрибна нічия — 1</li><li><span class="code code-l">П</span>поразка — 0</li></ul></div>';
v2.side.innerHTML = h;
}
function renderSelbar() {
var name = state.view === 'list' ? selectedPlayerName() : null;
var cardOn = !(state.payload && state.payload.showCard === false);
var on = !!name && cardOn && hasCardData(name);
selShow(on);
if (!on) return;
var pair = cmpPair();
v2.selbar.classList.toggle('is-cmp', !!pair);
v2.selPlace2.hidden = true;
v2.selCardText.textContent = pair ? 'Порівняти' : 'Картка учасника';
if (pair) {
var sr = standingsRows();
[[v2.selPlace, pair[0]], [v2.selPlace2, pair[1]]].forEach(function (x) {
var r = sr && sr.rows.find(function (y) { return normName(y.name) === normName(x[1]); });
x[0].hidden = !(r && r.place);
if (r && r.place) { x[0].textContent = r.place; x[0].className = 'selbar__place' + (x[0] === v2.selPlace2 ? ' selbar__place--2' : '') + (r.place <= 3 ? ' medal-' + r.place : ''); }
});
v2.selLbl.textContent = 'Порівняння';
v2.selName.textContent = pair[0] + '  vs  ' + pair[1];
return;
}
if (isListMode()) {
var m = state.models[0], key = Array.from(state.selected)[0];
var row = m && m.rows.find(function (x) { return x.key === key; });
var n = row && m.placeCol ? row.cells[m.placeCol.c] : '';
v2.selLbl.textContent = 'Вибрано в списку';
v2.selPlace.hidden = !n;
v2.selPlace.textContent = n;
v2.selPlace.className = 'selbar__place';
v2.selName.textContent = name;
return;
}
v2.selLbl.textContent = 'Вибрано в таблиці';
var s = standingsRows(), r = s && s.rows.find(function (x) { return normName(x.name) === normName(name); });
v2.selPlace.hidden = !(r && r.place);
if (r && r.place) {
v2.selPlace.textContent = r.place;
v2.selPlace.className = 'selbar__place' + (r.place <= 3 ? ' medal-' + r.place : '');
}
v2.selName.textContent = name + (r && r.pts != null ? ' · ' + r.pts + ' ' + plural(r.pts, 'бал', 'бали', 'балів') : '');
}
function selShow(on) {
var sb = v2.selbar, root = document.documentElement;
clearTimeout(sb._t);
if (on) {
if (sb.hidden) { sb.hidden = false; void sb.offsetWidth; }
sb.classList.add('is-on'); root.classList.add('sel-on');
return;
}
root.classList.remove('sel-on');
if (sb.hidden) return;
sb.classList.remove('is-on');
sb._t = setTimeout(function () { if (!sb.classList.contains('is-on')) sb.hidden = true; }, 280);
}
if (v2.selbar && v2.selbar.parentNode !== document.body) document.body.appendChild(v2.selbar);
(function () {
var bt = document.querySelector('.bcard .btools');
if (!bt) return;
var put = function () { document.documentElement.style.setProperty('--bt-h', (bt.getBoundingClientRect().height - 1) + 'px'); };
put();
if (window.ResizeObserver) new ResizeObserver(put).observe(bt); else window.addEventListener('resize', put);
})();
/* src/js/92-v2-table.js */
function segSlide(box, sel) {
if (!box) return;
var b = box.querySelector(sel);
var ind = box.querySelector('.seg-ind');
if (!b || !b.offsetWidth) { if (ind) ind.style.opacity = '0'; box.classList.remove('has-seg'); box._seg = null; return; }
if (!ind) { ind = document.createElement('i'); ind.className = 'seg-ind'; ind.setAttribute('aria-hidden', 'true'); box.insertBefore(ind, box.firstChild); }
box.classList.add('has-seg');
var to = { x: b.offsetLeft, y: b.offsetTop, w: b.offsetWidth, h: b.offsetHeight }, from = box._seg;
function put(p) { ind.style.transform = 'translate(' + p.x + 'px,' + p.y + 'px)'; ind.style.width = p.w + 'px'; ind.style.height = p.h + 'px'; }
if (from && !REDUCED && (from.x !== to.x || from.w !== to.w)) {
ind.style.transition = 'none'; put(from); void ind.offsetWidth; ind.style.transition = '';
} else if (!from) { ind.style.transition = 'none'; put(to); void ind.offsetWidth; ind.style.transition = ''; }
put(to); ind.style.opacity = '1';
box._seg = to;
box.classList.add('has-seg');
}
function slideTabs() { segSlide(el.tabs, '.tab[aria-selected="true"]'); }
window.addEventListener('resize', function () {
el.tabs._seg = null; slideTabs();
if (v2.topnav) { v2.topnav._seg = null; segSlide(v2.topnav, '[aria-current="page"]'); }
});
if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { el.tabs._seg = null; slideTabs(); });
function renderTabs() {
var list = isListMode();
if (state.models.length < 2) el.tabs.innerHTML = '';
else {
var cur = currentModel();
el.tabs.innerHTML = state.models.map(function (m, i) {
var sel = m === cur;
return '<button type="button" class="tab" role="tab" id="tab-' + i + '" data-tab="' + esc(m.name) +
'" aria-selected="' + sel + '" tabindex="' + (sel ? 0 : -1) + '">' + esc(tabLabel(m.name)) + '</button>';
}).join('');
el.board.setAttribute('aria-labelledby', 'tab-' + state.models.indexOf(cur));
slideTabs();
}
renderSide();
var m = currentModel();
var tours = !!m && /^тур/i.test(m.name.trim()) && !!toursData();
v2.legend.hidden = !tours;
if (!list) { var bp = document.getElementById('boardPaid'); if (bp) bp.hidden = true; }
if (list) {
v2.bTitle.textContent = 'Список учасників';
v2.bSub.textContent = 'У порядку реєстрації';
} else if (tours) {
v2.bTitle.textContent = 'Результати по турах';
v2.bSub.textContent = 'У клітинці — результат і улов учасника в турі';
} else {
v2.bTitle.textContent = m ? (/результат/i.test(m.name) ? 'Підсумкова таблиця' : m.name) : 'Результати';
v2.bSub.textContent = m && /результат/i.test(m.name) ? 'Бали → перемоги → риба' : '';
}
}
function renderBoard() {
var m = currentModel();
el.board.classList.remove('is-wide', 'is-compact', 'v2');
if (!m || !m.rows.length) { renderTable(); return; }
var html = null;
if (isListMode()) html = participantsHtml(m);
else if (/результат/i.test(m.name)) html = standingsHtml();
else if (/^тур/i.test(m.name.trim())) html = toursHtml();
if (html == null) { renderTable(); return; }
var sc = el.board.querySelector('.tgrid');
var x = sc ? sc.scrollLeft : 0;
var flip = !REDUCED && state.changeTime && state.flipDone !== state.changeTime && el.board._model === m.name && state.view === 'list';
var before = {};
if (flip) [].forEach.call(el.board.querySelectorAll('[data-key]'), function (r) { before[r.getAttribute('data-key')] = r.getBoundingClientRect().top; });
el.board.classList.add('v2');
el.board.innerHTML = html;
el.board._model = m.name;
var sc2 = el.board.querySelector('.tgrid');
if (sc2) sc2.scrollLeft = x;
syncTgridHead();
if (flip) { state.flipDone = state.changeTime; flipRows(before); }
}
function flipRows(before) {
var moved = [];
[].forEach.call(el.board.querySelectorAll('[data-key]'), function (r) {
var k = r.getAttribute('data-key');
if (!(k in before)) return;
var dy = before[k] - r.getBoundingClientRect().top;
if (Math.abs(dy) < 2) return;
r.style.transition = 'none';
r.style.transform = 'translateY(' + dy + 'px)';
r.classList.add('is-moving');
moved.push(r);
});
if (!moved.length) return;
void el.board.offsetWidth;
requestAnimationFrame(function () {
moved.forEach(function (r, i) {
r.style.transition = 'transform 0.75s cubic-bezier(0.2, 0.8, 0.2, 1) ' + Math.min(i * 30, 240) + 'ms';
r.style.transform = '';
setTimeout(function () { r.classList.remove('is-moving'); r.style.transition = ''; }, 1100 + Math.min(i * 30, 240));
});
});
}
function syncTgridHead() {
var sc = el.board.querySelector('.tgrid'), hd = el.board.querySelector('.tgrid-hd');
if (sc && hd) hd.scrollLeft = sc.scrollLeft;
}
el.board.addEventListener('scroll', function (e) {
if (e.target && e.target.classList && e.target.classList.contains('tgrid')) syncTgridHead();
}, true);
function medalCls(place, started) { return started && place >= 1 && place <= 3 ? ' medal-' + place : ''; }
function moveHtml(mv) {
if (!mv) return '';
var n = Math.abs(mv), txt = (mv > 0 ? 'піднявся на ' : 'опустився на ') + n + ' ' + plural(n, 'місце', 'місця', 'місць');
return '<span class="mv ' + (mv > 0 ? 'up' : 'down') + '" title="' + txt + '"><span aria-hidden="true">' + (mv > 0 ? '▲' : '▼') + n +
'</span><span class="visually-hidden">, ' + txt + '</span></span>';
}
function standingsHtml() {
var s = standingsRows();
if (!s) return null;
var started = s.rows.some(function (r) { return r.pts > 0; });
var hasT = s.rows.some(function (r) { return r.cnt; });
var fishTotal = totalFish();
var flashOn = Date.now() - state.changeTime < 3500;
var changed = state.changed[s.model.name] || {};
var rows = s.rows.filter(function (r) { return matchQuery(r.name); });
var tt = toursData(), fin = !!(tt && playedTours(tt) >= tt.rounds);
var mvLeft = fin ? 5000 - (Date.now() - state.changeTime) : Infinity, mvOn = mvLeft > 0;
clearTimeout(state.mvTimer);
if (fin && mvOn) state.mvTimer = setTimeout(function () {
[].forEach.call(document.querySelectorAll('.rk .mv'), function (e) { e.classList.add('mv-out'); });
}, mvLeft);
var head = '<div class="rk-row rk-head" role="row">' +
'<span class="c-pl" role="columnheader">Місце</span><span class="c-nm" role="columnheader">Учасник</span>' +
(hasT ? '<span class="c-form d-only" role="columnheader">Останні 5</span><span class="c-wdl d-only" role="columnheader">В · РН · БН · П</span>' : '') +
'<span class="c-pts" role="columnheader"><span class="d-only">Бали</span><span class="m-only">Бали · риби' + (fishTotal ? ' (' + fmtInt(fishTotal) + ')' : '') + '</span></span>' +
'<span class="c-win d-only" role="columnheader">Перемоги</span>' +
'<span class="c-fish d-only" role="columnheader">Риби' + (fishTotal ? ' (' + fmtInt(fishTotal) + ')' : '') + '</span></div>';
var body = rows.map(function (r, i) {
var sel = isSel(r.key);
var cls = 'rk-row r' + (ZEBRA && i % 2 ? ' z' : '') + (sel ? ' is-sel' : '') + medalCls(r.place, started) +
(flashOn && changed[r.key] ? ' flash' : '') + (hasT ? '' : ' no-t');
var form = r.form.map(function (c) { return '<span class="fb fb-' + c + '" title="' + RC[c][1] + '">' + RC[c][0] + '</span>'; }).join('');
var wdl = r.cnt ? '<b class="c-w">' + r.cnt.w + '</b> · <b class="c-d">' + r.cnt.d + '</b> · <b class="c-z">' + r.cnt.z + '</b> · <b class="c-l">' + r.cnt.l + '</b>' : '';
var wdlM = r.cnt ? r.cnt.w + 'В · ' + r.cnt.d + 'РН · ' + r.cnt.z + 'БН · ' + r.cnt.l + 'П' : '';
return '<div class="' + cls + '" role="row" data-key="' + esc(r.key) + '" tabindex="0" aria-selected="' + sel + '">' +
'<span class="c-pl" role="cell"><span class="pc">' + (r.place != null ? r.place : '') + '</span>' + (mvOn ? moveHtml(r.move) : '') + '</span>' +
'<span class="c-nm" role="cell">' + avatarHtml(r.name) + '<span class="nmw">' +
'<span class="rk-nm">' + esc(r.name) + '</span>' +
(r.num ? '<span class="sub d-only">№ ' + r.num + '</span>' : '') +
(r.cnt ? '<span class="msub m-only">' + wdlM + '</span>' : '') +
'</span></span>' +
(hasT ? '<span class="c-form d-only" role="cell">' + form + '</span><span class="c-wdl d-only" role="cell">' + wdl + '</span>' : '') +
'<span class="c-pts" role="cell"><b>' + (mvOn && r.move ? '<span class="m-only">' + moveHtml(r.move) + '</span>' : '') + (r.pts != null ? r.pts : '') + '</b>' +
(r.fish != null ? '<small class="m-only">' + r.fish + ' ' + fishWord(r.fish) + '</small>' : '') + '</span>' +
'<span class="c-win d-only" role="cell">' + (r.wins != null ? r.wins : '') + '</span>' +
'<span class="c-fish d-only" role="cell">' + (r.fish != null ? r.fish : '') + '</span>' +
'</div>';
}).join('');
if (!rows.length) body = '<div class="empty"><strong>Нікого не знайдено</strong>Спробуйте інше прізвище.</div>';
return '<div class="rk' + (hasT ? '' : ' no-t') + '" role="table" aria-label="Підсумкова таблиця">' + head + body + '</div>';
}
function toursHtml() {
var t = toursData();
if (!t) return null;
var places = placeByName(), s = standingsRows();
var sByName = {};
if (s) s.rows.forEach(function (r) { sByName[normName(r.name)] = r; });
var started = s && s.rows.some(function (r) { return r.pts > 0; });
var list = Object.keys(t.byName).map(function (k) { return t.byName[k]; });
list.forEach(function (x) { var r = sByName[normName(x.name)]; x._st = r || null; });
list.sort(function (a, b) {
var pa = a._st && a._st.place != null ? a._st.place : 999, pb = b._st && b._st.place != null ? b._st.place : 999;
return pa - pb;
});
list = list.filter(function (x) { return matchQuery(x.name); });
var tot = tourTotals(t);
var head = '<div class="tr-row tr-head"><span class="t-pl">#</span><span class="t-nm">Учасник</span>' +
tot.map(function (f, i) { return '<span class="t-c"><b>' + (i + 1) + '</b><small>' + (f != null ? f : '') + '</small></span>'; }).join('') +
'<span class="t-s d-only">Бали</span><span class="t-s d-only">Перем.</span><span class="t-s d-only">Риби</span></div>';
var body = list.map(function (x, i) {
var st = x._st, key = st ? st.key : x.name, sel = isSel(key);
var cells = x.tours.map(function (c) {
if (!c.code) return '<span class="t-c"><span class="tc tc-none" title="Тур ' + c.n + ': ще не зіграно">–</span></span>';
return '<span class="t-c"><span class="tc tc-' + c.code + '" title="Тур ' + c.n + ': ' + RC[c.code][1] + ', ' + c.fish + ' ' + fishWord(c.fish) + '">' +
'<small>' + RC[c.code][0] + '</small><b>' + c.fish + '</b></span></span>';
}).join('');
return '<div class="tr-row r' + (ZEBRA && i % 2 ? ' z' : '') + (sel ? ' is-sel' : '') + '" data-key="' + esc(key) + '" tabindex="0" aria-selected="' + sel + '">' +
'<span class="t-pl"><span class="pc' + medalCls(st && st.place, started) + '">' + (st && st.place != null ? st.place : '') + '</span></span>' +
'<span class="t-nm">' + esc(x.name) + '</span>' + cells +
'<span class="t-s d-only"><b>' + (st && st.pts != null ? st.pts : (x.points != null ? x.points : '')) + '</b></span>' +
'<span class="t-s d-only">' + (st && st.wins != null ? st.wins : '') + '</span>' +
'<span class="t-s d-only">' + (st && st.fish != null ? st.fish : '') + '</span></div>';
}).join('');
if (!list.length) body = '<div class="empty"><strong>Нікого не знайдено</strong>Спробуйте інше прізвище.</div>';
return '<p class="tgrid-hint m-only" aria-hidden="true">гортайте →</p><div class="tgrid-hd" aria-hidden="true"><div class="tgrid__in">' + head + '</div></div>' +
'<div class="tgrid" role="region" aria-label="Результати по турах" tabindex="0"><div class="tgrid__in">' + head + body + '</div></div>';
}
function participantsHtml(m) {
var pl = state.payload || {};
var seats = parseInt(pl.seats, 10) || 0;
var all = m.rows.map(function (row, i) {
return { key: row.key, i: i, n: m.placeCol ? row.cells[m.placeCol.c] : String(i + 1), name: m.nameCol ? row.cells[m.nameCol.c] : row.key };
});
var main = seats ? all.slice(0, seats) : all, reserve = seats ? all.slice(seats) : [];
var open = !!pl.registration;
var free = open && seats && all.length < seats ? seats - all.length : 0;
var regAt = pl.regAt && typeof pl.regAt === 'object' ? pl.regAt : null, regAtN = {};
if (regAt) Object.keys(regAt).forEach(function (k) { regAtN[normName(k)] = +regAt[k]; });
var newest = all.length - 2;
function isNew(p) {
if (!open) return false;
if (regAt) { var t = regAtN[normName(p.name)]; return !!t && Date.now() - t < 864e5; }
return p.i >= newest && p.i > 0 && all.length > 3;
}
var paid = {};
(Array.isArray(pl.paid) ? pl.paid : []).forEach(function (n) { paid[normName(n)] = 1; });
var PAID_IC = '<img class="pt__paid" src="assets/icons/paid.webp?v=2" width="28" height="28" alt="Оплачено" title="Участь оплачена" decoding="async">';
var half = 1;
function z2(j) { return (j % half) % 2 ? ' z2' : ''; }
function olOpen(count) { half = Math.max(1, Math.ceil(count / 2)); return '<ol class="plist" style="--rows:' + half + '">'; }
function item(p, j) {
var sel = isSel(p.key);
return '<li class="pt r' + (j % 2 ? ' z1' : '') + z2(j) + (sel ? ' is-sel' : '') + '" data-key="' + esc(p.key) + '">' +
'<span class="pt__n">' + esc(p.n) + '</span>' + avatarHtml(p.name) +
'<span class="pt__nm">' + esc(p.name) + '</span>' + (isNew(p) ? '<span class="pt__new">new</span>' : '') +
(paid[normName(p.name)] ? PAID_IC : '') + '</li>';
}
var vis = main.filter(function (p) { return matchQuery(p.name); });
var nFree = free && !state.query ? free : 0;
var nPaid = main.filter(function (p) { return paid[normName(p.name)]; }).length;
var paidPill = nPaid ? '<span class="plist-paid" title="Оплатили участь"><img src="assets/icons/paid.webp?v=2" width="20" height="20" alt="">' + nPaid + '/' + main.length + '</span>' : '';
var bp = document.getElementById('boardPaid');
if (bp) { bp.hidden = !nPaid; bp.innerHTML = nPaid ? '<img src="assets/icons/paid.webp?v=2" width="20" height="20" alt="">' + nPaid + '/' + main.length : ''; }
var h = '<div class="plist-head m-only" aria-hidden="true"><span>Учасник</span><span class="plist-head__r">' + paidPill + '<span>№</span></span></div>' + olOpen(vis.length + nFree) + vis.map(item).join('');
if (nFree) {
for (var k = 0; k < nFree; k++) {
var j = vis.length + k, nn = all.length + k + 1;
h += '<li class="pt pt--free' + (j % 2 ? ' z1' : '') + z2(j) + '"><span class="pt__n">' + nn + '</span>' +
'<span class="av av--free" aria-hidden="true"></span><span class="pt__nm">Вільне місце</span></li>';
}
}
h += '</ol>';
var rv = reserve.filter(function (p) { return matchQuery(p.name); });
if (rv.length) h += '<p class="plist-sep">Резерв</p>' + olOpen(rv.length) + rv.map(item).join('') + '</ol>';
if (!vis.length && !rv.length) h = '<div class="empty"><strong>Нікого не знайдено</strong>Спробуйте інше прізвище.</div>';
return h;
}
function renderInfo() { if (el.info) el.info.hidden = true; }
/* src/js/93-v2-events.js */
var searchClear = document.getElementById('searchClear');
function syncClear() { if (searchClear) searchClear.hidden = !v2.search.value; }
v2.search.addEventListener('input', function () { state.query = v2.search.value; syncClear(); renderBoard(); });
if (searchClear) searchClear.addEventListener('click', function (e) {
e.preventDefault();
v2.search.value = '';
v2.search.dispatchEvent(new Event('input', { bubbles: true }));
v2.search.focus();
});
v2.navList.addEventListener('click', function () { goList(); });
document.getElementById('heroBack').addEventListener('click', function () { goBack(); });
v2.navStats.addEventListener('click', function () { goStats(); });
document.getElementById('logoHome').addEventListener('click', function (e) {
if (e.metaKey || e.ctrlKey || e.shiftKey || e.button === 1) return;
e.preventDefault();
if (hasHome()) { if (state.view === 'home' && HOME.sec !== 'tours') { openSec('tours'); return; } HOME.sec = 'tours'; goHome(); return; }
if (state.view !== 'list') goList();
else window.scrollTo({ top: 0, behavior: REDUCED ? 'auto' : 'smooth' });
});
v2.heroStats.addEventListener('click', function () { goStats(); });
v2.heroReg.addEventListener('click', function () { goReg(); });
v2.selCard.addEventListener('click', function () { if (cmpPair()) goCompare(); else goCard(); });
v2.selClear.addEventListener('click', function () {
selectOnly(null);
Array.prototype.forEach.call(el.board.querySelectorAll('[data-key]'), function (row) {
row.classList.remove('is-sel');
if (row.hasAttribute('aria-selected')) row.setAttribute('aria-selected', 'false');
});
});
var toastT = null;
function toast(msg) {
var t = v2.toast;
t.textContent = msg;
clearTimeout(toastT);
t.classList.remove('is-in', 'is-out');
t.classList.add('toast--top');
var nb = document.querySelector('.topbar');
var y = nb ? Math.max(0, nb.getBoundingClientRect().bottom) : 0;
t.style.top = (y + 12) + 'px';
t.hidden = false; void t.offsetWidth;
t.classList.add('is-in');
toastT = setTimeout(function () {
t.classList.remove('is-in'); t.classList.add('is-out');
toastT = setTimeout(function () { t.hidden = true; t.classList.remove('is-out', 'toast--top'); t.style.top = ''; }, 320);
}, 2400);
}
(function () {
var b = document.getElementById('refreshBtn');
if (!b) return;
var t0 = 0;
b.addEventListener('click', function () {
if (b.classList.contains('is-spin')) return;
b.classList.add('is-spin'); b.setAttribute('aria-busy', 'true'); t0 = Date.now();
load();
});
window.addEventListener('tm:loaded', function () {
if (!b.classList.contains('is-spin')) return;
setTimeout(function () {
b.classList.remove('is-spin'); b.removeAttribute('aria-busy');
var r = state.lastLoad || {};
toast(!r.ok ? 'Не вдалося оновити. Перевірте інтернет' : r.changed ? '✓ Оновлено: є нові дані' : '✓ Оновлено — змін немає');
}, Math.max(0, 700 - (Date.now() - t0)));
});
})();
(function () {
var sw = document.getElementById('langSw');
if (!sw) return;
var btns = [].slice.call(sw.querySelectorAll('[data-lang]'));
function mark() {
btns.forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-lang') === (I18N.lang || 'uk'))); });
segSlide(sw, '[aria-pressed="true"]');
}
mark();
window.addEventListener('resize', function () { sw._seg = null; mark(); });
if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { sw._seg = null; mark(); });
btns.forEach(function (b) {
b.addEventListener('click', function () { if (I18N.setLang) I18N.setLang(b.getAttribute('data-lang')); });
});
window.addEventListener('tm:lang', function () {
mark();
var y = window.scrollY;
try {
renderStatus(false);
if (state.payload) renderAll();
renderSelbar(); renderSide(); renderTimer();
if (v2.selbar.hidden) v2.selName.textContent = '';
if (state.view !== 'card' && pc && pc.body) pc.body.innerHTML = '';
if (state.view !== 'stats' && ts && ts.body) ts.body.innerHTML = '';
if (story && story.el && !story.el.hidden) renderStory();
} catch (e) {   }
window.scrollTo(0, y);
slideTabs();
});
})();
var SHARE_IMG = 'assets/og.jpg?v=2', shareFile = null;
function preloadShareImg() {
if (shareFile || !window.File || !window.fetch) return;
fetch(SHARE_IMG).then(function (r) { return r.ok ? r.blob() : null; }).then(function (b) {
if (b) shareFile = new File([b], 'trout-master.jpg', { type: 'image/jpeg' });
}).catch(function () {});
}
function wantShareImg() { if (!IN_TG && state.view !== 'home') preloadShareImg(); }
window.addEventListener('tm:loaded', function () { setTimeout(wantShareImg, 1500); });
function tgShareMessage(tg, url, text, btn, fallback) {
var done = false, to = setTimeout(function () { if (!done) { done = true; fallback(); } }, 6000);
fetch(API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
body: JSON.stringify({ action: 'shareMsg', tg: tg.initData, url: url, text: text, btn: btn }) })
.then(function (r) { return r.json(); })
.then(function (res) {
if (done) return;
done = true; clearTimeout(to);
if (res && res.ok && res.id) tg.shareMessage(res.id, function () {});
else fallback();
})
.catch(function () { if (!done) { done = true; clearTimeout(to); fallback(); } });
}
function shareLink(url, text, btn) {
text = I18N.tr(text);
var tg = window.Telegram && window.Telegram.WebApp;
if (tg && tg.initData && typeof tg.shareMessage === 'function' && API && (!tg.isVersionAtLeast || tg.isVersionAtLeast('8.0'))) {
tgShareMessage(tg, url, text, I18N.tr(btn || 'Відкрити в TROUT MASTER'), function () { shareLinkPlain(url, text, tg); });
return;
}
shareLinkPlain(url, text, tg);
}
function shareLinkPlain(url, text, tg) {
try {
if (tg && tg.initData && tg.openTelegramLink) {
tg.openTelegramLink('https://t.me/share/url?url=' + encodeURIComponent(url) + '&text=' + encodeURIComponent(text));
return;
}
} catch (e) {   }
if (shareFile && navigator.canShare && navigator.share) {
var d = { files: [shareFile], text: text + '\n' + url };
try { if (navigator.canShare(d)) { navigator.share(d).catch(function () {}); return; } } catch (e) {   }
}
if (navigator.share && /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent)) {
navigator.share({ title: text, text: text, url: url }).catch(function () {});
return;
}
var done = function () { toast('✓ Посилання скопійовано'); };
if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(done, function () { toast(url); });
else toast(url);
}
if (v2.share) v2.share.addEventListener('click', function () {
var ev = (state.payload && state.payload.event) || {};
shareLink(shareUrl(), (ev.title || 'TROUT MASTER') + ': результати наживо', 'Дивитися результати');
});
el.board.addEventListener('keydown', function (e) {
if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('.r[data-key]')) { e.preventDefault(); e.target.click(); }
});
/* src/js/94-v2-info.js */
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
if (canPay()) h += '<button type="button" class="kpi hlink hlink--pay d-only" data-info="pay"><img src="assets/icons/paid.webp?v=2" alt="" aria-hidden="true">' +
'<span class="hlink__txt"><b>Оплатити участь</b><small>' + esc(feeText() ? 'Вартість: ' + feeText() : 'Monobank') + '</small></span>' + I_GO + '</button>';
if (venueCur()) h += '<button type="button" class="kpi hlink" data-info="map">' + I_PIN +
'<span class="hlink__txt"><b>Як доїхати</b><small>Навігатор</small></span>' + I_GO + '</button>';
if (rules) h += '<button type="button" class="kpi hlink" data-info="rules">' + I_DOC +
'<span class="hlink__txt"><b>Положення</b><small>Прочитати</small></span>' + I_GO + '</button>';
if (box.innerHTML !== h) box.innerHTML = h;
box.classList.toggle('hlinks--1', !(venueCur() && rules));
}
var mapSheet = document.getElementById('mapSheet');
function openLinkOut(url) {
var tg = IN_TG ? tgApp() : null;
if (tg && typeof tg.openLink === 'function') { tg.openLink(url); return true; }
return false;
}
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
document.documentElement.classList.add('sheet-lock');
schedSheet.hidden = false;
requestAnimationFrame(function () { schedSheet.classList.add('is-on'); });
try { var tg = tgApp(); tg && tg.HapticFeedback && tg.HapticFeedback.impactOccurred('light'); } catch (e) {   }
}
function closeSchedSheet() {
if (!schedSheet || schedSheet.hidden) return;
schedSheet.classList.remove('is-on');
document.documentElement.classList.remove('sheet-lock');
setTimeout(function () { schedSheet.hidden = true; }, REDUCED ? 0 : 280);
}
if (schedSheet) {
schedSheet.addEventListener('click', function (e) { if (e.target.closest('[data-sched="close"]')) closeSchedSheet(); });
var box = schedSheet.querySelector('.mapsheet__box'), drag = null;
document.addEventListener('touchstart', function (e) {
if (schedSheet.hidden) return;
var b = document.getElementById('schedBody');
drag = { y0: e.touches[0].clientY, t0: Date.now(), dy: 0, inList: b.contains(e.target) && b.scrollHeight > b.clientHeight + 1, top: b.scrollTop };
}, { passive: true, capture: true });
document.addEventListener('touchmove', function (e) {
if (schedSheet.hidden || !drag) return;
var b = document.getElementById('schedBody'), dy = e.touches[0].clientY - drag.y0;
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
function goRules() {
if (!rulesData()) return;
state.rulesOpen = true;
if (state.view === 'stats') { renderStats(); window.scrollTo(0, 0); return; }
state.regPushed = true;
try { history.pushState({ tmView: 'stats' }, '', IN_TG ? location.href : viewHash('rules')); } catch (e) { state.regPushed = false; }
setView('stats');
}
function schedLine(s) {
var m = String(s).match(/^(\d{1,2}[:.]\d{2}(?:\s*[-–—]\s*\d{1,2}[:.]\d{2})?|\d+\s*(?:хв|год|min(?:utes?)?|h(?:ours?)?)\.?)\s*[-–—:]\s*(.+)$/i);
return m ? [m[1].replace('.', ':'), m[2]] : null;
}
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
if (a && openLinkOut(a.href)) e.preventDefault();
});
var paySheet = document.getElementById('paySheet');
function cardDigits(s) { var m = String(s || '').replace(/[\s-]/g, '').match(/\d{16}/); return m ? m[0] : ''; }
function openPaySheet() {
var pl = state.payload || {}, card = String(pl.payCard || ''), num = cardDigits(card);
var rest = num ? card.replace(/[\d\s-]{16,23}/, '').replace(/^[\s·,—-]+|[\s·,—-]+$/g, '') : card;
document.getElementById('payCard').innerHTML = num
? '<b>' + num.slice(0, 4) + ' **** **** ' + num.slice(-4) + '</b>' + (rest ? '<small>' + esc(rest) + '</small>' : '')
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
try { var h = IN_TG && tgApp() && tgApp().HapticFeedback; if (h) h.notificationOccurred('success'); } catch (er) {   }
}, function () { toast('Не вдалося скопіювати'); });
return;
}
if (k === 'mono') { if (openLinkOut(t.href)) e.preventDefault(); closePaySheet(); }
});
document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closePaySheet(); });
(function sheetSwipe() {
var box = null, sy = 0, dy = 0, t0 = 0, on = false, decided = false;
function closeOf(sheet) { return sheet.querySelector('[data-lg-close], [data-pay="close"], [data-map="close"]'); }
document.addEventListener('touchstart', function (e) {
var b = e.target.closest && e.target.closest('.mapsheet:not([hidden]) .mapsheet__box');
if (!b || e.touches.length !== 1 || window.innerWidth >= 980) return;
if (b.scrollTop > 0 && !e.target.closest('.lbsheet__grip')) return;
box = b; on = true; decided = false; sy = e.touches[0].clientY; dy = 0; t0 = Date.now();
}, { passive: true });
document.addEventListener('touchmove', function (e) {
if (!on) return;
var my = e.touches[0].clientY - sy;
if (!decided) {
if (Math.abs(my) < 6) return;
decided = true;
if (my < 0) { on = false; return; }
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
document.addEventListener('touchmove', function (e) {
if (e.target.closest && e.target.closest('.mapsheet:not([hidden]) .mapsheet__bg') && e.cancelable) e.preventDefault();
}, { passive: false });
})();
/* src/js/95-deeplinks.js */
var wantM = /(?:tgWebAppStartParam=|#)p(\d+)(?:&|$)/.exec(location.hash + '&' + location.search.replace(/^\?/, ''));
state.wantPlayer = wantM ? +wantM[1] : null;
if (!IN_TG && /^#p\d+$/.test(location.hash)) {
try { history.replaceState({ tmView: 'list' }, '', SITE_ROOT + location.search); } catch (e) {   }
}
function takeHashPlayer() {
var m = /^#p(\d+)$/.exec(location.hash);
if (!m || IN_TG) return false;
try { history.replaceState({ tmView: 'list' }, '', SITE_ROOT + location.search); } catch (e) {   }
state.wantPlayer = +m[1];
if (state.payload) openWantedPlayer();
return true;
}
var selM = /(?:^|[?&])sel=(\d+)(?:&|$)/.exec(location.search);
state.wantSelect = selM ? +selM[1] : null;
if (state.wantSelect) state.selFromLink = true;
function selectWanted() {
if (!state.wantSelect) return;
var n = state.wantSelect, name = null;
if (isListMode()) {
var m = state.models[0];
var row = m && m.rows.find(function (r) { return +String(r.cells[0]).trim() === n; });
if (row && m.nameCol) name = row.cells[m.nameCol.c];
} else {
var dp = drawData() && drawData().players.find(function (x) { return +x.n === n; });
if (dp) name = dp.name;
}
if (!name) return;
state.wantSelect = null;
var s = standingsRows(), r = s && s.rows.find(function (x) { return normName(x.name) === normName(name); });
selectOnly(r ? r.key : name);
renderBoard();
setTimeout(function () {
var el2 = el.board.querySelector('.is-sel');
if (el2) try { el2.scrollIntoView({ block: 'center' }); } catch (e) {   }
}, 60);
}
function openWantedPlayer() {
selectWanted();
var pending = state.cardPending;
state.cardPending = false;
var dp = state.wantPlayer && drawData() ? drawData().players.find(function (x) { return +x.n === state.wantPlayer; }) : null;
state.wantPlayer = null;
if (!dp || !hasCardData(dp.name)) {
if (pending && state.view === 'card') goList();
return;
}
var s = standingsRows(), r = s && s.rows.find(function (x) { return normName(x.name) === normName(dp.name); });
selectOnly(r ? r.key : dp.name);
renderBoard();
if (pending && state.view === 'card') { renderCard(); return; }
if (state.view !== 'list') { state.regPushed = false; setView('list'); }
goCard();
}
/* src/js/96-table-story.js */
function tableHeading() {
var S = tournamentStats();
if (S && S.rounds && S.played >= S.rounds) return 'Підсумкова таблиця';
if (S && S.rounds && S.played) return I18N.en ? 'After round ' + S.played + ' of ' + S.rounds : 'Після ' + S.played + ' туру з ' + S.rounds;
return 'Таблиця';
}
function canShareTable() {
if (isListMode()) return false;
var s = standingsRows();
return !!(s && s.rows.some(function (r) { return r.pts > 0; }));
}
function tableRows() {
var s = standingsRows();
if (!s) return [];
return s.rows.filter(function (r) { return r.place; }).sort(function (a, b) { return a.place - b.place; });
}
function photoFor(name, big) {
var f = photoOf(name);
if (!f) return Promise.resolve(null);
var small = 'assets/players/' + encodeURIComponent(f) + '?v=' + PHOTO_V;
return big ? loadImg('assets/players/lg/' + encodeURIComponent(f) + '?v=' + PHOTO_V).then(function (im) { return im || loadImg(small); }) : loadImg(small);
}
function tableCanvas(me, fmt) {
var post = fmt === 'post';
var ev = (state.payload && state.payload.event) || {};
var rows = tableRows();
var top = rows.slice(0, 10);
var meKey = me ? normName(me) : null;
var meRow = meKey ? rows.find(function (r) { return normName(r.name) === meKey; }) : null;
var extra = meRow && meRow.place > 10 ? meRow : null;
var pod = [2, 1, 3].map(function (p) { return top.find(function (r) { return r.place === p; }); });
var podOk = pod.every(Boolean);
var list = podOk ? top.filter(function (r) { return r.place > 3; }) : top;
var F = 'Fixel, system-ui, sans-serif';
return Promise.all([
loadImg('assets/logo.svg?v=3'),
loadImg('assets/fish.webp?v=2'),
Promise.all((podOk ? pod : []).map(function (r) { return photoFor(r.name, true); })),
Promise.all(list.concat(extra ? [extra] : []).map(function (r) { return photoFor(r.name, false); })),
document.fonts && document.fonts.load ? Promise.all([document.fonts.load('700 80px Fixel'), document.fonts.load('500 30px Fixel')]).catch(function () {}) : null
]).then(function (res) {
var logo = res[0], fish = res[1], podFaces = res[2], rowFaces = res[3];
var W = 1080, H = post ? 1350 : 1920, cv = document.createElement('canvas');
cv.width = W; cv.height = H;
var c = cv.getContext('2d');
if (I18N.en) {
var _ft = c.fillText.bind(c), _mt = c.measureText.bind(c);
c.fillText = function (s, x, y, w) { return w == null ? _ft(I18N.tr(String(s)), x, y) : _ft(I18N.tr(String(s)), x, y, w); };
c.measureText = function (s) { return _mt(I18N.tr(String(s))); };
}
var track = function (px) { try { c.letterSpacing = px + 'px'; } catch (e) {   } };
var font = function (w, size) { c.font = w + ' ' + size + 'px ' + F; };
var MED = { 1: '#e8c35a', 2: '#c9d0da', 3: '#d79a6a' }, GREEN = '#8fd12a';
var L = post
? { logoY: 40, logoW: 210, titleY: 158, subY: 192, headY: 256, headS: 52, podY: 284, R1: 62, R: 48,
listY: 638, rowMax: 80, gapY: 30, footY: H - 128, botY: H - 82, rowR: 22 }
: { logoY: 150, logoW: 340, titleY: 326, subY: 364, headY: 444, headS: 62, podY: 478, R1: 76, R: 60,
listY: 888, rowMax: 104, gapY: 36, footY: 1676, botY: 1724, rowR: 26 };
var nRows = list.length + (extra ? 1 : 0);
L.rowH = Math.min(L.rowMax, Math.floor((L.footY - 70 - L.listY - (extra ? L.gapY : 0)) / Math.max(nRows, 1)));
c.fillStyle = '#08090a'; c.fillRect(0, 0, W, H);
var g = c.createRadialGradient(W / 2, L.podY + 120, 20, W / 2, L.podY + 120, 760);
g.addColorStop(0, 'rgba(118,177,29,0.16)'); g.addColorStop(0.35, 'rgba(118,177,29,0.08)'); g.addColorStop(1, 'rgba(118,177,29,0)');
c.fillStyle = g; c.fillRect(0, 0, W, H);
if (fish) { var fw = 1180, fh = fw * fish.height / fish.width; c.globalAlpha = 0.06; c.drawImage(fish, W - fw - 10, H - fh - (post ? 40 : 300), fw, fh); c.globalAlpha = 1; }
try {
var img = c.getImageData(0, 0, W, H), d8 = img.data;
for (var k = 0; k < d8.length; k += 4) { var n = (Math.random() + Math.random() - 1) * 5; d8[k] += n; d8[k + 1] += n; d8[k + 2] += n; }
c.putImageData(img, 0, 0);
} catch (e) {   }
c.textAlign = 'center'; c.textBaseline = 'alphabetic';
if (logo) { var lh = L.logoW * 306 / 1020; c.drawImage(logo, W / 2 - L.logoW / 2, L.logoY, L.logoW, lh); }
track(5); c.fillStyle = '#9aa3b2';
var title = I18N.tr(String(ev.title || 'TROUT MASTER')).toUpperCase();
fitText(c, title, 900, post ? 22 : 26, 500); c.fillText(title, W / 2, L.titleY); track(0);
if (ev.subtitle) { c.fillStyle = '#6b7380'; fitText(c, ev.subtitle, 900, post ? 24 : 28, 400); c.fillText(ev.subtitle, W / 2, L.subY); }
var head = tableHeading(), done = head === 'Підсумкова таблиця';
c.fillStyle = '#fff'; track(-1); fitText(c, head + (done ? ' 🏆' : ''), 940, L.headS, 700); c.fillText(head + (done ? ' 🏆' : ''), W / 2, L.headY); track(0);
function face(im, name, cx, cy, R, ring) {
if (ring) { c.beginPath(); c.arc(cx, cy, R + 10, 0, Math.PI * 2); c.lineWidth = R > 60 ? 4 : 3; c.strokeStyle = ring; c.stroke(); }
c.save(); c.beginPath(); c.arc(cx, cy, R, 0, Math.PI * 2); c.clip();
if (im) c.drawImage(im, cx - R, cy - R, R * 2, R * 2);
else {
c.fillStyle = '#1b1e23'; c.fillRect(cx - R, cy - R, R * 2, R * 2);
font(650, Math.round(R * 0.62)); c.fillStyle = '#d0d5dd'; c.textBaseline = 'middle'; c.fillText(initials(name), cx, cy + 2); c.textBaseline = 'alphabetic';
}
c.restore();
}
function badge(cx, cy, r, place, col) {
c.beginPath(); c.arc(cx, cy, r + 5, 0, Math.PI * 2); c.fillStyle = '#08090a'; c.fill();
c.beginPath(); c.arc(cx, cy, r, 0, Math.PI * 2); c.fillStyle = col; c.fill();
font(750, Math.round(r * 1.05)); c.fillStyle = '#0b0c0e'; c.textBaseline = 'middle'; c.fillText(String(place), cx, cy + 2); c.textBaseline = 'alphabetic';
}
var ptsTxt = function (r) { return r.pts + ' ' + plural(Math.round(r.pts), 'бал', 'бали', 'балів'); };
var fishTxt = function (r) { return r.fish != null ? r.fish + ' ' + fishWord(r.fish) : ''; };
if (podOk) {
var cols = [W / 2 - 330, W / 2, W / 2 + 330];
pod.forEach(function (r, i) {
var first = r.place === 1, R = first ? L.R1 : L.R, cy = L.podY + (first ? L.R1 + 14 : L.R1 + 40);
var mine = meKey && normName(r.name) === meKey;
face(podFaces[i], r.name, cols[i], cy, R, MED[r.place]);
badge(cols[i] + (R + 10) * 0.7071, cy + (R + 10) * 0.7071, first ? 28 : 24, r.place, MED[r.place]);
var ny = cy + R + (post ? 52 : 62);
c.fillStyle = mine ? GREEN : '#fff'; track(-0.5);
var nm = r.name.split(' ');
fitText(c, nm[0] || r.name, 300, first ? (post ? 34 : 40) : (post ? 30 : 34), 700); c.fillText(nm[0] || r.name, cols[i], ny);
if (nm[1]) { fitText(c, nm.slice(1).join(' '), 300, first ? (post ? 28 : 32) : (post ? 24 : 28), 500); c.fillStyle = mine ? GREEN : '#c4cad4'; c.fillText(nm.slice(1).join(' '), cols[i], ny + (post ? 34 : 40)); }
track(0);
font(650, post ? 26 : 30); c.fillStyle = MED[r.place];
c.fillText(ptsTxt(r) + (fishTxt(r) ? ' · ' + fishTxt(r) : ''), cols[i], ny + (post ? 76 : 90));
});
}
var x0 = 70, x1 = W - 70;
function row(r, y, im, mine) {
var h = L.rowH - 8;
if (mine) {
sqPath(c, x0 - 14, y - 4, x1 - x0 + 28, h + 8, L.rowR);
c.fillStyle = 'rgba(143,209,42,0.14)'; c.fill(); c.lineWidth = 2.5; c.strokeStyle = 'rgba(143,209,42,0.75)'; c.stroke();
}
var cy = y + h / 2;
c.textAlign = 'center'; font(700, post ? 30 : 34); c.fillStyle = mine ? GREEN : '#7d8696'; c.textBaseline = 'middle';
c.fillText(String(r.place), x0 + 26, cy + 1);
var ar = Math.round(Math.min(34, h * 0.36));
face(im, r.name, x0 + 92, cy, ar, null);
c.textAlign = 'left'; c.fillStyle = '#fff';
var nameX = x0 + 92 + ar + 22, numW = 250;
fitText(c, r.name, x1 - nameX - numW - 20, post ? 30 : 34, 650); c.fillText(r.name, nameX, cy + 1);
c.textAlign = 'right';
font(700, post ? 32 : 36); c.fillStyle = '#fff'; c.fillText(String(r.pts), x1 - 120, cy + 1);
font(500, post ? 24 : 26); c.fillStyle = '#9aa3b2'; c.fillText(r.fish != null ? String(r.fish) : '', x1, cy + 1);
c.textBaseline = 'alphabetic'; c.textAlign = 'center';
}
font(500, post ? 18 : 20); track(3); c.fillStyle = '#5b6474'; c.textAlign = 'right';
c.fillText('БАЛИ', x1 - 120, L.listY - 16); c.fillText('РИБИ', x1, L.listY - 16); track(0); c.textAlign = 'center';
list.forEach(function (r, i) {
var y = L.listY + i * L.rowH;
if (i) { c.strokeStyle = 'rgba(255,255,255,0.07)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x0, y - 4); c.lineTo(x1, y - 4); c.stroke(); }
row(r, y, rowFaces[i], meKey && normName(r.name) === meKey);
});
if (extra) {
var ye = L.listY + list.length * L.rowH + L.gapY;
font(700, 34); c.fillStyle = '#5b6474'; c.fillText('···', W / 2, ye - L.gapY / 2 + 6);
row(extra, ye + 6, rowFaces[list.length], true);
}
track(4); font(500, 22); c.fillStyle = '#6b7380'; c.fillText('РЕЗУЛЬТАТИ Й СТАТИСТИКА', W / 2, L.footY); track(0);
font(600, 36); c.fillStyle = '#9bd83a'; c.fillText('troutmaster.app', W / 2, L.botY);
return cv;
});
}
function tableCaption() {
var ev = (state.payload && state.payload.event) || {};
var head = tableHeading();
if (I18N.en) return 'TROUT MASTER' + (ev.title ? ' — ' + I18N.tr(ev.title) : '') + ': ' + I18N.tr(head) + ' 🎣\n' + shareUrl();
return (ev.title || 'TROUT MASTER') + ' — ' + head.toLowerCase() + ' 🎣\n' + shareUrl();
}
var tShare = document.getElementById('tableShare');
function renderTableShare() {
if (!tShare) return;
tShare.hidden = !(state.view === 'list' && canShareTable());
}
if (tShare) tShare.addEventListener('click', function () { openStory(selectedPlayerName(), 'table'); });
/* src/js/96b-table-styles.js */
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
var hd = (T.en ? I18N.tr(T.head) : T.head).toUpperCase();
var hs = ssFit(c, hd, 860, L.headS, 900), hw = c.measureText(hd).width + 56;
ssRot(c, W / 2, L.headY - hs * 0.34, -2, function () {
c.fillStyle = '#ffffff'; c.fillRect(-hw / 2, -hs * 0.62 - 14, hw, hs * 1.24 + 28);
c.fillStyle = SS.INK; c.textAlign = 'center'; ssFont(c, 900, hs); c.fillText(hd, 0, hs * 0.36);
});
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
function tsGlitch(c, W, H, T, A, post) {
var L = tsLayout(T, post, H);
c.fillStyle = SS.INK; c.fillRect(0, 0, W, H);
c.fillStyle = 'rgba(255,255,255,0.025)'; for (var y = 0; y < H; y += 6) c.fillRect(0, y, W, 2);
ssHead(c, A, T, W / 2, L.logoY, L.logoW);
var hd = (T.en ? I18N.tr(T.head) : T.head).toUpperCase();
var hs = ssFit(c, hd, 700, L.headS, 900);
c.fillStyle = '#ff3df2'; c.fillText(hd, W / 2 - 5, L.headY); c.fillStyle = SS.M; c.fillText(hd, W / 2 + 5, L.headY);
c.fillStyle = '#ffffff'; c.fillText(hd, W / 2, L.headY);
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
/* src/js/97-bump.js */
function bumpData() {
var t = toursData();
if (!t) return null;
var keys = Object.keys(t.byName), acc = {}, pos = {}, played = 0;
keys.forEach(function (k) { acc[k] = { p: 0, w: 0, f: 0 }; pos[k] = []; });
var off = function (k) { var p = t.byName[k].place; return p > 0 ? p : 999; };
for (var i = 0; i < t.rounds; i++) {
var any = false;
keys.forEach(function (k) {
var r = t.byName[k].tours[i];
if (r && r.code) { acc[k].p += POINTS[r.code]; acc[k].f += r.fish; if (r.code === 'w') acc[k].w++; any = true; }
});
if (!any) break;
played = i + 1;
keys.slice().sort(function (a, b) {
return acc[b].p - acc[a].p || acc[b].w - acc[a].w || acc[b].f - acc[a].f || off(a) - off(b) || a.localeCompare(b);
}).forEach(function (k, idx) { pos[k].push(idx + 1); });
}
if (played < 2) return null;
keys.slice().sort(function (a, b) { return off(a) - off(b) || pos[a][played - 1] - pos[b][played - 1]; })
.forEach(function (k, idx) { pos[k][played - 1] = idx + 1; });
return {
played: played, n: keys.length,
rows: keys.map(function (k) { return { key: k, name: t.byName[k].name, pos: pos[k], place: t.byName[k].place }; })
};
}
var BUMP = { v: 1, raf: 0, hl: null, D: null, spd: 1 };
var BUMP_TOUR_MS = 1000;
var BUMP_ROW = 34, BUMP_PAD = 18;
var BUMP_SX = 0.35;
function bumpHtml() {
var D = bumpData();
BUMP.D = D;
if (!D) return '';
var T = D.played, H = BUMP_PAD * 2 + (D.n - 1) * BUMP_ROW;
var X = function (t) { return (t - 1) / (T - 1) * 1000; };
var Y = function (p) { return BUMP_PAD + (p - 1) * BUMP_ROW; };
var MED = { 1: '#d4a72c', 2: '#98a2b3', 3: '#c27a45' };
var me = selectedPlayerName(), meKey = me ? normName(me) : null;
var lines = D.rows.map(function (r) {
var sx = BUMP_SX, R = 4;
var P = r.pos.map(function (p, i) { return [X(i + 1), Y(p)]; });
function cut(a, b) {
var dx = (b[0] - a[0]) * sx, dy = b[1] - a[1], L = Math.sqrt(dx * dx + dy * dy) || 1, k = Math.min(R, L / 2) / L;
return [+(a[0] + (b[0] - a[0]) * k).toFixed(2), +(a[1] + dy * k).toFixed(2)];
}
var d = 'M' + P[0][0] + ' ' + P[0][1];
for (var q = 1; q < P.length; q++) {
if (q < P.length - 1) {
var a1 = cut(P[q], P[q - 1]), b1 = cut(P[q], P[q + 1]);
d += ' L' + a1[0] + ' ' + a1[1] + ' Q' + P[q][0] + ' ' + P[q][1] + ' ' + b1[0] + ' ' + b1[1];
} else d += ' L' + P[q][0] + ' ' + P[q][1];
}
var fin = r.pos[T - 1];
return '<path class="bump__ln' + (fin <= 3 ? ' is-top' : '') + '" data-k="' + esc(r.key) + '" d="' + d + '"' +
(fin <= 3 ? ' style="--c:' + MED[fin] + '"' : '') + '/>';
}).join('');
var dots = D.rows.map(function (r) {
var f = photoOf(r.name);
return '<button type="button" class="bump__dot' + (f ? ' has-ph' : '') + '" data-k="' + esc(r.key) + '" aria-label="' + esc(r.name) + '">' +
'<span class="bump__av">' + esc(initials(r.name)) +
(f ? '<img src="assets/players/' + encodeURIComponent(f) + '?v=' + PHOTO_V + '" alt="" loading="lazy" decoding="async">' : '') + '</span>' +
'<span class="bump__nm"><b class="bump__pl" translate="no">' + r.pos[r.pos.length - 1] + '</b>' + esc(r.name) + '</span></button>';
}).join('');
var axis = '', grid = '';
for (var i = 1; i <= D.n; i++) {
axis += '<span style="top:' + Y(i) + 'px">' + i + '</span>';
grid += '<line x1="0" x2="1000" y1="' + Y(i) + '" y2="' + Y(i) + '"/>';
}
var ticks = '';
for (var t = 1; t <= T; t++) ticks += '<span style="left:' + (X(t) / 10) + '%">' + t + '</span>';
BUMP.hl = meKey && D.rows.some(function (r) { return r.key === meKey; }) ? meKey : null;
return '<section class="card pc-block bump" id="bump">' +
'<h2 class="pc-h2">Як змінювались місця</h2>' +
'<div class="bump__scroll" id="bumpScroll">' +
'<div class="bump__ticks"><span class="bump__tl">Тур</span><div class="bump__tk">' + ticks + '</div></div>' +
'<div class="bump__plot" style="height:' + H + 'px">' +
'<div class="bump__axis" aria-hidden="true">' + axis + '</div>' +
'<div class="bump__area">' +
'<svg class="bump__svg" viewBox="0 0 1000 ' + H + '" preserveAspectRatio="none" aria-hidden="true">' +
'<defs><clipPath id="bumpClip"><rect id="bumpClipR" x="-20" y="-20" width="1040" height="' + (H + 40) + '"/></clipPath></defs>' +
'<g class="bump__grid">' + grid + '</g><g class="bump__ghost">' + lines + '</g><g class="bump__lines" clip-path="url(#bumpClip)">' + lines + '</g></svg>' +
dots +
'</div>' +
'</div>' +
'</div>' +
'<div class="bump__ctl">' +
'<button type="button" class="bump__play" id="bumpPlay" aria-label="Програти тури"><svg viewBox="0 0 24 24" aria-hidden="true"><path class="i-play" d="M8 5.5v13l11-6.5z"/><path class="i-pause" d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z"/></svg></button>' +
'<button type="button" class="bump__spd' + (BUMP.spd > 1 ? ' is-fast' : '') + '" id="bumpSpd" aria-label="Швидкість" translate="no">' + BUMP.spd + '×</button>' +
'<input type="range" class="bump__range" id="bumpRange" min="1" max="' + T + '" step="0.01" value="' + T + '" aria-label="Тур">' +
'<span class="bump__cur" id="bumpCur">Тур ' + T + '</span>' +
'</div>' +
'<p class="pc-legend">Тягни повзунок або натисни ▶︎. Тап по кружечку — підсвітити учасника</p>' +
'</section>';
}
function bumpSet(v) {
var D = BUMP.D, root = document.getElementById('bump');
if (!D || !root) return;
var T = D.played;
v = Math.max(1, Math.min(T, v));
BUMP.v = v;
var i0 = Math.floor(v), i1 = Math.min(T, i0 + 1), f = v - i0;
var e = f;
var xPct = (v - 1) / (T - 1) * 100;
var dots = root.querySelectorAll('.bump__dot');
var tr = Math.round(v) - 1;
D.rows.forEach(function (r, j) {
var p = r.pos[i0 - 1] + (r.pos[i1 - 1] - r.pos[i0 - 1]) * e;
var el = dots[j];
el.style.left = xPct + '%';
el.style.top = (BUMP_PAD + (p - 1) * BUMP_ROW) + 'px';
el.classList.toggle('is-right', xPct > 55);
var pl = el.querySelector('.bump__pl'), pv = String(r.pos[tr]);
if (pl && pl.textContent !== pv) pl.textContent = pv;
});
if (BUMP.raf && BUMP.hl) {
var sc = document.getElementById('bumpScroll'), hd = root.querySelector('.bump__dot.is-hl');
if (sc && hd && sc.scrollHeight > sc.clientHeight + 4) {
var y = parseFloat(hd.style.top) + 26, top = sc.scrollTop, h = sc.clientHeight, m = Math.min(90, h * 0.25);
if (y < top + m + 26 || y > top + h - m) sc.scrollTop = top + (y - h / 2 - top) * 0.12;
}
}
var cr = document.getElementById('bumpClipR');
if (cr) cr.setAttribute('width', String(xPct * 10 + 20));
var rg = document.getElementById('bumpRange');
if (rg && Math.abs(+rg.value - v) > 0.001) rg.value = v;
if (rg) rg.style.setProperty('--fill', xPct + '%');
var cur = document.getElementById('bumpCur');
var tn = Math.round(v);
if (cur && cur.textContent !== 'Тур ' + tn) cur.textContent = 'Тур ' + tn;
}
function bumpHighlight(k) {
var root = document.getElementById('bump');
if (!root) return;
BUMP.hl = k;
root.classList.toggle('has-hl', !!k);
[].forEach.call(root.querySelectorAll('[data-k]'), function (n) { n.classList.toggle('is-hl', !!k && n.getAttribute('data-k') === k); });
if (k) [].forEach.call(root.querySelectorAll('.bump__lines path.is-hl, .bump__ghost path.is-hl'), function (p) { p.parentNode.appendChild(p); });
}
function bumpStop() {
if (BUMP.raf) cancelAnimationFrame(BUMP.raf);
BUMP.raf = 0;
var b = document.getElementById('bumpPlay');
if (b) { b.classList.remove('is-on'); b.setAttribute('aria-label', 'Програти тури'); }
}
function bumpPlay() {
var D = BUMP.D;
if (!D) return;
if (BUMP.raf) { bumpStop(); return; }
var T = D.played, v = BUMP.v >= T - 0.01 ? 1 : BUMP.v, last = null;
var b = document.getElementById('bumpPlay');
if (b) { b.classList.add('is-on'); b.setAttribute('aria-label', 'Пауза'); }
bumpSet(v);
(function step(ts) {
if (last !== null) v = Math.min(T, v + (ts - last) / (BUMP_TOUR_MS / BUMP.spd));
last = ts;
bumpSet(v);
if (v < T) BUMP.raf = requestAnimationFrame(step); else bumpStop();
})(performance.now());
}
function bumpInit() {
if (!document.getElementById('bump')) return;
bumpStop();
bumpSet(BUMP.D.played);
bumpHighlight(BUMP.hl);
}
ts.body.addEventListener('input', function (e) {
if (e.target.id !== 'bumpRange') return;
bumpStop();
bumpSet(+e.target.value);
});
ts.body.addEventListener('change', function (e) {
if (e.target.id !== 'bumpRange') return;
bumpSet(Math.round(+e.target.value));
});
ts.body.addEventListener('click', function (e) {
if (e.target.closest('#bumpPlay')) { bumpPlay(); return; }
var sb = e.target.closest('#bumpSpd');
if (sb) {
BUMP.spd = BUMP.spd === 1 ? 1.5 : BUMP.spd === 1.5 ? 2 : 1;
sb.textContent = BUMP.spd + '×';
sb.classList.toggle('is-fast', BUMP.spd > 1);
return;
}
var d = e.target.closest('#bump .bump__dot');
if (d) { var k = d.getAttribute('data-k'); bumpHighlight(BUMP.hl === k ? null : k); }
});
/* src/js/98-home.js */
var HOME = { root: document.getElementById('home'), body: document.getElementById('homeBody'), live: null, next: null, n: null, cache: {}, pushed: false };
function homeSeason() {
var p = HOME && HOME.live ? HOME.live.payload : state.payload;
var s = p && p.season;
return s && s.rounds && s.rounds.length ? s : null;
}
function hasHome() { return !!homeSeason(); }
function homeCurrent() { var s = homeSeason(); return s ? s.rounds.filter(function (r) { return r.current; })[0] || s.rounds[s.rounds.length - 1] : null; }
function rootView() { return hasHome() ? 'home' : 'list'; }
var DEEP_RE = /^r(\d+)(?:-(stats|rules|p\d+))?$/;
function deepOf(s) { var m = DEEP_RE.exec(s || ''); return m ? { n: +m[1], sub: m[2] || null } : null; }
var HOME_HASH = PATH_DEEP || deepOf(location.hash.replace(/^#/, '')) ||
deepOf((/tgWebAppStartParam=([\w-]+)/.exec(location.hash + '&' + location.search) || [])[1]);
var HOME_FIRST = !state.wantPlayer && !wantReg && !HOME_HASH && !/[?&]sel=/.test(location.search) &&
!/tgWebAppStartParam=(?!(leaderboard|partners|about)(&|$))/.test(location.hash + location.search) && !/^#(player|stats|rules|register)$/.test(location.hash);
function roundTag() {
if (!hasHome()) return null;
if (HOME.n) return HOME.n;
var c = homeCurrent();
return c ? c.n : null;
}
function viewHash(sub) {
var t = roundTag();
if (t) return roundUrl(t, sub);
if (sub === 'stats') return SITE_ROOT + '#stats';
if (sub === 'rules') return SITE_ROOT + '#rules';
if (sub) return SITE_ROOT + '#player';
return SITE_ROOT + location.search;
}
function runDeep(sub) {
if (!sub) return;
var go = function () {
if (sub === 'stats') { if (statsReady()) goStats(); }
else if (sub === 'rules') goRules();
else { state.wantPlayer = +sub.slice(1); openWantedPlayer(); }
};
var ready = !HOME.n || (state.payload && state.payload.archived && +state.payload.round === HOME.n);
if (ready) go(); else HOME.after = go;
}
function archUrl(n) { return SOURCE + (SOURCE.indexOf('?') === -1 ? '?' : '&') + 'round=' + n; }
function setArchPayload(p) {
state.payload = p;
state.models = (p.sheets || []).map(parseSheet);
state.fromCache = false;
state.moves = {}; state.changed = {}; state.changeTime = 0;
if (p.event && I18N.setEvent) I18N.setEvent(p.event);
}
function enterArchive(n) {
if (HOME.n === n) return;
if (!HOME.live) HOME.live = { payload: state.payload, models: state.models, moves: state.moves, changed: state.changed, tab: state.tab };
HOME.n = n;
state.tab = null;
document.documentElement.classList.add('is-archive');
var hit = HOME.cache[n] || store.get('tm:arch:' + n, null);
if (hit && hit.sheets) setArchPayload(hit);
else { state.payload = null; state.models = []; state.moves = {}; state.changed = {}; }
fetchJson(archUrl(n))
.then(function (p) {
if (!p || p.ok === false) throw new Error((p && p.error) || 'порожня відповідь');
HOME.cache[n] = p;
store.set('tm:arch:' + n, p);
if (HOME.n !== n) return;
var same = state.payload && state.payload.hash === p.hash;
if (!same) { setArchPayload(p); renderAll(); }
if (HOME.after) { var f = HOME.after; HOME.after = null; f(); }
state.error = null;
renderStatus(false);
})
.catch(function (err) {
if (HOME.n !== n) return;
state.error = (err && err.message) || 'невідома помилка';
renderStatus(false);
if (!state.payload) renderBoard();
});
}
function leaveArchive() {
if (!HOME.live) return false;
state.payload = HOME.live.payload; state.models = HOME.live.models;
state.moves = HOME.live.moves; state.changed = HOME.live.changed; state.tab = HOME.live.tab;
HOME.live = null; HOME.n = null;
document.documentElement.classList.remove('is-archive');
if (state.payload && state.payload.event && I18N.setEvent) I18N.setEvent(state.payload.event);
if (HOME.next) { applyPayload(HOME.next); HOME.next = null; }
state.error = null;
return true;
}
function openRound(n, noPush) {
var cur = homeCurrent();
var past = !!cur && n !== cur.n;
if (!noPush) {
HOME.pushed = true;
try { history.pushState({ tmView: 'list', round: past ? n : null }, '', IN_TG ? location.href : roundUrl(n)); } catch (e) { HOME.pushed = false; }
}
if (past) enterArchive(n); else leaveArchive();
if (state.view === 'list') { renderAll(); renderReg(); tgBack(true); window.scrollTo(0, 0); }
else { renderAll(); setView('list'); }
}
function goHome() {
if (state.view === 'home') { window.scrollTo({ top: 0, behavior: REDUCED ? 'auto' : 'smooth' }); return; }
if (state.view === 'list' && HOME.pushed && history.state && history.state.tmView === 'list') { history.back(); return; }
try { history.replaceState({ tmView: 'home', sec: HOME.sec }, '', IN_TG ? location.href : secUrl(HOME.sec) + location.search); } catch (e) {   }
HOME.pushed = false;
showHome();
}
var homeOpenBtn = document.getElementById('homeOpen');
if (homeOpenBtn) homeOpenBtn.addEventListener('click', function () { goHome(); });
function showHome() {
var left = leaveArchive();
if (left) renderAll();
if (state.view === 'home') { renderHome(); renderLeagueNav(); window.scrollTo(0, 0); return; }
setView('home');
}
function goBack() {
if (state.view === 'list' && hasHome()) goHome();
else goList();
}
var HOME_MONTHS = MONTHS_FULL;
function subParts(r) { return String((I18N.en && r.subtitleEn) || r.subtitle || '').split(/\s*[•·]\s*/).filter(Boolean); }
var BANNER_V = 2;
function bannerSrc(u, w) {
var m = /^https:\/\/drive\.google\.com\/thumbnail\?id=([\w-]+)/.exec(String(u || ''));
var v = /[?&]v=(\d+)/.exec(String(u || ''));
return m ? 'https://lh3.googleusercontent.com/d/' + m[1] + '=w' + (w || 1200) + '?v=' + (v ? v[1] : '0') + '&b=' + BANNER_V : u;
}
function bannerHtml(r, cls) {
var ph = '<span class="hb-ph"><small>TROUT MASTER</small><b>ROUND ' + r.n + '</b></span>';
if (!r.banner) return '<span class="' + cls + '">' + ph + '</span>';
var big = cls === 'hc-ban', src = bannerSrc(r.banner, big ? 1200 : 400), ok = IMG_OK[src];
if (big) store.set(LS.hero, src);
return '<span class="' + cls + (ok ? ' has-img' : ' hb-wait') + '">' + ph + '<img src="' + esc(src) + '" alt="" decoding="async" fetchpriority="' + (big ? 'high' : 'low') + '"' + (ok ? ' class="ld"' : '') +
' onerror="var p=this.parentNode;this.remove();if(p)p.classList.remove(\'hb-wait\')">' + '</span>';
}
function toursWord(n) { return n + ' ' + plural(n, 'тур', 'тури', 'турів'); }
function curCardHtml(r) {
var p = HOME.live ? HOME.live.payload : state.payload;
var chip = '', chipCls = '', extra = '', regBtn = false;
var parts = subParts(r);
var meta = parts.map(function (s, i) { return '<span>' + (i === 0 ? ICON_CAL : i === 1 ? ICON_PIN : '') + esc(s) + '</span>'; }).join('');
if (p && isListMode()) {
var open = regOpenNow(), d = regDeadline(), si = seatsInfo();
var soon = !open && (!si || !si.n);
chip = open ? 'Реєстрацію відкрито' : soon ? 'Скоро' : 'Реєстрацію закрито';
chipCls = open ? 'reg' : soon ? 'soon' : 'off';
regBtn = open;
if (si) {
var pct = si.seats ? Math.min(100, Math.round(si.n / si.seats * 100)) : 0;
extra += '<div class="hc-seats"><div class="hc-seats__r"><span>Зареєстровано <b>' + si.n + (si.seats ? ' з ' + si.seats : '') + '</b></span>' +
(r.tours ? '<span>' + toursWord(r.tours) + '</span>' : '') + '</div>' +
(si.seats ? '<span class="sbar"><span style="width:' + pct + '%"></span></span>' : '') +
(open && d ? '<p class="hc-dl">Реєстрація до ' + esc(deadlineText(d)) + daysLeft(d) + '</p>' : '') + '</div>';
}
} else if (p) {
var t = toursData(), pl = playedTours(t), total = t ? t.rounds : (r.tours || 0);
var s = standingsRows(), top = s && pl ? s.rows.filter(function (x) { return x.place === 1; })[0] : null;
if (total && pl >= total) { chip = 'Завершено'; chipCls = 'fin'; }
else if (pl) { chip = 'Наживо · Тур ' + pl + ' з ' + total; chipCls = 'live'; }
else { chip = 'Скоро'; chipCls = 'soon'; }
if (total) {
var seg = '';
for (var i = 0; i < total; i++) seg += '<span' + (i < pl ? ' class="on"' : '') + '></span>';
extra += '<div class="hc-prog' + (chipCls === 'fin' ? ' is-fin' : '') + '" aria-hidden="true">' + seg + '</div>';
}
if (top) {
extra += '<div class="hc-lead">' + avatarHtml(top.name) + '<div><small>' + (chipCls === 'fin' ? 'Переможець' : 'Лідер') + '</small><b>' + esc(top.name) + '</b></div>' +
'<div class="hc-lead__pts"><b>' + fmtNum(top.pts) + '</b>' + plural(Math.round(top.pts), 'бал', 'бали', 'балів') +
(top.fish != null ? ' · ' + top.fish + ' ' + plural(top.fish, 'риба', 'риби', 'риб') : '') + '</div></div>';
}
}
return '<article class="hc hc--cur" data-round="' + r.n + '">' +
'<button type="button" class="hc-ban-btn" data-round="' + r.n + '" tabindex="-1" aria-hidden="true">' + bannerHtml(r, 'hc-ban') +
(chip ? '<span class="hc-chip hc-chip--' + chipCls + '"><i></i>' + esc(chip) + '</span>' : '') + '</button>' +
'<div class="hc-body"><h2 class="hc-t">' + esc(r.title) + '</h2>' + (meta ? '<p class="hc-meta">' + meta + '</p>' : '') + extra +
(regBtn
? '<div class="hc-acts"><button type="button" class="hc-go hc-go--sec" data-round="' + r.n + '">Детальніше</button>' +
'<button type="button" class="hc-go" data-reg="' + r.n + '">Зареєструватися</button></div>'
: '<button type="button" class="hc-go" data-round="' + r.n + '">Детальніше</button>') + '</div></article>';
}
function daysLeft(d) {
var days = Math.ceil((d.getTime() - Date.now()) / 86400000);
return days > 1 ? ' · залишилось ' + days + ' ' + plural(days, 'день', 'дні', 'днів') : '';
}
function fmtNum(x) { return String(Math.round(x * 10) / 10).replace('.', ','); }
function pastCardHtml(r) {
var parts = subParts(r);
return '<button type="button" class="hx" data-round="' + r.n + '">' + bannerHtml(r, 'hx-th') +
'<span class="hx-txt"><b class="hx-t">' + esc(r.title) + '</b>' +
(parts.length ? '<span class="hx-m">' + esc(parts.join(' · ')) + '</span>' : '') + '</span>' +
'<svg class="hx-ch" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg></button>';
}
HOME.sec = PATH_SEC || (function () {
var m = /tgWebAppStartParam=(leaderboard|partners|about)(?:&|$)/.exec(location.hash + '&' + location.search.slice(1));
return m ? secOfPath('/' + m[1]) : null;
})() || 'tours';
var LEAGUE_NAV = document.getElementById('leagueNav');
var HOME_HEAD = { title: document.getElementById('homeTitle'), lead: document.querySelector('#home .home__lead') };
HOME_HEAD.titleHtml = '<span class="hw-uk">Турніри </span>TROUT MASTER<span class="hw-en"> tournaments</span>';
HOME_HEAD.leadText = 'Реєстрація, результати онлайн та статистика';
var LEAGUE_SECS = {
lb: { title: 'Лідерборд', lead: 'Загальний залік сезону', empty: 'Лідерборд сезону з’явиться тут найближчим часом.' },
partners: { title: 'Партнери', lead: 'Ті, хто підтримує лігу TROUT MASTER' },
about: { title: 'Про лігу', lead: 'Що таке TROUT MASTER' }
};
var TABBAR = document.getElementById('tabbar');
function renderLeagueNav() {
var on = hasHome(), cur = state.view === 'home' ? HOME.sec : 'tours';
var tab = on && state.view === 'home';
if (TABBAR) TABBAR.hidden = !tab;
document.documentElement.classList.toggle('has-tabbar', tab);
var tb = document.querySelector('.topbar');
if (tab && tb) document.documentElement.style.setProperty('--topbar-h', tb.offsetHeight + 'px');
[LEAGUE_NAV, TABBAR].forEach(function (nav) {
if (!nav) return;
if (nav === LEAGUE_NAV) nav.hidden = !on;
if (nav.hidden) return;
[].forEach.call(nav.querySelectorAll('[data-sec]'), function (b) {
b.setAttribute('aria-current', b.getAttribute('data-sec') === cur ? 'page' : 'false');
});
segSlide(nav, '[aria-current="page"]');
});
}
function openSec(sec) {
var was = state.view === 'home' ? HOME.sec : null;
HOME.sec = LEAGUE_SECS[sec] ? sec : 'tours';
if (state.view === 'home') {
if (was === HOME.sec) { window.scrollTo({ top: 0, behavior: REDUCED ? 'auto' : 'smooth' }); return; }
if (!IN_TG) try { history.pushState({ tmView: 'home', sec: HOME.sec }, '', secUrl(HOME.sec)); } catch (e) {   }
renderHome(); renderLeagueNav(); window.scrollTo(0, 0); return;
}
if (HOME.sec === 'tours') { goHome(); return; }
HOME.pushed = false;
if (!IN_TG) try { history.pushState({ tmView: 'home', sec: HOME.sec }, '', secUrl(HOME.sec)); } catch (e) {   }
showHome();
}
[LEAGUE_NAV, TABBAR].forEach(function (nav) {
if (nav) nav.addEventListener('click', function (e) {
var b = e.target.closest('[data-sec]');
if (!b) return;
if (nav === TABBAR && IN_TG) try { window.Telegram.WebApp.HapticFeedback.selectionChanged(); } catch (err) {   }
openSec(b.getAttribute('data-sec'));
});
});
function remeasureNavs() {
[LEAGUE_NAV, TABBAR].forEach(function (nav) { if (nav && !nav.hidden) { nav._seg = null; segSlide(nav, '[aria-current="page"]'); } });
}
window.addEventListener('resize', remeasureNavs);
if (window.ResizeObserver) {
var navRO = new ResizeObserver(function () {
[LEAGUE_NAV, TABBAR].forEach(function (nav) {
if (!nav || nav.hidden) return;
var b = nav.querySelector('[aria-current="page"]'), s = nav._seg;
if (b && s && b.offsetLeft === s.x && b.offsetWidth === s.w && b.offsetTop === s.y && b.offsetHeight === s.h) return;
nav._seg = null; segSlide(nav, '[aria-current="page"]');
});
});
[LEAGUE_NAV, TABBAR].forEach(function (nav) { if (nav) navRO.observe(nav); });
}
if (document.fonts && document.fonts.ready) document.fonts.ready.then(remeasureNavs);
var PARTNERS = [{
id: 'fmf', name: 'FISH.ME.FISH', logo: 'assets/partners/fishmefish.svg?v=2', url: 'https://t.me/fishmefish_japan', handle: '@fishmefish_japan',
bg: 'linear-gradient(160deg, #7ba3e6 0%, #5b8fe0 45%, #3a72d4 100%)',
tag: 'Японські приманки',
text: 'Топові японські приманки — нові й б/у, зокрема дефіцитні моделі, а також витратні матеріали й аксесуари для ловлі хижої риби.'
}, {
id: 'ibis', name: 'IBIS', logo: 'assets/partners/ibis-round.svg?v=2', art: 'assets/partners/ibis-mark.svg?v=1', url: 'https://ibis-gear.com/', handle: 'ibis-gear.com', web: true,
bg: '#00785F',
tag: 'Рибальство та туризм',
text: 'Магазин спорядження для риболовлі від команди рибалок-ентузіастів: якісні снасті й аксесуари.'
}, {
id: 'spin', name: 'SpinFish', logo: 'assets/partners/spinfish-round.webp?v=1', art: 'assets/partners/spinfish-mark.webp?v=1', web: true, spin: true,
bg: 'url(/assets/partners/spinfish-bg.webp?v=1) center / cover no-repeat, #29dd7a',
tag: 'Мобільна гра',
text: 'Риболовна гра на спінінг для телефона. Уже в Google Play та App Store.'
}];
var I_WEB = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3Z"/></svg>';
var I_TG = '<svg class="tg-ic" viewBox="26 23 446 446" aria-hidden="true"><path d="M192.579 406.775C179.579 406.775 181.912 401.775 177.246 389.442L139.246 264.108L375.246 116.775L402.912 124.108L379.912 186.775L192.579 406.775Z" fill="#C8DAEA"/><path d="M192.579 406.775C202.579 406.775 206.912 402.108 212.579 396.775C221.245 388.442 332.579 280.108 332.579 280.108L264.245 263.442L200.912 303.442L192.579 403.442V406.775Z" fill="#A9C9DD"/><path d="M199.245 304.775L360.579 423.775C378.912 433.775 392.245 428.775 396.912 406.775L462.579 97.4416C469.245 70.4416 452.245 58.4416 434.579 66.4416L49.2453 215.108C22.912 225.775 23.2453 240.442 44.5787 246.775L143.579 277.775L372.579 133.442C383.245 126.775 393.245 130.442 385.245 137.775L199.245 304.775Z" fill="url(#tgPlaneP)"/><defs><linearGradient id="tgPlaneP" x1="295.882" y1="235.958" x2="379.215" y2="369.292" gradientUnits="userSpaceOnUse"><stop stop-color="#EFF7FC"/><stop offset="1" stop-color="#fff"/></linearGradient></defs></svg>';
function partnersHtml() {
var cards = PARTNERS.map(function (p) {
if (p.spin) { var sl = spinLink(); p.url = sl.url; p.handle = sl.label; }
var img = function (src, w, h) { return '<img src="' + esc(src) + '" alt="" width="' + w + '" height="' + h + '" decoding="async">'; };
return '<article class="pt-card pt-card--' + esc(p.id) + '" style="--pt-bg:' + esc(p.bg) + '">' +
'<div class="pt-body"><div class="pt-head"><div><span class="pt-tag">' + esc(p.tag) + '</span><h2 class="pt-name">' + esc(p.name) + '</h2></div>' +
'<span class="pt-logo">' + img(p.logo, p.art ? 90 : 288, p.art ? 90 : 288) + '</span></div>' +
'<p class="pt-text">' + esc(p.text) + '</p>' +
'<a class="btn2 ' + (p.web ? 'btn2-' + esc(p.id) : 'btn2-tg') + ' pt-go" data-partner="' + esc(p.name) + '" href="' + esc(p.url) + '" target="_blank" rel="noopener">' + (p.web ? I_WEB : I_TG) +
'<span>' + esc(p.handle) + '</span></a></div>' +
'<div class="pt-art" aria-hidden="true">' + (p.art ? img(p.art, p.spin ? 400 : 162, p.spin ? 227 : 64) : img(p.logo, 288, 288)) + '</div></article>';
}).join('');
return '<div class="home__col home__col--wide"><div class="pt-list">' + cards +
'<div class="pt-join"><div><strong>Стати партнером ліги</strong><span>Пропозиції співпраці й партнерства — пишіть Андрію</span></div>' +
'<a class="btn2 pt-join__go" href="https://t.me/andriiteslia" target="_blank" rel="noopener">@andriiteslia</a></div></div></div>';
}
function secHtml(sec) {
if (sec === 'partners') return partnersHtml();
if (sec === 'lb') { var lh = leagueHtml(); if (lh) return lh; }
if (sec === 'about') return aboutHtml();
var c = LEAGUE_SECS[sec];
return '<div class="home__col home__col--wide"><div class="card empty empty-state league-empty" role="status">' +
'<img class="empty-state__fish" src="assets/fish.webp?v=2" alt="" width="640" height="296" decoding="async">' +
'<strong>Скоро</strong><span>' + esc(c.empty) + '</span>' +
'<button type="button" class="btn btn-primary empty-state__btn" data-sec-go="tours">До турнірів</button></div></div>';
}
HOME.body.addEventListener('click', function (e) {
var go = e.target.closest('[data-sec-go]');
if (go) { openSec(go.getAttribute('data-sec-go') || 'tours'); return; }
var a = e.target.closest('.pt-card a[href], .pt-join a[href], .ab a[href]');
if (!a) return;
if (a.hasAttribute('data-partner')) trackPartner(a.getAttribute('data-partner'));
var tg = tgApp();
if (IN_TG && tg && typeof tg.openTelegramLink === 'function' && /^https:\/\/t\.me\//.test(a.href)) { e.preventDefault(); tg.openTelegramLink(a.href); }
else if (IN_TG && tg && typeof tg.openLink === 'function' && /^https:\/\//.test(a.href)) { e.preventDefault(); tg.openLink(a.href); }
});
function renderSeasonKick() {
var s = homeSeason(), kick = document.getElementById('homeSeason');
if (!kick || !s) return;
kick.hidden = !s.name;
kick.classList.remove('is-skel');
kick.lastElementChild.textContent = s.name ? 'Сезон ' + s.name : '';
}
function renderHome() {
var sec = LEAGUE_SECS[HOME.sec] ? HOME.sec : 'tours';
renderSeasonKick();
HOME.root.classList.toggle('is-sec', sec !== 'tours');
document.documentElement.classList.toggle('sec-partners', sec === 'partners');
if (sec !== 'tours') {
HOME_HEAD.title.textContent = LEAGUE_SECS[sec].title;
HOME_HEAD.lead.textContent = LEAGUE_SECS[sec].lead;
if (sec === 'lb' && leaguePayload() && homeSeason() && homeSeason().name) HOME_HEAD.lead.textContent = 'Сезон ' + homeSeason().name;
HOME.body.innerHTML = secHtml(sec);
if (sec === 'lb' && typeof LG !== 'undefined' && LG.q) lgFilter();
document.title = LEAGUE_SECS[sec].title + ' — Trout Master';
return;
}
if (HOME_HEAD.title.innerHTML !== HOME_HEAD.titleHtml) { HOME_HEAD.title.innerHTML = HOME_HEAD.titleHtml; HOME_HEAD.lead.textContent = HOME_HEAD.leadText; }
var s = homeSeason();
if (!s) {
HOME.body.innerHTML = '<div class="home-skel" aria-hidden="true"><i></i><i></i></div>';
return;
}
var cur = homeCurrent();
var past = s.rounds.filter(function (r) { return r !== cur; }).slice().reverse();
var h = '<div class="home__col home__col--cur">' + curCardHtml(cur) + '</div>' +
'<div class="home__col"><h2 class="home__sec">' + (past.length ? 'Зіграні раунди сезону' : 'Раунди сезону') + '</h2><div class="hx-list">' +
past.map(pastCardHtml).join('') +
(s.rounds.length < 6 ? '<p class="hx-empty">Наступні раунди з’являться тут після завершення</p>' : '') + '</div></div>';
HOME.body.innerHTML = h;
document.title = 'Trout Master — турніри з ловлі форелі';
}
HOME.body.addEventListener('click', function (e) {
var rg = e.target.closest('[data-reg]');
if (rg) { openRound(parseInt(rg.getAttribute('data-reg'), 10)); goReg(); return; }
var b = e.target.closest('[data-round]');
if (!b) return;
openRound(parseInt(b.getAttribute('data-round'), 10));
});
window.addEventListener('tm:loaded', function () {
if (state.view === 'home' && state.payload && !hasHome()) {
try { history.replaceState({ tmView: 'list' }, '', SITE_ROOT + location.search); } catch (e) {   }
setView('list');
}
openDeepRound();
});
function openDeepRound() {
if (!HOME_HASH || !hasHome()) return;
var dl = HOME_HASH;
HOME_HASH = null;
if (!homeSeason().rounds.some(function (r) { return r.n === dl.n; })) return;
var cur0 = homeCurrent();
try { history.replaceState({ tmView: 'list', round: cur0 && dl.n !== cur0.n ? dl.n : null }, '', IN_TG ? location.href : roundUrl(dl.n)); } catch (e) {   }
openRound(dl.n, true);
runDeep(dl.sub);
}
window.addEventListener('hashchange', function () {
var d = deepOf(location.hash.replace(/^#/, ''));
if (!d || !hasHome()) return;
var n = d.n;
if (!homeSeason().rounds.some(function (r) { return r.n === n; })) return;
var cur = homeCurrent();
var here = HOME.n === n || (!HOME.n && cur && cur.n === n);
if (!d.sub && state.view === 'list' && here) return;
if (d.sub && here && ((d.sub === 'stats' && state.view === 'stats' && !state.rulesOpen) || (d.sub === 'rules' && state.rulesOpen) ||
(d.sub[0] === 'p' && state.view === 'card'))) return;
HOME.pushed = false;
try { history.replaceState({ tmView: 'list', round: cur && n !== cur.n ? n : null }, '', roundUrl(n)); } catch (e) {   }
if (!here || state.view !== 'list') openRound(n, true);
runDeep(d.sub);
});
function spinLink() {
var tg = tgApp(), p = String((IN_TG && tg && tg.platform) || '').toLowerCase(), ua = navigator.userAgent || '';
if (/^android/.test(p) || (!p && /Android/i.test(ua))) return { url: 'https://play.google.com/store/apps/details?id=app.spinfish.game&hl=uk', label: 'Google Play' };
if (p === 'ios' || (!p && (/iPhone|iPad|iPod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)))) return { url: 'https://apps.apple.com/app/spin-fish-fishing-simulator/id6829544942', label: 'App Store' };
return { url: 'https://www.instagram.com/spinfishapp/', label: '@spinfishapp' };
}
(function () {
var s = spinLink();
[].forEach.call(document.querySelectorAll('[data-spin]'), function (a) {
a.href = s.url;
a.addEventListener('click', function (e) {
trackPartner('SpinFish');
var tg = tgApp();
if (!IN_TG || !tg || typeof tg.openLink !== 'function') return;
e.preventDefault();
try { tg.HapticFeedback && tg.HapticFeedback.impactOccurred('light'); } catch (er) {   }
tg.openLink(a.href);
});
});
})();
/* src/js/98c-league.js */
var LG = { all: false, sheet: null, q: '' };
function leaguePayload() {
var p = HOME.live ? HOME.live.payload : state.payload;
return p && p.league && p.league.fests ? p.league : null;
}
function lgOrd(n) {
var t = n % 100, d = n % 10;
if (t >= 11 && t <= 14) return n + '-те';
return n + '-' + ({ 1: 'ше', 2: 'ге', 3: 'тє', 7: 'ме', 8: 'ме' }[d] || 'те');
}
function lgFestDate(f) { return String(f.subtitle || '').split('•')[0].trim(); }
function lgPrizeHtml(lg) {
return '<div class="lb-prize"><img class="lb-reel" src="assets/reel.webp?v=1" alt="" decoding="async">' +
'<div><small>Головний приз сезону</small><b>Shimano Vanquish CE 2500S</b>' +
'<span>Для тих, хто відвідав ' + lg.minFests + ' з ' + lg.fests.length + ' фестів</span></div></div>';
}
function lgRulesHtml() {
var li = function (a, b) { return '<li><span>' + a + '</span><b>' + b + '</b></li>'; };
return '<div class="lb-rules"><h3>Як рахуються бали</h3><ul>' +
li('1-ше місце', '24') + li('2 · 3 · 4 · 5', '18 · 15 · 12 · 10') + li('6 · 7 · 8', '8 · 6 · 4') + li('9–10 · 11–12 · 13–15', '3 · 2 · 1') +
li('Участь у фесті', '+10') + li('Найбільше риби', '+3') + li('Лідер після 4-го або 8-го туру', '+2') +
li('Сторіс з відміткою', '+3') + li('Друг на фест (до 2)', '+2') +
'</ul><p>Рівні бали: перемоги → риба за сезон → рибні нічиї.</p></div>';
}
function lgDots(lg, p) {
return '<span class="lb-dots" aria-hidden="true">' + lg.fests.map(function (f) { return '<i' + (p.by[f.n] ? ' class="on"' : '') + '></i>'; }).join('') + '</span>';
}
function lgPlace(n) { return '<span class="lb-pl' + (n <= 3 ? ' g' + n : '') + '">' + n + '</span>'; }
function leagueHtml() {
var lg = leaguePayload();
if (!lg) return null;
var nF = lg.fests.length, rows = lg.rows || [];
var meta = '<div class="lb-meta lb-cap"><span>' + (lg.played ? 'Після <b>' + lg.played + ' з ' + nF + '</b> фестів' : 'Сезон ще не почався') + '</span>' +
(rows.length ? '<span class="lb-cnt">' + rows.length + ' ' + plural(rows.length, 'учасник', 'учасники', 'учасників') + '</span>' : '') +
(rows.length ? '<label class="search lb-search"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg>' +
'<span class="visually-hidden">Знайти учасника</span><input type="search" id="lbSearch" placeholder="Знайти учасника" autocomplete="off" value="' + esc(LG.q) + '">' +
'<button type="button" class="search__clear" id="lbSearchClear" aria-label="Очистити пошук"' + (LG.q ? '' : ' hidden') + '><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 8l8 8M16 8l-8 8"/></svg></button></label>' : '') +
'</div>';
var table;
if (!rows.length) {
table = '<div class="lb-card"><div class="lb-sticky">' + meta + '</div><div class="lb-empty">Таблиця з’явиться після першого фесту.</div></div>';
} else {
var head = '<div class="lb-head d-only" aria-hidden="true"><span>#</span><span></span><span>Учасник</span>' +
lg.fests.map(function (f) { return '<span class="c">R' + f.n + '</span>'; }).join('') + '<span class="r">Бали</span></div>';
var list = rows.map(function (p, i) {
var fest = lg.fests.map(function (f) { var x = p.by[f.n]; return '<span class="lb-fe d-only' + (x ? '' : ' no') + '">' + (x ? x.total : '—') + '</span>'; }).join('');
return '<button type="button" class="lb-row' + (i % 2 ? ' z' : '') + '" data-lg="' + i + '" data-nm="' + esc(normName(p.name)) + '" style="--nf:' + nF + '">' +
lgPlace(p.place) + avatarHtml(p.name) +
'<span class="lb-nm"><b>' + esc(p.name) + '</b><span>' + lgDots(lg, p) +
'<i class="m-only">' + p.fests + ' з ' + nF + ' · </i>' + p.wins + ' В · ' + fmtNum(p.fish) + ' ' + plural(Math.round(p.fish), 'риба', 'риби', 'риб') + '</span></span>' +
fest + '<span class="lb-pts"><b>' + p.total + '</b><small class="m-only">' + plural(p.total, 'бал', 'бали', 'балів') + '</small></span></button>';
}).join('');
var more = '';
table = '<div class="lb-card" style="--nf:' + nF + '"><div class="lb-sticky">' + meta + head + '</div>' + list + more + '</div>';
}
return '<div class="home__col home__col--wide"><div class="lbd"><div class="lbx"><div class="m-only">' + lgPrizeHtml(lg) + '</div>' + table + '</div>' +
'<div class="lb-side d-only">' + lgPrizeHtml(lg) + lgRulesHtml() + '</div></div></div>';
}
function lgSheetEl() {
if (LG.sheet) return LG.sheet;
var el = document.createElement('div');
el.className = 'mapsheet lbsheet';
el.id = 'lbSheet';
el.hidden = true;
el.innerHTML = '<div class="mapsheet__bg" data-lg-close></div><div class="mapsheet__box" role="dialog" aria-modal="true"><div class="lbsheet__grip" aria-hidden="true"></div><div class="lbsheet__body"></div>' +
'<button type="button" class="lbsheet__done" data-lg-close>Готово</button></div>';
document.body.appendChild(el);
el.addEventListener('click', function (e) { if (e.target.closest('[data-lg-close]')) closeLgSheet(); });
LG.sheet = el;
return el;
}
function openLgSheet(i) {
var lg = leaguePayload(), p = lg && lg.rows[i];
if (!p) return;
var nF = lg.fests.length;
var line = function (t, v, g) { return '<li' + (g ? ' class="g"' : '') + '><span>' + t + '</span><b>+' + v + '</b></li>'; };
var fests = lg.fests.map(function (f) {
var x = p.by[f.n], d = lgFestDate(f);
var name = 'R' + f.n + (d ? ' · ' + esc(d) : '');
if (!x) return '<div class="lb-fest no"><span>' + name + '</span><span>' + (f.played ? 'не брав участі' : 'ще попереду') + '</span></div>';
return '<div class="lb-fest"><div class="lb-fest-h">' + name + '<span>' + x.total + ' ' + plural(x.total, 'бал', 'бали', 'балів') + '</span></div><ul>' +
(x.pp ? line(lgOrd(x.place) + ' місце', x.pp) : '<li><span>' + lgOrd(x.place) + ' місце</span><b>0</b></li>') + line('Участь', x.part) +
(x.fish ? line('Найбільше риби', x.fish, 1) : '') + (x.lead ? line('Лідер після туру', x.lead, 1) : '') +
(x.story ? line('Сторіс', x.story, 1) : '') + (x.friends ? line('Друзі на фесті', x.friends, 1) : '') + '</ul></div>';
}).join('');
var el = lgSheetEl();
el.querySelector('.lbsheet__body').innerHTML =
'<div class="lbsheet__hd">' + avatarHtml(p.name) + '<div><b>' + esc(p.name) + '</b><span>' + lgOrd(p.place) + ' місце в лізі · ' + p.fests + ' з ' + nF + ' ' +
plural(nF, 'фесту', 'фестів', 'фестів') + '</span></div><div class="lbsheet__tot"><b>' + p.total + '</b><span>' + plural(p.total, 'бал', 'бали', 'балів') + '</span></div></div>' +
'<div class="lbsheet__kpi"><div><small>Перемоги</small><b>' + p.wins + '</b></div><div><small>Риба</small><b>' + fmtNum(p.fish) + '</b></div><div><small>РН</small><b>' + p.rn + '</b></div></div>' + fests;
el.hidden = false;
requestAnimationFrame(function () { el.classList.add('is-on'); });
}
function closeLgSheet() {
var el = LG.sheet;
if (!el || el.hidden) return;
el.classList.remove('is-on');
setTimeout(function () { el.hidden = true; }, REDUCED ? 0 : 280);
}
document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeLgSheet(); });
function lgFilter() {
var q = normName(LG.q), n = 0;
[].forEach.call(HOME.body.querySelectorAll('.lb-row'), function (r) {
var ok = !q || r.getAttribute('data-nm').indexOf(q) >= 0;
r.hidden = !ok;
r.classList.toggle('is-q', !!q);
if (ok) r.classList.toggle('z', !!(n++ % 2));
});
var c = document.getElementById('lbSearchClear');
if (c) c.hidden = !LG.q;
}
HOME.body.addEventListener('input', function (e) {
if (e.target.id !== 'lbSearch') return;
LG.q = e.target.value; lgFilter();
});
HOME.body.addEventListener('click', function (e) {
if (e.target.closest('#lbSearchClear')) { e.preventDefault(); LG.q = ''; var s = document.getElementById('lbSearch'); s.value = ''; s.focus(); lgFilter(); return; }
if (e.target.closest('[data-lg-all]')) { LG.all = true; renderHome(); return; }
var r = e.target.closest('[data-lg]');
if (r) openLgSheet(parseInt(r.getAttribute('data-lg'), 10));
});
/* src/js/98d-about.js */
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
return '<div class="home__col home__col--wide"><div class="ab">' + hero + community +
'<div class="ab-col ab-left">' + steps + '</div>' + league +
'</div></div>';
}
/* src/js/99-start.js */
var cached = store.get(LS.data, null);
if (cached && cached.sheets) {
applyPayload(cached, { cached: true });
renderAll();
if (state.wantPlayer) openWantedPlayer();
} else {
renderHeader();
renderBoard();
}
if (state.wantPlayer) {
state.cardPending = true;
goCard();
}
if (HOME_FIRST && (!state.payload || hasHome())) {
try { history.replaceState({ tmView: 'home', sec: HOME.sec }, '', location.href); } catch (e) {   }
setView('home');
}
openDeepRound();
renderStatus(false);
load();
if (wantReg) {
try { history.replaceState({ tmView: 'list' }, '', IN_TG ? location.href : SITE_ROOT + location.search); } catch (e) {   }
goReg();
}
})();
