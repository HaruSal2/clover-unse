/* 오늘의 운세 화면: 날짜가 바뀌었으면 띠별 목록을 다시 계산, 생년월일로 내 운세 */
(function () {
  'use strict';
  var S = window.SajuCore, C = window.TodayCore, L = window.SAJU_TXT, $ = function (id) { return document.getElementById(id); };
  var form = $('today-form'); if (!form || !S || !C) return;
  var KEY = 'clover-birth';
  var ty = $('ty'), tm = $('tm'), td = $('td'), leap = $('tleap'), leapWrap = $('tleap-wrap'), keep = $('tkeep'), out = $('t-me'), list = $('t-ddi'), dateEl = $('t-date');
  var t = C.kstToday(), day = C.dayOf(t.y, t.m, t.d);
  var HJ = '子丑寅卯辰巳午未申酉戌亥';
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  // 날짜가 바뀌었으면(또는 미리 계산이 없으면) 화면에서 다시 계산
  if (dateEl.dataset.date !== day.iso) {
    dateEl.dataset.date = day.iso;
    dateEl.innerHTML = day.y + '년 ' + day.m + '월 ' + day.d + '일 ' + day.week + '요일 <span class="hj">' + day.hj + '</span>일(' + day.ko + '일)';
    list.innerHTML = C.ddiList(day).map(function (x) {
      return '<li id="t-' + x.id + '"><span class="ddi-hj" aria-hidden="true">' + HJ[x.b] + '</span><div><h3><a href="ddi-' + x.id + '.html">' + x.name + '</a> <span class="tag tag-' + x.tone + '">' + x.label + '</span></h3><p>' + esc(x.text) + '</p></div></li>';
    }).join('');
  }

  function opt(sel, from, to, suffix, desc) {
    var h = '<option value="">' + suffix + '</option>';
    for (var i = desc ? to : from; desc ? i >= from : i <= to; i += desc ? -1 : 1) h += '<option value="' + i + '">' + i + '</option>';
    sel.innerHTML = h;
  }
  function lunar() { return form.cal.value === 'lunar'; }
  function syncDays() {
    var max = lunar() ? 30 : (ty.value && tm.value ? S.monthLen(+ty.value, +tm.value) : 31), cur = td.value;
    opt(td, 1, max, '일'); if (cur && +cur <= max) td.value = cur;
  }
  function load() { try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { return null; } }
  function store(v) { try { if (v) localStorage.setItem(KEY, JSON.stringify(v)); else localStorage.removeItem(KEY); } catch (e) { /* 저장 불가 환경 */ } }
  function read() { return { cal: form.cal.value, y: ty.value, m: tm.value, d: td.value, leap: lunar() && leap.checked }; }

  function render() {
    var v = read();
    if (keep.checked) store(v); else store(null);
    if (!v.y || !v.m || !v.d) { out.hidden = true; return; }
    var b = { y: +v.y, m: +v.m, d: +v.d };
    if (v.cal === 'lunar') {
      var s = S.lunarToSolar(b.y, b.m, b.d, v.leap);
      if (s.error) { out.hidden = false; out.innerHTML = '<div class="wrap"><p class="form-err">' + (s.error === 'leap' ? '음력 ' + b.y + '년에는 윤' + b.m + '월이 없어요.' : s.error === 'day' ? '그 달은 ' + s.max + '일까지 있어요.' : '이 날짜는 계산할 수 없어요.') + '</p></div>'; return; }
      b = s;
    }
    var r = C.personal(b, day), dm = window.SAJU_TXT.dm[r.pillars.day.s], lk = L.lucky[S.EL[r.analysis.lucky]];
    var ttiId = C.IDS[r.pillars.year.b];
    out.innerHTML = '<div class="wrap">' +
      '<div class="me-head"><div><p class="small muted" style="margin:0">' + day.m + '월 ' + day.d + '일 나의 운세 · ' + dm.name + '(' + dm.hanja + ') 일간</p>' +
      '<h2 id="me-h" style="margin:.2rem 0 0">오늘의 기운은 ' + r.tengod + '</h2>' + (r.gloss ? '<p class="small muted" style="margin:.15rem 0 0">' + r.gloss + '</p>' : '') + '</div>' +
      '<p class="me-score"><strong>' + r.score + '</strong><span class="tag tag-' + r.tone + '">' + r.label + '</span></p></div>' +
      '<p>' + r.total + (r.dayRel ? ' ' + r.dayRel : '') + '</p>' +
      '<dl class="dl"><div><dt>애정운</dt><dd>' + r.love + '</dd></div><div><dt>금전운</dt><dd>' + r.money + '</dd></div><div><dt>일·공부</dt><dd>' + r.work + '</dd></div></dl>' +
      '<dl class="lucky"><div><dt>행운의 색</dt><dd>' + lk.color + '</dd></div><div><dt>행운의 숫자</dt><dd>' + lk.num + '</dd></div><div><dt>행운의 방향</dt><dd>' + lk.dir + '</dd></div></dl>' +
      '<p class="small muted">점수는 오늘의 일진과 내 사주의 오행·지지 관계로 계산한 재미용 지표입니다. 띠(입춘 기준)로는 <a href="#t-' + ttiId + '">' + r.ttiName + ' 오늘의 운세</a>도 함께 보세요.</p>' +
      '<div class="actions" id="me-actions"></div>' +
      '</div>';
    out.hidden = false;
    var adBox = $('t-me-ad');
    if (adBox && adBox.hidden && adBox.querySelector('ins')) { adBox.hidden = false; window.Site.fillAds(adBox); }
    if (window.Card) window.Card.button($('me-actions'), {
      share: { text: day.m + '월 ' + day.d + '일 나의 오늘의 운세: ' + r.score + '점(' + r.label + '), 오늘의 기운은 ' + r.tengod, url: new URL('today.html', location.href).href },
      file: 'clover-today-' + day.iso + '.png', kicker: '오늘의 운세 · ' + day.m + '월 ' + day.d + '일 ' + day.week + '요일',
      hero: { score: r.score, unit: '점', label: r.label }, title: '오늘의 기운은 ' + r.tengod, sub: r.gloss, body: r.total,
      rows: [['행운의 색', lk.color], ['행운의 숫자', String(lk.num)], ['행운의 방향', lk.dir]]
    });
  }

  opt(ty, 1920, t.y, '년', true); opt(tm, 1, 12, '월'); opt(td, 1, 31, '일');
  [ty, tm].forEach(function (el) { el.addEventListener('change', syncDays); });
  Array.prototype.forEach.call(form.cal, function (r) {
    r.addEventListener('change', function () { leapWrap.hidden = !lunar(); if (!lunar()) leap.checked = false; syncDays(); });
  });
  var prev = load();
  if (prev) {
    keep.checked = true;
    var r0 = form.querySelector('input[name=cal][value="' + (prev.cal === 'lunar' ? 'lunar' : 'solar') + '"]'); if (r0) r0.checked = true;
    leapWrap.hidden = !lunar(); leap.checked = lunar() && !!prev.leap;
    ty.value = prev.y || ''; tm.value = prev.m || ''; syncDays(); td.value = prev.d || '';
    render();
  }
  form.addEventListener('change', render);
  form.addEventListener('submit', function (e) { e.preventDefault(); render(); });
})();
