/* 결과 이미지 카드 (1080×1350 PNG). 사주·타로·궁합·오늘의 운세 결과 화면에서 씀.
   Card.button(container, spec) 로 '이미지로 저장' 버튼을 붙이면, 누를 때 그림을 그려
   미리 보기 창에서 공유·저장, 파일로 내려받기, 길게 눌러 저장 중 고를 수 있다. 생년월일은 카드에 넣지 않는다.
   spec = { file, kicker, hero: {hanja|score|cards}, title, sub, chips:[], rows:[[이름, 값]], body,
            share: { text, url } }  ← 이미지를 공유할 때 같이 보낼 글과 링크 */
(function () {
  'use strict';
  var W = 1080, H = 1350, PAD = 84;
  // 색은 사이트 테마(config/site.yaml 의 theme.home → CSS 변수)를 그대로 쓴다
  var css = function (v, d) { var x = getComputedStyle(document.documentElement).getPropertyValue(v).trim(); return x || d; };
  var C = { bg: css('--home-bg', '#D6EAAE'), ink: css('--home-ink', '#1E3324'), soft: css('--home-soft', '#3D5034'), accent: css('--home-sub', '#B8473A'),
    brand: css('--home-btn', '#2D6A44'), seal: '#C8372D', line: 'rgba(30,51,36,.2)', card: '#FFFFFF' };
  var F = { display: '"Song Myung","Noto Serif KR",serif', hanja: '"Noto Serif KR","Song Myung",serif', body: '"IBM Plex Sans KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif' };
  var body = document.body.dataset, YEAR = +body.year, GJ = '甲乙丙丁戊己庚辛壬癸'[((YEAR - 4) % 10 + 10) % 10] + '子丑寅卯辰巳午未申酉戌亥'[((YEAR - 4) % 12 + 12) % 12];
  var SITE = (document.querySelector('.brand span') || {}).textContent || '';
  var HOST = location.host + location.pathname.replace(/[^/]*$/, '');

  function font(size, kind, weight) { return (weight || 400) + ' ' + Math.round(size) + 'px ' + F[kind]; }
  function lines(ctx, text, max) {
    var out = [], cur = '';
    String(text).split(' ').forEach(function (w) {
      var test = cur ? cur + ' ' + w : w;
      if (ctx.measureText(test).width <= max) { cur = test; return; }
      if (cur) out.push(cur);
      cur = '';
      for (var i = 0; i < w.length; i++) {                 // 한 단어가 너무 길면 글자 단위로 자른다
        if (cur && ctx.measureText(cur + w[i]).width > max) { out.push(cur); cur = ''; }
        cur += w[i];
      }
    });
    if (cur) out.push(cur);
    return out;
  }
  function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
  function clover(ctx, x, y, s) {
    ctx.save(); ctx.translate(x, y); ctx.fillStyle = '#3B8A5E';
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (p) { ctx.beginPath(); ctx.arc(p[0] * s * 0.26, p[1] * s * 0.26, s * 0.3, 0, 7); ctx.fill(); });
    ctx.strokeStyle = '#3B8A5E'; ctx.lineWidth = s * 0.08; ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(s * 0.15, s * 0.5, s * 0.35, s * 0.7); ctx.stroke();
    ctx.restore();
  }
  function seal(ctx, x, y, s) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(-0.07);
    ctx.fillStyle = C.seal; rr(ctx, -s / 2, -s / 2, s, s, s * 0.08); ctx.fill();
    ctx.strokeStyle = '#FFF4EC'; ctx.lineWidth = s * 0.03; rr(ctx, -s * 0.4, -s * 0.4, s * 0.8, s * 0.8, s * 0.03); ctx.stroke();
    ctx.fillStyle = '#FFF4EC'; ctx.font = font(s * 0.36, 'hanja', 900); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(GJ, 0, s * 0.03); ctx.restore();
  }

  /** 한 번 그리기. draw=false 면 높이만 잰다 */
  function paint(ctx, spec, k, draw) {
    var x = PAD, max = W - PAD * 2, y = 0;
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    if (draw) {
      ctx.fillStyle = C.bg; ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = C.brand; ctx.lineWidth = 3; rr(ctx, 36, 36, W - 72, H - 72, 28); ctx.stroke();
      clover(ctx, PAD + 26, 128, 44);
      ctx.fillStyle = C.ink; ctx.font = font(42, 'display'); ctx.fillText(SITE, PAD + 70, 143);
      seal(ctx, W - PAD - 70, 140, 128);
    }
    y = 270;
    function text(t, size, kind, color, weight, gap, maxLines) {
      ctx.font = font(size * k, kind, weight);
      var ls = lines(ctx, t, max), lh = size * k * 1.38;
      if (maxLines && ls.length > maxLines) { ls = ls.slice(0, maxLines); ls[maxLines - 1] = ls[maxLines - 1].replace(/.{0,2}$/, '…'); }
      ls.forEach(function (l) { y += lh; if (draw) { ctx.fillStyle = color; ctx.fillText(l, x, y - lh * 0.25); } });
      y += (gap || 0) * k;
    }
    if (spec.kicker) text(spec.kicker, 40, 'body', C.accent, 600, 18);
    var h = spec.hero;
    if (h && h.hanja) {
      var s = 190 * k;
      if (draw) {
        ctx.fillStyle = C.card; rr(ctx, x, y + 10, s, s, 22); ctx.fill();
        ctx.fillStyle = C.brand; ctx.font = font(s * 0.72, 'hanja', 900); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(h.hanja, x + s / 2, y + 10 + s * 0.53); ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
        if (h.side) { ctx.fillStyle = C.soft; ctx.font = font(36 * k, 'body'); ctx.fillText(h.side, x + s + 36, y + 10 + s * 0.6); }
      }
      y += s + 40 * k;
    } else if (h && h.score != null) {
      ctx.font = font(220 * k, 'display');
      var sw = ctx.measureText(String(h.score)).width;
      if (draw) {
        ctx.fillStyle = C.ink; ctx.fillText(String(h.score), x, y + 190 * k);
        ctx.fillStyle = C.soft; ctx.font = font(52 * k, 'body', 600); ctx.fillText(h.unit || '', x + sw + 14, y + 190 * k);
        if (h.label) { ctx.fillStyle = C.accent; ctx.font = font(64 * k, 'display'); ctx.fillText(h.label, x + sw + 14 + ctx.measureText(h.unit || '').width + 48, y + 190 * k); }
      }
      y += 230 * k;
    } else if (h && h.cards) {
      var n = h.cards.length, gap = 28, cw = (max - gap * (n - 1)) / n, ch = cw * 1.5 * k;
      h.cards.forEach(function (c, i) {
        var cx = x + i * (cw + gap);
        if (!draw) return;
        ctx.fillStyle = C.card; rr(ctx, cx, y + 10, cw, ch, 18); ctx.fill();
        ctx.strokeStyle = C.brand; ctx.lineWidth = 3; rr(ctx, cx + 12, y + 22, cw - 24, ch - 24, 12); ctx.stroke();
        ctx.textAlign = 'center'; ctx.fillStyle = C.brand;
        ctx.font = font(30 * k, 'body', 600); ctx.fillText(c.pos || '', cx + cw / 2, y + 10 + 64 * k);
        ctx.font = font(78 * k, 'display'); ctx.fillText(c.numeral, cx + cw / 2, y + 10 + ch * 0.5);
        var ns = 42 * k; ctx.font = font(ns, 'display'); while (ns > 22 && ctx.measureText(c.name).width > cw - 36) { ns -= 2; ctx.font = font(ns, 'display'); }
        ctx.fillText(c.name, cx + cw / 2, y + 10 + ch * 0.72);
        ctx.fillStyle = c.rev ? C.seal : '#555C73'; ctx.font = font(28 * k, 'body', 600); ctx.fillText(c.rev ? '역방향' : '정방향', cx + cw / 2, y + 10 + ch * 0.86);
        ctx.textAlign = 'left';
      });
      y += ch + 44 * k;
    }
    if (spec.title) text(spec.title, 66, 'display', C.ink, 400, 6);
    if (spec.sub) text(spec.sub, 36, 'body', C.soft, 400, 22);
    if (spec.chips && spec.chips.length) {
      ctx.font = font(32 * k, 'body', 600);
      var cx2 = x, cy = y + 14 * k, chh = 58 * k;
      spec.chips.forEach(function (c) {
        var cw2 = ctx.measureText(c).width + 44 * k;
        if (cx2 + cw2 > x + max) { cx2 = x; cy += chh + 14 * k; }
        if (draw) { ctx.fillStyle = C.card; rr(ctx, cx2, cy, cw2, chh, chh / 2); ctx.fill(); ctx.fillStyle = C.brand; ctx.fillText(c, cx2 + 22 * k, cy + chh * 0.66); }
        cx2 += cw2 + 14 * k;
      });
      y = cy + chh + 30 * k;
    }
    if (spec.body) text(spec.body, 36, 'body', C.ink, 400, 24, 5);
    if (spec.rows && spec.rows.length) {
      spec.rows.forEach(function (r) {
        if (draw) { ctx.strokeStyle = C.line; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, y + 6); ctx.lineTo(x + max, y + 6); ctx.stroke(); }
        y += 66 * k;
        if (draw) {
          ctx.font = font(32 * k, 'body'); ctx.fillStyle = C.soft; ctx.fillText(r[0], x, y);
          ctx.font = font(38 * k, 'body', 600); ctx.fillStyle = C.ink; ctx.textAlign = 'right'; ctx.fillText(r[1], x + max, y); ctx.textAlign = 'left';
        }
        y += 18 * k;
      });
    }
    if (draw) {
      ctx.fillStyle = C.soft; ctx.font = font(30, 'body');
      ctx.fillText(HOST, PAD, H - 96);
      ctx.textAlign = 'right'; ctx.fillText('재미로 보는 운세', W - PAD, H - 96); ctx.textAlign = 'left';
    }
    return y;
  }

  function sampleText(spec) {
    var t = [SITE, GJ, HOST, '재미로 보는 운세역방향정방향점', spec.kicker, spec.title, spec.sub, spec.body, (spec.chips || []).join(''), (spec.rows || []).map(function (r) { return r.join(''); }).join(''),
      spec.hero && (spec.hero.hanja || '') + (spec.hero.side || '') + (spec.hero.label || '') + (spec.hero.unit || '') + String(spec.hero.score || ''),
      spec.hero && spec.hero.cards ? spec.hero.cards.map(function (c) { return c.pos + c.numeral + c.name; }).join('') : ''];
    return t.filter(Boolean).join('');
  }

  function render(spec) {
    var sample = sampleText(spec);
    var loads = document.fonts && document.fonts.load ? Promise.all([
      document.fonts.load(font(60, 'display'), sample), document.fonts.load(font(60, 'hanja', 900), sample),
      document.fonts.load(font(60, 'body', 400), sample), document.fonts.load(font(60, 'body', 600), sample)
    ]).catch(function () {}) : Promise.resolve();
    return loads.then(function () {
      var cv = document.createElement('canvas'); cv.width = W; cv.height = H;
      var ctx = cv.getContext('2d'), k = 1;
      while (k > 0.62 && paint(ctx, spec, k, false) > H - 150) k -= 0.04;   // 넘치면 글씨를 줄인다
      paint(ctx, spec, k, true);
      return cv;
    });
  }

  // 저장: 미리 보기 창을 띄우고 ① 공유·저장(휴대폰 공유 창) ② 파일로 내려받기 ③ 이미지를 길게 눌러 저장 중 되는 방법을 고르게 한다.
  // (카카오톡·X 같은 앱 안 브라우저나 일부 휴대폰 브라우저는 바로 내려받기를 막아서 '지원하지 않는 파일'이 뜬다)
  function save(spec, opener) {
    return render(spec).then(function (cv) {
      var name = spec.file || 'clover-unse.png', url = cv.toDataURL('image/png');
      return new Promise(function (res) { cv.toBlob(res, 'image/png'); }).then(function (blob) {
        var file = blob && typeof File === 'function' ? new File([blob], name, { type: 'image/png' }) : null;
        var canShare = !!(file && navigator.canShare && navigator.canShare({ files: [file] }));
        preview(url, name, canShare ? file : null, spec, opener);
      });
    });
  }
  function preview(url, name, file, spec, opener) {
    var box = document.createElement('div');
    box.className = 'card-modal';
    box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', '결과 이미지 저장');
    box.innerHTML = '<div class="card-sheet"><img alt="' + (spec.kicker || '결과') + ' 이미지 카드" src="' + url + '">' +
      '<p class="card-hint">버튼으로 저장이 안 되면 이미지를 길게 눌러 저장하세요.' + (spec.share && spec.share.url ? '<br>공유할 때 결과 링크도 함께 보내요.' : '') + '</p><div class="card-act">' +
      (file ? '<button type="button" class="btn" data-act="share">공유·저장하기</button>' : '') +
      '<a class="btn' + (file ? ' btn-quiet' : '') + '" href="' + url + '" download="' + name + '">파일로 내려받기</a>' +
      (spec.share && spec.share.url ? '<button type="button" class="btn btn-quiet" data-act="copy">링크 복사</button>' : '') +
      '<button type="button" class="btn btn-quiet" data-act="close">닫기</button></div></div>';
    function shareText() { var s = spec.share || {}; return (s.text ? s.text + '\n' : '') + (s.url || ''); }
    function close() { document.removeEventListener('keydown', onKey); box.remove(); if (opener) opener.focus(); }
    function onKey(e) { if (e.key === 'Escape') close(); }
    box.addEventListener('click', function (e) {
      var act = e.target.closest('[data-act]');
      if (e.target === box || (act && act.dataset.act === 'close')) { close(); return; }
      if (act && act.dataset.act === 'copy') {
        window.Site.copy(shareText()).then(function () { window.Site.toast('결과 글과 링크를 복사했어요.'); }, function () { window.Site.toast('복사하지 못했어요.'); });
        return;
      }
      if (act && act.dataset.act === 'share') {
        // 이미지와 함께 글·링크를 보낸다. 이미지만 받는 앱(갤러리 등)에서는 글이 빠질 수 있다
        var data = { files: [file], title: spec.kicker || SITE };
        if (spec.share && spec.share.url) data.text = shareText();
        if (data.text && !navigator.canShare(data)) delete data.text;
        navigator.share(data).catch(function (err) {
          if (err && err.name !== 'AbortError' && window.Site) window.Site.toast('공유 창을 열 수 없어요. 파일로 내려받거나 이미지를 길게 눌러 저장하세요.');
        });
      }
    });
    document.addEventListener('keydown', onKey);
    document.body.appendChild(box);
    (box.querySelector('[data-act=share]') || box.querySelector('a.btn')).focus();
  }
  /** 결과 화면에 '이미지로 저장' 버튼 붙이기 */
  function button(container, spec) {
    if (!container) return;
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'btn btn-quiet'; b.textContent = '이미지로 저장';
    b.addEventListener('click', function () {
      b.disabled = true; b.textContent = '만드는 중…';
      save(typeof spec === 'function' ? spec() : spec, b).catch(function () { if (window.Site) window.Site.toast('이미지를 만들지 못했어요. 다시 눌러 주세요.'); })
        .then(function () { b.disabled = false; b.textContent = '이미지로 저장'; });
    });
    container.insertBefore(b, container.children[1] || null);
  }
  window.Card = { render: render, save: save, button: button };
})();
