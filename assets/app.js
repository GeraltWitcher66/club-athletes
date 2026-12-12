/* Club athletes manager - static demo (no server). Data lives in localStorage. */
(function () {
  var KEY = 'club-athletes-demo-v1';
  var DB;
  function load() {
    try { DB = JSON.parse(localStorage.getItem(KEY)); } catch (e) { DB = null; }
    if (!DB || !DB.athletes) { DB = buildTestData(); save(); }
  }
  function save() { localStorage.setItem(KEY, JSON.stringify(DB)); }

  /* ---------- helpers ---------- */
  var $ = function (s, r) { return (r || document).querySelector(s); };
  function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function fa(v) { return v == null || v === '' ? '—' : String(v).replace(/\d/g, function (d) { return '۰۱۲۳۴۵۶۷۸۹'[d]; }); }
  function money(n) { return fa(Number(n || 0).toLocaleString('en-US')) + ' <small>تومان</small>'; }
  function norm(s) { return String(s || '').replace(/[۰-۹]/g, function (c) { return '۰۱۲۳۴۵۶۷۸۹'.indexOf(c); }).replace(/ي/g, 'ی').replace(/ك/g, 'ک').trim(); }
  function daysLeft(date) { var n = Jalali.dayNumber(date); return n == null ? null : n - Jalali.todayNumber(); }
  function badge(text, cls) { return '<span class="badge ' + cls + '">' + text + '</span>'; }
  function expiryBadge(date) {
    var d = daysLeft(date); if (d == null) return badge('ثبت نشده', 'grey');
    if (d < 0) return badge('منقضی · ' + fa(date), 'grey');
    if (d <= 3) return badge(fa(d) + ' روز مانده', 'red');
    if (d <= 7) return badge(fa(d) + ' روز مانده', 'orange');
    return badge(fa(d) + ' روز', 'green');
  }
  function athlete(id) { return DB.athletes.find(function (a) { return a.id === id; }) || {}; }
  function coach(id) { return DB.coaches.find(function (c) { return c.id === id; }) || {}; }
  function bmi(a) { if (!a.weight || !a.height) return null; return (a.weight / Math.pow(a.height / 100, 2)).toFixed(1); }
  function ageGroup(age) { return age == null ? '—' : age < 12 ? 'نونهالان' : age < 15 ? 'نوجوانان' : age < 18 ? 'جوانان' : age < 35 ? 'بزرگسالان' : 'پیشکسوتان'; }
  function beltsInPeriod(id) { var s = Jalali.dayNumber(DB.settings.periodStart) || 0; return DB.belts.filter(function (b) { return b.athleteId === id && b.type === 'کمربند' && b.status === 'تأیید شده' && Jalali.dayNumber(b.issueDate) >= s; }).length; }
  function dansPassed(id) { return DB.belts.filter(function (b) { return b.athleteId === id && b.type === 'دان' && b.status === 'تأیید شده'; }).length; }
  function compsOf(id) { return DB.competitions.filter(function (c) { return c.athleteId === id; }); }
  function coachAthletes(id) { return DB.athletes.filter(function (a) { return a.coach === id; }); }
  function coachCount(id) { return DB.competitions.filter(function (c) { return c.coachId === id; }).length; }
  function payStatus(p) { var r = p.amount - p.paid; return r <= 0 ? badge('تسویه', 'green') : p.paid > 0 ? badge('جزئی', 'orange') : badge('پرداخت‌نشده', 'red'); }
  function beltChip(b) { var map = { 'سفید': '#f4f4f4', 'زرد': '#f7d63e', 'نارنجی': '#ff9a3c', 'سبز': '#3fb36b', 'آبی': '#3d7de0', 'قهوه‌ای': '#8a5a35', 'قرمز': '#d8434b', 'مشکی': '#1d1d1f' }; return '<span class="belt"><i style="background:' + (map[b] || '#ccc') + '"></i>' + esc(b || '—') + '</span>'; }
  function medal(r) { var c = { 'طلا': 'gold', 'نقره': 'silver', 'برنز': 'bronze' }[r]; return c ? '<span class="medal ' + c + '">' + r + '</span>' : esc(r); }
  function toast(msg) { var t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(t._t); t._t = setTimeout(function () { t.classList.remove('show'); }, 2200); }
  function nextId(list, prefix, key) { key = key || 'id'; var max = 0; list.forEach(function (x) { var m = String(x[key]).match(/(\d+)$/); if (m) max = Math.max(max, +m[1]); }); return prefix + (max + 1); }

  /* ---------- modal ---------- */
  function openModal(title, html, wide) {
    $('#modalTitle').textContent = title; $('#modalBody').innerHTML = html;
    $('#modal').classList.toggle('wide', !!wide); $('#modal').classList.add('open'); $('#overlay').classList.add('open');
  }
  function closeModal() { $('#modal').classList.remove('open'); if (!$('#sidebar').classList.contains('open')) $('#overlay').classList.remove('open'); }

  /* ---------- schemas ---------- */
  function coachOptions() { return DB.coaches.map(function (c) { return [c.id, c.name]; }); }
  function athleteOptions() { return DB.athletes.map(function (a) { return [a.id, a.id + ' · ' + a.name]; }); }
  var SCHEMA = {
    athletes: { list: 'athletes', key: 'id', prefix: 'H-', title: 'هنرجو', groups: [
      ['اطلاعات شخصی', [['name', 'نام و نام خانوادگی', 'text', 1], ['father', 'نام پدر'], ['nationalId', 'کد ملی', 'text', 1], ['birth', 'تاریخ تولد (شمسی)', 'date', 1], ['gender', 'جنسیت', ['مرد', 'زن']], ['weight', 'وزن (کیلوگرم)', 'number'], ['height', 'قد (سانتی‌متر)', 'number'], ['medical', 'محدودیت پزشکی']]],
      ['تماس و نشانی', [['phone', 'تلفن'], ['parentPhone', 'تلفن ولی'], ['province', 'استان'], ['city', 'شهر'], ['address', 'آدرس', 'textarea']]],
      ['باشگاه و عضویت', [['club', 'باشگاه'], ['rep', 'نمایندگی'], ['coach', 'مربی', coachOptions], ['regDate', 'تاریخ ثبت‌نام', 'date'], ['membershipUntil', 'اعتبار عضویت تا', 'date'], ['belt', 'کمربند فعلی', function () { return DB.BELTS; }], ['lastPromotion', 'تاریخ آخرین ارتقا', 'date'], ['status', 'وضعیت', ['فعال', 'غیرفعال']], ['card', 'کارت عضویت', ['دارد', 'ندارد']]]],
      ['بیمه', [['insurance', 'نوع بیمه ورزشی', function () { return DB.INSURANCE; }], ['insuranceUntil', 'اعتبار بیمه تا', 'date']]]
    ] },
    coaches: { list: 'coaches', key: 'id', prefix: 'C-', title: 'مربی', groups: [
      ['اطلاعات شخصی', [['name', 'نام و نام خانوادگی', 'text', 1], ['nationalId', 'کد ملی', 'text', 1], ['birth', 'تاریخ تولد (شمسی)', 'date'], ['gender', 'جنسیت', ['مرد', 'زن']], ['phone', 'تلفن'], ['province', 'استان'], ['city', 'شهر'], ['club', 'باشگاه']]],
      ['مدرک و حکم', [['degree', 'مدرک مربیگری'], ['certNo', 'شماره حکم مربیگری'], ['certDate', 'تاریخ صدور حکم', 'date'], ['certUntil', 'اعتبار حکم تا', 'date'], ['belt', 'کمربند فعلی', function () { return DB.BELTS; }], ['dan', 'دان', function () { return DB.DANS; }], ['specialty', 'رشته تخصصی']]]
    ] },
    payments: { list: 'payments', key: 'id', prefix: 'P-', title: 'پرداخت', groups: [
      ['پرداخت', [['athleteId', 'هنرجو', athleteOptions, 1], ['date', 'تاریخ', 'date', 1], ['for', 'بابت', ['شهریه ماهانه', 'ثبت‌نام', 'صدور حکم', 'بیمه ورزشی', 'جریمه دیرکرد', 'سایر']], ['amount', 'مبلغ (تومان)', 'number', 1], ['paid', 'پرداخت‌شده (تومان)', 'number'], ['method', 'روش پرداخت', ['کارت‌خوان', 'کارت به کارت', 'نقدی', '—']], ['note', 'توضیحات', 'textarea']]]
    ] },
    belts: { list: 'belts', key: 'no', prefix: 'BH-', title: 'حکم', groups: [
      ['آزمون و حکم', [['athleteId', 'هنرجو', athleteOptions, 1], ['type', 'نوع حکم', ['کمربند', 'دان']], ['grade', 'کمربند یا دان صادرشده', function () { return DB.BELTS.concat(DB.DANS); }], ['examDate', 'تاریخ آزمون', 'date'], ['issueDate', 'تاریخ صدور حکم', 'date', 1], ['serial', 'شماره سریال حکم'], ['issuer', 'صادرکننده'], ['fee', 'هزینه (تومان)', 'number'], ['status', 'وضعیت تأیید', ['تأیید شده', 'در انتظار', 'رد شده']]]]
    ] },
    competitions: { list: 'competitions', key: 'id', prefix: 'M-', title: 'مسابقه', groups: [
      ['مسابقه', [['name', 'نام مسابقه', 'text', 1], ['round', 'دوره'], ['date', 'تاریخ', 'date', 1], ['place', 'محل برگزاری'], ['hostProvince', 'استان میزبان'], ['ageGroup', 'رده سنی', ['نونهالان', 'نوجوانان', 'جوانان', 'بزرگسالان', 'پیشکسوتان']]]],
      ['ورزشکار و نتیجه', [['athleteId', 'ورزشکار', athleteOptions, 1], ['weight', 'وزن (کیلوگرم)', 'number'], ['club', 'باشگاه'], ['coachId', 'مربی', coachOptions], ['rank', 'مقام کسب‌شده', ['طلا', 'نقره', 'برنز', 'پنجم', 'شرکت']], ['participants', 'تعداد شرکت‌کننده', 'number'], ['score', 'امتیاز', 'number'], ['medalNo', 'شماره حکم/مدال']]]
    ] },
    reps: { list: 'reps', key: 'code', prefix: 'R-', title: 'نماینده', groups: [
      ['نمایندگی', [['name', 'نام نماینده', 'text', 1], ['province', 'استان', 'text', 1], ['city', 'شهر'], ['club', 'نام باشگاه'], ['clubCode', 'کد باشگاه'], ['role', 'سمت', ['نماینده کشور', 'نماینده استان', 'نماینده شهر']], ['phone', 'شماره تماس'], ['startDate', 'تاریخ شروع همکاری', 'date'], ['students', 'تعداد هنرجویان زیرمجموعه', 'number'], ['status', 'وضعیت', ['فعال', 'تعلیق', 'پایان همکاری']]]]
    ] }
  };

  function field(f, val) {
    var key = f[0], label = f[1], type = f[2] || 'text', req = f[3] ? ' required' : '', opts = typeof type === 'function' ? type() : Array.isArray(type) ? type : null;
    var v = val == null ? '' : val, input;
    if (opts) {
      input = '<select name="' + key + '"' + req + '><option value="">انتخاب کنید</option>' + opts.map(function (o) { var ov = Array.isArray(o) ? o[0] : o, ol = Array.isArray(o) ? o[1] : o; return '<option value="' + esc(ov) + '"' + (String(ov) === String(v) ? ' selected' : '') + '>' + esc(ol) + '</option>'; }).join('') + '</select>';
    } else if (type === 'textarea') {
      input = '<textarea name="' + key + '" rows="2">' + esc(v) + '</textarea>';
    } else if (type === 'date') {
      input = '<input name="' + key + '" value="' + esc(v) + '" placeholder="۱۴۰۳/۰۵/۱۲" pattern="[0-9۰-۹]{4}/[0-9۰-۹]{1,2}/[0-9۰-۹]{1,2}" dir="ltr"' + req + '>';
    } else {
      input = '<input name="' + key + '" type="' + (type === 'number' ? 'number' : 'text') + '" value="' + esc(v) + '"' + (type === 'number' ? ' dir="ltr"' : '') + req + '>';
    }
    return '<label class="field' + (type === 'textarea' ? ' full' : '') + '"><span>' + label + (req ? ' <b>*</b>' : '') + '</span>' + input + '</label>';
  }

  function openForm(kind, item, onDone) {
    var s = SCHEMA[kind], isNew = !item; item = item || {};
    if (isNew && kind === 'athletes') item = { club: DB.settings.club, rep: DB.settings.repTitle, province: DB.settings.province, city: DB.settings.city, status: 'فعال', regDate: Jalali.todayStr(), membershipUntil: Jalali.addDays(Jalali.todayStr(), 30), belt: 'سفید' };
    if (isNew && kind === 'payments') item = { date: Jalali.todayStr(), amount: DB.settings.monthlyFee, for: 'شهریه ماهانه' };
    if (isNew && kind === 'belts') item = { issueDate: Jalali.todayStr(), issuer: DB.settings.master, fee: DB.settings.certFee, status: 'در انتظار', type: 'کمربند' };
    var html = '<form id="entityForm" class="form">' + s.groups.map(function (g) {
      return '<fieldset><legend>' + g[0] + '</legend><div class="grid">' + g[1].map(function (f) { return field(f, item[f[0]]); }).join('') + '</div></fieldset>';
    }).join('') + '<div class="form-actions"><button class="btn primary" type="submit">' + (isNew ? 'ثبت ' + s.title : 'ذخیره تغییرات') + '</button><button class="btn ghost" type="button" data-close>انصراف</button></div></form>';
    openModal((isNew ? 'ثبت ' : 'ویرایش ') + s.title + (isNew ? ' جدید' : ' · ' + (item[s.key] || '')), html, true);
    $('#entityForm').onsubmit = function (e) {
      e.preventDefault();
      var data = {}; new FormData(e.target).forEach(function (v, k) { data[k] = typeof v === 'string' ? norm(v) : v; });
      s.groups.forEach(function (g) { g[1].forEach(function (f) { if (f[2] === 'number' && data[f[0]] !== '') data[f[0]] = Number(data[f[0]]); }); });
      if (data.paid === '' || data.paid == null) { if (kind === 'payments') data.paid = 0; }
      var list = DB[s.list];
      if (isNew) { data[s.key] = nextId(list, s.prefix, s.key); list.unshift(data); }
      else { Object.assign(list.find(function (x) { return x[s.key] === item[s.key]; }), data); }
      save(); closeModal(); toast(isNew ? s.title + ' ثبت شد' : 'تغییرات ذخیره شد'); (onDone || render)();
    };
  }
  function removeItem(kind, id) {
    var s = SCHEMA[kind];
    if (!confirm('این ' + s.title + ' حذف شود؟ (فقط از داده‌های تستی این مرورگر)')) return;
    DB[s.list] = DB[s.list].filter(function (x) { return x[s.key] !== id; }); save(); toast('حذف شد'); render();
  }

  /* ---------- generic table ---------- */
  function tablePage(opts) {
    // opts: kind, rows, cols [[label, fn]], filters html, searchKeys, stats
    var html = '';
    if (opts.stats) html += '<div class="kpis small">' + opts.stats.map(function (s) { return '<div class="kpi ' + (s[2] || '') + '"><div class="kpi-num">' + s[1] + '</div><div class="kpi-label">' + s[0] + '</div></div>'; }).join('') + '</div>';
    html += '<div class="card"><div class="toolbar"><input class="search" id="q" placeholder="جستجو در ' + opts.label + '…" value="' + esc(STATE.q) + '">' + (opts.filters || '') +
      '<span class="spacer"></span><button class="btn primary" id="addBtn">＋ ثبت ' + SCHEMA[opts.kind].title + '</button></div>';
    var q = norm(STATE.q).toLowerCase();
    var rows = opts.rows.filter(function (r) { return !q || opts.searchText(r).toLowerCase().indexOf(q) > -1; });
    html += '<div class="table-wrap"><table><thead><tr>' + opts.cols.map(function (c) { return '<th>' + c[0] + '</th>'; }).join('') + '<th></th></tr></thead><tbody>';
    if (!rows.length) html += '<tr><td colspan="' + (opts.cols.length + 1) + '" class="empty">موردی پیدا نشد</td></tr>';
    rows.forEach(function (r) {
      var id = r[SCHEMA[opts.kind].key];
      html += '<tr data-id="' + esc(id) + '"' + (opts.rowClass ? ' class="' + opts.rowClass(r) + '"' : '') + '>' + opts.cols.map(function (c) { return '<td data-label="' + c[0] + '">' + c[1](r) + '</td>'; }).join('') +
        '<td class="actions">' + (opts.view ? '<button class="icon-btn" data-view="' + esc(id) + '" title="مشاهده">👁</button>' : '') + '<button class="icon-btn" data-edit="' + esc(id) + '" title="ویرایش">✎</button><button class="icon-btn danger" data-del="' + esc(id) + '" title="حذف">🗑</button></td></tr>';
    });
    html += '</tbody></table></div><div class="table-foot">' + fa(rows.length) + ' ردیف از ' + fa(opts.rows.length) + '</div></div>';
    var v = $('#view'); v.innerHTML = html;
    var qi = $('#q'); qi.oninput = function () { STATE.q = qi.value; var pos = qi.selectionStart; render(); var n = $('#q'); n.focus(); n.setSelectionRange(pos, pos); };
    $('#addBtn').onclick = function () { openForm(opts.kind); };
    v.querySelectorAll('[data-edit]').forEach(function (b) { b.onclick = function (e) { e.stopPropagation(); var s = SCHEMA[opts.kind]; openForm(opts.kind, DB[s.list].find(function (x) { return x[s.key] === b.dataset.edit; })); }; });
    v.querySelectorAll('[data-del]').forEach(function (b) { b.onclick = function (e) { e.stopPropagation(); removeItem(opts.kind, b.dataset.del); }; });
    if (opts.view) v.querySelectorAll('tbody tr[data-id]').forEach(function (tr) { tr.onclick = function () { opts.view(tr.dataset.id); }; });
    if (opts.after) opts.after(v);
  }

  /* ---------- pages ---------- */
  var STATE = { q: '', f: {} };
  var PAGES = {};

  PAGES.dashboard = { title: 'داشبورد', render: function () {
    var A = DB.athletes, active = A.filter(function (a) { return a.status === 'فعال'; });
    var expiring = A.filter(function (a) { var d = daysLeft(a.membershipUntil); return d != null && d <= 7; }).sort(function (a, b) { return daysLeft(a.membershipUntil) - daysLeft(b.membershipUntil); });
    var insAlert = A.filter(function (a) { var d = daysLeft(a.insuranceUntil); return a.insurance === 'ندارد' || (d != null && d <= 15); });
    var period = DB.belts.filter(function (b) { return b.type === 'کمربند' && b.status === 'تأیید شده' && Jalali.dayNumber(b.issueDate) >= Jalali.dayNumber(DB.settings.periodStart); }).length;
    var due = DB.payments.reduce(function (s, p) { return s + Math.max(0, p.amount - p.paid); }, 0);
    var medals = { 'طلا': 0, 'نقره': 0, 'برنز': 0 }; DB.competitions.forEach(function (c) { if (medals[c.rank] != null) medals[c.rank]++; });
    var beltDist = DB.BELTS.map(function (b) { return [b, A.filter(function (a) { return a.belt === b; }).length]; });
    var maxB = Math.max.apply(null, beltDist.map(function (x) { return x[1]; }).concat([1]));
    var tj = Jalali.toJalali(new Date()), mk = tj.jy + '-' + String(tj.jm).padStart(2, '0'), att = (DB.attendance[mk] || {}), pres = 0, abs = 0;
    Object.keys(att).forEach(function (k) { att[k].forEach(function (v) { if (v === 'ح') pres++; else if (v === 'غ') abs++; }); });
    var html = '<div class="hero card"><div><div class="hero-kicker">' + esc(DB.settings.style) + ' · ' + esc(DB.settings.master) + '</div><h2>' + esc(DB.settings.club) + '</h2><p>' + esc(DB.settings.repTitle) + ' · ' + esc(DB.settings.province) + '، ' + esc(DB.settings.city) + '</p></div><div class="hero-actions"><button class="btn primary" id="qAdd">＋ ثبت هنرجو</button><a class="btn light" href="#/search">🔎 جستجوی سریع</a></div></div>';
    html += '<div class="kpis">' + [
      ['هنرجوی فعال', fa(active.length) + '<small> / ' + fa(A.length) + '</small>', 'blue'], ['مربیان', fa(DB.coaches.length), 'teal'],
      ['کمربند این دوره', fa(period), 'orange'], ['شرکت در مسابقات', fa(DB.competitions.length), 'purple'],
      ['درصد حضور این ماه', fa(pres + abs ? Math.round(pres * 100 / (pres + abs)) : 0) + '٪', 'green'], ['مانده بدهی‌ها', money(due), 'red']
    ].map(function (k) { return '<div class="kpi ' + k[2] + '"><div class="kpi-num">' + k[1] + '</div><div class="kpi-label">' + k[0] + '</div></div>'; }).join('') + '</div>';
    html += '<div class="cols">';
    html += '<div class="card"><div class="card-head"><h3>⚠️ هشدار عضویت</h3><a href="#/athletes">همه</a></div>' + (expiring.length ? '<ul class="list">' + expiring.slice(0, 8).map(function (a) { return '<li data-a="' + a.id + '"><div><b>' + esc(a.name) + '</b><small>' + a.id + ' · ' + esc(a.belt) + '</small></div>' + expiryBadge(a.membershipUntil) + '</li>'; }).join('') + '</ul>' : '<p class="muted">عضویتی رو به اتمام نیست.</p>') + '</div>';
    html += '<div class="card"><div class="card-head"><h3>🛡️ بیمه ورزشی</h3></div>' + (insAlert.length ? '<ul class="list">' + insAlert.slice(0, 8).map(function (a) { return '<li data-a="' + a.id + '"><div><b>' + esc(a.name) + '</b><small>' + esc(a.insurance) + '</small></div>' + (a.insurance === 'ندارد' ? badge('بدون بیمه', 'red') : expiryBadge(a.insuranceUntil)) + '</li>'; }).join('') + '</ul>' : '<p class="muted">همه بیمه معتبر دارند.</p>') + '</div>';
    html += '<div class="card"><div class="card-head"><h3>🎖️ پراکندگی کمربندها</h3></div><div class="bars">' + beltDist.map(function (b) { return '<div class="bar-row"><span>' + beltChip(b[0]) + '</span><div class="bar"><i style="width:' + (b[1] * 100 / maxB) + '%"></i></div><b>' + fa(b[1]) + '</b></div>'; }).join('') + '</div></div>';
    html += '<div class="card"><div class="card-head"><h3>🏆 مدال‌ها</h3><a href="#/competitions">مسابقات</a></div><div class="medals"><div><span class="medal gold">طلا</span><b>' + fa(medals['طلا']) + '</b></div><div><span class="medal silver">نقره</span><b>' + fa(medals['نقره']) + '</b></div><div><span class="medal bronze">برنز</span><b>' + fa(medals['برنز']) + '</b></div></div>' +
      '<ul class="list">' + DB.competitions.slice().sort(function (a, b) { return Jalali.dayNumber(b.date) - Jalali.dayNumber(a.date); }).slice(0, 4).map(function (c) { return '<li><div><b>' + esc(athlete(c.athleteId).name) + '</b><small>' + esc(c.name) + ' · ' + fa(c.date) + '</small></div>' + medal(c.rank) + '</li>'; }).join('') + '</ul></div>';
    html += '</div>';
    $('#view').innerHTML = html;
    $('#qAdd').onclick = function () { openForm('athletes'); };
    document.querySelectorAll('[data-a]').forEach(function (li) { li.onclick = function () { athleteProfile(li.dataset.a); }; });
  } };

  function athleteProfile(id) {
    var a = athlete(id), c = coach(a.coach), age = Jalali.age(a.birth), comps = compsOf(id), bel = DB.belts.filter(function (b) { return b.athleteId === id; }), pays = DB.payments.filter(function (p) { return p.athleteId === id; });
    var due = pays.reduce(function (s, p) { return s + Math.max(0, p.amount - p.paid); }, 0);
    var info = function (l, v) { return '<div class="info"><span>' + l + '</span><b>' + v + '</b></div>'; };
    var html = '<div class="profile-head"><div class="avatar">' + esc((a.name || '؟').charAt(0)) + '</div><div><h2>' + esc(a.name) + '</h2><p>' + a.id + ' · ' + beltChip(a.belt) + ' · ' + (a.status === 'فعال' ? badge('فعال', 'green') : badge('غیرفعال', 'grey')) + '</p></div><button class="btn ghost" id="pEdit">✎ ویرایش</button></div>';
    html += '<div class="kpis small">' + [['کمربند این دوره', fa(beltsInPeriod(id))], ['مسابقات', fa(comps.length)], ['دان گذرانده', fa(dansPassed(id))], ['مانده بدهی', money(due)]].map(function (k) { return '<div class="kpi"><div class="kpi-num">' + k[1] + '</div><div class="kpi-label">' + k[0] + '</div></div>'; }).join('') + '</div>';
    html += '<div class="info-grid">' + info('نام پدر', esc(a.father || '—')) + info('کد ملی', fa(a.nationalId)) + info('تاریخ تولد', fa(a.birth)) + info('سن / گروه سنی', fa(age) + ' سال · ' + ageGroup(age)) + info('جنسیت', esc(a.gender)) +
      info('قد / وزن', fa(a.height) + ' سانتی‌متر · ' + fa(a.weight) + ' کیلو') + info('BMI', fa(bmi(a))) + info('تلفن', fa(a.phone)) + info('تلفن ولی', fa(a.parentPhone)) + info('آدرس', esc(a.address || '—')) +
      info('مربی', esc(c.name || '—')) + info('باشگاه', esc(a.club)) + info('تاریخ ثبت‌نام', fa(a.regDate)) + info('آخرین ارتقا', fa(a.lastPromotion)) + info('عضویت', expiryBadge(a.membershipUntil)) +
      info('کارت عضویت', esc(a.card)) + info('بیمه', esc(a.insurance)) + info('اعتبار بیمه', a.insurance === 'ندارد' ? badge('بدون بیمه', 'red') : expiryBadge(a.insuranceUntil)) + info('محدودیت پزشکی', esc(a.medical || 'ندارد')) + '</div>';
    html += '<h4>آزمون‌ها و احکام</h4>' + miniTable(['شماره', 'نوع', 'درجه', 'تاریخ صدور', 'وضعیت'], bel.map(function (b) { return [b.no, b.type, esc(b.grade), fa(b.issueDate), b.status === 'تأیید شده' ? badge(b.status, 'green') : badge(b.status, 'orange')]; }));
    html += '<h4>مسابقات</h4>' + miniTable(['مسابقه', 'تاریخ', 'رده', 'مقام'], comps.map(function (m) { return [esc(m.name + ' ' + m.round), fa(m.date), m.ageGroup, medal(m.rank)]; }));
    html += '<h4>پرداخت‌ها</h4>' + miniTable(['تاریخ', 'بابت', 'مبلغ', 'مانده', 'وضعیت'], pays.map(function (p) { return [fa(p.date), p.for, money(p.amount), money(p.amount - p.paid), payStatus(p)]; }));
    openModal('پرونده هنرجو', html, true);
    $('#pEdit').onclick = function () { openForm('athletes', a); };
  }
  function miniTable(head, rows) {
    if (!rows.length) return '<p class="muted">موردی ثبت نشده.</p>';
    return '<div class="table-wrap"><table class="mini"><thead><tr>' + head.map(function (h) { return '<th>' + h + '</th>'; }).join('') + '</tr></thead><tbody>' + rows.map(function (r) { return '<tr>' + r.map(function (c, i) { return '<td data-label="' + head[i] + '">' + c + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>';
  }

  function selectFilter(name, label, options) {
    return '<select class="filter" data-f="' + name + '"><option value="">' + label + '</option>' + options.map(function (o) { var v = Array.isArray(o) ? o[0] : o, l = Array.isArray(o) ? o[1] : o; return '<option value="' + esc(v) + '"' + (STATE.f[name] === v ? ' selected' : '') + '>' + esc(l) + '</option>'; }).join('') + '</select>';
  }
  function bindFilters(v) { v.querySelectorAll('.filter').forEach(function (s) { s.onchange = function () { STATE.f[s.dataset.f] = s.value; render(); }; }); }
  function by(name, fn) { return function (r) { return !STATE.f[name] || fn(r) === STATE.f[name]; }; }

  PAGES.athletes = { title: 'پرونده هنرجویان', render: function () {
    var rows = DB.athletes.filter(by('belt', function (r) { return r.belt; })).filter(by('coach', function (r) { return r.coach; })).filter(by('status', function (r) { return r.status; }))
      .filter(by('ins', function (r) { return r.insurance === 'ندارد' ? 'none' : (daysLeft(r.insuranceUntil) < 0 ? 'expired' : 'ok'); }));
    tablePage({ kind: 'athletes', label: 'هنرجویان', rows: rows,
      searchText: function (a) { return [a.id, a.name, a.nationalId, a.phone, a.father].join(' '); },
      filters: selectFilter('belt', 'همه کمربندها', DB.BELTS) + selectFilter('coach', 'همه مربیان', coachOptions()) + selectFilter('status', 'همه وضعیت‌ها', ['فعال', 'غیرفعال']) + selectFilter('ins', 'وضعیت بیمه', [['ok', 'بیمه معتبر'], ['expired', 'بیمه منقضی'], ['none', 'بدون بیمه']]),
      rowClass: function (a) { var d = daysLeft(a.membershipUntil); return d < 0 ? 'row-expired' : d <= 7 ? 'row-warn' : ''; },
      cols: [['کد', function (a) { return '<b class="code">' + a.id + '</b>'; }], ['نام و نام خانوادگی', function (a) { return '<div class="name-cell"><span class="avatar sm">' + esc(a.name.charAt(0)) + '</span><div><b>' + esc(a.name) + '</b><small>' + fa(a.nationalId) + '</small></div></div>'; }],
        ['سن', function (a) { var g = Jalali.age(a.birth); return fa(g) + '<small class="block">' + ageGroup(g) + '</small>'; }], ['کمربند', function (a) { return beltChip(a.belt); }], ['مربی', function (a) { return esc(coach(a.coach).name || '—'); }],
        ['بیمه', function (a) { return a.insurance === 'ندارد' ? badge('بدون بیمه', 'red') : '<small class="block">' + esc(a.insurance) + '</small>' + expiryBadge(a.insuranceUntil); }],
        ['کمربند دوره', function (a) { return '<span class="num">' + fa(beltsInPeriod(a.id)) + '</span>'; }], ['مسابقات', function (a) { return '<span class="num">' + fa(compsOf(a.id).length) + '</span>'; }], ['دان', function (a) { return '<span class="num">' + fa(dansPassed(a.id)) + '</span>'; }],
        ['عضویت', function (a) { return expiryBadge(a.membershipUntil); }]],
      view: athleteProfile, after: bindFilters });
  } };

  PAGES.coaches = { title: 'مربیان', render: function () {
    tablePage({ kind: 'coaches', label: 'مربیان', rows: DB.coaches,
      stats: [['تعداد مربیان', fa(DB.coaches.length), 'teal'], ['مجموع مربی‌گری در مسابقات', fa(DB.competitions.length), 'purple'], ['حکم رو به اتمام / منقضی', fa(DB.coaches.filter(function (c) { return daysLeft(c.certUntil) <= 30; }).length), 'red']],
      searchText: function (c) { return [c.id, c.name, c.nationalId, c.certNo].join(' '); },
      cols: [['کد', function (c) { return '<b class="code">' + c.id + '</b>'; }], ['نام مربی', function (c) { return '<div class="name-cell"><span class="avatar sm teal">' + esc(c.name.charAt(0)) + '</span><div><b>' + esc(c.name) + '</b><small>' + esc(c.specialty) + '</small></div></div>'; }],
        ['مدرک', function (c) { return esc(c.degree); }], ['دان', function (c) { return '<span class="dan">' + esc(c.dan) + '</span>'; }], ['هنرجویان', function (c) { return '<span class="num">' + fa(coachAthletes(c.id).length) + '</span>'; }],
        ['تعداد مربی‌گری', function (c) { return '<span class="num">' + fa(coachCount(c.id)) + '</span><small class="block">در مسابقات</small>'; }], ['شماره حکم', function (c) { return fa(c.certNo); }], ['اعتبار حکم', function (c) { var d = daysLeft(c.certUntil); return d < 0 ? badge('منقضی', 'grey') : d <= 30 ? badge(fa(d) + ' روز', 'orange') : badge(fa(c.certUntil), 'green'); }], ['تلفن', function (c) { return fa(c.phone); }]],
      view: coachProfile });
  } };
  function coachProfile(id) {
    var c = coach(id), ath = coachAthletes(id), comps = DB.competitions.filter(function (m) { return m.coachId === id; });
    var info = function (l, v) { return '<div class="info"><span>' + l + '</span><b>' + v + '</b></div>'; };
    var html = '<div class="profile-head"><div class="avatar teal">' + esc(c.name.charAt(0)) + '</div><div><h2>' + esc(c.name) + '</h2><p>' + c.id + ' · ' + esc(c.degree) + ' · <span class="dan">' + esc(c.dan) + '</span></p></div><button class="btn ghost" id="cEdit">✎ ویرایش</button></div>';
    html += '<div class="kpis small"><div class="kpi"><div class="kpi-num">' + fa(ath.length) + '</div><div class="kpi-label">هنرجو</div></div><div class="kpi"><div class="kpi-num">' + fa(comps.length) + '</div><div class="kpi-label">تعداد مربی‌گری</div></div><div class="kpi"><div class="kpi-num">' + fa(comps.filter(function (m) { return ['طلا', 'نقره', 'برنز'].indexOf(m.rank) > -1; }).length) + '</div><div class="kpi-label">مدال شاگردان</div></div></div>';
    html += '<div class="info-grid">' + info('کد ملی', fa(c.nationalId)) + info('تاریخ تولد', fa(c.birth)) + info('جنسیت', c.gender) + info('شهر', esc(c.province + '، ' + c.city)) + info('شماره حکم', fa(c.certNo)) + info('صدور حکم', fa(c.certDate)) + info('اعتبار حکم', expiryBadge(c.certUntil)) + info('کمربند', beltChip(c.belt)) + info('رشته تخصصی', esc(c.specialty)) + info('تلفن', fa(c.phone)) + '</div>';
    html += '<h4>هنرجویان</h4>' + miniTable(['کد', 'نام', 'کمربند', 'عضویت'], ath.map(function (a) { return [a.id, esc(a.name), beltChip(a.belt), expiryBadge(a.membershipUntil)]; }));
    openModal('پرونده مربی', html, true);
    $('#cEdit').onclick = function () { openForm('coaches', c); };
  }

  PAGES.payments = { title: 'ثبت‌نام و پرداخت‌ها', render: function () {
    var P = DB.payments.filter(by('st', function (p) { return p.amount - p.paid <= 0 ? 'full' : p.paid > 0 ? 'part' : 'none'; })).filter(by('for', function (p) { return p.for; }));
    var tot = DB.payments.reduce(function (s, p) { return s + p.amount; }, 0), paid = DB.payments.reduce(function (s, p) { return s + p.paid; }, 0);
    tablePage({ kind: 'payments', label: 'پرداخت‌ها', rows: P,
      stats: [['جمع مبالغ', money(tot), 'blue'], ['دریافت‌شده', money(paid), 'green'], ['مانده', money(tot - paid), 'red'], ['درصد تسویه', fa(tot ? Math.round(paid * 100 / tot) : 0) + '٪', 'orange']],
      searchText: function (p) { return [p.athleteId, athlete(p.athleteId).name, p.for, p.date].join(' '); },
      filters: selectFilter('st', 'وضعیت پرداخت', [['full', 'تسویه'], ['part', 'جزئی'], ['none', 'پرداخت‌نشده']]) + selectFilter('for', 'بابت', ['شهریه ماهانه', 'ثبت‌نام', 'صدور حکم', 'بیمه ورزشی', 'جریمه دیرکرد', 'سایر']),
      cols: [['کد هنرجو', function (p) { return '<b class="code">' + p.athleteId + '</b>'; }], ['نام', function (p) { return esc(athlete(p.athleteId).name || '—'); }], ['تاریخ', function (p) { return fa(p.date); }], ['بابت', function (p) { return esc(p.for); }],
        ['مبلغ', function (p) { return money(p.amount); }], ['پرداخت‌شده', function (p) { return money(p.paid); }], ['مانده', function (p) { return money(Math.max(0, p.amount - p.paid)); }],
        ['درصد', function (p) { var pc = p.amount ? Math.round(p.paid * 100 / p.amount) : 0; return '<div class="mini-bar"><i style="width:' + pc + '%"></i></div><small>' + fa(pc) + '٪</small>'; }], ['روش', function (p) { return esc(p.method); }], ['وضعیت', payStatus]],
      after: bindFilters });
  } };

  PAGES.belts = { title: 'آزمون و احکام کمربند و دان', render: function () {
    var R = DB.belts.filter(by('type', function (b) { return b.type; })).filter(by('status', function (b) { return b.status; })).sort(function (a, b) { return Jalali.dayNumber(b.issueDate) - Jalali.dayNumber(a.issueDate); });
    tablePage({ kind: 'belts', label: 'احکام', rows: R,
      stats: [['احکام کمربند', fa(DB.belts.filter(function (b) { return b.type === 'کمربند'; }).length), 'orange'], ['احکام دان', fa(DB.belts.filter(function (b) { return b.type === 'دان'; }).length), 'purple'], ['در انتظار تأیید', fa(DB.belts.filter(function (b) { return b.status === 'در انتظار'; }).length), 'red'], ['شروع دوره', fa(DB.settings.periodStart), 'blue']],
      searchText: function (b) { return [b.no, b.athleteId, athlete(b.athleteId).name, b.serial, b.grade].join(' '); },
      filters: selectFilter('type', 'نوع حکم', ['کمربند', 'دان']) + selectFilter('status', 'وضعیت تأیید', ['تأیید شده', 'در انتظار', 'رد شده']),
      cols: [['شماره حکم', function (b) { return '<b class="code">' + b.no + '</b>'; }], ['هنرجو', function (b) { return esc(athlete(b.athleteId).name || '—') + '<small class="block">' + b.athleteId + '</small>'; }], ['نوع', function (b) { return b.type === 'دان' ? '<span class="dan">دان</span>' : 'کمربند'; }],
        ['صادرشده', function (b) { return b.type === 'دان' ? esc(b.grade) : beltChip(b.grade); }], ['تاریخ آزمون', function (b) { return fa(b.examDate); }], ['تاریخ صدور', function (b) { return fa(b.issueDate); }], ['سریال', function (b) { return fa(b.serial); }], ['صادرکننده', function (b) { return esc(b.issuer); }], ['هزینه', function (b) { return money(b.fee); }],
        ['وضعیت', function (b) { return b.status === 'تأیید شده' ? badge(b.status, 'green') : b.status === 'رد شده' ? badge(b.status, 'red') : badge(b.status, 'orange'); }]],
      after: bindFilters });
  } };

  PAGES.competitions = { title: 'مسابقات قهرمانی', render: function () {
    var R = DB.competitions.filter(by('rank', function (c) { return c.rank; })).filter(by('age', function (c) { return c.ageGroup; })).sort(function (a, b) { return Jalali.dayNumber(b.date) - Jalali.dayNumber(a.date); });
    var m = function (r) { return fa(DB.competitions.filter(function (c) { return c.rank === r; }).length); };
    tablePage({ kind: 'competitions', label: 'مسابقات', rows: R,
      stats: [['شرکت‌ها', fa(DB.competitions.length), 'blue'], ['طلا', m('طلا'), 'gold'], ['نقره', m('نقره'), 'silver'], ['برنز', m('برنز'), 'bronze']],
      searchText: function (c) { return [c.name, c.round, athlete(c.athleteId).name, c.athleteId, c.place].join(' '); },
      filters: selectFilter('rank', 'مقام', ['طلا', 'نقره', 'برنز', 'پنجم', 'شرکت']) + selectFilter('age', 'رده سنی', ['نونهالان', 'نوجوانان', 'جوانان', 'بزرگسالان', 'پیشکسوتان']),
      cols: [['مسابقه', function (c) { return '<b>' + esc(c.name) + '</b><small class="block">' + esc(c.round) + '</small>'; }], ['تاریخ', function (c) { return fa(c.date); }], ['محل', function (c) { return esc(c.place) + '<small class="block">' + esc(c.hostProvince) + '</small>'; }],
        ['ورزشکار', function (c) { return esc(athlete(c.athleteId).name || '—') + '<small class="block">' + c.athleteId + '</small>'; }], ['رده / وزن', function (c) { return esc(c.ageGroup) + '<small class="block">' + fa(c.weight) + ' کیلو</small>'; }], ['مربی', function (c) { return esc(coach(c.coachId).name || '—'); }],
        ['مقام', function (c) { return medal(c.rank); }], ['شرکت‌کننده', function (c) { return fa(c.participants); }], ['امتیاز', function (c) { return '<span class="num">' + fa(c.score) + '</span>'; }]],
      after: bindFilters });
  } };

  PAGES.reps = { title: 'نمایندگان', render: function () {
    tablePage({ kind: 'reps', label: 'نمایندگان', rows: DB.reps,
      searchText: function (r) { return [r.code, r.name, r.province, r.city, r.club].join(' '); },
      cols: [['کد', function (r) { return '<b class="code">' + r.code + '</b>'; }], ['نماینده', function (r) { return '<b>' + esc(r.name) + '</b><small class="block">' + esc(r.role) + '</small>'; }], ['استان / شهر', function (r) { return esc(r.province) + '<small class="block">' + esc(r.city) + '</small>'; }],
        ['باشگاه', function (r) { return esc(r.club) + '<small class="block">' + fa(r.clubCode) + '</small>'; }], ['تماس', function (r) { return fa(r.phone); }], ['شروع همکاری', function (r) { return fa(r.startDate); }], ['هنرجویان', function (r) { return '<span class="num">' + fa(r.students) + '</span>'; }],
        ['وضعیت', function (r) { return r.status === 'فعال' ? badge(r.status, 'green') : r.status === 'تعلیق' ? badge(r.status, 'orange') : badge(r.status, 'grey'); }]] });
  } };

  PAGES.attendance = { title: 'حضور و غیاب', render: function () {
    var tj = Jalali.toJalali(new Date());
    if (!STATE.month) STATE.month = tj.jy + '-' + String(tj.jm).padStart(2, '0');
    var mk = STATE.month, data = DB.attendance[mk] || (DB.attendance[mk] = {}), parts = mk.split('-');
    var months = []; for (var i = 0; i < 6; i++) { var y = tj.jy, m = tj.jm - i; if (m < 1) { m += 12; y--; } months.push([y + '-' + String(m).padStart(2, '0'), Jalali.months[m - 1] + ' ' + fa(y)]); }
    var active = DB.athletes.filter(function (a) { return a.status === 'فعال'; });
    var q = norm(STATE.q);
    var html = '<div class="card"><div class="toolbar"><input class="search" id="q" placeholder="جستجوی هنرجو…" value="' + esc(STATE.q) + '"><select id="month">' + months.map(function (m) { return '<option value="' + m[0] + '"' + (m[0] === mk ? ' selected' : '') + '>' + m[1] + '</option>'; }).join('') + '</select><span class="spacer"></span><span class="legend"><i class="p">ح</i> حاضر <i class="a">غ</i> غایب · روی خانه بزنید</span></div>';
    html += '<div class="table-wrap att"><table><thead><tr><th class="sticky">هنرجو</th>';
    for (var d = 1; d <= 30; d++) html += '<th>' + fa(d) + '</th>';
    html += '<th>حضور</th><th>غیبت</th><th>درصد</th></tr></thead><tbody>';
    active.filter(function (a) { return !q || (a.name + a.id).indexOf(q) > -1; }).forEach(function (a) {
      var row = data[a.id] || (data[a.id] = new Array(30).fill('')), p = row.filter(function (x) { return x === 'ح'; }).length, ab = row.filter(function (x) { return x === 'غ'; }).length, pc = p + ab ? Math.round(p * 100 / (p + ab)) : 0;
      html += '<tr><td class="sticky"><b>' + esc(a.name) + '</b><small class="block">' + a.id + '</small></td>' + row.map(function (v, i) { return '<td class="cell ' + (v === 'ح' ? 'p' : v === 'غ' ? 'a' : '') + '" data-a="' + a.id + '" data-d="' + i + '">' + v + '</td>'; }).join('') +
        '<td class="num">' + fa(p) + '</td><td class="num">' + fa(ab) + '</td><td>' + badge(fa(pc) + '٪', pc >= 80 ? 'green' : pc >= 60 ? 'orange' : 'red') + '</td></tr>';
    });
    html += '</tbody></table></div><div class="table-foot">ماه ' + Jalali.months[+parts[1] - 1] + ' ' + fa(parts[0]) + ' · ' + fa(active.length) + ' هنرجوی فعال</div></div>';
    $('#view').innerHTML = html;
    $('#month').onchange = function (e) { STATE.month = e.target.value; render(); };
    var qi = $('#q'); qi.oninput = function () { STATE.q = qi.value; var pos = qi.selectionStart; render(); var n = $('#q'); n.focus(); n.setSelectionRange(pos, pos); };
    document.querySelectorAll('td.cell').forEach(function (td) { td.onclick = function () { var r = data[td.dataset.a], i = +td.dataset.d; r[i] = r[i] === '' ? 'ح' : r[i] === 'ح' ? 'غ' : ''; save(); render(); }; });
  } };

  PAGES.search = { title: 'جستجو', render: function () {
    var html = '<div class="card search-card"><h2>جستجوی پرونده</h2><p class="muted">کد ملی یا نام و نام خانوادگی ورزشکار، مربی یا نماینده را وارد کنید.</p><div class="big-search"><input id="sq" placeholder="مثلاً ۲۲۸۰۱۲۳۴۵۶ یا علی محمدی" value="' + esc(STATE.sq || '') + '"><button class="btn primary" id="sgo">جستجو</button></div><div class="hints">نمونه: <a href="#" data-s="2280123456">۲۲۸۰۱۲۳۴۵۶</a> · <a href="#" data-s="' + esc(DB.coaches[0].name) + '">' + esc(DB.coaches[0].name) + '</a> · <a href="#" data-s="' + esc(DB.reps[1].name) + '">' + esc(DB.reps[1].name) + '</a></div></div><div id="sres"></div>';
    $('#view').innerHTML = html;
    var run = function () {
      var q = norm($('#sq').value); STATE.sq = q; var out = '';
      if (q.length < 2) { $('#sres').innerHTML = ''; return; }
      var m = function (o) { return (o.nationalId && o.nationalId.indexOf(q) > -1) || (o.name && o.name.indexOf(q) > -1); };
      var A = DB.athletes.filter(m), C = DB.coaches.filter(m), R = DB.reps.filter(function (r) { return r.name.indexOf(q) > -1; });
      if (!A.length && !C.length && !R.length) out = '<div class="card"><p class="muted">نتیجه‌ای برای «' + esc(q) + '» پیدا نشد.</p></div>';
      A.forEach(function (a) { out += resultCard('ورزشکار', a.name, a.id + ' · کد ملی ' + fa(a.nationalId), beltChip(a.belt) + ' ' + expiryBadge(a.membershipUntil), 'a', a.id); });
      C.forEach(function (c) { out += resultCard('مربی', c.name, c.id + ' · کد ملی ' + fa(c.nationalId), '<span class="dan">' + esc(c.dan) + '</span> · ' + fa(coachCount(c.id)) + ' مربی‌گری', 'c', c.id); });
      R.forEach(function (r) { out += resultCard('نماینده', r.name, r.code + ' · ' + esc(r.role), esc(r.province + '، ' + r.city) + ' · ' + esc(r.club), 'r', r.code); });
      $('#sres').innerHTML = out;
      document.querySelectorAll('.result').forEach(function (el) { el.onclick = function () { var t = el.dataset.t, id = el.dataset.id; if (t === 'a') athleteProfile(id); else if (t === 'c') coachProfile(id); else repProfile(id); }; });
    };
    $('#sgo').onclick = run; $('#sq').onkeydown = function (e) { if (e.key === 'Enter') run(); };
    document.querySelectorAll('[data-s]').forEach(function (l) { l.onclick = function (e) { e.preventDefault(); $('#sq').value = l.dataset.s; run(); }; });
    if (STATE.sq) run();
  } };
  function resultCard(type, name, sub, extra, t, id) { return '<div class="card result" data-t="' + t + '" data-id="' + esc(id) + '"><span class="tag">' + type + '</span><div class="avatar">' + esc(name.charAt(0)) + '</div><div class="grow"><b>' + esc(name) + '</b><small class="block">' + sub + '</small></div><div>' + extra + '</div><span class="chev">‹</span></div>'; }
  function repProfile(code) {
    var r = DB.reps.find(function (x) { return x.code === code; }), info = function (l, v) { return '<div class="info"><span>' + l + '</span><b>' + v + '</b></div>'; };
    openModal('پرونده نماینده', '<div class="profile-head"><div class="avatar">' + esc(r.name.charAt(0)) + '</div><div><h2>' + esc(r.name) + '</h2><p>' + r.code + ' · ' + esc(r.role) + '</p></div></div><div class="info-grid">' + info('استان', esc(r.province)) + info('شهر', esc(r.city)) + info('باشگاه', esc(r.club)) + info('کد باشگاه', fa(r.clubCode)) + info('تماس', fa(r.phone)) + info('شروع همکاری', fa(r.startDate)) + info('هنرجویان زیرمجموعه', fa(r.students)) + info('وضعیت', esc(r.status)) + '</div>', true);
  }

  PAGES.settings = { title: 'تنظیمات', render: function () {
    var s = DB.settings, f = [['style', 'نام سبک'], ['master', 'مدیر / نماینده'], ['repTitle', 'عنوان نمایندگی'], ['club', 'باشگاه'], ['province', 'استان'], ['city', 'شهر'], ['monthlyFee', 'نرخ عضویت پایه ماهانه (تومان)', 'number'], ['certFee', 'هزینه صدور حکم (تومان)', 'number'], ['lateFee', 'جریمه دیرکرد (تومان)', 'number'], ['periodStart', 'شروع دوره (برای شمارش کمربندها)', 'date']];
    var html = '<div class="cols"><div class="card"><div class="card-head"><h3>اطلاعات باشگاه</h3></div><form id="setForm" class="form"><div class="grid">' + f.map(function (x) { return field(x, s[x[0]]); }).join('') + '</div><div class="form-actions"><button class="btn primary">ذخیره</button></div></form></div>';
    html += '<div class="card"><div class="card-head"><h3>داده‌ها</h3></div><p class="muted">این نسخه نمایشی است و همه اطلاعات فقط در همین مرورگر (localStorage) ذخیره می‌شود.</p><div class="stack"><button class="btn light" id="exp">⬇️ خروجی JSON</button><label class="btn light">⬆️ ورود JSON<input type="file" id="imp" accept=".json" hidden></label><button class="btn danger" id="reset">↺ بازگردانی داده‌های تستی</button></div>' +
      '<div class="card-head" style="margin-top:20px"><h3>راهنما</h3></div><ul class="guide"><li>سن، گروه سنی، روزهای باقی‌مانده، مانده بدهی، درصد تسویه و BMI خودکار محاسبه می‌شوند.</li><li>عضویت منقضی خاکستری، کمتر از ۷ روز نارنجی و کمتر از ۳ روز قرمز است.</li><li>پرداخت کامل سبز، جزئی نارنجی و پرداخت‌نشده قرمز است.</li><li>کد ملی، تلفن، آدرس و محدودیت پزشکی فقط در اختیار مدیر و مربی مجاز باشد.</li><li>هر هفته یک خروجی با تاریخ روز بگیرید.</li></ul></div></div>';
    $('#view').innerHTML = html;
    $('#setForm').onsubmit = function (e) { e.preventDefault(); new FormData(e.target).forEach(function (v, k) { s[k] = ['monthlyFee', 'certFee', 'lateFee'].indexOf(k) > -1 ? Number(v) : norm(v); }); save(); brand(); toast('تنظیمات ذخیره شد'); };
    $('#exp').onclick = function () { var b = new Blob([JSON.stringify(DB, null, 2)], { type: 'application/json' }), a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'club-data-' + Jalali.todayStr().replace(/\//g, '-') + '.json'; a.click(); };
    $('#imp').onchange = function (e) { var file = e.target.files[0]; if (!file) return; var r = new FileReader(); r.onload = function () { try { var d = JSON.parse(r.result); if (!d.athletes) throw 0; DB = d; save(); brand(); toast('داده‌ها وارد شد'); render(); } catch (x) { toast('فایل معتبر نیست'); } }; r.readAsText(file); };
    $('#reset').onclick = function () { if (confirm('همه تغییرات پاک و داده‌های تستی بازگردانی شود؟')) { DB = buildTestData(); save(); brand(); toast('داده‌های تستی بازگردانی شد'); render(); } };
  } };

  /* ---------- router ---------- */
  function current() { var p = (location.hash.replace('#/', '') || 'dashboard'); return PAGES[p] ? p : 'dashboard'; }
  var last;
  function render() {
    var p = current();
    if (p !== last) { STATE.q = ''; STATE.f = {}; last = p; window.scrollTo(0, 0); }
    $('#pageTitle').textContent = PAGES[p].title; document.title = PAGES[p].title + ' · ' + DB.settings.club;
    document.querySelectorAll('#nav a').forEach(function (a) { a.classList.toggle('active', a.dataset.page === p); });
    PAGES[p].render();
  }
  function brand() { $('#brandClub').textContent = DB.settings.club; $('#brandSub').textContent = DB.settings.style + ' · ' + DB.settings.repTitle; }

  load(); brand();
  var tj = Jalali.toJalali(new Date());
  $('#today').textContent = 'امروز ' + fa(tj.jd) + ' ' + Jalali.months[tj.jm - 1] + ' ' + fa(tj.jy);
  window.addEventListener('hashchange', function () { $('#sidebar').classList.remove('open'); closeModal(); $('#overlay').classList.remove('open'); render(); });
  $('#menuBtn').onclick = function () { $('#sidebar').classList.add('open'); $('#overlay').classList.add('open'); };
  $('#overlay').onclick = function () { $('#sidebar').classList.remove('open'); closeModal(); $('#overlay').classList.remove('open'); };
  $('#modalClose').onclick = closeModal;
  document.addEventListener('click', function (e) { if (e.target.matches('[data-close]')) closeModal(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeModal(); });
  render();
})();
