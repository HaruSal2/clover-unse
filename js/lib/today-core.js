/* 오늘의 운세 계산 (브라우저·Node 공용). SajuCore 와 TODAY_TXT(content/today.yaml) 를 쓴다.
   빌드할 때도 이 파일로 그날의 띠별 운세를 미리 만들어 HTML 에 넣는다 (tools/snapshot.js). */
(function (root) {
  'use strict';
  var TTI = ['쥐띠', '소띠', '호랑이띠', '토끼띠', '용띠', '뱀띠', '말띠', '양띠', '원숭이띠', '닭띠', '개띠', '돼지띠'];
  var IDS = ['rat', 'ox', 'tiger', 'rabbit', 'dragon', 'snake', 'horse', 'sheep', 'monkey', 'rooster', 'dog', 'pig'];
  var WEEK = '일월화수목금토';
  // 관계별 점수 가감 (재미용)
  var REL_PT = { liuhe: 24, sanhe: 17, same: 7, none: 4, po: -8, hai: -10, xing: -14, yuanjin: -15, chong: -22 };
  var EL_PT = { gen: 10, same: 5, ctrl_by: 4, gen_by: -2, ctrl: -9 };

  function S() { return root.SajuCore; }
  function T() { return root.TODAY_TXT; }
  function dayNo(y, m, d) { return Math.round(Date.UTC(y, m - 1, d) / 86400000); }
  function pick(list, n) { return list[((n % list.length) + list.length) % list.length]; }
  function clamp(v) { return Math.max(30, Math.min(97, Math.round(v))); }
  function label(v) { return v >= 85 ? '아주 좋음' : v >= 70 ? '좋음' : v >= 55 ? '무난' : '조심'; }
  function tone(v) { return v >= 70 ? 'good' : v >= 55 ? 'mixed' : 'care'; }

  /** 한국 시각 기준 오늘 { y, m, d } */
  function kstToday(now) { var t = new Date((now || Date.now()) + 9 * 3600000); return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate() }; }

  /** 그날의 일진 */
  function dayOf(y, m, d) {
    var p = S().fourPillars(y, m, d, null).day, wd = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
    return { y: y, m: m, d: d, s: p.s, b: p.b, hj: p.hj, ko: p.ko, n: dayNo(y, m, d), week: WEEK[wd],
      iso: y + '-' + (m < 10 ? '0' : '') + m + '-' + (d < 10 ? '0' : '') + d };
  }

  /** 간지(천간 s, 지지 b)가 띠 지지 d 에게 주는 점수와 관계. 오늘의 운세와 월별 띠 운세가 같이 쓴다 */
  function ddiScore(s, b, d, jitter) {
    var core = S(), rel = core.branchRels(b, d)[0] || 'none', el = core.elRel(core.STEM_EL[s], core.BRANCH_EL[d]);
    var v = clamp(62 + REL_PT[rel] + EL_PT[el] + (jitter || 0));
    return { rel: rel, el: el, score: v, label: label(v), tone: tone(v) };
  }

  /** 띠 12개의 오늘 운세. 같은 관계인 띠끼리는 순번(rank)을 달리해 같은 날 문장이 겹치지 않게 한다 */
  function ddiList(day) {
    var txt = T(), seen = {};
    function rank(k) { seen[k] = (seen[k] || 0) + 1; return seen[k] - 1; }
    return TTI.map(function (name, b) {
      var r = ddiScore(day.s, day.b, b, ((day.n * 7 + b * 13) % 9) - 4);  // 날마다 조금씩 달라지게
      return { b: b, id: IDS[b], name: name, rel: r.rel, score: r.score, label: r.label, tone: r.tone,
        text: pick(txt.el_rel[r.el], day.n + rank('e' + r.el)) + ' ' + pick(txt.ddi_rel[r.rel], day.n + rank('r' + r.rel)) };
    });
  }

  // 사주 점수(18~96)는 한쪽으로 몰려 있어, 그대로 쓰면 절반이 '조심'이 된다.
  // 생일 1,500개 × 60일의 분포에 맞춰 조심 약 20%, 무난 30%, 좋음 35%, 아주 좋음 15%가 되도록 눈금을 편다 (순서는 그대로).
  var SCALE = [[18, 38], [32, 55], [55, 70], [80, 85], [96, 97]];
  function rescale(v) {
    for (var i = 1; i < SCALE.length; i++) {
      var a = SCALE[i - 1], b = SCALE[i];
      if (v <= b[0]) return a[1] + (Math.max(v, a[0]) - a[0]) * (b[1] - a[1]) / (b[0] - a[0]);
    }
    return SCALE[SCALE.length - 1][1];
  }

  // 그날의 행운: 색·숫자는 내 사주에 도움이 되는 오행을 날마다 돌아가며, 방향은 그날 천간의 희신방(喜神方)
  var HUISIN = ['동북쪽', '서북쪽', '서남쪽', '남쪽', '동남쪽'];   // 甲己 · 乙庚 · 丙辛 · 丁壬 · 戊癸
  function dailyLucky(a, day) {
    var fav = [0, 1, 2, 3, 4].filter(function (e) { return a.elWeight[e] > 0; });
    var el = fav[day.n % fav.length], t = T().lucky[S().EL[el]];
    return { el: el, color: pick(t.colors, Math.floor(day.n / fav.length)), num: t.num, dir: HUISIN[day.s % 5] };
  }

  /** 생년월일(양력)로 보는 오늘 운세 */
  function personal(birth, day) {
    var core = S(), txt = T();
    var p = core.fourPillars(birth.y, birth.m, birth.d, null), a = core.analyze(p);
    var tg = core.tenGod(p.day.s, day.s), t = txt.tengod[tg];
    var rels = core.branchRels(p.day.b, day.b), rel = rels[0] || 'none';
    var v = clamp(rescale(core.score(p, a, day.s, day.b)) + ((day.n * 5 + p.day.s) % 7) - 3);
    return { pillars: p, analysis: a, tengod: tg, score: v, label: label(v), tone: tone(v),
      gloss: t.gloss || '', total: t.total, love: t.love, money: t.money, work: t.work, dayRel: txt.day_rel[rel] || '',
      ttiName: TTI[p.year.b], lucky: dailyLucky(a, day) };
  }

  var api = { TTI: TTI, IDS: IDS, kstToday: kstToday, dayOf: dayOf, ddiScore: ddiScore, ddiList: ddiList, dailyLucky: dailyLucky, personal: personal, label: label };
  root.TodayCore = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
