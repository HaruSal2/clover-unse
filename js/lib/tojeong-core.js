/* 토정비결 작괘 (브라우저·Node 공용). SajuCore 의 음력·간지 계산을 쓴다.
   상괘 = (세는 나이 + 태세수) ÷ 8 의 나머지, 중괘 = (보는 해 생월의 날수 + 월건수) ÷ 6, 하괘 = (생일 + 일진수) ÷ 3
   나머지가 0이면 나눈 수(8·6·3)를 그대로 쓴다. 태세·월건·일진은 태어난 때가 아니라 '보는 해'의 간지다.
   윤달생은 같은 이름의 평달로, 보는 해의 그 달이 29일까지인데 30일생이면 29일로 본다. */
(function (root) {
  'use strict';
  // 선천수(先天數)와 중천수(中天數): 甲…癸, 子…亥 순서
  var SEON_S = [9, 8, 7, 6, 5, 9, 8, 7, 6, 5], SEON_B = [9, 8, 7, 6, 5, 4, 9, 8, 7, 6, 5, 4];
  var JUNG_S = [11, 10, 9, 8, 7, 11, 10, 9, 8, 7], JUNG_B = [9, 11, 8, 8, 11, 7, 7, 11, 10, 10, 11, 9];
  // 팔괘의 세 줄(아래부터): 1乾 2兌 3離 4震 5巽 6坎 7艮 8坤
  var LINES = [null, [1, 1, 1], [1, 1, 0], [1, 0, 1], [1, 0, 0], [0, 1, 1], [0, 1, 0], [0, 0, 1], [0, 0, 0]];

  function S() { return root.SajuCore; }
  function rem(v, n) { return v % n || n; }
  function taese(s, b) { return JUNG_S[s] + JUNG_B[b]; }
  function wolgeon(s, b) { return SEON_S[s] + SEON_B[b]; }
  function iljin(s, b) { return SEON_S[s] + JUNG_B[b]; }

  /** 보는 해의 음력 열두 달 (윤달은 빼고 평달만): 시작하는 양력 날짜, 날수, 월건, 중괘 */
  function monthsOf(year) {
    var C = S(), ys = (year - 4) % 10, out = [];
    for (var m = 1; m <= 12; m++) {
      var len = C.lunarToSolar(year, m, 30, false).error ? 29 : 30, s = ((ys % 5) * 2 + 2 + m - 1) % 10, b = (m + 1) % 12;
      out.push({ m: m, start: C.lunarToSolar(year, m, 1, false), end: C.lunarToSolar(year, m, len, false), len: len,
        s: s, b: b, hj: C.STEMS[s] + C.BRANCHES[b], ko: C.STEMS_KO[s] + C.BRANCHES_KO[b], su: wolgeon(s, b), jung: rem(len + wolgeon(s, b), 6) });
    }
    return out;
  }

  /** 음력 생일 { y, m, d, leap } 의 year 년 토정비결 괘 */
  function cast(year, lun) {
    var C = S(), ys = (year - 4) % 10, yb = (year - 4) % 12, mo = monthsOf(year)[lun.m - 1];
    var age = year - lun.y + 1, d = Math.min(lun.d, mo.len), sol = C.lunarToSolar(year, lun.m, d, false);
    var day = C.fourPillars(sol.y, sol.m, sol.d, null).day;
    var sang = rem(age + taese(ys, yb), 8), ha = rem(d + iljin(day.s, day.b), 3);
    return { code: '' + sang + mo.jung + ha, sang: sang, jung: mo.jung, ha: ha, age: age, taese: taese(ys, yb), month: mo,
      day: d, dayGanji: day, iljin: iljin(day.s, day.b), moved: d !== lun.d };
  }

  /** 괘 이름표 'ul' 의 여섯 줄 (아래부터). 1 이어진 줄, 0 끊어진 줄 */
  function lines(key) { return LINES[+key[1]].concat(LINES[+key[0]]); }
  function keyOf(six) {
    function tri(a) { for (var i = 1; i <= 8; i++) if (LINES[i].join() === a.join()) return i; }
    return '' + tri(six.slice(3)) + tri(six.slice(0, 3));
  }
  /** 아래에서 n 번째 줄이 바뀐 괘 */
  function flip(key, n) { var l = lines(key); l[n - 1] = 1 - l[n - 1]; return keyOf(l); }

  /** 본괘, 바뀐 괘, 음력 1~12월의 괘. 1~6월은 본괘의 첫째~여섯째 줄, 7~12월은 바뀐 괘의 첫째~여섯째 줄이 차례로 움직인 모습 */
  function reading(g) {
    var base = '' + g.sang + g.jung, to = flip(base, g.ha), months = [];
    for (var m = 1; m <= 12; m++) months.push(m <= 6 ? flip(base, m) : flip(to, m - 6));
    return { base: base, to: to, months: months };
  }

  /** 조견표: 상괘(태어난 해별), 중괘(달별), 하괘(달 × 날) */
  function tables(year, from) {
    var months = monthsOf(year), sang = [], ha = [];
    for (var i = 1; i <= 8; i++) sang.push([]);
    for (var y = year - 1; y >= from; y--) sang[cast(year, { y: y, m: 1, d: 1 }).sang - 1].push(y);
    for (var d = 1; d <= 30; d++) ha.push(months.map(function (mo) { return cast(year, { y: year - 1, m: mo.m, d: d }).ha; }));
    return { taese: taese((year - 4) % 10, (year - 4) % 12), sang: sang, months: months, ha: ha };
  }

  var api = { cast: cast, reading: reading, monthsOf: monthsOf, tables: tables, lines: lines, flip: flip, taese: taese, wolgeon: wolgeon, iljin: iljin };
  root.TojeongCore = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
