/* 생년월일 입력칸(양력·음력·윤달) 공용. 오늘의 운세와 토정비결이 같이 쓴다.
   BirthForm(form, { y, m, d, leap, leapWrap, from, to }) → { read, fill, solve }
   form 안에 name="cal"(solar|lunar) 라디오가 있어야 한다. */
(function () {
  'use strict';
  var S = window.SajuCore;
  function opt(sel, from, to, suffix, desc) {
    var h = '<option value="">' + suffix + '</option>';
    for (var i = desc ? to : from; desc ? i >= from : i <= to; i += desc ? -1 : 1) h += '<option value="' + i + '">' + i + '</option>';
    sel.innerHTML = h;
  }
  /** 입력값 → { sol, lun } 또는 { err, field: 'y'|'m'|'d'|'leap' }. lun 은 음력 자료보다 앞선 날짜(1920년 2월 20일 전)면 null */
  function solve(v, from, to) {
    if (!v || !v.y || !v.m || !v.d) return { err: '태어난 년, 월, 일을 모두 골라 주세요.', field: !v || !v.y ? 'y' : !v.m ? 'm' : 'd' };
    var y = +v.y, m = +v.m, d = +v.d, range = { err: from + '~' + to + '년 사이의 날짜만 계산할 수 있어요.', field: 'y' };
    if (!(y >= from && y <= to && m >= 1 && m <= 12 && d >= 1)) return range;
    if (v.cal === 'lunar') {
      var s = S.lunarToSolar(y, m, d, !!v.leap);
      if (s.error === 'leap') return { err: '음력 ' + y + '년에는 윤' + m + '월이 없어요. 윤달 체크를 해제해 주세요.', field: 'leap' };
      if (s.error === 'day') return { err: '음력 ' + y + '년 ' + (v.leap ? '윤' : '') + m + '월은 ' + s.max + '일까지 있어요.', field: 'd' };
      if (s.error) return range;
      return { sol: s, lun: { y: y, m: m, d: d, leap: !!v.leap } };
    }
    if (d > S.monthLen(y, m)) return { err: y + '년 ' + m + '월은 ' + S.monthLen(y, m) + '일까지 있어요.', field: 'd' };
    return { sol: { y: y, m: m, d: d }, lun: S.solarToLunar(y, m, d) };
  }
  function BirthForm(form, o) {
    var $ = function (id) { return document.getElementById(id); };
    var y = $(o.y), m = $(o.m), d = $(o.d), leap = $(o.leap), wrap = $(o.leapWrap);
    function lunar() { return form.cal.value === 'lunar'; }
    function syncDays() {
      var max = lunar() ? 30 : (y.value && m.value ? S.monthLen(+y.value, +m.value) : 31), cur = d.value;
      opt(d, 1, max, '일'); if (cur && +cur <= max) d.value = cur;
    }
    function syncCal() { wrap.hidden = !lunar(); if (!lunar()) leap.checked = false; syncDays(); }
    opt(y, o.from, o.to, '년', true); opt(m, 1, 12, '월'); opt(d, 1, 31, '일');
    y.addEventListener('change', syncDays); m.addEventListener('change', syncDays);
    Array.prototype.forEach.call(form.cal, function (r) { r.addEventListener('change', syncCal); });
    return {
      read: function () { return { cal: form.cal.value, y: y.value, m: m.value, d: d.value, leap: lunar() && leap.checked }; },
      fill: function (v) {
        if (!v) return;
        var r = form.querySelector('input[name=cal][value="' + (v.cal === 'lunar' ? 'lunar' : 'solar') + '"]'); if (r) r.checked = true;
        y.value = v.y || ''; m.value = v.m || ''; syncCal(); leap.checked = lunar() && !!v.leap; d.value = v.d || '';
      },
      solve: function (v) { return solve(v || this.read(), o.from, o.to); },
      focus: function (field) { var f = { y: y, m: m, d: d, leap: leap }[field]; if (f && !f.closest('[hidden]')) f.focus(); }
    };
  }
  BirthForm.solve = solve;
  window.BirthForm = BirthForm;
})();
