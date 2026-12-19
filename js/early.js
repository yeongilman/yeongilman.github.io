// 첫 화면이 깜빡이지 않도록 글씨 크기와 밝기를 먼저 적용합니다.
// 밝기: 따로 고르지 않으면 휴대폰 설정과 상관없이 밝은 화면. phone = 휴대폰에 맞춤.
// 예전 기록의 auto 는 처음 값인지 고른 것인지 알 수 없어 밝은 화면으로 봅니다.
(function () {
  var s = {};
  try { s = (JSON.parse(localStorage.getItem('malsseum.record')) || {}).settings || {}; } catch (e) {}
  var r = document.documentElement, bar = document.querySelector('meta[name="theme-color"]'), night = matchMedia('(prefers-color-scheme: dark)');
  var pick = 'light', host = r.dataset.theme || ''; // host: 시험판을 보여 주는 쪽에서 정한 밝기
  function show() {
    var t = pick === 'phone' ? host || 'phone' : pick;
    r.dataset.theme = t;
    if (bar) bar.content = bar.dataset[t === 'dark' || (t === 'phone' && night.matches) ? 'dark' : 'light'];
  }
  // 앱(app.js)도 이 함수로 밝기를 바꿉니다. 화면과 위쪽 막대 색이 늘 함께 바뀝니다.
  window.look = function (t, h) { pick = t === 'dark' || t === 'phone' ? t : 'light'; if (h !== undefined) host = h; show(); };
  if (night.addEventListener) night.addEventListener('change', show);
  r.dataset.size = s.size || 1;
  window.look(s.theme);
})();
