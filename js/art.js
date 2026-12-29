// 그림과 아이콘(모두 직접 그린 SVG)
const svg = d => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
export const icon = {
  today: svg('<path d="M3 18.5h18M6 15a6 6 0 0 1 12 0M12 4v2.5M4.2 8.2l1.8 1.6M19.8 8.2 18 9.8"/>'),
  table: svg('<rect x="3.5" y="5" width="17" height="15" rx="2.5"/><path d="M3.5 10h17M8 3v3.5M16 3v3.5M8.5 15l2.3 2.2 4.4-4.4"/>'),
  listen: svg('<rect x="3" y="5.5" width="18" height="13" rx="3"/><path d="m10.3 9.2 5 2.8-5 2.8z"/>'),
  church: svg('<path d="M12 2.5v5M9.8 4.4h4.4M5 20.5v-8l7-5 7 5v8zM10 20.5v-4a2 2 0 0 1 4 0v4"/>'),
  schedule: svg('<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r="1"/><circle cx="4.5" cy="12" r="1"/><circle cx="4.5" cy="18" r="1"/>'),
  family: svg('<path d="M3.5 11 12 4l8.5 7M5.5 9.6V20h13V9.6"/><path d="M12 17.2c-2.4-1.7-3.5-2.9-3.5-4.2a1.8 1.8 0 0 1 3.5-.7 1.8 1.8 0 0 1 3.5.7c0 1.3-1.1 2.5-3.5 4.2z"/>'),
  my: svg('<path d="M6.5 3.5h11A1.5 1.5 0 0 1 19 5v14a1.5 1.5 0 0 1-1.5 1.5h-11zM4 7.5h2.5M4 12h2.5M4 16.5h2.5M10 8.5h5.5M10 12.5h5.5"/>'),
  more: svg('<rect x="4" y="4" width="6.5" height="6.5" rx="1.8"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.8"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.8"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.8"/>'),
  note: svg('<path d="M4 4.5h16v11.5h-8.5L7 20v-4H4zM8 8.500h8M8 12h5"/>'),
  thanks: svg('<path d="M12 20c-5.300-3.800-8-6.700-8-10a4.300 4.300 0 0 1 8-2.200A4.300 4.300 0 0 1 20 10c0 3.300-2.700 6.200-8 10z"/>'),
  pray: svg('<path d="M12 2.800c2 2 2.700 3.200 2.700 4.500a2.700 2.700 0 0 1-5.400 0c0-1.300.7-2.500 2.700-4.500zM9 13.500h6v7H9zM5 20.500h14M12 10.500v3"/>'),
  nanum: svg('<path d="M4 5h11a1.500 1.500 0 0 1 1.500 1.500v5A1.500 1.500 0 0 1 15 13H9l-3.500 3v-3H4a1.500 1.500 0 0 1-1.500-1.500v-5A1.500 1.500 0 0 1 4 5z"/><path d="M19.500 9.500H20A1.500 1.500 0 0 1 21.500 11v5a1.500 1.500 0 0 1-1.500 1.500h-1.500v3l-3.500-3h-3"/>'),
  pen: svg('<path d="m4.500 19.500 1-4.200L16 4.800a1.800 1.800 0 0 1 2.600 0l.6.600a1.800 1.800 0 0 1 0 2.600L8.700 18.500zM14 6.800l3.200 3.200"/>'),
  plus: svg('<path d="M12 5v14M5 12h14"/>'),
  spoon: svg('<g transform="rotate(38 12 12)"><path d="M12 22.5v-9c-2.6-.5-4.4-2.9-4.4-5.9 0-3.2 1.9-5.6 4.4-5.6s4.4 2.4 4.4 5.6c0 3-1.8 5.4-4.4 5.9" fill="currentColor"/></g>'),
  play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M8.5 5.8v12.4L18.5 12z"/></svg>',
  close: svg('<path d="M6 6l12 12M18 6 6 18"/>'),
  settings: svg('<path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="2.6"/><circle cx="8" cy="17" r="2.6"/>'),
  check: svg('<path d="m5 12.5 4.6 4.5L19 7.5"/>'),
  book: svg('<path d="M12 6.5C9.8 4.9 7 4.5 3.5 4.8v13.4c3.5-.3 6.3.1 8.5 1.7 2.2-1.6 5-2 8.5-1.7V4.8C17 4.5 14.2 4.9 12 6.5zM12 6.5v13.4"/>'),
  left: svg('<path d="m14.5 5-7 7 7 7"/>'),
  right: svg('<path d="m9.5 5 7 7-7 7"/>'),
  down: '<svg class="chev" viewBox="0 0 24 24" aria-hidden="true"><path d="m5 9 7 7 7-7"/></svg>',
  phone: svg('<path d="M6 3.5h3l1.6 4.3-2 1.6a12 12 0 0 0 6 6l1.6-2 4.3 1.6v3a2.5 2.5 0 0 1-2.7 2.5C10.5 20 4 13.5 3.5 6.2A2.5 2.5 0 0 1 6 3.5z"/>'),
  pin: svg('<path d="M12 21c4.6-4.7 7-8.2 7-11.3a7 7 0 0 0-14 0c0 3.1 2.4 6.6 7 11.3z"/><circle cx="12" cy="9.7" r="2.5"/>')
};

