// 날짜와 읽기 순서 계산(화면과 무관한 순수 계산)
import { CONFIG } from './config.js';
import { FAMILY } from './family.js';

// [공회 코드, 옛 화면 코드, 이름, 줄임말, 장 수]
export const BOOKS = [
  ['MAT', 'mat', '마태복음', '마', 28], ['MRK', 'mrk', '마가복음', '막', 16], ['LUK', 'luk', '누가복음', '눅', 24],
  ['JHN', 'jhn', '요한복음', '요', 21], ['ACT', 'act', '사도행전', '행', 28], ['ROM', 'rom', '로마서', '롬', 16],
  ['1CO', '1co', '고린도전서', '고전', 16], ['2CO', '2co', '고린도후서', '고후', 13], ['GAL', 'gal', '갈라디아서', '갈', 6],
  ['EPH', 'eph', '에베소서', '엡', 6], ['PHP', 'php', '빌립보서', '빌', 4], ['COL', 'col', '골로새서', '골', 4],
  ['1TH', '1th', '데살로니가전서', '살전', 5], ['2TH', '2th', '데살로니가후서', '살후', 3], ['1TI', '1ti', '디모데전서', '딤전', 6],
  ['2TI', '2ti', '디모데후서', '딤후', 4], ['TIT', 'tit', '디도서', '딛', 3], ['PHM', 'phm', '빌레몬서', '몬', 1],
  ['HEB', 'heb', '히브리서', '히', 13], ['JAS', 'jas', '야고보서', '약', 5], ['1PE', '1pe', '베드로전서', '벧전', 5],
  ['2PE', '2pe', '베드로후서', '벧후', 3], ['1JN', '1jn', '요한일서', '요일', 5], ['2JN', '2jn', '요한이서', '요이', 1],
  ['3JN', '3jn', '요한삼서', '요삼', 1], ['JUD', 'jud', '유다서', '유', 1], ['REV', 'rev', '요한계시록', '계', 22]
];
export const WEEK = ['일', '월', '화', '수', '목', '금', '토'];

const DAY = 86400000;
const num = iso => Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10));
export const addDays = (iso, n) => new Date(num(iso) + n * DAY).toISOString().slice(0, 10);
export const diffDays = (a, b) => Math.round((num(b) - num(a)) / DAY);
export const weekday = iso => new Date(num(iso)).getUTCDay();
export const isIso = s => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(num(s)) && addDays(s, 0) === s;

// 휴대폰 시간대와 상관없이 한국 날짜
export function seoulToday(now = new Date()) {
  return new Date(now.getTime() + 9 * 3600000).toISOString().slice(0, 10);
}
export const monthDay = iso => `${+iso.slice(5, 7)}월 ${+iso.slice(8, 10)}일`;
// 교회에서는 일요일이 아니라 주일이라고 부릅니다.
export const dayName = iso => weekday(iso) ? `${WEEK[weekday(iso)]}요일` : '주일';
export const fullDay = iso => `${monthDay(iso)} ${dayName(iso)}`;
export const shortDay = iso => `${+iso.slice(5, 7)}/${+iso.slice(8, 10)}(${weekday(iso) ? WEEK[weekday(iso)] : '주일'})`;

function buildPlan() {
  const list = [];
  let date = CONFIG.reading.start;
  for (const [code, old, name, short, n] of BOOKS) {
    for (let chapter = 1; chapter <= n; chapter++) {
      while (weekday(date) === 0 || weekday(date) === 6) date = addDays(date, 1);
      list.push({ id: `${code}.${chapter}`, index: list.length, code, old, book: name, short, chapter, chapters: n, date });
      date = addDays(date, 1);
    }
  }
  return list;
}
export const PLAN = buildPlan();
export const BY_ID = new Map(PLAN.map(p => [p.id, p]));
export const BY_DATE = new Map(PLAN.map(p => [p.date, p]));
export const TOTAL = PLAN.length;
export const title = p => `${p.book} ${p.chapter}장`;
export const bibleUrl = p => CONFIG.bible.main(p.code, p.chapter);
export const bibleOldUrl = p => CONFIG.bible.old(p.old, p.chapter);

// 지금이 어떤 때인지: before(시작 전) / day(평일) / weekend(주말) / after(마친 뒤)
export function phase(today) {
  if (today < CONFIG.reading.start) return 'before';
  if (today > CONFIG.reading.end) return 'after';
  return BY_DATE.has(today) ? 'day' : 'weekend';
}
export const missed = (read, today) => PLAN.filter(p => p.date < today && !read[p.id]);
export const unread = read => PLAN.filter(p => !read[p.id]);
export const readCount = read => PLAN.reduce((n, p) => n + (read[p.id] ? 1 : 0), 0);
export const bookDone = (read, code) => PLAN.every(p => p.code !== code || read[p.id]);
// 가정예배: 그날 오늘 화면에 펼쳐 드릴 주. 시작 전과 마친 뒤에는 없습니다.
export const WEEKS = FAMILY.weeks;
export const weekEnd = w => addDays(w.date, 6);
export const familyWeek = today => WEEKS.find(w => w.date <= today && today <= weekEnd(w));
export const familyUrl = w => CONFIG.bible.main(w.code, w.ch);

export function scheduleNext(today, n) {
  return CONFIG.schedule.filter(e => (e[1] || e[0]) >= today).sort((a, b) => a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0).slice(0, n);
}
