/* 토정비결 화면: 입력(tojeong.html) → 결과(tojeong-result.html) */
(function () {
  'use strict';
  var S = window.SajuCore, J = window.TojeongCore, T = window.TOJEONG_TXT, $ = function (id) { return document.getElementById(id); };
  var Y = parseInt(document.body.dataset.year, 10), FROM = 1920, KEY = 'clover-tojeong';
  var form = $('tj-form'), out = $('tj-result');
  // 넣은 생년월일은 결과 화면으로 넘어갈 때만 이 탭에 잠시 담는다 (서버로 안 감, 주소에도 안 들어감)
  function load() { return window.Site.store.get(KEY); }
  function save(v) { window.Site.store.set(KEY, v); }

  // 토정비결은 음력 해로 나이를 세므로 음력 날짜가 꼭 있어야 한다 (음력 자료는 1920년 1월 1일 = 양력 2월 20일부터)
  function solve(v) {
    var r = window.BirthForm.solve(v, FROM, Y - 1);
    return r.err || r.lun ? r : { err: '양력 1920년 2월 20일(음력 1월 1일)부터 볼 수 있어요.', field: 'y' };
  }

  if (form) {
    var birth = window.BirthForm(form, { y: 'jy', m: 'jm', d: 'jd', leap: 'jleap', leapWrap: 'jleap-wrap', from: FROM, to: Y - 1 });
    var check = $('tj-check'), go = $('tj-go'), err = $('tj-err');
    // 결과로 넘어가는 것은 진짜 링크여야 구글 자동 광고의 전면 광고가 그 사이에 뜰 수 있다
    var sync = function () { var v = birth.read(), ok = !solve(v).err; save(v); go.hidden = !ok; check.hidden = ok; if (ok) err.textContent = ''; };
    birth.fill(load());
    form.addEventListener('change', sync);
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var v = birth.read(), r = solve(v); save(v);
      if (r.err) { err.textContent = r.err; birth.focus(r.field); return; }
      go.click();
    });
    go.addEventListener('click', function () { save(birth.read()); });
    sync();
    return;
  }
  if (!out) return;

  var got = solve(load());
  if (got.err) {
    out.innerHTML = window.Site.noInput('토정비결을 보려면 먼저 생년월일을 넣어 주세요.', 'tojeong.html');
    return;
  }
  var L = got.lun, g = J.cast(Y, L), r = J.reading(g), base = T.gua[r.base], to = T.gua[r.to];
  var TONE = { good: '좋음', mixed: '무난', care: '조심' }, NTH = ['첫째', '둘째', '셋째'];
  function tag(t) { return '<span class="tag tag-' + t + '">' + TONE[t] + '</span>'; }
  function md(d) { return d.m + '/' + d.d; }
  function figure(key, moved, label) {
    return '<div class="gua" role="img" aria-label="' + label + '">' + J.lines(key).map(function (x, i) {
      return '<span class="' + (x ? 'yang' : 'yin') + (i + 1 === moved ? ' mv' : '') + '"></span>';
    }).reverse().join('') + '</div>';
  }
  var notes = [];
  if (L.leap) notes.push('윤' + L.m + '월생은 평달인 ' + L.m + '월로 보고 괘를 냅니다.');
  if (g.moved) notes.push(Y + '년 음력 ' + L.m + '월은 29일까지라, 30일생은 29일로 보고 괘를 냅니다.');
  var rows = J.monthsOf(Y).map(function (mo, i) {
    var x = T.gua[r.months[i]];
    return '<tr><th scope="row">' + mo.m + '월<br><span class="small muted">' + md(mo.start) + '~' + md(mo.end) + '</span></th><td><b>' + x.title.replace(/ 해$/, ' 달') + '</b> ' + tag(x.tone) + '<br>' + x.month + '</td></tr>';
  }).join('');
  var lunTxt = '음력 ' + L.y + '년 ' + (L.leap ? '윤' : '') + L.m + '월 ' + L.d + '일';
  out.innerHTML = '<div class="wrap">' +
    '<div class="tj-head">' + figure(r.base, g.ha, base.name + ' 괘') + '<div><p class="tj-code"><strong>' + g.code + '</strong>괘</p>' +
    '<h2 id="tj-h">' + base.title + '</h2><p class="r-meta">' + base.name + '(' + base.hanja + ') ' + tag(base.tone) + ' ' + lunTxt + '생</p></div></div>' +
    notes.map(function (n) { return '<p class="callout small">' + n + '</p>'; }).join('') +
    '<h3>' + Y + '년 총운</h3><p>' + base.total + '</p>' +
    '<h3>한 해의 변화</h3><p>아래에서 ' + NTH[g.ha - 1] + ' 줄이 움직여 <b>' + to.name + '(' + to.hanja + ')</b>, ‘' + to.title + '’의 모습으로 바뀝니다. ' + to.turn + '</p>' +
    '<h3>분야별 운세</h3><dl class="dl"><div><dt>재물운</dt><dd>' + base.money + '</dd></div><div><dt>애정운</dt><dd>' + base.love + '</dd></div><div><dt>직장·사업</dt><dd>' + base.work + '</dd></div><div><dt>건강운</dt><dd>' + T.health[g.sang - 1] + '</dd></div></dl>' +
    '<h3>음력 월별 흐름</h3><div class="tbl-wrap"><table class="tbl tj-months"><caption class="sr-only">' + Y + '년 음력 월별 흐름</caption><thead><tr><th scope="col">음력</th><th scope="col">흐름</th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
    '<h3>이 괘는 이렇게 나왔어요</h3><ul class="plain">' +
    '<li><b>상괘 ' + g.sang + '</b>: 세는 나이 ' + g.age + ' + 태세수 ' + g.taese + ' = ' + (g.age + g.taese) + ', 8로 나눈 나머지</li>' +
    '<li><b>중괘 ' + g.jung + '</b>: 음력 ' + L.m + '월의 날수 ' + g.month.len + ' + 월건수 ' + g.month.su + ' = ' + (g.month.len + g.month.su) + ', 6으로 나눈 나머지</li>' +
    '<li><b>하괘 ' + g.ha + '</b>: 생일 ' + g.day + ' + ' + g.dayGanji.ko + '일의 일진수 ' + g.iljin + ' = ' + (g.day + g.iljin) + ', 3으로 나눈 나머지</li></ul>' +
    '<p class="small muted">나머지가 0이면 나눈 수를 그대로 씁니다.</p>' +
    '<div class="actions"><button class="btn btn-ink" type="button" id="share-tj">결과 공유하기</button><a class="btn btn-quiet" href="tojeong.html">다시 입력하기</a><a class="btn btn-quiet" href="saju.html">신년 사주도 보기</a></div>' +
    '<p class="small muted" style="margin-top:1rem">공유할 때는 생년월일 없이 괘만 담깁니다.</p>' +
    window.Site.adBlock() + '</div>';
  window.Site.fillAds(out);
  var msg = { text: '나의 ' + Y + ' 토정비결은 ' + g.code + '괘, "' + base.title + '"래요.', url: new URL('tojeong.html', location.href).href };
  if (window.Card) window.Card.button(out.querySelector('.actions'), {
    share: msg, file: 'clover-tojeong-' + Y + '.png', kicker: Y + ' 토정비결', hero: { score: g.code, unit: '괘', label: base.name },
    title: base.title, sub: base.name + '(' + base.hanja + ')', body: base.total, rows: [['바뀌는 괘', to.name]]
  });
  $('share-tj').addEventListener('click', function () { window.Site.share(Y + ' 토정비결', msg.text, msg.url); });
})();
