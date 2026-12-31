(function (global) {
  'use strict';

  var STORAGE_KEY = 'masareef_v1';
  var BOOK_IDS = ['home', 'clinic', 'car'];
  var BOOK_INFO = {
    home:   { name: 'البيت',   icon: '🏠', defaultType: 'out' },
    clinic: { name: 'العيادة', icon: '🩺', defaultType: 'in' },
    car:    { name: 'العربية', icon: '🚗', defaultType: 'out' }
  };
  var PAYMENTS = [
    { id: 'cash', name: 'كاش' },
    { id: 'vodafone', name: 'فودافون كاش' },
    { id: 'instapay', name: 'إنستاباي' },
    { id: 'visa', name: 'فيزا' }
  ];
  var PAY_NAME = { cash: 'كاش', vodafone: 'فودافون كاش', instapay: 'إنستاباي', visa: 'فيزا' };
  var AR_MONTHS = ['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
  var AR_DAYS = ['الأحد','الاثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'];
  var DEFAULT_CATS = {
    home: [
      { name: 'بقالة', type: 'out' }, { name: 'فواتير', type: 'out' },
      { name: 'مدرسة', type: 'out' }, { name: 'صحة', type: 'out' },
      { name: 'مواصلات', type: 'out' }, { name: 'صيانة', type: 'out' },
      { name: 'أخرى', type: 'out' },
      { name: 'دخل', type: 'in' }, { name: 'أخرى', type: 'in' }
    ],
    clinic: [
      { name: 'كشف', type: 'in' }, { name: 'استشارة', type: 'in' },
      { name: 'إجراءات', type: 'in' }, { name: 'تطعيمات', type: 'in' },
      { name: 'أخرى', type: 'in' },
      { name: 'أدوية ومستلزمات', type: 'out' }, { name: 'إيجار', type: 'out' },
      { name: 'كهرباء ومياه', type: 'out' }, { name: 'مرتبات', type: 'out' },
      { name: 'نظافة', type: 'out' }, { name: 'صيانة', type: 'out' },
      { name: 'أخرى', type: 'out' }
    ],
    car: [
      { name: 'بنزين', type: 'out' }, { name: 'صيانة', type: 'out' },
      { name: 'زيت', type: 'out' }, { name: 'إطارات', type: 'out' },
      { name: 'ترخيص', type: 'out' }, { name: 'تأمين', type: 'out' },
      { name: 'غسيل', type: 'out' }, { name: 'أخرى', type: 'out' },
      { name: 'أخرى', type: 'in' }
    ]
  };

  var ICON = {
    home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.6 12 3.3l9 7.3"/><path d="M5.6 9.6V20.7h12.8V9.6"/><path d="M9.7 20.7v-5.9h4.6v5.9"/></svg>',
    clinic: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="6.5" width="18" height="14" rx="3.2"/><path d="M9 6.5V4.9A1.9 1.9 0 0 1 10.9 3h2.2A1.9 1.9 0 0 1 15 4.9v1.6"/><path d="M12 10.4v6.2M8.9 13.5h6.2"/></svg>',
    car: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4.2 16.2v-3.5l1.9-4.2A2 2 0 0 1 7.9 7.2h8.2a2 2 0 0 1 1.8 1.3l1.9 4.2v3.5"/><path d="M4.2 12.7h15.6"/><circle cx="7.6" cy="16.6" r="1.7"/><circle cx="16.4" cy="16.6" r="1.7"/></svg>'
  };
  function bookIcon(id, size) {
    var s = size || 22;
    return '<span class="ic-svg" style="width:' + s + 'px;height:' + s + 'px">' + (ICON[id] || '') + '</span>';
  }

  // ---------- helpers ----------
  var idSeq = 0;
  function uid() {
    idSeq++;
    return 'x' + Date.now().toString(36) + idSeq.toString(36) + Math.random().toString(36).slice(2, 7);
  }
  function pad(n) { return n < 10 ? '0' + n : '' + n; }
  function isoOf(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function todayISO() { return isoOf(new Date()); }
  function parseISO(s) { var p = String(s).split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function shiftMonth(ym, delta) {
    var y = +ym.slice(0, 4), m = +ym.slice(5, 7) - 1 + delta;
    y += Math.floor(m / 12); m = ((m % 12) + 12) % 12;
    return y + '-' + pad(m + 1);
  }
  function monthRange(ym) {
    var y = +ym.slice(0, 4), m = +ym.slice(5, 7);
    var last = new Date(y, m, 0).getDate();
    return { from: ym + '-01', to: ym + '-' + pad(last) };
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function fmtMoney(cents) {
    var neg = cents < 0, a = Math.abs(cents) / 100;
    var dec = (Math.abs(cents) % 100 === 0) ? 0 : 2;
    var s = a.toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: 2 });
    return (neg ? '−' : '') + s;
  }
  function fmtMoneyEGP(cents) { return fmtMoney(cents) + ' ج.م'; }
  function dateLabel(iso) {
    var d = parseISO(iso);
    return d.getDate() + ' ' + AR_MONTHS[d.getMonth()];
  }
  function dateLong(iso) {
    var d = parseISO(iso);
    return AR_DAYS[d.getDay()] + ' ' + d.getDate() + ' ' + AR_MONTHS[d.getMonth()] + ' ' + d.getFullYear();
  }
  function monthLabel(ym) {
    return AR_MONTHS[+ym.slice(5, 7) - 1] + ' ' + ym.slice(0, 4);
  }
  function parseAmount(str) {
    if (str == null) return null;
    var s = String(str)
      .replace(/[٠-٩]/g, function (d) { return String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)); })
      .replace(/[۰-۹]/g, function (d) { return String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)); })
      .replace(/[,\s٬]/g, '')
      .replace(/[^\d.]/g, '');
    if (!s || s === '.') return null;
    if ((s.match(/\./g) || []).length > 1) return null;
    var n = parseFloat(s);
    if (!isFinite(n) || n <= 0) return null;
    return Math.round(n * 100);
  }

  // ---------- data ----------
  function makeDefaultDb() {
    var books = {};
    BOOK_IDS.forEach(function (id) {
      books[id] = {
        name: BOOK_INFO[id].name,
        cats: DEFAULT_CATS[id].map(function (c) { return { id: uid(), name: c.name, type: c.type }; })
      };
    });
    return { v: 1, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(), books: books, entries: [] };
  }
  function normalizeEntry(e) {
    return {
      id: e.id || uid(),
      book: e.book,
      type: e.type === 'in' ? 'in' : 'out',
      date: e.date,
      cents: Math.round(+e.cents),
      catId: e.catId || '',
      catName: String(e.catName || ''),
      pay: PAY_NAME[e.pay] ? e.pay : 'cash',
      note: String(e.note || ''),
      ts: +e.ts || Date.now()
    };
  }
  function migrate(d) {
    if (!d || typeof d !== 'object') return makeDefaultDb();
    d.v = 1;
    d.books = (d.books && typeof d.books === 'object') ? d.books : {};
    BOOK_IDS.forEach(function (id) {
      var b = d.books[id];
      if (!b || typeof b !== 'object') b = { name: BOOK_INFO[id].name, cats: [] };
      if (!b.name) b.name = BOOK_INFO[id].name;
      if (!Array.isArray(b.cats)) b.cats = [];
      b.cats = b.cats.filter(function (c) {
        return c && typeof c.name === 'string' && c.name.trim() && (c.type === 'in' || c.type === 'out');
      }).map(function (c) {
        return { id: c.id || uid(), name: String(c.name).trim(), type: c.type };
      });
      d.books[id] = b;
    });
    d.entries = (Array.isArray(d.entries) ? d.entries : []).filter(function (e) {
      return e && BOOK_IDS.indexOf(e.book) >= 0 && (e.type === 'in' || e.type === 'out') &&
        typeof e.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(e.date) &&
        isFinite(+e.cents) && +e.cents > 0;
    }).map(normalizeEntry);
    return d;
  }
  function loadDb() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return makeDefaultDb();
      return migrate(JSON.parse(raw));
    } catch (e) { return makeDefaultDb(); }
  }
  function saveDb(db) {
    db.updatedAt = new Date().toISOString();
    localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
  }

  // ---------- pure queries ----------
  function catById(db, book, catId) {
    var b = db.books[book]; if (!b) return null;
    for (var i = 0; i < b.cats.length; i++) if (b.cats[i].id === catId) return b.cats[i];
    return null;
  }
  function catName(db, e) {
    var c = catById(db, e.book, e.catId);
    return c ? c.name : (e.catName || 'بدون تصنيف');
  }
  function periodRange(period, anchorMonth, customFrom, customTo, today) {
    today = today || todayISO();
    if (period === 'day') return { from: today, to: today };
    if (period === 'month') return monthRange(anchorMonth || today.slice(0, 7));
    if (period === 'custom') return { from: customFrom || '', to: customTo || '' };
    return { from: '', to: '' };
  }
  function filterEntries(db, opts) {
    opts = opts || {};
    var from = opts.from || '', to = opts.to || '';
    var books = opts.books || BOOK_IDS;
    var type = opts.type || 'all';
    var catId = opts.catId || 'all';
    var q = (opts.q || '').trim().toLowerCase();
    return db.entries.filter(function (e) {
      if (books.indexOf(e.book) < 0) return false;
      if (from && e.date < from) return false;
      if (to && e.date > to) return false;
      if (type !== 'all' && e.type !== type) return false;
      if (catId !== 'all' && e.catId !== catId) return false;
      if (q) {
        var hay = (e.note || '').toLowerCase() + ' ' + catName(db, e).toLowerCase() + ' ' + fmtMoney(e.cents);
        if (hay.indexOf(q) < 0) return false;
      }
      return true;
    }).sort(function (a, b) {
      if (a.date !== b.date) return a.date < b.date ? 1 : -1;
      return (b.ts || 0) - (a.ts || 0);
    });
  }
  function computeTotals(entries) {
    var inC = 0, outC = 0;
    entries.forEach(function (e) { if (e.type === 'in') inC += e.cents; else outC += e.cents; });
    return { inCents: inC, outCents: outC, netCents: inC - outC, count: entries.length };
  }
  function categoryBreakdown(db, entries, type, opts) {
    opts = opts || {};
    var map = {}, total = 0;
    entries.forEach(function (e) {
      if (e.type !== type) return;
      var nm = catName(db, e);
      var key = opts.byName ? ('name:' + nm) : (e.catId || ('name:' + nm));
      if (!map[key]) map[key] = { catId: e.catId || '', name: catName(db, e), cents: 0, count: 0 };
      map[key].cents += e.cents; map[key].count++; total += e.cents;
    });
    var arr = Object.keys(map).map(function (k) {
      var o = map[k];
      o.pct = total > 0 ? (o.cents / total) * 100 : 0;
      return o;
    });
    arr.sort(function (a, b) { return b.cents - a.cents; });
    return { rows: arr, totalCents: total };
  }
  function groupByDate(entries) {
    var groups = [], cur = null;
    entries.forEach(function (e) {
      if (!cur || cur.date !== e.date) { cur = { date: e.date, items: [] }; groups.push(cur); }
      cur.items.push(e);
    });
    return groups;
  }
  function sumIn(e) { return e.type === 'in' ? e.cents : 0; }
  function sumOut(e) { return e.type === 'out' ? e.cents : 0; }
  function reduceSum(arr, f) { var t = 0; for (var i = 0; i < arr.length; i++) t += f(arr[i]); return t; }

  // ---------- mutations ----------
  function validateEntry(db, data) {
    var errs = {};
    var cents = (typeof data.cents === 'number') ? data.cents : parseAmount(data.amount);
    if (!cents || cents <= 0) errs.amount = 'اكتب المبلغ';
    if (!/^\d{4}-\d{2}-\d{2}$/.test(data.date || '')) errs.date = 'اختار التاريخ';
    if (BOOK_IDS.indexOf(data.book) < 0) errs.book = 'اختار الدفتر';
    var type = data.type === 'in' ? 'in' : 'out';
    if (!data.catId || !catById(db, data.book, data.catId)) errs.cat = 'اختار التصنيف';
    else if (catById(db, data.book, data.catId).type !== type) errs.cat = 'اختار تصنيف من نفس النوع';
    return errs;
  }
  function addEntry(db, data) {
    var cents = (typeof data.cents === 'number') ? data.cents : parseAmount(data.amount);
    var c = catById(db, data.book, data.catId);
    var e = normalizeEntry({
      book: data.book, type: data.type === 'in' ? 'in' : 'out', date: data.date,
      cents: cents, catId: data.catId, catName: c ? c.name : '',
      pay: data.pay, note: data.note, ts: Date.now()
    });
    db.entries.push(e);
    return e;
  }
  function updateEntry(db, id, data) {
    for (var i = 0; i < db.entries.length; i++) {
      if (db.entries[i].id !== id) continue;
      var cents = (typeof data.cents === 'number') ? data.cents : parseAmount(data.amount);
      var c = catById(db, data.book, data.catId);
      db.entries[i] = normalizeEntry({
        id: id, book: data.book, type: data.type === 'in' ? 'in' : 'out', date: data.date,
        cents: cents, catId: data.catId, catName: c ? c.name : '',
        pay: data.pay, note: data.note, ts: db.entries[i].ts
      });
      return db.entries[i];
    }
    return null;
  }
  function deleteEntry(db, id) {
    var before = db.entries.length;
    db.entries = db.entries.filter(function (e) { return e.id !== id; });
    return db.entries.length < before;
  }
  function addCat(db, book, name, type) {
    name = String(name || '').trim();
    if (!name) return null;
    var exists = db.books[book].cats.some(function (c) { return c.name === name && c.type === type; });
    if (exists) return null;
    var c = { id: uid(), name: name, type: type };
    db.books[book].cats.push(c);
    return c;
  }
  function renameCat(db, book, catId, name) {
    var c = catById(db, book, catId);
    name = String(name || '').trim();
    if (!c || !name) return false;
    c.name = name;
    db.entries.forEach(function (e) { if (e.catId === catId) e.catName = name; });
    return true;
  }
  function deleteCat(db, book, catId) {
    var c = catById(db, book, catId);
    if (!c) return { ok: false, used: 0 };
    var used = db.entries.filter(function (e) { return e.catId === catId; }).length;
    db.books[book].cats = db.books[book].cats.filter(function (x) { return x.id !== catId; });
    db.entries.forEach(function (e) {
      if (e.catId === catId) { e.catName = c.name; e.catId = 'gone:' + catId; }
    });
    return { ok: true, used: used };
  }

  // ---------- export ----------
  function csvCell(v) {
    var s = String(v == null ? '' : v);
    if (/[",\r\n]/.test(s)) return '"' + s.replace(/"/g, '""') + '"';
    return s;
  }
  function csvFor(db, entries, opts) {
    opts = opts || {};
    var withBook = !!opts.withBook;
    var head = ['التاريخ', 'النوع', 'المبلغ', 'التصنيف', 'طريقة الدفع', 'التفصيل'];
    if (withBook) head.push('الدفتر');
    var lines = [head.map(csvCell).join(',')];
    entries.slice().sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : (a.ts || 0) - (b.ts || 0); })
      .forEach(function (e) {
        var row = [e.date, e.type === 'in' ? 'إيراد' : 'مصروف', (e.cents / 100).toFixed(2),
          catName(db, e), PAY_NAME[e.pay] || 'كاش', e.note || ''];
        if (withBook) row.push(db.books[e.book] ? db.books[e.book].name : e.book);
        lines.push(row.map(csvCell).join(','));
      });
    return '\ufeff' + lines.join('\r\n') + '\r\n';
  }
  function buildBackup(db, scope) {
    var ids = (scope && scope !== 'all') ? [scope] : BOOK_IDS.slice();
    var books = {};
    ids.forEach(function (id) { books[id] = { name: db.books[id].name, cats: db.books[id].cats }; });
    return {
      app: 'masareef', v: 1, exportedAt: new Date().toISOString(), scope: scope || 'all',
      books: books,
      entries: db.entries.filter(function (e) { return ids.indexOf(e.book) >= 0; })
    };
  }
  function parseBackup(text) {
    var o;
    try { o = JSON.parse(text); } catch (e) { throw new Error('الملف مش JSON صالح'); }
    if (!o || o.app !== 'masareef' || !o.books || !Array.isArray(o.entries)) throw new Error('الملف مش نسخة احتياطية من التطبيق ده');
    var scope = (o.scope && BOOK_IDS.indexOf(o.scope) >= 0) ? o.scope : 'all';
    var ids = scope === 'all' ? BOOK_IDS.slice() : [scope];
    var books = {}, entries = [];
    ids.forEach(function (id) {
      var b = o.books[id];
      if (!b) return;
      books[id] = {
        name: String(b.name || BOOK_INFO[id].name),
        cats: (Array.isArray(b.cats) ? b.cats : []).filter(function (c) {
          return c && typeof c.name === 'string' && c.name.trim() && (c.type === 'in' || c.type === 'out');
        }).map(function (c) { return { id: c.id || uid(), name: String(c.name).trim(), type: c.type }; })
      };
    });
    o.entries.forEach(function (e) {
      if (!e || ids.indexOf(e.book) < 0) return;
      if (!(e.type === 'in' || e.type === 'out')) return;
      if (!/^\d{4}-\d{2}-\d{2}$/.test(String(e.date))) return;
      if (!isFinite(+e.cents) || +e.cents <= 0) return;
      entries.push(normalizeEntry(e));
    });
    if (!Object.keys(books).length) throw new Error('الملف مفيهوش بيانات دفاتر');
    return { scope: scope, books: books, entries: entries };
  }
  function applyBackup(db, parsed) {
    var ids = parsed.scope === 'all' ? BOOK_IDS.slice() : [parsed.scope];
    var out = parsed.scope === 'all' ? makeDefaultDb() : JSON.parse(JSON.stringify(db));
    if (parsed.scope === 'all') { out.books = {}; out.entries = []; }
    ids.forEach(function (id) {
      if (parsed.books[id]) out.books[id] = parsed.books[id];
    });
    out.entries = out.entries.filter(function (e) { return ids.indexOf(e.book) < 0; }).concat(parsed.entries);
    return migrate(out);
  }

  // ---------- ui state ----------
  var db = null;
  var ui = {
    view: 'home', book: 'home',
    period: 'month', anchorMonth: todayISO().slice(0, 7),
    customFrom: '', customTo: '',
    type: 'all', cat: 'all', q: '',
    catBook: 'home',
    sheet: null
  };

  function el(id) { return document.getElementById(id); }
  function toast(msg) {
    var t = el('toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { t.classList.remove('show'); }, 1900);
  }
  function go(hash) {
    if (location.hash === hash) { render(); return; }
    location.hash = hash;
  }
  function parseHash() {
    var h = (location.hash || '#/').replace(/^#/, '');
    var parts = h.split('/').filter(Boolean);
    if (!parts.length) { ui.view = 'home'; return; }
    if (parts[0] === 'book' && BOOK_IDS.indexOf(parts[1]) >= 0) { ui.view = 'book'; ui.book = parts[1]; return; }
    if (parts[0] === 'all') { ui.view = 'all'; return; }
    if (parts[0] === 'settings') { ui.view = 'settings'; return; }
    if (parts[0] === 'cats' && BOOK_IDS.indexOf(parts[1]) >= 0) { ui.view = 'cats'; ui.catBook = parts[1]; return; }
    ui.view = 'home';
  }

  // ---------- view parts ----------
  function header(titleHtml, opts) {
    opts = opts || {};
    var left = opts.back
      ? '<div class="side"><button class="icon-btn" data-act="back" aria-label="رجوع">›</button></div>'
      : '<div class="side"></div>';
    var right = opts.right || '<div class="side"></div>';
    return '<header class="hdr">' + left + '<h1>' + titleHtml + '</h1>' + right + '</header>';
  }
  function periodBar(opts) {
    var p = ui.period;
    var out = '<div class="period">';
    out += '<button class="chip" data-act="period" data-p="day" aria-pressed="' + (p === 'day') + '">اليوم</button>';
    out += '<button class="chip" data-act="period" data-p="month" aria-pressed="' + (p === 'month') + '">الشهر</button>';
    out += '<button class="chip" data-act="period" data-p="all" aria-pressed="' + (p === 'all') + '">الكل</button>';
    out += '<button class="chip' + (p === 'custom' ? '' : ' ghost') + '" data-act="period" data-p="custom" aria-pressed="' + (p === 'custom') + '">فترة…</button>';
    out += '</div>';
    if (p === 'month') {
      out += '<div class="month-nav">' +
        '<button data-act="month-prev" aria-label="الشهر السابق">‹</button>' +
        '<div class="m">' + esc(monthLabel(ui.anchorMonth)) + '</div>' +
        '<button data-act="month-next" aria-label="الشهر اللي بعده">›</button>' +
        '</div>';
    }
    if (p === 'custom') {
      out += '<div class="dates" style="margin-bottom:8px">' +
        '<input type="date" id="cFrom" value="' + esc(ui.customFrom || ui.anchorMonth + '-01') + '" aria-label="من">' +
        '<span style="color:#9aa3af">—</span>' +
        '<input type="date" id="cTo" value="' + esc(ui.customTo || todayISO()) + '" aria-label="إلى">' +
        '</div>';
    }
    return out;
  }
  function currentRange() {
    return periodRange(ui.period, ui.anchorMonth, ui.customFrom, ui.customTo);
  }
  function periodTitle() {
    var r = currentRange();
    if (ui.period === 'day') return 'النهاردة · ' + dateLabel(todayISO());
    if (ui.period === 'month') return monthLabel(ui.anchorMonth);
    if (ui.period === 'all') return 'كل الفترات';
    return (r.from ? dateLabel(r.from) : 'البداية') + ' — ' + (r.to ? dateLabel(r.to) : 'النهاردة');
  }
  function totalsCard(t) {
    return '<section class="card totals">' +
      '<div class="t-grid">' +
      '<div><span class="lbl">الإيراد</span><span class="val in num">' + fmtMoney(t.inCents) + '</span></div>' +
      '<div><span class="lbl">المصروف</span><span class="val out num">' + fmtMoney(t.outCents) + '</span></div>' +
      '<div><span class="lbl">الصافي</span><span class="val num ' + (t.netCents < 0 ? 'out' : '') + '">' + fmtMoney(t.netCents) + '</span></div>' +
      '</div>' +
      '<div class="t-net"><span>' + esc(periodTitle()) + ' · ' + t.count + ' حركة</span><b class="num">' + fmtMoneyEGP(t.netCents) + '</b></div>' +
      '</section>';
  }
  function breakdownBlock(title, type, data) {
    if (!data.rows.length) return '';
    var color = type === 'in' ? 'in' : 'out';
    var html = '<div class="section-title"><span>' + esc(title) + '</span><span class="hint num">' + fmtMoneyEGP(data.totalCents) + '</span></div>' +
      '<section class="card">';
    data.rows.forEach(function (r) {
      var pct = Math.round(r.pct * 10) / 10;
      html += '<div class="bd-row">' +
        '<div style="flex:1;min-width:0">' +
        '<div class="bd-name">' + esc(r.name) + '</div>' +
        '<div class="bd-bar ' + color + '"><span style="width:' + Math.max(2, Math.min(100, r.pct)) + '%"></span></div>' +
        '</div>' +
        '<div class="bd-val num">' + fmtMoney(r.cents) + '</div>' +
        '<div class="bd-pct num">' + pct + '%</div>' +
        '</div>';
    });
    html += '</section>';
    return html;
  }

  function bookStats(bookIds, range) {
    var ids = Array.isArray(bookIds) ? bookIds : [bookIds];
    var list = filterEntries(db, { books: ids, from: range.from, to: range.to });
    return computeTotals(list);
  }
  function homeView() {
    var ym = todayISO().slice(0, 7);
    var range = monthRange(ym);
    var all = bookStats(BOOK_IDS, range);
    var html = '<header class="hdr"><div class="side"></div><h1>المصاريف</h1>' +
      '<div class="side"><button class="icon-btn" data-act="settings" aria-label="الإعدادات">⚙︎</button></div></header><main>';
    html += '<div class="home-hero"><div class="hello">مصروف ' + esc(monthLabel(ym)) + '</div>' +
      '<div class="big"><span class="amt num">' + fmtMoney(all.outCents) + '</span><span class="unit">ج.م</span></div></div>';
    html += '<button class="book-card all-card" data-act="go" data-hash="#/all">' +
      '<div class="book-ic">∑</div><div class="book-main"><div class="book-name">الكل</div>' +
      '<div class="book-sub">التلاتة مع بعض</div></div>' +
      '<div class="book-amt"><div class="k">الصافي</div><div class="v num">' + fmtMoney(all.netCents) + '</div></div>' +
      '<div class="chev">‹</div></button>';
    html += '<div class="section-title"><span>الدفاتر</span><span class="hint">اضغط على الدفتر</span></div><div class="book-list">';
    BOOK_IDS.forEach(function (id) {
      var t = bookStats(id, range);
      var sub = 'مصروف ' + fmtMoney(t.outCents) + (t.inCents ? ' · إيراد ' + fmtMoney(t.inCents) : '');
      html += '<button class="book-card" data-act="go" data-hash="#/book/' + id + '">' +
        '<div class="book-ic">' + bookIcon(id, 24) + '</div>' +
        '<div class="book-main"><div class="book-name">' + esc(db.books[id].name) + '</div>' +
        '<div class="book-sub num">' + esc(sub) + '</div></div>' +
        '<div class="book-amt"><div class="k">الصافي</div><div class="v num" style="color:' + (t.netCents < 0 ? '#b3261e' : '#15803d') + '">' + fmtMoney(t.netCents) + '</div></div>' +
        '<div class="chev">‹</div></button>';
    });
    html += '</div>';
    html += '<div class="section-title"><span>سريع</span></div><div class="btn-row">' +
      '<button class="btn-line" data-act="quick" data-book="home"><span>＋ مصروف البيت</span><span class="sub">إدخال سريع</span></button>' +
      '<button class="btn-line" data-act="quick" data-book="clinic"><span>＋ إيراد العيادة</span><span class="sub">إدخال سريع</span></button>' +
      '<button class="btn-line" data-act="quick" data-book="car"><span>＋ مصروف العربية</span><span class="sub">إدخال سريع</span></button>' +
      '</div>';
    html += '<p class="note" style="margin-top:16px">بياناتك محفوظة على الجهاز ده بس. مفيش حساب، مفيش إنترنت، ومفيش حاجة بتتبعت لأي مكان.</p>';
    html += '</main>';
    return html;
  }

  function rowHtml(e) {
    var isIn = e.type === 'in';
    var pay = PAY_NAME[e.pay] || 'كاش';
    var sub = [];
    if (e.note) sub.push(e.note);
    sub.push(pay);
    return '<button class="row" data-act="edit" data-id="' + esc(e.id) + '">' +
      '<div class="row-ic ' + (isIn ? 'in' : 'out') + '">' + (isIn ? '↓' : '↑') + '</div>' +
      '<div class="row-main"><div class="row-t">' + esc(catName(db, e)) + '</div>' +
      '<div class="row-s">' + esc(sub.join(' · ')) + '</div></div>' +
      '<div class="row-amt num ' + (isIn ? 'in' : 'out') + '">' + (isIn ? '+' : '−') + fmtMoney(e.cents) + '</div>' +
      '</button>';
  }
  function listHtml(entries) {
    if (!entries.length) {
      return '<div class="empty"><span class="ic">🗒️</span>مفيش حركات في الفترة دي.<br>اضغط ＋ تحت وتضيف أول حركة.</div>';
    }
    var groups = groupByDate(entries);
    var html = '';
    groups.forEach(function (g) {
      var gi = reduceSum(g.items, sumIn), go_ = reduceSum(g.items, sumOut);
      var parts = [];
      if (go_) parts.push('مصروف ' + fmtMoney(go_));
      if (gi) parts.push('إيراد ' + fmtMoney(gi));
      html += '<div class="day-hd"><span>' + esc(dateLong(g.date)) + '</span><span class="dsum num">' + esc(parts.join(' · ')) + '</span></div>';
      html += '<div class="rows">' + g.items.map(rowHtml).join('') + '</div>';
    });
    return html;
  }
  function bookCatOptions(type) {
    var cats = db.books[ui.book].cats.filter(function (c) { return type === 'all' || c.type === type; });
    var html = '<option value="all">كل التصنيفات</option>';
    cats.forEach(function (c) {
      html += '<option value="' + esc(c.id) + '"' + (ui.cat === c.id ? ' selected' : '') + '>' +
        esc(c.name) + (type === 'all' ? (c.type === 'in' ? ' (إيراد)' : ' (مصروف)') : '') + '</option>';
    });
    return html;
  }
  function filteredBookEntries() {
    var r = currentRange();
    return filterEntries(db, { books: [ui.book], from: r.from, to: r.to, type: ui.type, catId: ui.cat, q: ui.q });
  }
  function bookView() {
    var id = ui.book;
    var entries = filteredBookEntries();
    var t = computeTotals(entries);
    var html = '<header class="hdr">' +
      '<div class="side"><button class="icon-btn" data-act="back" aria-label="رجوع">›</button></div>' +
      '<h1>' + bookIcon(id, 20) + esc(db.books[id].name) + '</h1>' +
      '<div class="side"><button class="icon-btn" data-act="cats" data-book="' + id + '" aria-label="التصنيفات">⚙︎</button></div>' +
      '</header><main>';
    html += periodBar();
    html += totalsCard(t);
    var inData = categoryBreakdown(db, entries, 'in');
    var outData = categoryBreakdown(db, entries, 'out');
    if (outData.rows.length) html += breakdownBlock('المصروف حسب التصنيف', 'out', outData);
    if (inData.rows.length) html += breakdownBlock('الإيراد حسب التصنيف', 'in', inData);
    html += '<div class="section-title"><span>الحركات</span><span class="hint">' + entries.length + '</span></div>';
    html += '<div class="filters">' +
      '<div class="seg">' +
      '<button data-act="ftype" data-t="all" aria-pressed="' + (ui.type === 'all') + '">الكل</button>' +
      '<button data-act="ftype" data-t="out" aria-pressed="' + (ui.type === 'out') + '">مصروف</button>' +
      '<button data-act="ftype" data-t="in" aria-pressed="' + (ui.type === 'in') + '">إيراد</button>' +
      '</div>' +
      '<select class="sel" id="catSel" aria-label="التصنيف">' + bookCatOptions(ui.type) + '</select>' +
      '</div>';
    html += '<div class="search" style="margin:8px 0 4px"><span style="color:#9aa3af">🔍</span>' +
      '<input id="q" type="search" placeholder="دوّر في التفصيل أو التصنيف" value="' + esc(ui.q) + '"></div>';
    html += '<div id="list">' + listHtml(entries) + '</div>';
    html += '</main>' +
      '<button class="fab" data-act="add" data-book="' + id + '" aria-label="إضافة حركة">＋</button>';
    return html;
  }

  function allView() {
    var r = currentRange();
    var rows = BOOK_IDS.map(function (id) {
      var t = bookStats(id, r);
      return { id: id, name: db.books[id].name, icon: BOOK_INFO[id].icon, t: t };
    });
    var grand = { inCents: 0, outCents: 0, netCents: 0 };
    rows.forEach(function (x) { grand.inCents += x.t.inCents; grand.outCents += x.t.outCents; });
    grand.netCents = grand.inCents - grand.outCents;
    var html = header('الكل', { back: true }) + '<main>';
    html += periodBar();
    html += totalsCard({ inCents: grand.inCents, outCents: grand.outCents, netCents: grand.netCents, count: reduceSum(rows, function (x) { return x.t.count; }) });
    html += '<div class="section-title"><span>التفصيل بالدفتر</span></div><section class="card" style="padding:4px 12px">';
    html += '<div style="display:grid;grid-template-columns:1fr 64px 64px 70px;gap:6px;padding:8px 0;font-size:11.5px;color:#6b7280;font-weight:700">' +
      '<div>الدفتر</div><div style="text-align:left">إيراد</div><div style="text-align:left">مصروف</div><div style="text-align:left">الصافي</div></div>';
    rows.forEach(function (x) {
      html += '<button data-act="go" data-hash="#/book/' + x.id + '" style="display:grid;grid-template-columns:1fr 64px 64px 70px;gap:6px;padding:11px 0;border-top:1px solid #f1f2f4;align-items:center;width:100%;text-align:right;background:none">' +
        '<div style="font-weight:600;font-size:14.5px;display:flex;align-items:center;gap:6px">' + bookIcon(x.id, 18) + esc(x.name) + '</div>' +
        '<div class="num" style="text-align:left;font-size:13px;color:#15803d">' + fmtMoney(x.t.inCents) + '</div>' +
        '<div class="num" style="text-align:left;font-size:13px;color:#b3261e">' + fmtMoney(x.t.outCents) + '</div>' +
        '<div class="num" style="text-align:left;font-weight:700;font-size:13.5px">' + fmtMoney(x.t.netCents) + '</div>' +
        '</button>';
    });
    html += '<div style="display:grid;grid-template-columns:1fr 64px 64px 70px;gap:6px;padding:12px 0;border-top:2px solid #e6e8ec;align-items:center">' +
      '<div style="font-weight:800">الإجمالي</div>' +
      '<div class="num" style="text-align:left;font-weight:700;color:#15803d;font-size:13px">' + fmtMoney(grand.inCents) + '</div>' +
      '<div class="num" style="text-align:left;font-weight:700;color:#b3261e;font-size:13px">' + fmtMoney(grand.outCents) + '</div>' +
      '<div class="num" style="text-align:left;font-weight:800;font-size:14px">' + fmtMoney(grand.netCents) + '</div>' +
      '</div></section>';
    html += '<div class="section-title"><span>التصنيفات في الفترة</span></div>';
    var allEntries = filterEntries(db, { from: r.from, to: r.to });
    var outData = categoryBreakdown(db, allEntries, 'out', { byName: true });
    var inData = categoryBreakdown(db, allEntries, 'in', { byName: true });
    if (outData.rows.length) html += breakdownBlock('مصروف — التلاتة مع بعض', 'out', outData);
    if (inData.rows.length) html += breakdownBlock('إيراد — التلاتة مع بعض', 'in', inData);
    html += '</main>';
    return html;
  }

  function settingsView() {
    var html = header('الإعدادات', { back: true }) + '<main>';
    html += '<div class="section-title"><span>التصنيفات</span><span class="hint">لكل دفتر تصنيفاته</span></div>';
    html += '<div class="tabs">';
    BOOK_IDS.forEach(function (id) {
      html += '<button data-act="cats" data-book="' + id + '" aria-pressed="' + (ui.catBook === id) + '" style="display:inline-flex;align-items:center;gap:5px">' + bookIcon(id, 16) + esc(db.books[id].name) + '</button>';
    });
    html += '</div>';
    var cats = db.books[ui.catBook].cats;
    html += '<section class="list-card">';
    if (!cats.length) html += '<div class="empty">مفيش تصنيفات</div>';
    cats.forEach(function (c) {
      html += '<div class="set-row">' +
        '<span class="tag ' + (c.type === 'in' ? 'in' : 'out') + '">' + (c.type === 'in' ? 'إيراد' : 'مصروف') + '</span>' +
        '<div class="t"><b>' + esc(c.name) + '</b></div>' +
        '<button class="mini" data-act="renameCat" data-id="' + esc(c.id) + '" aria-label="تعديل الاسم">✎</button>' +
        '<button class="mini danger" data-act="delCat" data-id="' + esc(c.id) + '" aria-label="حذف">🗑</button>' +
        '</div>';
    });
    html += '</section>';
    html += '<div class="btn-row"><button class="btn-line" data-act="addCat" data-book="' + ui.catBook + '"><span>＋ تصنيف جديد</span><span class="sub">' + esc(db.books[ui.catBook].name) + '</span></button></div>';
    html += '<div class="section-title"><span>تصدير</span></div><div class="btn-row">';
    BOOK_IDS.forEach(function (id) {
      html += '<button class="btn-line" data-act="csv" data-book="' + id + '"><span>CSV — ' + esc(db.books[id].name) + '</span><span class="sub">يفتح في Excel</span></button>';
    });
    html += '<button class="btn-line" data-act="csv" data-book="all"><span>CSV — الكل مرة واحدة</span><span class="sub">بكل الدفاتر</span></button>';
    html += '</div>';
    html += '<div class="section-title"><span>نسخة احتياطية</span></div><div class="btn-row">';
    BOOK_IDS.forEach(function (id) {
      html += '<button class="btn-line" data-act="backup" data-book="' + id + '"><span>JSON — ' + esc(db.books[id].name) + '</span><span class="sub">نسخة كاملة</span></button>';
    });
    html += '<button class="btn-line" data-act="backup" data-book="all"><span>JSON — الكل</span><span class="sub">نسخة كاملة للتلاتة</span></button>';
    html += '<button class="btn-line" data-act="restore"><span>استرجاع من ملف</span><span class="sub">يستبدل البيانات</span></button>';
    html += '</div>';
    html += '<div class="section-title"><span>البيانات</span></div><div class="btn-row">' +
      '<button class="btn-line" data-act="clearAll" style="color:#b3261e"><span>مسح كل البيانات</span><span class="sub">' + db.entries.length + ' حركة</span></button></div>';
    html += '<p class="note" style="margin-top:16px">النسخة الاحتياطية ملف JSON بكل الحركات والتصنيفات. التصدير CSV بيفتح في Excel أو Numbers على الآيفون. البيانات محفوظة على الجهاز ده بس.</p>';
    html += '<p class="note" style="margin-top:10px;text-align:center;color:#9aa3af">الإصدار 1 · ' + db.entries.length + ' حركة</p>';
    html += '</main>';
    return html;
  }

  function catsView() {
    var id = ui.catBook;
    var cats = db.books[id].cats;
    var html = header('تصنيفات ' + db.books[id].name, { back: true }) + '<main>';
    ['in', 'out'].forEach(function (type) {
      var list = cats.filter(function (c) { return c.type === type; });
      html += '<div class="section-title"><span>' + (type === 'in' ? 'الإيراد' : 'المصروف') + '</span><span class="hint">' + list.length + '</span></div>';
      html += '<section class="list-card">';
      list.forEach(function (c) {
        var used = db.entries.filter(function (e) { return e.catId === c.id; }).length;
        html += '<div class="set-row"><div class="t"><b>' + esc(c.name) + '</b><span>' + used + ' حركة</span></div>' +
          '<button class="mini" data-act="renameCat" data-id="' + esc(c.id) + '" aria-label="تعديل">✎</button>' +
          '<button class="mini danger" data-act="delCat" data-id="' + esc(c.id) + '" aria-label="حذف">🗑</button></div>';
      });
      html += '</section>';
      html += '<div class="btn-row"><button class="btn-line" data-act="addCat" data-type="' + type + '"><span>＋ تصنيف ' + (type === 'in' ? 'إيراد' : 'مصروف') + '</span></button></div>';
    });
    html += '</main>';
    return html;
  }

  // ---------- sheet: add / edit ----------
  function openSheet(entryId, bookId, presetType) {
    var entry = null;
    if (entryId) {
      for (var i = 0; i < db.entries.length; i++) if (db.entries[i].id === entryId) entry = db.entries[i];
      if (!entry) return;
      bookId = entry.book;
    }
    var book = bookId || ui.book || 'home';
    var type = entry ? entry.type : (presetType || BOOK_INFO[book].defaultType || 'out');
    ui.sheet = {
      mode: entry ? 'edit' : 'add', id: entry ? entry.id : '', book: book, type: type,
      amount: entry ? (entry.cents / 100).toString() : '',
      date: entry ? entry.date : todayISO(),
      catId: entry ? entry.catId : '',
      pay: entry ? entry.pay : (localStorage.getItem('masareef_lastpay') || 'cash'),
      note: entry ? entry.note : '', err: ''
    };
    renderSheet();
  }
  function sheetCats(type) { return db.books[ui.sheet.book].cats.filter(function (c) { return c.type === type; }); }
  function renderSheet() {
    var s = ui.sheet;
    if (!s) { el('sheet-root').innerHTML = ''; return; }
    var cats = sheetCats(s.type);
    var html = '<div class="overlay" data-act="sheet-bg"><div class="sheet" role="dialog" aria-modal="true">' +
      '<div class="grab"></div>' +
      '<div class="sheet-hd"><h2>' + (s.mode === 'edit' ? 'تعديل حركة' : 'حركة جديدة') + '</h2>' +
      '<span style="display:inline-flex;align-items:center;gap:8px">' +
      '<span style="font-size:12.5px;color:#6b7280;display:inline-flex;align-items:center;gap:4px">' + bookIcon(s.book, 15) + esc(db.books[s.book].name) + '</span>' +
      '<button class="btn primary" data-act="s-save" style="padding:7px 16px;font-size:14px;border-radius:10px;flex:0 0 auto">حفظ</button>' +
      '</span></div>';
    html += '<div class="field"><div class="seg-type">' +
      '<button data-act="s-type" data-type="out" aria-pressed="' + (s.type === 'out') + '">مصروف</button>' +
      '<button data-act="s-type" data-type="in" aria-pressed="' + (s.type === 'in') + '"' + (s.book === 'car' ? ' style="flex:.6;font-size:13.5px;opacity:' + (s.type === 'in' ? 1 : .75) + '"' : '') + '>إيراد</button>' +
      '</div></div>';
    html += '<div class="field"><label>المبلغ</label><div class="amount-wrap">' +
      '<input id="amt" inputmode="decimal" autocomplete="off" enterkeyhint="done" dir="ltr" placeholder="0" value="' + esc(s.amount) + '">' +
      '<span class="cur">ج.م</span></div><div class="err">' + esc(s.err) + '</div></div>';
    html += '<div class="field"><label>التصنيف</label><div class="cats">';
    cats.forEach(function (c) {
      html += '<button class="cat-chip" data-act="s-cat" data-id="' + esc(c.id) + '" aria-pressed="' + (s.catId === c.id) + '">' + esc(c.name) + '</button>';
    });
    html += '<button class="cat-chip add" data-act="s-newcat">＋ جديد</button>';
    html += '</div></div>';
    html += '<div class="field"><label>التاريخ</label><div class="dates">' +
      '<input type="date" id="dt" value="' + esc(s.date) + '">' +
      '<button class="chip" data-act="s-today" aria-pressed="false" style="min-height:40px">النهاردة</button>' +
      '<button class="chip" data-act="s-yest" aria-pressed="false" style="min-height:40px">امبارح</button>' +
      '</div></div>';
    html += '<div class="field"><label>طريقة الدفع</label><div class="pays">';
    PAYMENTS.forEach(function (p) {
      html += '<button class="pay-chip" data-act="s-pay" data-pay="' + p.id + '" aria-pressed="' + (s.pay === p.id) + '">' + esc(p.name) + '</button>';
    });
    html += '</div></div>';
    html += '<div class="field"><label>تفصيل (اختياري)</label>' +
      '<input class="txt" id="note" type="text" placeholder="مثلاً: اسم المريض أو البيان" value="' + esc(s.note) + '"></div>';
    html += '<div class="sheet-actions">' +
      '<button class="btn primary" data-act="s-save">حفظ</button>' +
      (s.mode === 'edit' ? '<button class="btn danger" data-act="s-del">حذف</button>' : '') +
      '<button class="btn ghost" data-act="s-cancel">إلغاء</button></div>';
    html += '</div></div>';
    el('sheet-root').innerHTML = html;
    var a = el('amt');
    if (a && !s.amount) { try { a.focus({ preventScroll: true }); } catch (e) {} }
  }
  function closeSheet() { ui.sheet = null; el('sheet-root').innerHTML = ''; }

  // ---------- files ----------
  function isIOS() {
    var ua = navigator.userAgent || '';
    return /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  }
  function downloadBlob(blob, name) {
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url; a.download = name; a.rel = 'noopener';
    document.body.appendChild(a); a.click();
    setTimeout(function () { document.body.removeChild(a); URL.revokeObjectURL(url); }, 4000);
  }
  function saveFile(name, mime, content) {
    var blob = new Blob([content], { type: mime });
    try {
      if (isIOS() && navigator.canShare) {
        var file = new File([blob], name, { type: mime });
        if (navigator.canShare({ files: [file] })) {
          navigator.share({ files: [file], title: name }).catch(function (err) {
            if (!err || err.name !== 'AbortError') downloadBlob(blob, name);
          });
          return;
        }
      }
    } catch (e) {}
    downloadBlob(blob, name);
  }
  function stamp() {
    var d = new Date();
    return d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()) + '-' + pad(d.getHours()) + pad(d.getMinutes());
  }
  function exportCsv(bookId) {
    var withBook = bookId === 'all';
    var entries = filterEntries(db, { books: withBook ? BOOK_IDS : [bookId], from: '', to: '' });
    if (!entries.length) { toast('مفيش حركات للتصدير'); return; }
    var name = 'masareef-' + (withBook ? 'all' : bookId) + '-' + stamp() + '.csv';
    saveFile(name, 'text/csv;charset=utf-8', csvFor(db, entries, { withBook: withBook }));
    toast('التصدير جاهز · ' + entries.length + ' حركة');
  }
  function exportBackup(bookId) {
    var scope = bookId === 'all' ? 'all' : bookId;
    var data = buildBackup(db, scope);
    if (!data.entries.length && scope !== 'all') { toast('الدفتر ده مفيهوش حركات'); return; }
    var name = 'masareef-backup-' + (scope === 'all' ? 'all' : scope) + '-' + stamp() + '.json';
    saveFile(name, 'application/json', JSON.stringify(data, null, 1));
    toast('النسخة الاحتياطية جاهزة');
  }

  // ---------- dialogs ----------
  function dialog(html) {
    var root = document.getElementById('dlg-root');
    if (!root) { root = document.createElement('div'); root.id = 'dlg-root'; document.body.appendChild(root); }
    root.innerHTML = '<div class="overlay" style="align-items:center;padding:16px"><div class="sheet" style="border-radius:20px;max-width:420px;padding-bottom:16px">' + html + '</div></div>';
    return root;
  }
  function closeDialog() {
    var root = document.getElementById('dlg-root');
    if (root) root.innerHTML = '';
  }
  function askConfirm(title, msg, okLabel, danger) {
    return new Promise(function (resolve) {
      var root = dialog('<div class="sheet-hd"><h2>' + esc(title) + '</h2></div>' +
        '<p class="note" style="font-size:14px;color:#374151">' + esc(msg) + '</p>' +
        '<div class="sheet-actions"><button class="btn ' + (danger ? 'danger' : 'primary') + '" data-dlg="ok" style="flex:1;background:' + (danger ? '#b3261e' : '#0f766e') + ';color:#fff">' + esc(okLabel || 'تمام') + '</button>' +
        '<button class="btn ghost" data-dlg="no">إلغاء</button></div>');
      root.querySelector('[data-dlg=ok]').onclick = function () { closeDialog(); resolve(true); };
      root.querySelector('[data-dlg=no]').onclick = function () { closeDialog(); resolve(false); };
    });
  }
  function askText(title, value, placeholder) {
    return new Promise(function (resolve) {
      var root = dialog('<div class="sheet-hd"><h2>' + esc(title) + '</h2></div>' +
        '<div class="field"><input class="txt" id="dlgText" type="text" value="' + esc(value || '') + '" placeholder="' + esc(placeholder || '') + '"></div>' +
        '<div class="sheet-actions"><button class="btn primary" data-dlg="ok">حفظ</button><button class="btn ghost" data-dlg="no">إلغاء</button></div>');
      var input = root.querySelector('#dlgText');
      try { input.focus(); } catch (e) {}
      root.querySelector('[data-dlg=ok]').onclick = function () { var v = input.value.trim(); closeDialog(); resolve(v || null); };
      root.querySelector('[data-dlg=no]').onclick = function () { closeDialog(); resolve(null); };
      input.onkeydown = function (ev) { if (ev.key === 'Enter') { var v = input.value.trim(); closeDialog(); resolve(v || null); } };
    });
  }

  // ---------- render ----------
  var lastViewKey = '';
  function render() {
    parseHash();
    var key = ui.view + '|' + (ui.view === 'book' ? ui.book : '') + (ui.view === 'cats' ? ui.catBook : '');
    if (ui.view === 'book' && key !== lastViewKey) { ui.type = 'all'; ui.cat = 'all'; ui.q = ''; }
    var html;
    if (ui.view === 'home') html = homeView();
    else if (ui.view === 'book') html = bookView();
    else if (ui.view === 'all') html = allView();
    else if (ui.view === 'settings') html = settingsView();
    else html = catsView();
    el('app').innerHTML = html;
    if (key !== lastViewKey) { window.scrollTo(0, 0); lastViewKey = key; }
    var h = document.querySelector('.hdr');
    if (h) window.onscroll = function () { h.classList.toggle('scrolled', window.scrollY > 4); };
  }
  function updateList() {
    var l = el('list');
    if (!l) return;
    var entries = filteredBookEntries();
    l.innerHTML = listHtml(entries);
    var hint = document.querySelector('.section-title .hint');
    if (hint) hint.textContent = entries.length;
  }
  function syncSheetInputs() {
    var s = ui.sheet; if (!s) return;
    var a = el('amt'), d = el('dt'), n = el('note');
    if (a) s.amount = a.value;
    if (d && d.value) s.date = d.value;
    if (n) s.note = n.value;
  }
  function saveSheet() {
    var s = ui.sheet; if (!s) return;
    syncSheetInputs();
    var cents = parseAmount(s.amount);
    var data = { book: s.book, type: s.type, date: s.date, cents: cents, catId: s.catId, pay: s.pay, note: s.note };
    var errs = validateEntry(db, { book: s.book, type: s.type, date: s.date, cents: cents, catId: s.catId });
    if (Object.keys(errs).length) {
      s.err = errs.amount || errs.date || errs.cat || '';
      renderSheet();
      var a = el('amt'); if (a) { try { a.focus(); } catch (e) {} }
      return;
    }
    if (s.mode === 'edit') { updateEntry(db, s.id, data); toast('اتعدلت'); }
    else { addEntry(db, data); toast('اتحفظت'); }
    localStorage.setItem('masareef_lastpay', s.pay);
    saveDb(db);
    var book = s.book;
    closeSheet();
    if (ui.view !== 'book' || ui.book !== book) { go('#/book/' + book); }
    else render();
  }
  function startRestore() {
    var inp = document.createElement('input');
    inp.type = 'file'; inp.accept = '.json,application/json';
    inp.id = 'restoreInput';
    inp.style.position = 'fixed'; inp.style.left = '-9999px'; inp.style.top = '0';
    document.body.appendChild(inp);
    inp.onchange = function () {
      var f = inp.files && inp.files[0];
      if (!f) return;
      var rd = new FileReader();
      rd.onload = function () {
        var parsed;
        try { parsed = parseBackup(String(rd.result)); }
        catch (e) { toast(e.message || 'الملف مش صالح'); return; }
        var scopeName = parsed.scope === 'all' ? 'كل الدفاتر' : db.books[parsed.scope].name;
        askConfirm('استرجاع نسخة احتياطية', 'هتستبدل بيانات ' + scopeName + ' باللي في الملف: ' + parsed.entries.length + ' حركة. الحركات الحالية في النطاق ده هتتشال.', 'استرجع', true)
          .then(function (ok) {
            if (!ok) return;
            db = applyBackup(db, parsed);
            saveDb(db);
            toast('اترجعت · ' + parsed.entries.length + ' حركة');
            render();
          });
      };
      rd.readAsText(f);
      setTimeout(function () { if (inp.parentNode) inp.parentNode.removeChild(inp); }, 1000);
    };
    inp.click();
  }

  // ---------- events ----------
  function onClick(ev) {
    var t = ev.target.closest('[data-act]');
    if (!t) return;
    var act = t.getAttribute('data-act');
    var book = t.getAttribute('data-book');
    switch (act) {
      case 'go': ev.preventDefault(); go(t.getAttribute('data-hash')); return;
      case 'back':
        if (history.length > 1) history.back(); else go('#/');
        return;
      case 'settings': go('#/settings'); return;
      case 'cats': ui.catBook = book || ui.catBook; go('#/cats/' + ui.catBook); return;
      case 'period':
        ui.period = t.getAttribute('data-p');
        if (ui.period === 'custom') {
          if (!ui.customFrom) ui.customFrom = ui.anchorMonth + '-01';
          if (!ui.customTo) ui.customTo = todayISO();
        }
        render(); return;
      case 'month-prev': ui.anchorMonth = shiftMonth(ui.anchorMonth, -1); render(); return;
      case 'month-next': ui.anchorMonth = shiftMonth(ui.anchorMonth, 1); render(); return;
      case 'ftype': ui.type = t.getAttribute('data-t'); ui.cat = 'all'; render(); return;
      case 'add': openSheet(null, book || ui.book, null); return;
      case 'quick': openSheet(null, book, BOOK_INFO[book].defaultType); return;
      case 'edit': openSheet(t.getAttribute('data-id')); return;
      case 'csv': exportCsv(book); return;
      case 'backup': exportBackup(book); return;
      case 'restore': startRestore(); return;
      case 'clearAll':
        askConfirm('مسح كل البيانات', 'هتتشال كل الحركات (' + db.entries.length + ') وكل التصنيفات وترجع زي الأول. مفيش رجوع بعد كده غير من نسخة احتياطية.', 'امسح', true)
          .then(function (ok) { if (!ok) return; db = makeDefaultDb(); saveDb(db); toast('اتمسحت'); go('#/'); render(); });
        return;
      case 'addCat':
        askText('تصنيف جديد', '', 'اسم التصنيف').then(function (name) {
          if (!name) return;
          var type = t.getAttribute('data-type') || 'out';
          var c = addCat(db, ui.catBook, name, type);
          if (!c) { toast('التصنيف موجود بالفعل'); return; }
          saveDb(db); toast('اتضاف'); render();
        });
        return;
      case 'renameCat':
        (function () {
          var c = catById(db, ui.catBook, t.getAttribute('data-id'));
          if (!c) return;
          askText('تعديل اسم التصنيف', c.name, '').then(function (name) {
            if (!name) return;
            renameCat(db, ui.catBook, c.id, name); saveDb(db); toast('اتعدل'); render();
          });
        })();
        return;
      case 'delCat':
        (function () {
          var c = catById(db, ui.catBook, t.getAttribute('data-id'));
          if (!c) return;
          var used = db.entries.filter(function (e) { return e.catId === c.id; }).length;
          var msg = used ? 'فيه ' + used + ' حركة على التصنيف ده. الحركات هتفضل زي ما هي باسم "' + c.name + '".' : 'مفيش حركات عليه.';
          askConfirm('حذف تصنيف: ' + c.name, msg, 'احذف', true).then(function (ok) {
            if (!ok) return;
            deleteCat(db, ui.catBook, c.id); saveDb(db); toast('اتحذف'); render();
          });
        })();
        return;
      case 'sheet-bg':
        if (ev.target === t) closeSheet();
        return;
      case 's-cancel': closeSheet(); return;
      case 's-type':
        syncSheetInputs();
        ui.sheet.type = t.getAttribute('data-type');
        ui.sheet.catId = '';
        renderSheet(); return;
      case 's-cat':
        syncSheetInputs();
        ui.sheet.catId = t.getAttribute('data-id');
        ui.sheet.err = '';
        renderSheet(); return;
      case 's-newcat':
        (function () {
          syncSheetInputs();
          askText('تصنيف جديد', '', 'اسم التصنيف').then(function (name) {
            if (!name) return;
            var c = addCat(db, ui.sheet.book, name, ui.sheet.type);
            if (!c) { toast('التصنيف موجود بالفعل'); return; }
            saveDb(db); ui.sheet.catId = c.id; renderSheet();
          });
        })();
        return;
      case 's-today': syncSheetInputs(); ui.sheet.date = todayISO(); renderSheet(); return;
      case 's-yest':
        syncSheetInputs();
        var d = new Date(); d.setDate(d.getDate() - 1); ui.sheet.date = isoOf(d); renderSheet(); return;
      case 's-pay': syncSheetInputs(); ui.sheet.pay = t.getAttribute('data-pay'); renderSheet(); return;
      case 's-save': saveSheet(); return;
      case 's-del':
        (function () {
          var id = ui.sheet.id;
          askConfirm('حذف الحركة', 'هتتشال نهائي.', 'احذف', true).then(function (ok) {
            if (!ok) return;
            deleteEntry(db, id); saveDb(db); closeSheet(); toast('اتحذفت'); render();
          });
        })();
        return;
    }
  }
  function onChange(ev) {
    var id = ev.target.id;
    if (id === 'catSel') { ui.cat = ev.target.value; updateList(); return; }
    if (id === 'cFrom') { ui.customFrom = ev.target.value; render(); return; }
    if (id === 'cTo') { ui.customTo = ev.target.value; render(); return; }
  }
  function onInput(ev) {
    var id = ev.target.id;
    if (id === 'q') { ui.q = ev.target.value; updateList(); return; }
    if (id === 'amt') { ui.sheet.amount = ev.target.value; }
    if (id === 'note') { ui.sheet.note = ev.target.value; }
    if (id === 'dt') { ui.sheet.date = ev.target.value; }
  }

  function init() {
    db = loadDb();
    saveDb(db);
    document.addEventListener('click', onClick);
    document.addEventListener('change', onChange);
    document.addEventListener('input', onInput);
    window.addEventListener('hashchange', render);
    render();
    if ('serviceWorker' in navigator && location.protocol.indexOf('http') === 0) {
      window.addEventListener('load', function () {
        navigator.serviceWorker.register('sw.js').catch(function () {});
      });
    }
  }

  var API = {
    makeDefaultDb: makeDefaultDb, migrate: migrate, normalizeEntry: normalizeEntry,
    periodRange: periodRange, filterEntries: filterEntries, computeTotals: computeTotals,
    categoryBreakdown: categoryBreakdown, groupByDate: groupByDate, csvFor: csvFor, csvCell: csvCell,
    buildBackup: buildBackup, parseBackup: parseBackup, applyBackup: applyBackup,
    addEntry: addEntry, updateEntry: updateEntry, deleteEntry: deleteEntry,
    validateEntry: validateEntry, addCat: addCat, renameCat: renameCat, deleteCat: deleteCat,
    catById: catById, catName: catName, parseAmount: parseAmount, fmtMoney: fmtMoney,
    shiftMonth: shiftMonth, monthRange: monthRange, BOOK_IDS: BOOK_IDS, BOOK_INFO: BOOK_INFO,
    DEFAULT_CATS: DEFAULT_CATS, PAYMENTS: PAYMENTS
  };
  global.MasareefAPI = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();
  }
})(typeof window !== 'undefined' ? window : globalThis);
