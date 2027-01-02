/* 신년 사주 화면 */
(function () {
  'use strict';
  var S = window.SajuCore, T = window.SAJU_TXT;
  // 기준 연도는 <body data-year>에서 읽고 간지는 계산 (config/site.yaml 의 year)
  var Y = parseInt(document.body.dataset.year, 10), YS = ((Y - 4) % 10 + 10) % 10, YB = ((Y - 4) % 12 + 12) % 12;
  var GJ_HJ = S.STEMS[YS] + S.BRANCHES[YB], GJ_KO = S.STEMS_KO[YS] + S.BRANCHES_KO[YB];
  function jo(w, withB, noB) { var c = w.charCodeAt(w.length - 1) - 0xAC00; return w + (c >= 0 && c <= 11171 && c % 28 ? withB : noB); }
  var $ = function (id) { return document.getElementById(id); };
  var KEY = 'clover-saju', form = $('saju-form'), out = $('result');
  if (!form && !out) return;
  // 입력 화면 → 결과 화면으로 넘길 때만 이 탭의 sessionStorage 에 잠시 담는다 (서버로 안 감, 탭 닫으면 사라짐, 주소에도 안 들어감)
  function load() { return window.Site.store.get(KEY); }
  function save(v) { window.Site.store.set(KEY, v); }

  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function seal(chars) {
    return '<svg viewBox="0 0 100 100" aria-hidden="true"><rect x="4" y="4" width="92" height="92" rx="7" fill="#C8372D"/><rect x="11" y="11" width="78" height="78" rx="3" fill="none" stroke="#FFF4EC" stroke-width="3"/>' +
      '<text x="50" y="64" text-anchor="middle" font-size="40" fill="#FFF4EC" font-family="Noto Serif KR,serif" font-weight="900">' + chars + '</text></svg>';
  }

  // 입력값 → 계산할 양력 날짜와 시각 (입력 화면과 결과 화면이 같이 씀)
  // v = { cal: 'solar'|'lunar', y, m, d, leap, t: 'HH:MM' | null(시간 모름) | ''(아직 안 넣음), nm }
  function compute(v) {
    var range = '1920~' + (Y - 1) + '년 사이의 날짜만 계산할 수 있어요.';
    if (!v || !v.y || !v.m || !v.d) return { err: '태어난 년, 월, 일을 모두 골라 주세요.', field: !v || !v.y ? 'by' : !v.m ? 'bm' : 'bd' };
    if (v.t === '') return { err: '태어난 시간을 입력하거나 \'시간 모름\'을 선택해 주세요.', field: 'bt' };
    var y = +v.y, m = +v.m, d = +v.d, sol = { y: y, m: m, d: d }, lun;
    if (!(y >= 1920 && y <= Y - 1 && m >= 1 && m <= 12 && d >= 1)) return { err: range, field: 'by' };
    if (v.cal === 'lunar') {
      sol = S.lunarToSolar(y, m, d, !!v.leap);
      if (sol.error === 'leap') return { err: '음력 ' + y + '년에는 윤' + m + '월이 없어요. 윤달 체크를 해제해 주세요.', field: 'leap' };
      if (sol.error === 'day') return { err: '음력 ' + y + '년 ' + (v.leap ? '윤' : '') + m + '월은 ' + sol.max + '일까지 있어요.', field: 'bd' };
      if (sol.error) return { err: range, field: 'by' };
      lun = { y: y, m: m, d: d, leap: !!v.leap };
    } else {
      if (d > S.monthLen(y, m)) return { err: y + '년 ' + m + '월은 ' + S.monthLen(y, m) + '일까지 있어요.', field: 'bd' };
      lun = S.solarToLunar(y, m, d);
    }
    var mins = null, calc = sol, fix = null;
    if (v.t) {
      var t = String(v.t).split(':'); mins = (+t[0]) * 60 + (+t[1]);
      if (!(mins >= 0 && mins < 1440)) return { err: '태어난 시간을 다시 확인해 주세요.', field: 'bt' };
      // 과거 시간대(서머타임 등)로 기록된 출생 시각은 지금의 한국 표준시로 바꿔서 계산 (화면에는 따로 안내하지 않음)
      var k = S.toKST(sol.y, sol.m, sol.d, mins);
      if (k.offset !== 540) { fix = k; calc = { y: k.y, m: k.m, d: k.d }; }
      mins = k.mins;
    }
    return { sol: sol, lun: lun, mins: mins, name: String(v.nm || '').trim().slice(0, 12), calc: calc, fix: fix };
  }

  // ── 입력 화면 (saju.html)
  // 입력이 덜 됐을 때는 제출 버튼(누르면 무엇이 빠졌는지 안내), 다 되면 결과 페이지로 가는 링크를 보여 준다.
  // 결과로 넘어가는 게 진짜 링크여야 구글 자동 광고의 전면 광고(비네트)가 그 사이에 뜰 수 있다.
  if (form) {
    var by = $('by'), bm = $('bm'), bd = $('bd'), bt = $('bt'), unk = $('bt-unknown'), leap = $('leap'), leapWrap = $('leap-wrap'),
      nm = $('nm'), err = $('saju-err'), check = $('saju-check'), go = $('saju-go');
    var opt = function (sel, from, to, suffix, desc) {
      var h = '<option value="">' + suffix + '</option>';
      for (var i = desc ? to : from; desc ? i >= from : i <= to; i += desc ? -1 : 1) h += '<option value="' + i + '">' + i + '</option>';
      sel.innerHTML = h;
    };
    var isLunar = function () { return form.cal.value === 'lunar'; };
    var syncDays = function () {
      var max = isLunar() ? 30 : (by.value && bm.value ? S.monthLen(+by.value, +bm.value) : 31), cur = bd.value;
      opt(bd, 1, max, '일'); if (cur && +cur <= max) bd.value = cur;
    };
    var read = function () {
      return { cal: form.cal.value, y: by.value, m: bm.value, d: bd.value, leap: isLunar() && leap.checked, t: unk.checked ? null : bt.value, nm: nm.value.trim() };
    };
    var sync = function () {
      var v = read(), ok = !compute(v).err;
      save(v); go.hidden = !ok; check.hidden = ok; if (ok) err.textContent = '';
    };
    opt(by, 1920, Y - 1, '년', true); opt(bm, 1, 12, '월'); opt(bd, 1, 31, '일');
    [by, bm].forEach(function (el) { el.addEventListener('change', syncDays); });
    Array.prototype.forEach.call(form.cal, function (r) {
      r.addEventListener('change', function () { leapWrap.hidden = !isLunar(); if (!isLunar()) leap.checked = false; syncDays(); });
    });
    unk.addEventListener('change', function () { bt.disabled = unk.checked; if (unk.checked) bt.value = ''; });

    // 같은 탭에서 '다시 입력하기'나 뒤로 가기로 돌아오면 넣었던 값을 되살린다
    var prev = load();
    if (prev) {
      var r0 = form.querySelector('input[name=cal][value="' + (prev.cal === 'lunar' ? 'lunar' : 'solar') + '"]'); if (r0) r0.checked = true;
      leapWrap.hidden = !isLunar(); leap.checked = isLunar() && !!prev.leap;
      if (prev.y) by.value = prev.y; if (prev.m) bm.value = prev.m; syncDays(); if (prev.d) bd.value = prev.d;
      if (prev.t === null) { unk.checked = true; bt.disabled = true; bt.value = ''; } else if (prev.t) bt.value = prev.t;
      if (prev.nm) nm.value = String(prev.nm).slice(0, 12);
    }
    form.addEventListener('input', sync);
    form.addEventListener('change', sync);
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var v = read(), r = compute(v); save(v);
      if (r.err) { err.textContent = r.err; var f = $(r.field); if (f && !f.disabled && !f.closest('[hidden]')) f.focus(); return; }
      go.click(); // 입력란에서 Enter 로 넘어갈 때
    });
    go.addEventListener('click', function () { save(read()); });
    sync();
    return;
  }

  // ── 결과 화면 (saju-result.html)
  var input = load(), res = compute(input);
  if (!input || res.err) {
    out.innerHTML = window.Site.noInput((input && input.y ? esc(res.err) + ' ' : '') + '사주를 보려면 먼저 생년월일을 넣어 주세요.', 'saju.html');
    return;
  }
  render(res.sol, res.lun, res.mins, res.name, res.calc, res.fix);

  function glyph(idx, isStem, me) {
    var hj = isStem ? S.STEMS[idx] : S.BRANCHES[idx], ko = isStem ? S.STEMS_KO[idx] : S.BRANCHES_KO[idx];
    var el = isStem ? S.STEM_EL[idx] : S.BRANCH_EL[idx];
    return '<div class="glyph e' + el + (me ? ' me' : '') + '" title="' + ko + ' (' + S.EL_KO[el] + ')">' + hj + '<small>' + ko + '</small></div>';
  }

  // 분야별 운세: 일간별 글 + 내 사주 구성에 맞는 글 + 좋은 달 (글은 content/saju_fields.yaml)
  function fields(p, a, months, worst) {
    var F = T.f, ds = p.day.s, by = F.by_daymaster[ds], el = S.STEM_EL[ds], str = a.strong ? '_strong' : '_weak';
    function amount(n) { return (n === 0 ? 'none' : n <= 2 ? 'some' : 'many') + str; }
    // 그 달의 천간이나 지지가 해당 십신인 달 가운데 점수가 높은 두 달
    function bestOf(gods) {
      var hit = months.filter(function (x) { return gods.indexOf(x.tg) >= 0 || gods.indexOf(S.tenGod(ds, S.BRANCH_MAIN[x.pl.b])) >= 0; });
      return hit.sort(function (q, r) { return r.sc - q.sc || q.m - r.m; }).slice(0, 2).map(function (x) { return x.m; }).sort(function (q, r) { return q - r; });
    }
    function say(ms) { return '<b>' + ms.join('월, ') + '월</b>'; }
    // 인연의 달: 일지와 육합인 달, 일지의 도화(申子辰→酉, 寅午戌→卯, 巳酉丑→午, 亥卯未→子)인 달
    var DOHWA = { 8: 9, 0: 9, 4: 9, 2: 3, 6: 3, 10: 3, 5: 6, 9: 6, 1: 6, 11: 0, 3: 0, 7: 0 };
    var loveM = months.filter(function (x) { return x.pl.b === DOHWA[p.day.b] || S.branchRels(p.day.b, x.pl.b).indexOf('liuhe') >= 0; }).map(function (x) { return x.m; });
    var H = F.health, over = [], lack = [];
    a.count.forEach(function (n, i) { if (n >= 3) over.push(H.over[i]); if (n === 0) lack.push(H.lack[i]); });
    return [
      { name: '재물운', main: by.money, mine: F.money_state[amount(a.count[(el + 2) % 5])], when: '돈의 흐름이 좋은 달: ' + say(bestOf(['편재', '정재', '식신', '상관'])) },
      { name: '연애운', main: by.love, mine: F.love_day[p.day.b], when: '인연이 가까워지는 달: ' + say(loveM) },
      { name: '직장운', main: by.work, mine: F.work_state[amount(a.count[(el + 3) % 5])], when: '일이 잘 풀리는 달: ' + say(bestOf(['편관', '정관', '편인', '정인'])) },
      { name: '건강운', main: H.year, mine: over.concat(lack).slice(0, 3).join(' ') || H.even, when: '쉬어 가면 좋은 달: ' + say([worst]) }
    ];
  }

  function hhmm(v) { return String(Math.floor(v / 60)).padStart(2, '0') + ':' + String(v % 60).padStart(2, '0'); }

  function render(sol, lun, mins, name, calc, fix) {
    calc = calc || sol;
    var p = S.fourPillars(calc.y, calc.m, calc.d, mins), a = S.analyze(p), ds = p.day.s, dm = T.dm[ds];
    var who = name ? esc(name) + ' 님' : '나';
    var entered = fix ? hhmm((mins + fix.offset - 540 + 1440) % 1440) : (mins === null ? null : hhmm(mins));
    var timeTxt = mins === null ? '시간 모름' : entered;
    var notes = [];
    var jd = S.jieAt(sol.y, sol.m);
    if (mins === null && jd && jd.day === sol.d) notes.push('태어난 날이 ' + jd.name + '(' + hhmm(jd.min) + ')이 드는 날이라, 태어난 시간에 따라 ' + (sol.m === 2 ? '연주와 ' : '') + '월주가 달라질 수 있습니다. 시간을 알면 넣어 주세요.');
    var lunTxt = lun ? '음력 ' + lun.y + '년 ' + (lun.leap ? '윤' : '') + lun.m + '월 ' + lun.d + '일' : '';
    var cols = [['시주', p.hour], ['일주', p.day], ['월주', p.month], ['연주', p.year]];
    var pillarsHtml = cols.map(function (c) {
      var pp = c[1];
      if (!pp) return '<div class="pcol"><span class="plabel">' + c[0] + '</span><span class="tg"></span><div class="glyph empty">?</div><div class="glyph empty">?</div><span class="tg">시간 모름</span></div>';
      var isDay = c[0] === '일주';
      return '<div class="pcol"><span class="plabel">' + c[0] + '</span><span class="tg">' + (isDay ? '일간(나)' : S.tenGod(ds, pp.s)) + '</span>' +
        glyph(pp.s, true, isDay) + glyph(pp.b, false) + '<span class="tg">' + S.tenGod(ds, S.BRANCH_MAIN[pp.b]) + '</span></div>';
    }).join('');
    var total = a.count.reduce(function (x, y) { return x + y; }, 0), maxC = Math.max.apply(null, a.count);
    var elColors = ['var(--wood)', 'var(--fire)', 'var(--earth)', 'var(--metal)', 'var(--water)'];
    var elsHtml = a.count.map(function (n, i) {
      return '<div class="el"><span><span class="hj">' + S.EL[i] + '</span> ' + S.EL_KO[i] + '</span><span class="el-track"><span class="el-bar" style="width:' + (n / Math.max(maxC, 1) * 100) + '%;background:' + elColors[i] + '"></span></span><span class="el-n">' + n + '</span></div>';
    }).join('');
    var missing = a.count.map(function (n, i) { return n === 0 ? S.EL[i] + '(' + S.EL_KO[i] + ')' : null; }).filter(Boolean);
    var elNote = missing.length ? '사주 ' + total + '글자 가운데 ' + missing.join(', ') + ' 기운이 없습니다. ' : '다섯 가지 기운이 모두 들어 있는 사주입니다. ';
    var ye1 = S.STEM_EL[YS], ye2 = S.BRANCH_EL[YB], yearEls = ye1 === ye2 ? S.EL_KO[ye1] : S.EL_KO[ye1] + '·' + S.EL_KO[ye2];
    var have = a.count[ye1] + (ye1 === ye2 ? 0 : a.count[ye2]);
    elNote += Y + '년은 ' + jo(S.STEMS[YS] + S.EL[ye1] + '(' + S.EL_KO[ye1] + ')', '과', '와') + ' ' + jo(S.BRANCHES[YB] + S.EL[ye2] + '(' + S.EL_KO[ye2] + ')', '이', '가') + ' 들어오는 해라 ' +
      (have <= 2 ? '평소 부족하던 ' + yearEls + ' 기운을 채워 주는 흐름입니다.' : '이미 많은 ' + yearEls + ' 기운이 더 강해지니, 한쪽으로 치우치지 않게 쉬어 가는 시간이 중요합니다.');

    // 올해 세운
    var tgS = S.tenGod(ds, YS), tgB = S.tenGod(ds, S.BRANCH_MAIN[YB]);
    var rels = [];
    var dayRel = T.rel[S.BRANCHES[p.day.b]], yearRel = T.rel[S.BRANCHES[p.year.b]];
    if (dayRel) rels.push('<li><b>일지 ' + S.BRANCHES[p.day.b] + '와 ' + Y + '년 ' + S.BRANCHES[YB] + '</b>: ' + dayRel[2] + '</li>');
    if (yearRel && p.year.b !== p.day.b) rels.push('<li><b>연지 ' + S.BRANCHES[p.year.b] + '(' + S.ZODIAC[p.year.b] + '띠)와 ' + S.BRANCHES[YB] + '</b>: ' + yearRel[2] + '</li>');

    // 월별
    var months = S.monthsOf(Y).map(function (x) {
      var sc = S.score(p, a, x.pillar.s, x.pillar.b);
      return { m: x.m, pl: x.pillar, jie: x.jie, sc: sc, tg: S.tenGod(ds, x.pillar.s) };
    });
    var sorted = months.slice().sort(function (q, r) { return r.sc - q.sc; });
    var best = sorted.slice(0, 2).map(function (x) { return x.m; }).sort(function (q, r) { return q - r; }), worst = sorted[sorted.length - 1].m;
    var mbars = months.map(function (x) {
      var hi = best.indexOf(x.m) >= 0, lab = hi || x.m === worst;
      return '<button type="button" class="mbar' + (hi ? ' hi' : '') + '" style="--h:' + x.sc + '%" aria-label="' + x.m + '월 ' + x.pl.ko + '월 ' + x.tg + ', ' + x.sc + '점">' +
        '<span class="b" style="height:' + x.sc + '%"></span>' + (lab ? '<span class="v" aria-hidden="true">' + x.sc + '</span>' : '') +
        '<span class="tip" aria-hidden="true">' + x.m + '월 ' + x.pl.ko + '(' + x.pl.hj + ')<br>' + x.tg + ', ' + x.sc + '점</span></button>';
    }).join('');
    var mlabels = months.map(function (x) { return '<span>' + x.m + '월<span class="hj">' + x.pl.hj + '</span></span>'; }).join('');
    var mrows = months.map(function (x) {
      return '<tr><th scope="row">' + x.m + '월 <span class="hj">' + x.pl.hj + '</span><br><span class="small muted">' + x.pl.ko + ', ' + x.jie.day + '일 ' + x.jie.name + '부터</span></th><td><b>' + x.tg + '</b> ' + T.tg[x.tg] + '</td><td class="num">' + x.sc + '</td></tr>';
    }).join('');
    var L = T.lucky[S.EL[a.lucky]];
    var fieldsHtml = fields(p, a, months, worst).map(function (f) {
      return '<section class="fld"><h3>' + f.name + '</h3><p>' + f.main + '</p><p>' + f.mine + '</p>' + (f.when ? '<p class="fld-when">' + f.when + '</p>' : '') + '</section>';
    }).join('');

    out.innerHTML =
      '<div class="wrap">' +
      '<div class="r-head">' + seal(GJ_HJ) + '<div><h2 id="r-title" style="margin:0">' + who + '의 사주 원국</h2>' +
      '<p class="r-meta" style="margin:0">양력 ' + sol.y + '년 ' + sol.m + '월 ' + sol.d + '일' + (lunTxt ? ' (' + lunTxt + ')' : '') + ', ' + timeTxt + '</p></div></div>' +
      '<div class="pillars">' + pillarsHtml + '</div>' +
      '<p class="small muted">위 칸은 천간, 아래 칸은 지지입니다. 칸 위아래의 작은 글씨는 일간(나)을 기준으로 본 십신입니다.</p>' +
      notes.map(function (n) { return '<p class="callout small">' + n + '</p>'; }).join('') +
      '<h3>오행 분포</h3><div class="els">' + elsHtml + '</div><p>' + elNote + '</p>' +
      '<h3>나의 일간: ' + dm.name + '(' + dm.hanja + ')</h3><p>' + dm.nature + '</p>' +
      '<h3>' + Y + '년 ' + GJ_KO + '년, ' + dm.title + '</h3>' +
      '<ul class="chips">' + dm.keywords.map(function (k) { return '<li>' + k + '</li>'; }).join('') + '<li>천간 ' + S.STEMS[YS] + ' = ' + tgS + '</li><li>지지 ' + S.BRANCHES[YB] + ' = ' + tgB + '</li></ul>' +
      '<p>' + dm.year_text + '</p>' + (rels.length ? '<ul class="rel-list">' + rels.join('') + '</ul>' : '') +
      '<h3 class="fld-h">' + Y + '년 재물·연애·직장·건강운</h3><div class="flds">' + fieldsHtml + '</div>' +
      '<h3>' + Y + '년 월별 흐름</h3>' +
      '<p>' + (a.strong ? '일간의 힘이 넉넉한 사주(신강)라 힘을 쓰고 풀어내는 기운이 들어오는 달' : '일간의 힘이 섬세한 사주(신약)라 나를 돕고 채워 주는 기운이 들어오는 달') + '에 점수가 높게 나옵니다. 가장 흐름이 좋은 달은 <b>' + best.join('월, ') + '월</b>, 쉬어 가면 좋은 달은 <b>' + worst + '월</b>입니다.</p>' +
      '<div class="mchart" role="group" aria-label="' + Y + '년 월별 운의 흐름 점수"><div class="mbars">' + mbars + '</div><div class="mlabels" aria-hidden="true">' + mlabels + '</div></div>' +
      '<p class="mnote">점수는 일간과 각 달 간지의 오행·지지 관계로 계산한 재미용 지표입니다. 막대에 마우스를 올리거나 눌러 보면 자세히 보입니다.</p>' +
      '<div class="tbl-wrap"><table class="tbl tbl-months"><caption class="sr-only">' + Y + '년 월별 월주와 흐름</caption><thead><tr><th scope="col">월과 월주</th><th scope="col">흐름</th><th scope="col" class="num">점수</th></tr></thead><tbody>' + mrows + '</tbody></table></div>' +
      '<h3>' + Y + '년 행운 포인트</h3>' +
      '<p>사주에 부족하면서 도움이 되는 기운은 <b>' + S.EL[a.lucky] + '(' + S.EL_KO[a.lucky] + ')</b>입니다.</p>' +
      '<dl class="lucky"><div><dt>행운의 색</dt><dd>' + L.color + '</dd></div><div><dt>행운의 숫자</dt><dd>' + L.num + '</dd></div><div><dt>행운의 방향</dt><dd>' + L.dir + '</dd></div></dl>' +
      '<p>곁에 두면 좋은 물건: ' + L.item + '</p>' +
      '<div class="actions"><button class="btn btn-ink" type="button" id="share-saju">결과 공유하기</button><a class="btn btn-quiet" href="saju.html">다시 입력하기</a><a class="btn btn-quiet" href="tarot.html">신년 타로도 보기</a></div>' +
      '<p class="small muted" style="margin-top:1rem">공유할 때는 생년월일 없이 일간과 올해 키워드만 담깁니다.</p>' +
      window.Site.adBlock() + '</div>';
    window.Site.fillAds(out);
    var shareMsg = { text: '나의 일간은 ' + dm.name + '(' + dm.hanja + '). ' + Y + '년 ' + GJ_KO + '년은 "' + dm.title + '"래요. 흐름 좋은 달: ' + best.join('월, ') + '월',
      url: new URL('saju.html', location.href).href };
    if (window.Card) window.Card.button(out.querySelector('.actions'), {
      share: shareMsg, file: 'clover-saju-' + Y + '.png', kicker: Y + ' 신년 사주',
      hero: { hanja: S.STEMS[ds], side: dm.name + '(' + dm.hanja + ') 일간' },
      title: dm.title, sub: (name ? name + ' 님의 ' : '') + Y + '년 ' + GJ_KO + '년(' + GJ_HJ + ')', chips: dm.keywords,
      rows: [['흐름 좋은 달', best.join('월, ') + '월'], ['쉬어 가면 좋은 달', worst + '월'], ['행운의 색', L.color], ['행운의 숫자', String(L.num)]]
    });
    $('share-saju').addEventListener('click', function () {
      window.Site.share(Y + ' 신년 사주', shareMsg.text, shareMsg.url);
    });
  }
})();
