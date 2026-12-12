/* Test data generator: everything is fake and stays in this browser (localStorage). */
(function (g) {
  var seed = 1403;
  function rnd() { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; }
  function pick(a) { return a[Math.floor(rnd() * a.length)]; }
  function int(a, b) { return a + Math.floor(rnd() * (b - a + 1)); }
  function digits(n) { var s = ''; for (var i = 0; i < n; i++) s += int(0, 9); return s; }

  var BELTS = ['سفید', 'زرد', 'نارنجی', 'سبز', 'آبی', 'قهوه‌ای', 'قرمز', 'مشکی'];
  var DANS = ['دان ۱', 'دان ۲', 'دان ۳', 'دان ۴', 'دان ۵'];
  var INSURANCE = ['بیمه ورزشی فدراسیون', 'بیمه ورزشی + تکمیلی', 'بیمه حوادث ورزشی', 'ندارد'];
  var CITIES = [['فارس', 'شیراز'], ['فارس', 'مرودشت'], ['فارس', 'کازرون'], ['تهران', 'تهران'], ['اصفهان', 'اصفهان'], ['خراسان رضوی', 'مشهد']];
  var FIRST_M = ['علی', 'محمد', 'رضا', 'امیرحسین', 'حسین', 'مهدی', 'آرین', 'پارسا', 'سینا', 'کیان', 'امید', 'یاسین', 'ماهان', 'بردیا'];
  var FIRST_F = ['زهرا', 'فاطمه', 'مریم', 'نازنین', 'سارا', 'ریحانه', 'هستی', 'آیدا', 'ترانه', 'یسنا', 'نگار', 'الینا'];
  var LAST = ['محمدی', 'حسینی', 'رضایی', 'کریمی', 'احمدی', 'موسوی', 'جعفری', 'صادقی', 'رحیمی', 'قاسمی', 'نوری', 'شریفی', 'فرهادی', 'زارع', 'دهقان', 'کشاورز'];
  var FATHERS = ['حسن', 'احمد', 'عباس', 'مجید', 'ناصر', 'جواد', 'سعید', 'مسعود', 'کاظم'];

  function build() {
    seed = 1403;
    var today = Jalali.todayNumber();
    var d = function (offset) { return Jalali.fromNumber(today + offset); };
    var settings = {
      style: 'کیوکوشین کاراته', master: 'استاد نمونه', repTitle: 'نمایندگی ایران', club: 'باشگاه نمونه شیراز',
      province: 'فارس', city: 'شیراز', monthlyFee: 1200000, certFee: 800000, lateFee: 150000,
      periodStart: d(-180)
    };
    var coaches = [];
    var cNames = [['کامران', 'رستمی', 'مرد'], ['لیلا', 'فرجی', 'زن'], ['بهزاد', 'نیک‌نام', 'مرد'], ['سمیرا', 'پاکزاد', 'زن'], ['فرشید', 'امینی', 'مرد'], ['داوود', 'سلطانی', 'مرد']];
    cNames.forEach(function (c, i) {
      var cert = d(-int(200, 1500));
      coaches.push({
        id: 'C-' + String(i + 1).padStart(2, '0'), name: c[0] + ' ' + c[1], nationalId: '23' + digits(8), birth: d(-int(28, 52) * 365),
        gender: c[2], province: 'فارس', city: 'شیراز', club: settings.club, degree: pick(['درجه ۳ ملی', 'درجه ۲ ملی', 'درجه ۱ ملی', 'بین‌المللی']),
        certNo: 'MR-' + digits(5), certDate: cert, certUntil: i === 4 ? d(-20) : (i === 2 ? d(25) : d(int(120, 700))), belt: 'مشکی', dan: DANS[int(0, 4)],
        specialty: pick(['کومیته', 'کاتا', 'کومیته و کاتا', 'دفاع شخصی']), phone: '0917' + digits(7)
      });
    });
    var athletes = [];
    for (var i = 0; i < 28; i++) {
      var female = rnd() < 0.4, cc = pick(CITIES), age = int(7, 34), beltIdx = int(0, 7);
      var memberOffset = i < 3 ? -int(3, 40) : (i < 7 ? int(0, 6) : int(8, 200));
      athletes.push({
        id: 'H-' + (1001 + i), name: (female ? pick(FIRST_F) : pick(FIRST_M)) + ' ' + pick(LAST), father: pick(FATHERS),
        nationalId: (i === 0 ? '2280123456' : '22' + digits(8)), birth: d(-age * 365 - int(0, 300)), gender: female ? 'زن' : 'مرد',
        weight: age < 13 ? int(25, 45) : int(45, 92), height: age < 13 ? int(120, 155) : int(150, 192),
        phone: '0917' + digits(7), parentPhone: age < 18 ? '0917' + digits(7) : '', address: cc[1] + '، خیابان ' + pick(['ملاصدرا', 'زند', 'معالی‌آباد', 'قصرالدشت', 'ارم']) + '، پلاک ' + int(1, 120),
        province: cc[0], city: cc[1], club: settings.club, rep: settings.repTitle, coach: coaches[i % coaches.length].id,
        regDate: d(-int(60, 1400)), belt: beltIdx === 7 ? 'مشکی' : BELTS[beltIdx], lastPromotion: d(-int(20, 360)),
        status: i === 1 || i === 2 ? 'غیرفعال' : 'فعال', card: rnd() < 0.8 ? 'دارد' : 'ندارد',
        insurance: i % 9 === 4 ? 'ندارد' : pick(INSURANCE.slice(0, 3)), insuranceUntil: i % 6 === 0 ? d(int(-30, 5)) : d(int(30, 360)),
        membershipUntil: d(memberOffset), discipline: settings.style, medical: i % 7 === 3 ? 'آسم خفیف' : ''
      });
    }
    var belts = [], n = 501;
    athletes.forEach(function (a) {
      var k = int(0, 3);
      for (var j = 0; j < k; j++) {
        var issue = d(-int(5, 420));
        belts.push({ no: 'BH-' + (n++), athleteId: a.id, type: 'کمربند', grade: BELTS[int(1, 6)], examDate: Jalali.addDays(issue, -7), issueDate: issue, serial: 'SR' + digits(6), issuer: settings.master, fee: settings.certFee, status: rnd() < 0.85 ? 'تأیید شده' : 'در انتظار' });
      }
      if (a.belt === 'مشکی') {
        var dk = int(1, 3);
        for (var q = 0; q < dk; q++) {
          var issue2 = d(-int(30, 900));
          belts.push({ no: 'BH-' + (n++), athleteId: a.id, type: 'دان', grade: DANS[q], examDate: Jalali.addDays(issue2, -10), issueDate: issue2, serial: 'DN' + digits(6), issuer: settings.master, fee: settings.certFee * 2, status: 'تأیید شده' });
        }
      }
    });
    var compNames = [['مسابقات قهرمانی کشوری', 'دوره ۲۴', 'تهران', 'تهران'], ['لیگ استانی فارس', 'دوره ۱۲', 'شیراز', 'فارس'], ['جام فجر', 'دوره ۹', 'اصفهان', 'اصفهان'], ['مسابقات انتخابی تیم ملی', 'دوره ۳', 'مشهد', 'خراسان رضوی']];
    var competitions = [];
    athletes.forEach(function (a, idx) {
      var k = idx % 4 === 0 ? 0 : int(0, 3);
      for (var j = 0; j < k; j++) {
        var c = pick(compNames), ag = Jalali.age(a.birth);
        competitions.push({ id: 'M-' + (competitions.length + 1), name: c[0], round: c[1], date: d(-int(10, 500)), place: 'سالن ' + pick(['شهید شیرودی', 'آزادی', 'حافظیه', 'امام رضا']) + '، ' + c[2], hostProvince: c[3],
          ageGroup: ag < 12 ? 'نونهالان' : ag < 15 ? 'نوجوانان' : ag < 18 ? 'جوانان' : 'بزرگسالان', weight: a.weight, athleteId: a.id, club: a.club, coachId: a.coach,
          rank: pick(['طلا', 'نقره', 'برنز', 'برنز', 'پنجم', 'شرکت']), participants: int(12, 64), score: int(0, 30), medalNo: 'MD-' + digits(4) });
      }
    });
    var forList = ['شهریه ماهانه', 'شهریه ماهانه', 'ثبت‌نام', 'صدور حکم', 'بیمه ورزشی'];
    var payments = [];
    athletes.forEach(function (a, idx) {
      var k = int(1, 3);
      for (var j = 0; j < k; j++) {
        var f = pick(forList), amount = f === 'صدور حکم' ? settings.certFee : f === 'بیمه ورزشی' ? 450000 : f === 'ثبت‌نام' ? 500000 : settings.monthlyFee;
        var r = rnd(), paid = r < 0.6 ? amount : r < 0.85 ? Math.round(amount * pick([0.3, 0.5, 0.7]) / 10000) * 10000 : 0;
        payments.push({ id: 'P-' + (payments.length + 1), athleteId: a.id, date: d(-int(0, 200)), for: f, amount: amount, paid: paid, method: paid ? pick(['کارت‌خوان', 'کارت به کارت', 'نقدی']) : '—', note: paid < amount && paid > 0 ? 'باقی در قسط بعد' : '' });
      }
    });
    var reps = [
      { code: 'R-01', province: 'فارس', city: 'شیراز', name: 'استاد نمونه', club: settings.club, clubCode: 'CL-710', role: 'نماینده کشور', phone: '0917' + digits(7), startDate: d(-2400), students: 0, status: 'فعال' },
      { code: 'R-02', province: 'تهران', city: 'تهران', name: 'مجتبی وکیلی', club: 'باشگاه آرش', clubCode: 'CL-210', role: 'نماینده استان', phone: '0912' + digits(7), startDate: d(-1500), students: 84, status: 'فعال' },
      { code: 'R-03', province: 'اصفهان', city: 'اصفهان', name: 'نسرین طاهری', club: 'باشگاه نقش جهان', clubCode: 'CL-310', role: 'نماینده استان', phone: '0913' + digits(7), startDate: d(-900), students: 52, status: 'فعال' },
      { code: 'R-04', province: 'خراسان رضوی', city: 'مشهد', name: 'حمید یزدانی', club: 'باشگاه توس', clubCode: 'CL-510', role: 'نماینده شهر', phone: '0915' + digits(7), startDate: d(-400), students: 31, status: 'تعلیق' },
      { code: 'R-05', province: 'فارس', city: 'مرودشت', name: 'رامین کشاورز', club: 'باشگاه تخت جمشید', clubCode: 'CL-712', role: 'نماینده شهر', phone: '0917' + digits(7), startDate: d(-650), students: 27, status: 'فعال' }
    ];
    reps[0].students = athletes.length;
    // attendance for current Jalali month
    var tj = Jalali.toJalali(new Date()), mk = tj.jy + '-' + String(tj.jm).padStart(2, '0'), att = {};
    att[mk] = {};
    athletes.forEach(function (a) {
      var row = [];
      for (var dd = 1; dd <= 30; dd++) row.push(dd > tj.jd ? '' : (dd % 7 === 5 || dd % 7 === 6) ? '' : (rnd() < 0.82 ? 'ح' : 'غ'));
      att[mk][a.id] = row;
    });
    return { settings: settings, athletes: athletes, coaches: coaches, belts: belts, competitions: competitions, payments: payments, reps: reps, attendance: att, BELTS: BELTS, DANS: DANS, INSURANCE: INSURANCE };
  }
  g.buildTestData = build;
})(window);
