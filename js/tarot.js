/* 신년 타로: 메이저 아르카나 22장, 3장 스프레드
   tarot.html        카드 세 장 고르기 → '카드 펼쳐 보기' 링크
   tarot-result.html 주소의 #r=주제-카드.카드.카드 를 읽어 카드를 펼치고 풀이
   결과로 넘어가는 게 진짜 링크여야 구글 자동 광고의 전면 광고(비네트)가 그 사이에 뜰 수 있다. */
(function () {
  'use strict';
  var CARDS = window.TAROT, Y = document.body.dataset.year, $ = function (id) { return document.getElementById(id); };
  var RE = /^#r=(all|love|money|work)-(\d{1,2}r?)\.(\d{1,2}r?)\.(\d{1,2}r?)$/;
  var RESULT = 'tarot-result.html';
  var deckEl = $('deck'), out = $('t-result');

  // 예전 공유 링크(tarot.html#r=...)로 들어오면 결과 페이지로 보낸다
  if (deckEl && RE.test(location.hash)) { location.replace(RESULT + location.hash); return; }
  if (!deckEl && !out) return;

  var slots = [$('slot-0'), $('slot-1'), $('slot-2')], statusEl = $('t-status');
  var POS = [['상반기 흐름', '1월부터 6월까지'], ['하반기 흐름', '7월부터 12월까지'], ['올해의 열쇠', Y + '년을 위한 조언']];
  var THEMES = { all: '종합', love: '연애', money: '재물', work: '직장·학업' };
  var picks = [], done = false;

  function theme() { var r = document.querySelector('input[name=theme]:checked'); return r ? r.value : 'all'; }
  function code() { return theme() + '-' + picks.map(function (p) { return p.n + (p.rev ? 'r' : ''); }).join('.'); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function cardHtml(c, rev, open) {
    return '<div class="tc' + (rev ? ' rev' : '') + (open ? ' open' : '') + '"><div class="tc-in"><div class="back"></div>' +
      '<div class="face"><div class="face-c"><span class="f-en">' + c.en + '</span><span class="f-mid">' + c.numeral + '</span><span class="f-ko">' + c.name + '</span></div></div></div></div>';
  }

  // ── 카드 고르기 (tarot.html)
  if (deckEl) {
    var revChk = $('t-rev'), goWrap = $('t-go-wrap'), go = $('t-go'), deck = [];
    var rand = function (n) { var a = new Uint32Array(1); crypto.getRandomValues(a); return a[0] % n; };
    var setStatus = function () {
      statusEl.textContent = done ? '세 장을 모두 골랐어요. 카드를 펼쳐 풀이를 확인해 보세요.' :
        (picks.length ? POS[picks.length][0] + ' 카드를 골라 주세요 (' + picks.length + '/3)' : '마음속으로 ' + Y + '년을 떠올리며 카드 세 장을 골라 주세요 (0/3)');
    };
    var shuffle = function () {
      deck = CARDS.map(function (c) { return c.n; });
      for (var i = deck.length - 1; i > 0; i--) { var j = rand(i + 1), t = deck[i]; deck[i] = deck[j]; deck[j] = t; }
      deck = deck.map(function (n) { return { n: n, rev: revChk.checked && rand(2) === 1 }; });
      picks = []; done = false; goWrap.hidden = true;
      slots.forEach(function (s) { s.innerHTML = '<div class="slot-box"></div>'; });
      deckEl.innerHTML = deck.map(function (_, i) {
        return '<button type="button" data-i="' + i + '" aria-label="뒤집힌 카드 ' + (i + 1) + '번 고르기"><div class="tc"><div class="tc-in"><div class="back"></div></div></div></button>';
      }).join('');
      deckEl.hidden = false;
      setStatus();
    };
    deckEl.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b || done || picks.length >= 3) return;
      var pick = deck[+b.dataset.i]; b.disabled = true; picks.push(pick);
      slots[picks.length - 1].innerHTML = cardHtml(CARDS[pick.n], pick.rev, false);
      if (picks.length < 3) { setStatus(); return; }
      done = true; deckEl.hidden = true; setStatus();
      go.href = RESULT + '#r=' + code(); goWrap.hidden = false; go.focus({ preventScroll: true });
    });
    $('t-shuffle').addEventListener('click', shuffle);
    revChk.addEventListener('change', function () { if (!picks.length) shuffle(); });
    Array.prototype.forEach.call(document.querySelectorAll('input[name=theme]'), function (r) {
      r.addEventListener('change', function () { if (done) go.href = RESULT + '#r=' + code(); });
    });
    shuffle();
    return;
  }

  // ── 결과 (tarot-result.html)
  // 같은 탭에서 다른 결과 주소(#r=...)로 바뀌면 다시 읽는다 (구글 전면 광고가 붙이는 #google_vignette 같은 건 무시)
  window.addEventListener('hashchange', function () { if (RE.test(location.hash)) location.reload(); });
  function setDone() { statusEl.textContent = '세 장이 모두 펼쳐졌어요. 아래에서 풀이를 읽어 보세요.'; }
  function reveal() {
    var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    slots.forEach(function (s, i) {
      s.innerHTML = cardHtml(CARDS[picks[i].n], picks[i].rev, false);
      var tc = s.firstElementChild;
      if (reduce) tc.classList.add('open'); else setTimeout(function () { tc.classList.add('open'); }, 350 + i * 450);
    });
    setTimeout(function () { setDone(); renderReading(); }, reduce ? 0 : 1800);
  }

  function renderReading() {
    var th = theme();
    var items = picks.map(function (p, i) {
      var c = CARDS[p.n], txt;
      if (i === 2) txt = (p.rev ? c.reversed : c.upright) + ' <b>' + c.advice + '</b>';
      else if (th === 'all') txt = p.rev ? c.reversed : c.upright;
      else txt = c[th][p.rev ? 'rev' : 'up'] + ' ' + (p.rev ? c.reversed : '');
      return '<article class="rd">' + cardHtml(c, p.rev, true) + '<div><p class="pos">' + (i + 1) + '. ' + POS[i][0] + ' (' + POS[i][1] + ')</p>' +
        '<h3>' + c.name + ' <span class="ori">' + (p.rev ? '역방향' : '정방향') + '</span></h3>' +
        '<ul class="chips">' + c.keywords.map(function (k) { return '<li>' + k + '</li>'; }).join('') + '</ul><p>' + txt.trim() + '</p></div></article>';
    }).join('');
    out.innerHTML = '<div class="wrap"><h2 id="t-title">' + Y + ' 신년 타로 풀이 (' + THEMES[th] + ')</h2>' +
      '<div class="reading">' + items + '</div>' +
      '<div class="callout"><p><b>올해 기억할 한 줄</b></p><p>' + esc(CARDS[picks[2].n].advice) + '</p></div>' +
      '<div class="actions"><button class="btn btn-ink" type="button" id="t-share">결과 링크 공유하기</button><a class="btn btn-quiet" href="tarot.html">카드 다시 고르기</a><a class="btn btn-quiet" href="saju.html">신년 사주도 보기</a></div>' +
      window.Site.adBlock() + '</div>';
    out.hidden = false;
    window.Site.fillAds(out);
    var shareMsg = function () {
      return { text: '나의 ' + Y + '년 카드(' + THEMES[theme()] + '): ' + picks.map(function (p) { return CARDS[p.n].name + (p.rev ? '(역)' : ''); }).join(', '),
        url: new URL(RESULT + '#r=' + code(), location.href).href };
    };
    if (window.Card) window.Card.button(out.querySelector('.actions'), function () {
      return { share: shareMsg(), file: 'clover-tarot-' + Y + '.png', kicker: Y + ' 신년 타로 · ' + THEMES[theme()],
        hero: { cards: picks.map(function (p, i) { var c = CARDS[p.n]; return { pos: ['상반기', '하반기', '올해의 열쇠'][i], numeral: c.numeral, name: c.name, rev: p.rev }; }) },
        title: '올해 기억할 한 줄', body: CARDS[picks[2].n].advice };
    });
    $('t-share').addEventListener('click', function () {
      var m = shareMsg(); window.Site.share(Y + ' 신년 타로', m.text, m.url);
    });
  }

  var m = RE.exec(location.hash);
  var ns = m ? [m[2], m[3], m[4]].map(function (x) { return parseInt(x, 10); }) : [];
  if (!m || ns.some(function (n, i) { return n > 21 || ns.indexOf(n) !== i; })) {
    statusEl.textContent = '아직 고른 카드가 없어요.';
    out.innerHTML = '<div class="wrap"><p>신년 타로는 카드 세 장을 고른 뒤에 볼 수 있어요.</p><p><a class="btn btn-ink" href="tarot.html">카드 고르러 가기</a></p></div>';
    out.hidden = false;
    return;
  }
  var r0 = document.querySelector('input[name=theme][value=' + m[1] + ']'); if (r0) r0.checked = true;
  picks = [m[2], m[3], m[4]].map(function (x) { return { n: parseInt(x, 10), rev: /r$/.test(x) }; });
  done = true;
  Array.prototype.forEach.call(document.querySelectorAll('input[name=theme]'), function (r) {
    r.addEventListener('change', function () { history.replaceState(null, '', '#r=' + code()); if (!out.hidden) renderReading(); });
  });
  statusEl.textContent = '카드를 펼치는 중이에요.';
  reveal();
})();
