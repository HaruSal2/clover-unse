/* 공통: 공유, 토스트, 홈 띠 찾기 */
(function () {
  'use strict';
  var toastEl;
  function toast(msg) {
    if (!toastEl) { toastEl = document.createElement('div'); toastEl.className = 'toast'; toastEl.setAttribute('role', 'status'); document.body.appendChild(toastEl); }
    toastEl.textContent = msg; toastEl.classList.add('show');
    clearTimeout(toastEl._t); toastEl._t = setTimeout(function () { toastEl.classList.remove('show'); }, 2200);
  }
  function copy(text) {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text);
    var ta = document.createElement('textarea'); ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); } finally { document.body.removeChild(ta); }
    return Promise.resolve();
  }
  function copyShare(text, url) {
    copy(text + '\n' + url).then(function () { toast('결과를 복사했어요. 원하는 곳에 붙여 넣으세요.'); }, function () { toast('복사하지 못했어요. 주소창의 링크를 직접 복사해 주세요.'); });
  }
  function share(title, text, url) {
    if (navigator.share) {
      navigator.share({ title: title, text: text, url: url }).catch(function (e) { if (!e || e.name !== 'AbortError') copyShare(text, url); });
      return;
    }
    copyShare(text, url);
  }
  // 애드센스: 결과 화면 광고 칸 (config/site.yaml 의 ads.client 와 ads.slots.result 가 있을 때만)
  function adBlock() {
    var b = document.body.dataset;
    if (!/^ca-pub-\d{16}$/.test(b.adClient || '') || !/^\d+$/.test(b.adResult || '')) return '';
    return '<aside class="ad" aria-label="광고"><p class="ad-label">광고</p><ins class="adsbygoogle" style="display:block" data-ad-client="' + b.adClient +
      '" data-ad-slot="' + b.adResult + '" data-ad-format="auto" data-full-width-responsive="true"></ins></aside>';
  }
  function fillAds(root) {
    Array.prototype.forEach.call((root || document).querySelectorAll('ins.adsbygoogle:not([data-filled])'), function (el) {
      if (el.closest('[hidden]')) return;
      el.setAttribute('data-filled', '1');
      try { (window.adsbygoogle = window.adsbygoogle || []).push({}); } catch (e) { /* 광고 차단 등 */ }
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { fillAds(document); });
  else fillAds(document);

  // 입력 화면 → 결과 화면으로 값을 넘기는 이 탭의 저장공간. 브라우저가 막아 두었으면 blocked 가 true
  var store = {
    blocked: false,
    get: function (k) { try { return JSON.parse(sessionStorage.getItem(k) || 'null'); } catch (e) { return null; } },
    set: function (k, v) { try { sessionStorage.setItem(k, JSON.stringify(v)); } catch (e) { store.blocked = true; } }
  };
  store.set('clover-test', 1); try { sessionStorage.removeItem('clover-test'); } catch (e) { /* 저장공간을 못 쓰는 환경 */ }
  /** 결과 화면에 넘어온 값이 없을 때의 안내 */
  function noInput(msg, href) {
    return '<div class="wrap"><p>' + (store.blocked ? '브라우저 설정에서 쿠키(사이트 데이터) 저장이 꺼져 있어 결과를 보여 드릴 수 없어요. 설정에서 켠 뒤 다시 해 주세요. 입력한 정보는 서버로 보내지 않습니다.' : msg) +
      '</p><p><a class="btn btn-ink" href="' + href + '">생년월일 넣으러 가기</a></p></div>';
  }

  window.Site = { store: store, noInput: noInput, toast: toast, copy: copy, share: share, adBlock: adBlock, fillAds: fillAds };

  // 띠별 운세: 예전 주소(ddi.html#rat)로 들어오면 그 띠 페이지로
  var ZIDS = ['rat', 'ox', 'tiger', 'rabbit', 'dragon', 'snake', 'horse', 'sheep', 'monkey', 'rooster', 'dog', 'pig'];
  if (document.body.dataset.page === 'ddi') {
    var hid = location.hash.slice(1);
    if (ZIDS.indexOf(hid) >= 0) location.replace('ddi-' + hid + '.html');
  }

  // 홈: 띠 찾기
  var f = document.getElementById('finder');
  if (f) {
    var ZO = [['쥐', 'rat'], ['소', 'ox'], ['호랑이', 'tiger'], ['토끼', 'rabbit'], ['용', 'dragon'], ['뱀', 'snake'], ['말', 'horse'], ['양', 'sheep'], ['원숭이', 'monkey'], ['닭', 'rooster'], ['개', 'dog'], ['돼지', 'pig']];
    var ST = '갑을병정무기경신임계', BR = '자축인묘진사오미신유술해';
    document.getElementById('fy').addEventListener('input', function () { document.getElementById('finder-out').textContent = ''; });
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var y = parseInt(document.getElementById('fy').value, 10), out = document.getElementById('finder-out'), last = parseInt(document.body.dataset.year, 10) - 1;
      if (!(y >= 1920 && y <= last)) { out.textContent = '1920년부터 ' + last + '년 사이의 연도를 입력해 주세요.'; return; }
      var b = ((y - 4) % 12 + 12) % 12, s = ((y - 4) % 10 + 10) % 10, z = ZO[b], pz = ZO[(b + 11) % 12];
      out.innerHTML = '<strong>' + y + '년생은 ' + z[0] + '띠(' + ST[s] + BR[b] + '년)</strong>입니다. <a href="ddi-' + z[1] + '.html">' + z[0] + '띠 ' + (last + 1) + '년 운세 보기</a><br><span class="small muted">1월이나 2월 초(입춘 전)에 태어났다면 ' + pz[0] + '띠로 볼 수도 있어요.</span>';
    });
  }
})();
