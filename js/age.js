/* 나이 계산기: 만 나이, 연 나이, 세는 나이, 띠(설날·입춘 기준), 다음 생일 */
(function () {
  'use strict';
  var S = window.SajuCore, $ = function (id) { return document.getElementById(id); };
  var form = $('age-form'); if (!form || !S) return;
  var Y = parseInt(document.body.dataset.year, 10);
  var ay = $('ay'), am = $('am'), ad = $('ad'), aref = $('aref'), leap = $('aleap'), leapWrap = $('aleap-wrap'), out = $('age-out');
  var TTI = ['쥐띠', '소띠', '호랑이띠', '토끼띠', '용띠', '뱀띠', '말띠', '양띠', '원숭이띠', '닭띠', '개띠', '돼지띠'];
  var DAY = 86400000;

  function opt(sel, from, to, suffix, desc) {
    var h = '<option value="">' + suffix + '</option>';
    for (var i = desc ? to : from; desc ? i >= from : i <= to; i += desc ? -1 : 1) h += '<option value="' + i + '">' + i + '</option>';
    sel.innerHTML = h;
  }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function kstToday() { var t = new Date(Date.now() + 9 * 3600000); return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate() }; }
  function isLeapYear(y) { return (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0; }
  function days(a) { return Math.round(Date.UTC(a.y, a.m - 1, a.d) / DAY); }
  function lunar() { return form.cal.value === 'lunar'; }

  var today = kstToday();
  opt(ay, 1920, Math.max(Y, today.y), '년', true); opt(am, 1, 12, '월'); opt(ad, 1, 31, '일');
  aref.value = today.y + '-' + pad(today.m) + '-' + pad(today.d);

  function syncDays() {
    var max = lunar() ? 30 : (ay.value && am.value ? S.monthLen(+ay.value, +am.value) : 31), cur = ad.value;
    opt(ad, 1, max, '일'); if (cur && +cur <= max) ad.value = cur;
  }
  // 생일 해당일: 2월 29일생은 평년에는 3월 1일에 나이가 늘어난다
  function birthdayIn(b, y) { return (b.m === 2 && b.d === 29 && !isLeapYear(y)) ? { y: y, m: 3, d: 1 } : { y: y, m: b.m, d: b.d }; }
  function manAge(b, r) { var a = r.y - b.y, bd = birthdayIn(b, r.y); if (days(r) < days(bd)) a--; return a; }
  function ttiOf(y) { return TTI[((y - 4) % 12 + 12) % 12]; }

  function render() {
    if (!ay.value || !am.value || !ad.value) { out.innerHTML = '<p class="muted">태어난 해와 월, 일을 고르면 바로 계산합니다.</p>'; return; }
    var y = +ay.value, m = +am.value, d = +ad.value, b = { y: y, m: m, d: d }, lunTxt = '';
    if (lunar()) {
      var s = S.lunarToSolar(y, m, d, leap.checked);
      if (s.error === 'leap') { out.innerHTML = '<p class="form-err">음력 ' + y + '년에는 윤' + m + '월이 없어요.</p>'; return; }
      if (s.error === 'day') { out.innerHTML = '<p class="form-err">음력 ' + y + '년 ' + (leap.checked ? '윤' : '') + m + '월은 ' + s.max + '일까지 있어요.</p>'; return; }
      if (s.error) { out.innerHTML = '<p class="form-err">이 날짜는 계산할 수 없어요.</p>'; return; }
      lunTxt = '음력 ' + y + '년 ' + (leap.checked ? '윤' : '') + m + '월 ' + d + '일 = ';
      b = s;
    }
    var rp = (aref.value || '').split('-'), r = rp.length === 3 ? { y: +rp[0], m: +rp[1], d: +rp[2] } : today;
    if (days(r) < days(b)) { out.innerHTML = '<p class="form-err">기준일이 태어난 날보다 앞이에요.</p>'; return; }
    var man = manAge(b, r), yeon = r.y - b.y, sena = yeon + 1;
    // 다음 생일
    var nb = birthdayIn(b, r.y); if (days(nb) <= days(r)) nb = birthdayIn(b, r.y + 1);
    var isBirthday = days(birthdayIn(b, r.y)) === days(r) && r.y > b.y;
    var dday = days(nb) - days(r), lived = days(r) - days(b) + 1;
    // 띠: 설날 기준, 입춘 기준
    var seol = S.lunarToSolar(b.y, 1, 1, false), jie = S.jieAt(b.y, 2), n = days(b), ttiTxt;
    var bySeol = seol && !seol.error && n < days(seol) ? b.y - 1 : b.y;
    var byJie = jie ? (b.m === 1 || (b.m === 2 && b.d < jie.day) ? b.y - 1 : b.y) : b.y;
    if (bySeol === byJie) ttiTxt = '<b>' + ttiOf(bySeol) + '</b>';
    else ttiTxt = '<b>' + ttiOf(bySeol) + '</b> <span class="small">(설날 기준)</span> 또는 <b>' + ttiOf(byJie) + '</b> <span class="small">(입춘 기준)</span>';
    var jieDay = jie && b.m === 2 && b.d === jie.day;
    var refTxt = (r.y === today.y && r.m === today.m && r.d === today.d) ? '오늘' : r.y + '년 ' + r.m + '월 ' + r.d + '일';
    out.innerHTML =
      '<p class="age-main"><span class="small">' + refTxt + ' 기준 만 나이</span><strong>' + man + '세</strong></p>' +
      '<dl class="age-dl">' +
      '<div><dt>연 나이</dt><dd>' + yeon + '세</dd></div>' +
      '<div><dt>세는 나이</dt><dd>' + sena + '세</dd></div>' +
      '<div><dt>띠</dt><dd>' + ttiTxt + '</dd></div>' +
      '<div><dt>다음 생일' + (lunTxt ? '<br><span class="small">양력 기준</span>' : '') + '</dt><dd>' + (isBirthday ? (b.m === 2 && b.d === 29 && !isLeapYear(r.y) ? '오늘 만 나이가 한 살 늘어요. ' : '오늘이 생일이에요! ') : '') + nb.y + '년 ' + nb.m + '월 ' + nb.d + '일, ' + dday + '일 남음 (만 ' + manAge(b, nb) + '세)</dd></div>' +
      '</dl>' +
      '<p class="small muted">' + lunTxt + '양력 ' + b.y + '년 ' + b.m + '월 ' + b.d + '일생, 태어난 지 ' + lived.toLocaleString('ko-KR') + '일째' +
      (jieDay ? '. 입춘 당일에 태어나 태어난 시각에 따라 입춘 기준 띠가 달라질 수 있어요' : '') + '.</p>';
  }

  [ay, am].forEach(function (el) { el.addEventListener('change', syncDays); });
  Array.prototype.forEach.call(form.cal, function (r) {
    r.addEventListener('change', function () { leapWrap.hidden = !lunar(); if (!lunar()) leap.checked = false; syncDays(); });
  });
  form.addEventListener('change', render);
  form.addEventListener('input', render);
  form.addEventListener('submit', function (e) { e.preventDefault(); render(); });
})();