// 읽은 만큼 해가 떠오르는 영일만 바다. ratio 0 → 1
export function sunrise(ratio, cls = 'scene-strip') {
  const cy = 100 - 58 * Math.max(0, Math.min(1, ratio));
  return `<svg class="${cls} rise" viewBox="0 0 360 124" width="360" height="124" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
  <circle class="sun" cx="262" cy="${cy.toFixed(1)}" r="34"/>
  <path class="w1" d="M0 84c30-9 62-9 94-1s66 8 100-1 70-9 100-1 46 6 66 1v42H0z"/>
  <path class="w2" d="M0 98c34-8 66-6 98 1s64 7 98-2 66-8 96 0 46 6 68 1v26H0z"/>
  <path class="w3" d="M0 112c30-6 60-7 92-1s70 7 104 0 66-7 96-1 48 4 68 0v14H0z"/></svg>`;
}

const frame = (t, inner) => `<svg viewBox="0 0 270 150" role="img"><title>${t}</title><rect class="draw-bg" x="1" y="1" width="268" height="148" rx="16"/>${inner}</svg>`;
const line = d => `<path class="draw-l" d="${d}"/>`;
const dots = (x, y, way) => `<g class="draw-dot">${[-8, 0, 8].map(n => `<circle cx="${way === 'v' ? x : x + n}" cy="${way === 'v' ? y + n : y}" r="2.4"/>`).join('')}</g>`;
export const draw = {
  iphone1: frame('아이폰 사파리 아래쪽 주소창 옆의 점 세 개 단추', line('M24 26h130M24 44h190M24 62h160') + `<rect class="draw-hi" x="20" y="92" width="178" height="38" rx="19"/><text class="draw-s" x="109" y="116" text-anchor="middle">주소창</text>${dots(230, 111)}<circle class="draw-red" cx="230" cy="111" r="22"/>`),
  iphone2: frame('메뉴에서 공유를 누르는 그림', `<rect class="draw-hi" x="40" y="22" width="190" height="46" rx="12"/><g class="draw-m" transform="translate(66 45)"><path d="M0 4v-14M-4-6l4-4 4 4M-5-1h-2V9H7V-1H5"/></g><text class="draw-t" x="90" y="50">공유</text>` + line('M60 94h130M60 116h96')),
  iphone3: frame('목록에서 홈 화면에 추가를 누르는 그림', line('M40 28h110M40 122h150') + '<rect class="draw-hi" x="24" y="50" width="222" height="46" rx="12"/><text class="draw-t" x="42" y="78">홈 화면에 추가</text><g class="draw-m"><rect x="206" y="62" width="22" height="22" rx="6"/><path d="M217 68v10M212 73h10"/></g>'),
  galaxy1: frame('점 세 개 단추', line('M24 34h130M24 56h150M24 94h120M24 116h150') + `<g transform="translate(222 75) scale(1.5)">${dots(0, 0, 'v')}</g><circle class="draw-red" cx="222" cy="75" r="28"/>`),
  galaxy2: frame('메뉴에서 현재 페이지 추가를 누르는 그림', line('M40 28h110M40 122h150') + '<rect class="draw-hi" x="24" y="50" width="222" height="46" rx="12"/><g class="draw-m"><circle cx="50" cy="73" r="11"/><path d="M50 67.5v11M44.5 73h11"/></g><text class="draw-t" x="72" y="78">현재 페이지 추가</text>'),
  galaxy3: frame('웹 앱으로 설치를 누르는 그림', line('M40 28h110M40 122h150') + '<rect class="draw-hi" x="24" y="50" width="222" height="46" rx="12"/><text class="draw-t" x="42" y="78">웹 앱으로 설치</text>'),
  galaxy4: frame('홈 화면에 추가를 누르는 그림', line('M40 28h110M40 122h150') + '<rect class="draw-hi" x="24" y="50" width="222" height="46" rx="12"/><text class="draw-t" x="42" y="78">홈 화면에 추가</text>')
};
// 글 사이에 넣는 작은 그림: 점 세 개(세로, 가로), 공유, 동그라미 안의 더하기
export const mark = {
  dots: '<svg class="inl" viewBox="6 1 12 22" aria-hidden="true"><g fill="currentColor" stroke="none"><circle cx="12" cy="4.5" r="2.2"/><circle cx="12" cy="12" r="2.2"/><circle cx="12" cy="19.5" r="2.2"/></g></svg>',
  dotsH: '<svg class="inl" viewBox="1 1 22 22" aria-hidden="true"><g fill="currentColor" stroke="none"><circle cx="4.5" cy="12" r="2.2"/><circle cx="12" cy="12" r="2.2"/><circle cx="19.5" cy="12" r="2.2"/></g></svg>',
  share: '<svg class="inl" viewBox="1 1 22 22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8.5 9H5v13h14V9h-3.5M12 15.5V2.5M8 6.3l4-4 4 4"/></svg>',
  plus: '<svg class="inl" viewBox="1 1 22 22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9.8"/><path d="M12 7.2v9.6M7.2 12h9.6"/></svg>'
};
