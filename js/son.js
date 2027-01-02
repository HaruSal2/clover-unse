/* 손 없는 날: 이사 방향을 고르면 그 방향에 손이 없는 날을 표시 */
(function () {
  'use strict';
  var boxes = document.querySelectorAll('.cals'), note = document.getElementById('dir-note');
  if (!boxes.length) return;
  var NAMES = { e: '동쪽', w: '서쪽', s: '남쪽', n: '북쪽' };
  Array.prototype.forEach.call(document.querySelectorAll('input[name=dir]'), function (r) {
    r.addEventListener('change', function () {
      Array.prototype.forEach.call(boxes, function (b) { b.dataset.dir = r.value; });
      note.textContent = r.value === '0' ? '음력 끝자리가 9·0인 날을 표시했습니다. 칸 아래 작은 숫자는 음력 날짜입니다.'
        : NAMES[r.value] + '에 손이 없는 날을 표시했습니다. 손 없는 날에 더해, 손이 다른 방향에 있는 날까지 포함합니다.';
    });
  });
})();
