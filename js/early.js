// 첫 화면이 깜빡이지 않도록 글씨 크기를 먼저 적용합니다.
(function () {
  var s = {};
  try { s = (JSON.parse(localStorage.getItem('malsseum.record')) || {}).settings || {}; } catch (e) {}
  document.documentElement.dataset.size = s.size || 1;
})();
