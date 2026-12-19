/* 궁합
   gunghap.html        두 사람 생년월일 입력 → 다 넣으면 결과 링크(진짜 <a>, 그 사이에 구글 전면 광고가 뜰 수 있음)
   gunghap-result.html 이 탭의 sessionStorage 에 담긴 입력으로 계산 (주소에 생년월일을 넣지 않음) */
(function () {
  'use strict';
  var S = window.SajuCore, G = window.GUNGHAP_TXT, DM = window.SAJU_TXT && window.SAJU_TXT.dm;
  var $ = function (id) { return document.getElementById(id); };
  var KEY = 'clover-gunghap', form = $('gh-form'), out = $('result');
  if (!S || !G || (!form && !out)) return;
  var Y = parseInt(document.body.dataset.year, 10);
  var TTI = ['쥐띠', '소띠', '호랑이띠', '토끼띠', '용띠', '뱀띠', '말띠', '양띠', '원숭이띠', '닭띠', '개띠', '돼지띠'];
  var REL_SC = { liuhe: 95, sanhe: 90, same: 76, none: 72, po: 62, hai: 58, xing: 55, yuanjin: 50, chong: 45 };

  function load() { try { return JSON.parse(sessionStorage.getItem(KEY) || 'null'); } catch (e) { return null; } }
  function save(v) { try { sessionStorage.setItem(KEY, JSON.stringify(v)); } catch (e) { /* 저장공간을 못 쓰는 환경 */ } }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  // 받침에 맞는 조사
  var JO = { '을': ['을', '를'], '를': ['을', '를'], '은': ['은', '는'], '는': ['은', '는'], '이': ['이', '가'], '가': ['이', '가'], '와': ['과', '와'], '과': ['과', '와'] };
  function jo(w, p) {
    if (w === '나' && (p === '이' || p === '가')) return '내가';
    var c = w.charCodeAt(w.length - 1) - 0xAC00, has = c >= 0 && c <= 11171 && c % 28 !== 0;
    return w + JO[p][has ? 0 : 1];
  }

  /** 한 사람 입력 → 양력 날짜와 사주. 오류면 { err, field } */
  function person(v, who) {
    var tag = who === 'a' ? '나' : '상대';
    if (!v || !v.y || !v.m || !v.d) return { err: tag + '의 태어난 년, 월, 일을 모두 골라 주세요.', field: who + '-' + (!v || !v.y ? 'y' : !v.m ? 'm' : 'd') };
    var y = +v.y, m = +v.m, d = +v.d, sol = { y: y, m: m, d: d };
    if (!(y >= 1920 && y <= Y && m >= 1 && m <= 12 && d >= 1)) return { err: tag + '의 생년월일을 다시 확인해 주세요.', field: who + '-y' };
    if (v.cal === 'lunar') {
      sol = S.lunarToSolar(y, m, d, !!v.leap);
      if (sol.error === 'leap') return { err: '음력 ' + y + '년에는 윤' + m + '월이 없어요(' + tag + ').', field: who + '-leap' };
      if (sol.error === 'day') return { err: '음력 ' + y + '년 ' + m + '월은 ' + sol.max + '일까지 있어요(' + tag + ').', field: who + '-d' };
      if (sol.error) return { err: tag + '의 날짜는 계산할 수 없어요.', field: who + '-y' };
    } else if (d > S.monthLen(y, m)) return { err: y + '년 ' + m + '월은 ' + S.monthLen(y, m) + '일까지 있어요(' + tag + ').', field: who + '-d' };
    var p = S.fourPillars(sol.y, sol.m, sol.d, null);
    return { name: String(v.nm || '').trim().slice(0, 10) || tag, sol: sol, p: p, a: S.analyze(p) };
  }

  /** 두 사람 궁합 */
  function match(A, B) {
    function fill(t, extra) {
      return t.replace(/\{(a|b|lack_a|lack_b)(?::(.))?\}/g, function (_, k, p) {
        var w = k === 'a' ? A.name : k === 'b' ? B.name : extra[k];
        return p ? jo(w, p) : w;
      });
    }
    // 1) 띠
    var r1 = S.branchRels(A.p.year.b, B.p.year.b)[0] || 'none', s1 = REL_SC[r1];
    // 2) 일간
    var as = A.p.day.s, bs = B.p.day.s, k2, s2;
    if (S.stemHe(as, bs)) { k2 = 'he'; s2 = 97; }
    else { k2 = S.elRel(S.STEM_EL[as], S.STEM_EL[bs]); s2 = { same: as === bs ? 70 : 75, gen: 86, gen_by: 86, ctrl: 56, ctrl_by: 56 }[k2]; }
    // 3) 일지
    var r3 = S.branchRels(A.p.day.b, B.p.day.b)[0] || 'none', s3 = REL_SC[r3];
    // 4) 오행 보완: 0~1개인 오행을 상대가 2개 이상 가졌는지
    var weakA = [], weakB = [], coverA = [], coverB = [];
    for (var e = 0; e < 5; e++) {
      if (A.a.count[e] <= 1) { weakA.push(e); if (B.a.count[e] >= 2) coverA.push(e); }
      if (B.a.count[e] <= 1) { weakB.push(e); if (A.a.count[e] >= 2) coverB.push(e); }
    }
    var weak = weakA.length + weakB.length, s4 = weak ? Math.round(55 + 40 * (coverA.length + coverB.length) / weak) : 80;
    var elName = function (list) { return list.map(function (x) { return S.EL[x] + '(' + S.EL_KO[x] + ')'; }).join('·'); };
    var lack = { lack_a: elName(coverA), lack_b: elName(coverB) };
    var k4 = !weak ? 'full' : coverA.length && coverB.length ? 'good' : coverA.length ? 'a_only' : coverB.length ? 'b_only' : 'none';
    var total = Math.round(0.25 * s1 + 0.3 * s2 + 0.25 * s3 + 0.2 * s4);
    var grade = G.grades.filter(function (g) { return total >= g.min; })[0];
    var heName = k2 === 'he' ? S.STEMS[Math.min(as, bs)] + S.STEMS[Math.max(as, bs)] + '합' : '';
    return {
      total: total, grade: grade,
      parts: [
        { key: 'ddi', name: '띠 궁합', score: s1, sub: TTI[A.p.year.b] + ' · ' + TTI[B.p.year.b] + ', ' + G.ddi[r1].title, text: fill(G.ddi[r1].text, lack) },
        { key: 'stem', name: '일간 궁합', score: s2, sub: S.STEMS[as] + S.EL[S.STEM_EL[as]] + ' · ' + S.STEMS[bs] + S.EL[S.STEM_EL[bs]] + ', ' + (heName || G.stem[k2].title), text: fill(G.stem[k2].text, lack) },
        { key: 'day', name: '일지 궁합', score: s3, sub: S.BRANCHES[A.p.day.b] + ' · ' + S.BRANCHES[B.p.day.b] + ', ' + (r3 === 'same' ? '같은 지지' : G.ddi[r3].title), text: fill(G.day[r3], lack) },
        { key: 'el', name: '오행 보완', score: s4, sub: '서로 채워 주는 기운', text: fill(G.el[k4], lack) }
      ]
    };
  }

  // ── 입력 화면
  if (form) {
    var go = $('gh-go'), check = $('gh-check'), err = $('gh-err');
    var opt = function (sel, from, to, suffix, desc) {
      var h = '<option value="">' + suffix + '</option>';
      for (var i = desc ? to : from; desc ? i >= from : i <= to; i += desc ? -1 : 1) h += '<option value="' + i + '">' + i + '</option>';
      sel.innerHTML = h;
    };
    var cal = function (w) { var r = form.querySelector('input[name=' + w + '-cal]:checked'); return r ? r.value : 'solar'; };
    var syncDays = function (w) {
      var yy = $(w + '-y'), mm = $(w + '-m'), dd = $(w + '-d');
      var max = cal(w) === 'lunar' ? 30 : (yy.value && mm.value ? S.monthLen(+yy.value, +mm.value) : 31), cur = dd.value;
      opt(dd, 1, max, '일'); if (cur && +cur <= max) dd.value = cur;
    };
    var readOne = function (w) {
      return { nm: $(w + '-nm').value.trim(), cal: cal(w), y: $(w + '-y').value, m: $(w + '-m').value, d: $(w + '-d').value, leap: cal(w) === 'lunar' && $(w + '-leap').checked };
    };
    var read = function () { return { a: readOne('a'), b: readOne('b') }; };
    var verdict = function (v) { var A = person(v.a, 'a'); if (A.err) return A; var B = person(v.b, 'b'); return B.err ? B : null; };
    var sync = function () { var v = read(), bad = verdict(v); save(v); go.hidden = !!bad; check.hidden = !bad; if (!bad) err.textContent = ''; };
    ['a', 'b'].forEach(function (w) {
      opt($(w + '-y'), 1920, Y, '년', true); opt($(w + '-m'), 1, 12, '월'); opt($(w + '-d'), 1, 31, '일');
      [$(w + '-y'), $(w + '-m')].forEach(function (el) { el.addEventListener('change', function () { syncDays(w); }); });
      Array.prototype.forEach.call(form.querySelectorAll('input[name=' + w + '-cal]'), function (r) {
        r.addEventListener('change', function () { $(w + '-leap-wrap').hidden = cal(w) !== 'lunar'; if (cal(w) !== 'lunar') $(w + '-leap').checked = false; syncDays(w); });
      });
    });
    var prev = load();
    if (prev) ['a', 'b'].forEach(function (w) {
      var v = prev[w]; if (!v) return;
      var r = form.querySelector('input[name=' + w + '-cal][value="' + (v.cal === 'lunar' ? 'lunar' : 'solar') + '"]'); if (r) r.checked = true;
      $(w + '-leap-wrap').hidden = cal(w) !== 'lunar'; $(w + '-leap').checked = cal(w) === 'lunar' && !!v.leap;
      $(w + '-y').value = v.y || ''; $(w + '-m').value = v.m || ''; syncDays(w); $(w + '-d').value = v.d || '';
      $(w + '-nm').value = String(v.nm || '').slice(0, 10);
    });
    form.addEventListener('input', sync);
    form.addEventListener('change', sync);
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var v = read(), bad = verdict(v); save(v);
      if (bad) { err.textContent = bad.err; var f = $(bad.field); if (f && !f.closest('[hidden]')) f.focus(); return; }
      go.click();
    });
    go.addEventListener('click', function () { save(read()); });
    sync();
    return;
  }

  // ── 결과 화면
  var input = load(), A = input && person(input.a, 'a'), B = input && person(input.b, 'b');
  if (!input || A.err || B.err) {
    out.innerHTML = '<div class="wrap"><p>궁합을 보려면 먼저 두 사람의 생년월일을 넣어 주세요.</p><p><a class="btn btn-ink" href="gunghap.html">생년월일 넣으러 가기</a></p></div>';
    return;
  }
  var r = match(A, B);
  var dmTxt = function (P) { var d = DM && DM[P.p.day.s]; return d ? d.name + '(' + d.hanja + ')' : S.STEMS[P.p.day.s]; };
  var elRow = function (P) {
    return '<tr><th scope="row">' + esc(P.name) + '</th>' + P.a.count.map(function (n, i) { return '<td class="e' + i + (n === 0 ? ' zero' : '') + '">' + n + '</td>'; }).join('') + '</tr>';
  };
  out.innerHTML = '<div class="wrap">' +
    '<p class="small muted" style="margin:0">' + esc(A.name) + ' · ' + TTI[A.p.year.b] + ', ' + dmTxt(A) + ' 일간 &nbsp;/&nbsp; ' + esc(B.name) + ' · ' + TTI[B.p.year.b] + ', ' + dmTxt(B) + ' 일간</p>' +
    '<div class="gh-total"><h2 id="r-title">' + esc(jo(A.name, '와')) + ' ' + esc(B.name) + '의 궁합</h2>' +
    '<p class="gh-score"><strong>' + r.total + '</strong><span>점</span></p><p class="gh-grade">' + r.grade.name + '</p></div>' +
    '<p>' + r.grade.text + '</p>' +
    '<div class="gh-parts">' + r.parts.map(function (x) {
      return '<section class="gh-part"><div class="gh-part-h"><h3>' + x.name + '</h3><span class="gh-pt">' + x.score + '</span></div>' +
        '<div class="gh-bar" aria-hidden="true"><span style="width:' + x.score + '%"></span></div>' +
        '<p class="small muted">' + x.sub + '</p><p>' + esc(x.text) + '</p></section>';
    }).join('') + '</div>' +
    '<h3>오행 분포</h3><div class="tbl-wrap"><table class="tbl gh-els"><caption class="sr-only">두 사람의 오행 개수</caption><thead><tr><th scope="col"></th>' +
    S.EL.map(function (e, i) { return '<th scope="col">' + e + '<span class="small"> ' + S.EL_KO[i] + '</span></th>'; }).join('') + '</tr></thead><tbody>' + elRow(A) + elRow(B) + '</tbody></table></div>' +
    '<p class="small muted">태어난 해·달·날의 여섯 글자로 셌습니다. 점수는 띠·일간·일지 관계와 오행 보완으로 만든 재미용 지표입니다.</p>' +
    '<div class="actions"><button class="btn btn-ink" type="button" id="share-gh">결과 공유하기</button><a class="btn btn-quiet" href="gunghap.html">다시 입력하기</a><a class="btn btn-quiet" href="saju.html">신년 사주도 보기</a></div>' +
    '<p class="small muted" style="margin-top:1rem">공유할 때는 생년월일 없이 이름과 점수만 담깁니다.</p>' +
    window.Site.adBlock() + '</div>';
  window.Site.fillAds(out);
  var shareMsg = { text: jo(A.name, '와') + ' ' + B.name + '의 궁합은 ' + r.total + '점, ' + r.grade.name + '!', url: new URL('gunghap.html', location.href).href };
  if (window.Card) window.Card.button(out.querySelector('.actions'), {
    share: shareMsg, file: 'clover-gunghap.png', kicker: '사주 궁합', hero: { score: r.total, unit: '점', label: r.grade.name },
    title: A.name + ' · ' + B.name, sub: r.grade.text, rows: r.parts.map(function (x) { return [x.name, x.score + '점']; })
  });
  $('share-gh').addEventListener('click', function () {
    window.Site.share('궁합 결과', shareMsg.text, shareMsg.url);
  });
  window.GunghapResult = { A: A, B: B, r: r };
})();
