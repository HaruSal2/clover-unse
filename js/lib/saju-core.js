/* 사주 계산 (브라우저·Node 공용). 절기·음력 자료는 calendar-data.js 의 CAL_DATA 를 사용 */
(function (root) {
  'use strict';
  var STEMS = '甲乙丙丁戊己庚辛壬癸', STEMS_KO = '갑을병정무기경신임계';
  var BRANCHES = '子丑寅卯辰巳午未申酉戌亥', BRANCHES_KO = '자축인묘진사오미신유술해';
  var STEM_EL = [0, 0, 1, 1, 2, 2, 3, 3, 4, 4];            // 0木 1火 2土 3金 4水
  var BRANCH_EL = [4, 2, 0, 0, 2, 1, 1, 2, 3, 3, 2, 4];
  var BRANCH_MAIN = [9, 5, 0, 1, 4, 2, 3, 5, 6, 7, 4, 8];  // 지지의 본기(정기) 천간
  var EL = ['木', '火', '土', '金', '水'], EL_KO = ['목', '화', '토', '금', '수'];
  var JIE_NAMES = ['소한', '입춘', '경칩', '청명', '입하', '망종', '소서', '입추', '백로', '한로', '입동', '대설'];
  var ZODIAC = ['쥐', '소', '호랑이', '토끼', '용', '뱀', '말', '양', '원숭이', '닭', '개', '돼지'];
  var DAY = 86400000, E0 = Date.UTC(1900, 0, 1);

  function data() { return root.CAL_DATA; }
  function toDays(y, m, d) { return Math.round((Date.UTC(y, m - 1, d) - E0) / DAY); }
  function fromDays(n) { var t = new Date(E0 + n * DAY); return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate() }; }
  function monthLen(y, m) { return new Date(Date.UTC(y, m, 0)).getUTCDate(); }
  function mod(a, n) { return ((a % n) + n) % n; }

  /** (y,m) 달의 절기(節) 시각, 한국 표준시 { day, min } */
  function jieAt(y, m) {
    var D = data(), i = (y - D.jieFrom) * 12 + (m - 1);
    if (i < 0 || (i + 1) * 3 > D.jie.length) return null;
    var v = parseInt(D.jie.substr(i * 3, 3), 36);
    return { day: Math.floor(v / 1440), min: v % 1440, name: JIE_NAMES[m - 1] };
  }
  function beforeJie(y, m, d, mins) {
    var j = jieAt(y, m);
    return d < j.day || (d === j.day && mins < j.min);
  }

  /** 음력 → 양력. 오류면 { error } */
  function lunarToSolar(ly, lm, ld, leap) {
    var D = data(), row = D.lunar[ly - D.lunarFrom];
    if (!row) return { error: 'range' };
    var start = row[0], leapM = row[1], bits = row[2], count = row[3], off = 0, idx = 0;
    for (var mm = 1; mm <= 12; mm++) {
      var kinds = mm === leapM ? [false, true] : [false];
      for (var k = 0; k < kinds.length; k++) {
        var len = ((bits >> (count - 1 - idx)) & 1) ? 30 : 29;
        if (mm === lm && kinds[k] === !!leap) {
          if (ld > len) return { error: 'day', max: len };
          return fromDays(start + off + ld - 1);
        }
        off += len; idx++;
      }
    }
    return { error: 'leap' };
  }

  /** 양력 → 음력 { y, m, d, leap } */
  function solarToLunar(y, m, d) {
    var D = data(), n = toDays(y, m, d);
    for (var i = D.lunar.length - 1; i >= 0; i--) {
      var row = D.lunar[i];
      if (row[0] > n) continue;
      var off = n - row[0], leapM = row[1], bits = row[2], count = row[3], idx = 0;
      for (var mm = 1; mm <= 12; mm++) {
        var kinds = mm === leapM ? [false, true] : [false];
        for (var k = 0; k < kinds.length; k++) {
          var len = ((bits >> (count - 1 - idx)) & 1) ? 30 : 29;
          if (off < len) return { y: D.lunarFrom + i, m: mm, d: off + 1, leap: kinds[k] };
          off -= len; idx++;
        }
      }
    }
    return null;
  }

  /**
   * 당시 벽시계 시각 → 지금의 한국 표준시(UTC+9) 기준 시각.
   * 1948~51·1955~60·1987~88 서머타임, 1954~61 UTC+8:30 기간을 보정한다. { y, m, d, mins, offset(분) }
   */
  function toKST(y, m, d, mins) {
    var wall = toDays(y, m, d) * 1440 + mins, tz = data().tz || [], off = 540;
    for (var i = 0; i < tz.length; i++) { if (wall >= tz[i][0] && wall < tz[i][1]) { off = tz[i][2]; break; } }
    var k = wall - (off - 540), day = Math.floor(k / 1440), r = fromDays(day);
    return { y: r.y, m: r.m, d: r.d, mins: k - day * 1440, offset: off };
  }

  function pillar(stem, branch) {
    return { s: stem, b: branch, hj: STEMS[stem] + BRANCHES[branch], ko: STEMS_KO[stem] + BRANCHES_KO[branch] };
  }

  /**
   * 사주팔자. mins = 0시부터 분(한국 표준시), null 이면 시간 모름
   * 규칙: 연주=입춘, 월주=12절기, 시주=23:30~01:29 자시(약 30분 보정), 23:30 이후 출생은 다음 날 일주
   */
  function fourPillars(y, m, d, mins) {
    var known = mins !== null && mins !== undefined;
    var t = known ? mins : 12 * 60;
    var py = y;
    if (m === 1 || (m === 2 && beforeJie(y, 2, d, t))) py = y - 1;
    var ys = mod(py - 4, 10), yb = mod(py - 4, 12);
    var mb = beforeJie(y, m, d, t) ? mod(m - 1, 12) : mod(m, 12);
    var k = mod(mb - 2, 12);
    var ms = mod((ys % 5) * 2 + 2 + k, 10);
    var dn = toDays(y, m, d) + (known && mins >= 1410 ? 1 : 0);
    var di = mod(dn + 10, 60), ds = di % 10, db = di % 12;
    var hour = null;
    if (known) {
      var hb = Math.floor(mod(mins - 1410, 1440) / 120);
      hour = pillar(mod((ds % 5) * 2 + hb, 10), hb);
    }
    return { year: pillar(ys, yb), month: pillar(ms, mb), day: pillar(ds, db), hour: hour, pillarYear: py };
  }

  /** 십신: 일간 기준 다른 천간 */
  function tenGod(dayStem, other) {
    var rel = mod(STEM_EL[other] - STEM_EL[dayStem], 5), same = (dayStem % 2) === (other % 2);
    return [['비견', '겁재'], ['식신', '상관'], ['편재', '정재'], ['편관', '정관'], ['편인', '정인']][rel][same ? 0 : 1];
  }
  function relGroup(dayStem, el) { return mod(el - STEM_EL[dayStem], 5); } // 0비겁 1식상 2재성 3관성 4인성

  // 지지 관계
  var LIUHE = [[0, 1], [2, 11], [3, 10], [4, 9], [5, 8], [6, 7]];
  var SANHE = [[8, 0, 4], [11, 3, 7], [2, 6, 10], [5, 9, 1]];
  var XING = [[2, 5], [5, 8], [2, 8], [1, 10], [10, 7], [1, 7], [0, 3], [4, 4], [6, 6], [9, 9], [11, 11]];
  var YUANJIN = [[0, 7], [1, 6], [2, 9], [3, 8], [4, 11], [5, 10]];
  function pairIn(list, a, b) { for (var i = 0; i < list.length; i++) { var p = list[i]; if ((p[0] === a && p[1] === b) || (p[0] === b && p[1] === a)) return true; } return false; }
  function branchScore(a, b) {
    var s = 0;
    if (pairIn(LIUHE, a, b)) s += 6;
    if (a !== b) for (var i = 0; i < SANHE.length; i++) if (SANHE[i].indexOf(a) >= 0 && SANHE[i].indexOf(b) >= 0) s += 4;
    if (Math.abs(a - b) === 6) s -= 8;
    if (pairIn(XING, a, b)) s -= 5;
    if (pairIn(YUANJIN, a, b)) s -= 4;
    return s;
  }

  // 파(破)·해(害)와 천간합
  var PO = [[0, 9], [1, 4], [2, 11], [3, 6], [5, 8], [7, 10]];
  var HAI = [[0, 7], [1, 6], [2, 5], [3, 4], [8, 11], [9, 10]];
  var GANHE = [[0, 5], [1, 6], [2, 7], [3, 8], [4, 9]];   // 甲己 乙庚 丙辛 丁壬 戊癸
  /** 두 지지의 관계 (중요한 것부터): chong 충, liuhe 육합, sanhe 삼합, same 같은 지지, xing 형, yuanjin 원진, hai 해, po 파 */
  function branchRels(a, b) {
    var r = [];
    if (Math.abs(a - b) === 6) r.push('chong');
    if (pairIn(LIUHE, a, b)) r.push('liuhe');
    if (a !== b) for (var i = 0; i < SANHE.length; i++) if (SANHE[i].indexOf(a) >= 0 && SANHE[i].indexOf(b) >= 0) r.push('sanhe');
    if (a === b) r.push('same');
    if (pairIn(XING, a, b)) r.push('xing');
    if (pairIn(YUANJIN, a, b)) r.push('yuanjin');
    if (pairIn(HAI, a, b)) r.push('hai');
    if (pairIn(PO, a, b)) r.push('po');
    return r;
  }
  /** 천간합인가 (甲己·乙庚·丙辛·丁壬·戊癸) */
  function stemHe(a, b) { return pairIn(GANHE, a, b); }
  /** 오행 from 이 오행 to 에게: same 같음, gen 생(from→to), ctrl 극(from→to), gen_by 생받음(to→from), ctrl_by 극받음(to→from) */
  function elRel(from, to) { return ['same', 'gen', 'ctrl', 'ctrl_by', 'gen_by'][mod(to - from, 5)]; }

  /** 오행 개수, 신강/신약, 용(用)하는 오행 가중치 */
  function analyze(p) {
    var ds = p.day.s, count = [0, 0, 0, 0, 0];
    var cells = [p.year, p.month, p.day].concat(p.hour ? [p.hour] : []);
    cells.forEach(function (c) { count[STEM_EL[c.s]]++; count[BRANCH_EL[c.b]]++; });
    var W = [[p.year.s, 1, 's'], [p.year.b, 1, 'b'], [p.month.s, 1, 's'], [p.month.b, 3, 'b'], [p.day.b, 1.5, 'b']];
    if (p.hour) W.push([p.hour.s, 1, 's'], [p.hour.b, 1, 'b']);
    var sup = 0, tot = 0;
    W.forEach(function (w) {
      var el = w[2] === 's' ? STEM_EL[w[0]] : BRANCH_EL[w[0]], g = relGroup(ds, el);
      tot += w[1]; if (g === 0 || g === 4) sup += w[1];
    });
    var ratio = sup / tot, strong = ratio >= 0.5;
    var need = strong ? [-1, 0.9, 1, 0.8, -0.8] : [0.9, -0.8, -1, -0.6, 1]; // 그룹별 가중치
    var elWeight = [0, 0, 0, 0, 0].map(function (_, el) { return need[relGroup(ds, el)]; });
    var fav = [0, 1, 2, 3, 4].filter(function (el) { return elWeight[el] > 0; });
    fav.sort(function (a, b) { return count[a] - count[b] || elWeight[b] - elWeight[a]; });
    return { count: count, strong: strong, ratio: ratio, elWeight: elWeight, lucky: fav[0] };
  }

  /** 특정 간지(천간 s, 지지 b)가 이 사주에 주는 점수 (재미용 간이 지표) */
  function score(p, a, s, b) {
    var v = 55 + 13 * a.elWeight[STEM_EL[s]] + 17 * a.elWeight[BRANCH_EL[b]];
    v += branchScore(p.day.b, b) + branchScore(p.year.b, b) * 0.5;
    return Math.max(18, Math.min(96, Math.round(v)));
  }

  /** 해당 연도 양력 월별 월주(그 달 절기 이후 기준) */
  function monthsOf(year) {
    var out = [];
    for (var m = 1; m <= 12; m++) {
      var j = jieAt(year, m), p = fourPillars(year, m, Math.min(j.day + 1, monthLen(year, m)), 720);
      out.push({ m: m, pillar: p.month, jie: j });
    }
    return out;
  }

  var api = {
    STEMS: STEMS, STEMS_KO: STEMS_KO, BRANCHES: BRANCHES, BRANCHES_KO: BRANCHES_KO, STEM_EL: STEM_EL, BRANCH_EL: BRANCH_EL,
    BRANCH_MAIN: BRANCH_MAIN, EL: EL, EL_KO: EL_KO, ZODIAC: ZODIAC, monthLen: monthLen, jieAt: jieAt,
    lunarToSolar: lunarToSolar, solarToLunar: solarToLunar, toKST: toKST, fourPillars: fourPillars, tenGod: tenGod,
    analyze: analyze, score: score, monthsOf: monthsOf, branchScore: branchScore,
    branchRels: branchRels, stemHe: stemHe, elRel: elRel
  };
  root.SajuCore = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
