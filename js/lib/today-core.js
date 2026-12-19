/* 오늘의 운세 계산 (브라우저·Node 공용). SajuCore 와 TODAY_TXT(content/today.yaml) 를 쓴다.
   빌드할 때도 이 파일로 그날의 띠별 운세를 미리 만들어 HTML 에 넣는다 (tools/today_snapshot.js). */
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

  /** 띠 12개의 오늘 운세 */
  function ddiList(day) {
    var core = S(), txt = T(), todayEl = core.STEM_EL[day.s];
    return TTI.map(function (name, b) {
      var rels = core.branchRels(day.b, b), rel = rels[0] || 'none';
      var el = core.elRel(todayEl, core.BRANCH_EL[b]);
      var jitter = ((day.n * 7 + b * 13) % 9) - 4;  // 날마다 조금씩 달라지게
      var v = clamp(62 + REL_PT[rel] + EL_PT[el] + jitter);
      return { b: b, id: IDS[b], name: name, rel: rel, score: v, label: label(v), tone: tone(v),
        text: pick(txt.el_rel[el], day.n + b) + ' ' + pick(txt.ddi_rel[rel], day.n + b * 5) };
    });
  }

  /** 생년월일(양력)로 보는 오늘 운세 */
  function personal(birth, day) {
    var core = S(), txt = T();
    var p = core.fourPillars(birth.y, birth.m, birth.d, null), a = core.analyze(p);
    var tg = core.tenGod(p.day.s, day.s), t = txt.tengod[tg];
    var rels = core.branchRels(p.day.b, day.b), rel = rels[0] || 'none';
    var v = clamp(core.score(p, a, day.s, day.b) + ((day.n * 5 + p.day.s) % 7) - 3);
    return { pillars: p, analysis: a, tengod: tg, score: v, label: label(v), tone: tone(v),
      gloss: t.gloss || '', total: t.total, love: t.love, money: t.money, work: t.work, dayRel: txt.day_rel[rel] || '',
      ttiName: TTI[p.year.b] };
  }

  var api = { TTI: TTI, IDS: IDS, kstToday: kstToday, dayOf: dayOf, ddiList: ddiList, personal: personal, label: label };
  root.TodayCore = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
