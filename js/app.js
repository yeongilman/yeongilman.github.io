import { CONFIG as C } from './config.js';
import { BOOKS, PLAN, BY_ID, TOTAL, WEEK, WEEKS, addDays, bibleOldUrl, bibleUrl, bookDone, dayName, diffDays, familyUrl, familyWeek, fullDay, isIso, missed, monthDay, phase, readCount, scheduleNext, seoulToday, shortDay, title, unread, weekday } from './plan.js';
import { FAMILY } from './family.js';
import { NANUM } from './nanum.js';
import { SPOON } from './spoon.js';
import { NAME_MAX, NOTE_MAX, PRAY_MAX, SERMON_MAX, STUDY_MAX, Store, THANKS, THANKS_MAX, TITLE_MAX, counts, exportText, importText, both, mergeLines, newId, readShared, shareText } from './store.js';
import { draw, icon, sunrise, mark } from './art.js';

const $ = (s, el = document) => el.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const eul = w => (w.charCodeAt(w.length - 1) - 0xAC00) % 28 ? '을' : '를';

// ── 준비 ─────────────────────────────────────
const TEST = C.test === true;                       // 시험판(주소가 정해지기 전 집에서 써 보는 판)
const asked = new URLSearchParams(location.search).get('date');
let sim = isIso(asked) ? asked : '';                // ?date=2027-01-04 로 그날 화면을 미리 봅니다(기록은 따로).
const getToday = () => sim || seoulToday();
let today = getToday();
const area = (() => { try { return window.localStorage; } catch { return null; } })() || { getItem() { throw new Error('no storage'); }, setItem() { throw new Error('no storage'); } };
let store = new Store(area, { sim: !!sim });
const book = () => store.book(today);
const trial = () => phase(today) === 'before';
const famTrial = () => today < C.family.start;

const ua = navigator.userAgent;
const isIOS = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
const isAndroid = /Android/.test(ua);
const isKakao = /KAKAOTALK/i.test(ua);
const NO_FILE = '이 화면에서는 파일로 보관할 수 없습니다. 글로 복사해 두세요. 파일로 보관하기는 정식 앱에서 됩니다.';
const inApp = !TEST && (isKakao || /NAVER\(inapp|Instagram|FBAN|FBAV|Line\//i.test(ua));
const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
let installEvent = null;
const view = { seg: 'month', month: '', sched: '', more: 30, open: '', day: '', cal: '', lines: 0, study: '', who: 0 };
const setHash = h => { try { history.replaceState(null, '', location.pathname + location.search + h); } catch { /* 주소 표시만 생략 */ } };

// ── 작은 조각 ────────────────────────────────
const refText = w => esc(w.ref).replace(/\d+:\S+/g, '<span class="nb">$&</span>');  // 장과 절이 두 줄로 갈라지지 않게
const ext = 'target="_blank" rel="noopener"';
const readLink = p => `<a class="btn fill wide" href="${esc(bibleUrl(p))}" ${ext}>${icon.book}<span>본문 읽기</span></a>`;
const readBtn = p => book().read[p.id]
  ? `<button class="btn done-mark wide" data-act="read" data-id="${p.id}" aria-pressed="true"><span class="stamp">${icon.check}</span><span>읽었습니다</span></button>`
  : `<button class="btn wide" data-act="read" data-id="${p.id}" aria-pressed="false">${icon.check}<span>읽었어요</span></button>`;
// 합쳐져서 한도보다 길어진 글도 잘리지 않도록, 적는 칸의 한도를 지금 글의 길이까지 늘립니다.
const room = (max, t) => `maxlength="${Math.max(max, String(t || '').length)}"`;
const KEPT = '이 휴대폰에만 저장됩니다.';
const saved = `<p class="small soft" data-saved aria-live="polite">${KEPT}</p>`;
// data-save 안의 글은 쓰는 동안 저절로 저장합니다(아래 SAVE).
const PROMPTS = ['하나님은 어떤 분이신가요?', '마음에 남은 말씀은 무엇인가요?', '오늘 순종할 한 가지', '한 줄 기도'];
function noteBox(p) {
  const list = book().study[p.id] || [], n = list.filter(Boolean).length;
  return `<div class="notebox" data-save="note" data-key="${p.id}"><label for="note-${p.id}">한 줄 묵상</label><textarea id="note-${p.id}" ${room(NOTE_MAX, book().notes[p.id])} placeholder="마음에 남은 말씀이나 기도를 적어 보세요.">${esc(book().notes[p.id] || '')}</textarea>${saved}</div>
  <details class="study" data-study data-id="${p.id}" ${view.study === p.id ? 'open' : ''}><summary><span>묵상 노트</span><span class="n">${n ? `${n}칸 적음` : ''}</span>${icon.down}</summary><div class="in" data-save="study" data-key="${p.id}"><p class="soft small">적고 싶은 칸만 적으셔도 됩니다.</p>${PROMPTS.map((q, i) => `<label for="study-${p.id}-${i}">${q}</label><textarea class="grow1" rows="2" id="study-${p.id}-${i}" ${room(STUDY_MAX, list[i])}>${esc(list[i] || '')}</textarea>`).join('')}${saved}</div></details>`;
}
const oldLink = p => `<p class="small soft gap">본문 화면에 안내 창이 뜨면 × 표를 눌러 닫으시면 됩니다. 화면이 열리지 않으면 <a href="${esc(bibleOldUrl(p))}" ${ext}>다른 성경 화면</a>으로 보세요.</p>`;
const progress = () => `<div class="progress"><span>${trial() ? '연습' : '지금까지'}</span><b>${readCount(book().read)}장</b><span>${TOTAL}장 가운데</span></div>`;
const md = iso => `${+iso.slice(5, 7)}/${+iso.slice(8)}`;
const range = e => e[1] ? `${md(e[0])}~${e[0].slice(0, 7) === e[1].slice(0, 7) ? +e[1].slice(8) : md(e[1])}` : shortDay(e[0]);
const eventRow = e => `<li class="line-item ${(e[1] || e[0]) < today ? 'past' : ''}"><span class="when">${range(e)}</span><span class="grow"><strong>${esc(e[2])}</strong><span class="kind">${esc([e[3], e[4]].filter(Boolean).join(' · '))}</span></span></li>`;
const mottoCard = iso => {
  const m = +iso.slice(0, 4) === C.reading.year ? C.motto.months[+iso.slice(5, 7) - 1] : null;
  if (!m) return `<section class="card"><p class="soft">2027년 표어</p><p class="motto">${esc(C.motto.year.text)}</p><p class="soft small gap">${refText(C.motto.year)}</p></section>`;
  const [code, ch] = m[2].split('.');
  return `<section class="card"><p class="soft">${+iso.slice(5, 7)}월 표어</p><p class="motto">${esc(m[0])}</p><a class="more" href="${esc(C.bible.main(code, ch))}" ${ext}>${esc(m[1])} 말씀 보기</a></section>`;
};

const verseCard = iso => {
  const m = +iso.slice(0, 4) === C.reading.year ? C.motto.months[+iso.slice(5, 7) - 1] : null;
  if (!m) return `<h2>교회 표어</h2>${mottoCard(iso)}`;
  const [code, ch] = m[2].split('.');
  return `<h2>이달의 말씀</h2><section class="card"><p class="motto">${esc(m[1])}</p><p class="soft gap">${+iso.slice(5, 7)}월 표어 · ${esc(m[0])}</p><a class="more" href="${esc(C.bible.main(code, ch))}" ${ext}>말씀 찾아 읽기</a></section>`;
};

// ── 오늘 ─────────────────────────────────────
function hero({ label, big, mid, why }) {
  return `<section class="dawn"><div class="words"><p class="date">${+today.slice(0, 4)}년 ${fullDay(today)}</p><p class="label">${label}</p><h1 class="big ${mid ? 'mid' : ''}">${big}</h1>${why ? `<p class="why">${why}</p>` : ''}</div>${sunrise(readCount(book().read) / TOTAL)}${progress()}</section>`;
}
function screenToday() {
  const ph = phase(today), b = book(), gone = missed(b.read, today), n = readCount(b.read);
  let top = '';
  if (ph === 'before') {
    const d = diffDays(today, C.reading.start), p = PLAN[0];
    top = hero({ label: '신약성경 함께 읽기', big: d === 1 ? '내일 시작합니다' : `시작까지 ${d}일`, why: `${C.reading.year}년 ${fullDay(C.reading.start)}, ${title(p)}부터 온 교회가 하루 한 장씩 읽습니다.` })
      + `<h2>미리 해 보기</h2><section class="card"><p>단추를 눌러 연습해 보세요. 연습한 기록과 묵상은 <strong>${monthDay(C.reading.start)}이 되면 깨끗이 지워집니다.</strong></p><p class="motto gap">${title(p)}</p><div class="actions">${readLink(p)}${readBtn(p)}</div>${oldLink(p)}${noteBox(p)}</section>`;
  } else if (ph === 'day') {
    const p = PLAN.find(x => x.date === today);
    top = hero({ label: '오늘 읽을 말씀', big: title(p), why: b.read[p.id] ? '오늘 말씀을 읽으셨습니다. 말씀과 함께 평안한 하루 보내세요.' : '' })
      + `<div class="actions">${readLink(p)}${readBtn(p)}</div>${oldLink(p)}<section class="card gap">${noteBox(p)}</section>`;
  } else if (ph === 'weekend') {
    const next = PLAN.find(x => x.date > today);
    top = hero({ label: weekday(today) ? '토요일' : '주일', big: gone.length ? '못 읽은 말씀을 천천히 읽는 날' : '말씀 안에서 쉬는 날', mid: true, why: gone.length ? '' : '이번 주까지의 말씀을 모두 읽으셨습니다.' })
      + (next ? `<p class="gap soft">다음 말씀은 ${fullDay(next.date)}, ${title(next)}입니다.</p>` : '');
  } else {
    const left = TOTAL - n;
    top = hero({ label: '신약성경 함께 읽기', big: !n ? '지금 시작하셔도 좋습니다' : left ? '한 해 동안 수고하셨습니다' : '신약성경을 모두 읽으셨습니다', mid: true, why: !n ? '읽기표는 그대로 있습니다. 마태복음 1장부터 천천히 읽어 보세요.' : left ? `${n}장을 읽으셨습니다. 남은 ${left}장은 지금부터 천천히 이어 읽으셔도 좋습니다.` : '마태복음 1장부터 요한계시록 22장까지, 말씀과 함께 걸어오신 한 해를 축하드립니다.' });
  }
  const notes = C.notices.filter(x => x.from <= today && today <= x.to).map(x => `<section class="card gap"><h3>${esc(x.title)}</h3><p>${esc(x.text)}</p>${x.list ? `<ul class="gap">${x.list.map(([when, name, time]) => `<li class="line-item"><span class="when">${esc(when)}</span><span class="grow"><strong>${esc(name)}</strong><span class="kind">${esc(time)}</span></span></li>`).join('')}</ul>` : ''}${x.more ? `<p class="soft small gap">${esc(x.more)}</p>` : ''}</section>`).join('');
  const late = gone.length ? `<section class="card gap"><h3>아직 읽지 않은 말씀 ${gone.length}장</h3><p class="soft">${ph === 'day' ? '오늘 말씀부터 읽고, 시간이 날 때 한 장씩 읽으시면 됩니다.' : '한 장씩 천천히 읽으시면 됩니다.'}</p>${ph === 'weekend' ? `<ul class="gap">${gone.slice(0, 3).map(missRow).join('')}</ul>` : ''}<a class="more" href="#table-left">모아서 보기</a></section>` : '';
  const soon = scheduleNext(today, 3);
  return `${spoonCard()}${top}${familyCard()}${nanumCard()}${quietRow()}${notes}${late}${installCard()}${verseCard(today)}${soon.length ? `<h2>다가오는 일정</h2><section class="card"><ul>${soon.map(eventRow).join('')}</ul><a class="more" href="#schedule">일정 모두 보기</a></section>` : ''}`;
}
function familyCard() {
  const w = familyWeek(today);
  if (w) {
    const on = (store.fam(today)[w.n] || {}).on;
    return `<h2>가정예배</h2><section class="card"><p class="soft">${w.n}주</p><p class="motto">${esc(w.title)}</p><p class="soft">${refText(w)}</p>${on ? `<p class="gap did"><span class="stamp">${icon.check}</span>${monthDay(on)}에 드리셨습니다</p>` : ''}<a class="btn wide gap" href="#family-${w.n}">${icon.family}<span>${on ? '다시 펼치기' : '가정예배 펼치기'}</span></a><a class="more" href="#family">다른 주 고르기</a></section>`;
  }
  if (famTrial()) return `<h2>가정예배</h2><section class="card"><p>한 주에 한 번, 집에서 드리는 짧은 예배를 ${C.family.weeks}주 동안 담았습니다.</p><a class="more" href="#family">미리 살펴보기</a></section>`;
  return `<h2>가정예배</h2><section class="card"><p>${C.family.weeks}주의 가정예배가 모두 그대로 있습니다. 언제든 다시 펼쳐 드리셔도 좋습니다.</p><a class="more" href="#family">모아 보기</a></section>`;
}
const quietRow = () => `<nav class="quiet" aria-label="나의 기록">${[['table-notes', 'note', '묵상'], ['thanks', 'thanks', '감사'], ['pray', 'pray', '기도']].map(([h, i, t]) => `<a href="#${h}">${icon[i]}<span>${t}</span></a>`).join('')}</nav>`;
function installCard() {
  if (TEST || standalone() || inApp || sim || store.data.seen.install) return '';
  const why = isIOS ? '아이폰은 홈 화면에 추가해야 기록이 오래 보관됩니다. 추가하기 전에 남긴 기록은 새 아이콘으로 옮겨지지 않으니, 먼저 추가해 주세요.' : '홈 화면에 추가하면 다음부터 아이콘을 눌러 바로 열 수 있습니다.';
  return `<section class="card gap"><h3>홈 화면에 추가하기</h3><p>${why}</p><div class="row gap"><button class="btn" data-act="install">추가하는 방법</button>${isIOS ? '' : '<button class="btn plain" data-act="install-later">나중에</button>'}</div></section>`;
}

// ── 읽기표 ───────────────────────────────────
const MONTHS = [...new Set(PLAN.map(p => p.date.slice(0, 7)))];
const SEG = [['month', '월별'], ['book', '권별'], ['left', '남은 말씀'], ['notes', '묵상']];
function cell(p, byBook) {
  const b = book(), on = !!b.read[p.id], note = b.notes[p.id] || b.study[p.id];
  return `<button class="cell ${p.date === today ? 'today' : ''} ${note ? 'note' : ''}" data-act="cell" data-id="${p.id}" aria-pressed="${on}" aria-label="${monthDay(p.date)} ${title(p)}${note ? ', 묵상 있음' : ''}">${byBook ? `<span class="c">${p.chapter}장</span><span class="d">${md(p.date)}</span>` : `<span class="d">${+p.date.slice(8)}일</span><span class="c">${p.short} ${p.chapter}</span>`}</button>`;
}
function missRow(p) {
  return `<li class="line-item"><button class="textbtn grow" data-act="open" data-id="${p.id}"><strong>${title(p)}</strong><span class="small soft">${shortDay(p.date)} 말씀 · 본문 보기</span></button><button class="markbtn" data-act="read" data-id="${p.id}" aria-label="${title(p)} 읽었어요">읽었어요</button></li>`;
}
function screenTable(sub) {
  if (SEG.some(s => s[0] === sub)) view.seg = sub;
  const seg = `<div class="seg" role="group" aria-label="보는 방법">${SEG.map(([k, t]) => `<button data-act="seg" data-k="${k}" aria-pressed="${view.seg === k}">${t}</button>`).join('')}</div>`;
  return `<h1 class="page-title">신약성경 읽기표</h1>${trial() ? `<p class="bar flat">지금은 연습 기간입니다. 여기서 누른 표시는 ${monthDay(C.reading.start)}에 지워집니다.</p>` : ''}${seg}<div id="seg">${segBody()}</div>`;
}
function segBody() {
  const b = book();
  if (view.seg === 'month') {
    if (!view.month) view.month = MONTHS.includes(today.slice(0, 7)) ? today.slice(0, 7) : today < C.reading.start ? MONTHS[0] : MONTHS[MONTHS.length - 1];
    const i = MONTHS.indexOf(view.month), list = PLAN.filter(p => p.date.startsWith(view.month)), n = list.filter(p => b.read[p.id]).length;
    return `<div class="monthbar"><button data-act="month" data-k="${MONTHS[i - 1] || ''}" ${i ? '' : 'disabled'} aria-label="이전 달">${icon.left}</button><div><h2>${+view.month.slice(5)}월</h2><p class="soft small">${list.length}장 가운데 ${n}장</p></div><button data-act="month" data-k="${MONTHS[i + 1] || ''}" ${i < MONTHS.length - 1 ? '' : 'disabled'} aria-label="다음 달">${icon.right}</button></div>
    <div class="grid">${[1, 2, 3, 4, 5].map(d => `<span class="wd">${WEEK[d]}</span>`).join('')}${'<span class="cell off"></span>'.repeat(weekday(list[0].date) - 1)}${list.map(p => cell(p)).join('')}</div>
    <p class="legend small soft"><span><i class="l1"></i>읽은 말씀</span><span><i class="l2"></i>오늘</span><span><i class="l3"></i>묵상 있음</span></p><p class="soft small gap">칸을 누르면 읽음으로 표시되고, 한 번 더 누르면 지워집니다. 토요일과 주일은 못 읽은 말씀을 읽는 날입니다.</p>`;
  }
  if (view.seg === 'book') {
    const open = view.open || (PLAN.find(p => p.date >= today) || PLAN[0]).code;
    return `<div class="gap">${BOOKS.map(([code, , name, , total]) => {
      const list = PLAN.filter(p => p.code === code), n = list.filter(p => b.read[p.id]).length;
      return `<details data-book="${code}" ${open === code ? 'open' : ''}><summary><span>${name}</span><span class="n ${n === total ? 'full' : ''}">${n === total ? '다 읽음' : `${n} / ${total}장`}</span>${icon.down}</summary><div class="in"><div class="grid">${list.map(p => cell(p, true)).join('')}</div></div></details>`;
    }).join('')}</div>`;
  }
  if (view.seg === 'left') {
    const list = phase(today) === 'after' ? unread(b.read) : missed(b.read, today);
    if (!list.length) return `<div class="empty"><p class="motto">${trial() ? '아직 시작 전입니다' : '남은 말씀이 없습니다'}</p><p class="soft">${trial() ? '읽기를 시작하면 못 읽은 날의 말씀이 여기에 모입니다.' : '지금까지의 말씀을 모두 읽으셨습니다.'}</p></div>`;
    return `<p class="gap">아직 읽지 않은 말씀이 <strong>${list.length}장</strong> 있습니다. ${phase(today) === 'after' ? '한 장씩 천천히 채워 가세요.' : '늦게 시작하셨어도 괜찮습니다. 오늘 말씀부터 읽고, 여기 있는 말씀은 한 장씩 채워 가세요.'}</p><section class="card gap"><ul>${list.slice(0, view.more).map(missRow).join('')}</ul>${list.length > view.more ? '<button class="btn plain wide gap" data-act="more">더 보기</button>' : ''}</section>`;
  }
  const list = PLAN.filter(p => b.notes[p.id] || b.study[p.id]);
  if (!list.length) return '<div class="empty"><p class="motto">아직 적은 묵상이 없습니다</p><p class="soft">오늘 화면에서 묵상을 적으면 여기에 모입니다.</p></div>';
  return `<section class="card gap"><ul>${list.map(p => `<li class="line-item"><button class="textbtn" data-act="open" data-id="${p.id}"><span class="small soft">${title(p)} · ${shortDay(p.date)}</span>${b.notes[p.id] ? `<strong class="pre">${esc(b.notes[p.id])}</strong>` : ''}${(b.study[p.id] || []).map((t, i) => t ? `<span class="qa"><span class="small soft">${PROMPTS[i]}</span><span class="pre">${esc(t)}</span></span>` : '').join('')}</button></li>`).join('')}</ul></section>`;
}

// ── 말씀 듣기 ────────────────────────────────
function screenListen() {
  const src = `https://www.youtube-nocookie.com/embed/videoseries?list=${C.youtube.playlist}&playsinline=1&rel=0&hl=ko`;
  const player = TEST
    ? `<a class="dawn listen-card" href="${esc(C.youtube.channel)}" ${ext}><span class="words"><span class="label">영일만교회 유튜브</span><span class="big mid">주일 말씀 다시 듣기</span><span class="why">누르면 유튜브에서 가장 최근 설교부터 볼 수 있습니다.</span></span>${sunrise(0.75)}</a>`
    : `<p class="soft">가장 최근에 올라온 설교가 먼저 나옵니다. 가운데 재생 단추를 눌러 주세요.</p><div class="video gap">${navigator.onLine ? `<iframe src="${esc(src)}" title="${esc(C.church)} 설교 영상" allow="encrypted-media; picture-in-picture; fullscreen" referrerpolicy="strict-origin-when-cross-origin"></iframe>` : '<p class="off">인터넷에 연결되면 설교 영상이 나옵니다.</p>'}</div>`;
  return `<h1 class="page-title">말씀 듣기</h1>${player}
  <a class="btn fill wide gap" href="${esc(C.youtube.channel)}" ${ext}>${icon.listen}<span>유튜브에서 지난 설교 보기</span></a>
  <p class="soft small gap">영상을 볼 때는 데이터가 많이 쓰일 수 있습니다. 와이파이를 켜고 보시면 좋습니다.</p>
  <h2>설교 노트</h2><section class="card"><p>설교를 들으며 마음에 남은 말씀을 적어 둘 수 있습니다.</p><div class="row gap"><button class="btn" data-act="sermon-new">${icon.pen}<span>새로 적기</span></button><a class="btn plain" href="#sermons">적은 노트 보기</a></div></section>
  <h2>라디오 방송 설교</h2><section class="card"><h3>${esc(C.radio.title)}</h3><p>${esc(C.radio.time)}</p><p>${esc(C.radio.place)}</p><p class="soft gap">${esc(C.radio.text)}</p></section>`;
}

// ── 은혜 한 스푼 ─────────────────────────────
const CLIPS = SPOON.list.map(([id, on, title, sec]) => ({ id, on, title, sec }));
const clipUrl = c => `https://www.youtube.com/shorts/${c.id}`;
const clipLong = c => [Math.floor(c.sec / 60) ? `${Math.floor(c.sec / 60)}분` : '', c.sec % 60 ? `${c.sec % 60}초` : ''].filter(Boolean).join(' ');
const clipDay = c => `<span class="nb">${c.on.slice(0, 4)}년</span> <span class="nb">${monthDay(c.on)}</span>`;
// 시험판에서는 앱 안에서 영상을 틀 수 없어 유튜브로 바로 갑니다.
const clipRow = (c, day = true) => `<a class="clip" ${TEST ? `href="${esc(clipUrl(c))}" ${ext}` : `href="#spoon-${c.id}"`}><span class="pic"><img src="${esc(SPOON.pics ? SPOON.pics[c.id] : `img/spoon/${c.id}.jpg`)}" width="312" height="312" alt=""><i>${icon.play}</i></span><span class="grow"><strong>${esc(c.title)}</strong>${day ? `<span class="kind">${clipDay(c)}</span>` : ''}<span class="kind">${clipLong(c)}</span></span></a>`;
// 오늘 화면의 맨 위. 처음 들어온 분도 바로 볼 수 있게 가장 새 영상 하나를 보입니다.
function spoonCard() {
  return CLIPS.length ? `<section class="card spoon"><h2>${icon.spoon}<span>은혜 한 스푼</span></h2>${clipRow(CLIPS[0], false)}<a class="btn wide" href="#spoon">은혜 한 스푼 모두 보기</a></section>` : '';
}
function screenSpoon() {
  return `<h1 class="page-title">은혜 한 스푼</h1><p>성경 속 그날, 그 사람의 이야기를 짧은 영상으로 들려드립니다. ${TEST ? '누르면 유튜브에서 볼 수 있습니다.' : '보고 싶은 영상을 눌러 주세요.'}</p>
  <section class="card list gap"><ul>${CLIPS.map(c => `<li>${clipRow(c)}</li>`).join('')}</ul></section>
  <a class="btn wide gap" href="${esc(SPOON.shorts)}" ${ext}>${icon.listen}<span>유튜브에서 모두 보기</span></a>
  <p class="soft small gap">영상을 볼 때는 데이터가 많이 쓰일 수 있습니다. 와이파이를 켜고 보시면 좋습니다.</p>`;
}
// 영상 창: 주소가 #spoon-<번호> 인 동안 열려 있어, 휴대폰의 뒤로 가기로도 닫힙니다. 닫으면 영상을 통째로 치워 소리가 남지 않습니다.
const player = $('#player');
const clipNow = () => TEST ? undefined : CLIPS.find(c => location.hash === `#spoon-${c.id}`);
let playing = '', last = '', stepped = false;
function play() {
  const c = clipNow(); if (!c) { stopPlay(); last = ''; return; }
  if (playing === c.id && player.open) return;
  const on = navigator.onLine; playing = on ? c.id : ''; last = c.id; hush(); document.title = `은혜 한 스푼 · ${C.name}`;
  player.innerHTML = `<div class="bar1"><h2 id="player-title">${esc(c.title)}</h2><button class="btn" data-act="play-close" autofocus>${icon.close}<span>닫기</span></button></div>
  <div class="tall"><p>${on ? '영상을 불러오고 있습니다.' : '인터넷에 연결되면 영상을 볼 수 있습니다.'}</p>${on ? `<iframe src="https://www.youtube-nocookie.com/embed/${c.id}?autoplay=1&amp;playsinline=1&amp;rel=0&amp;hl=ko" title="${esc(c.title)}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>` : ''}</div>
  <p class="bar2"><span>영상이 나오지 않으면</span> <a href="${esc(clipUrl(c))}" ${ext}>유튜브에서 보기</a></p>`;
  if (!player.open) player.showModal();
}
function stopPlay() { playing = ''; player.innerHTML = ''; if (player.open) player.close(); }
// 누른 카드로 손가락(초점)을 돌려놓습니다.
function backToClip() { const a = $(`#main .clip[href="#spoon-${last}"]`); last = ''; if (a) a.focus({ preventScroll: true }); }
player.addEventListener('close', () => {
  if (player.open) return;
  stopPlay(); if (!clipNow()) return;
  // 앱 안에서 눌러 열었으면 보던 화면으로, 주소로 바로 열었으면 모아 보기로 돌아갑니다.
  if (stepped) history.back(); else { setHash('#spoon'); shown = location.hash; backToClip(); }
});

// ── 가정예배 ─────────────────────────────────
const draftLine = () => TEST && FAMILY.draft ? '<p class="soft small draft">목사님 검토 전 초안</p>' : '';
const famNote = () => famTrial() ? `<p class="bar flat">지금은 미리 보는 기간입니다. '드렸어요' 표시와 '우리 집 한 줄'은 앱을 정식으로 시작할 때 지워집니다.</p>` : '';
function familyBtn(w) {
  const on = (store.fam(today)[w.n] || {}).on;
  return on ? `<button class="btn done-mark wide" data-act="family" data-id="${w.n}" aria-pressed="true"><span class="stamp">${icon.check}</span><span>${monthDay(on)}에 드렸습니다</span></button>`
    : `<button class="btn fill wide" data-act="family" data-id="${w.n}" aria-pressed="false">${icon.check}<span>드렸어요</span></button>`;
}
function screenFamily(sub) {
  const w = WEEKS.find(x => String(x.n) === sub);
  if (w) return familyPage(w);
  const f = store.fam(today), did = list => list.filter(x => (f[x.n] || {}).on).length, cur = familyWeek(today);
  const row = x => {
    const me = f[x.n] || {}, kind = [refText(x), me.note ? '적은 글 있음' : ''].filter(Boolean).join(' · ');
    return `<li><a class="week ${x === cur ? 'now' : ''}" href="#family-${x.n}"><span class="when">${x.n}주</span><span class="grow"><strong>${esc(x.title)}</strong><span class="kind">${kind}</span></span>${me.on ? `<span class="stamp" role="img" aria-label="드렸습니다">${icon.check}</span>` : ''}</a></li>`;
  };
  const group = list => {
    const k = did(list), all = k === list.length;
    return `<details ${list.includes(cur || WEEKS[0]) ? 'open' : ''}><summary><span>${list[0].n}~${list[list.length - 1].n}주</span><span class="n ${all ? 'full' : ''}">${all ? '모두 드림' : `${k} / ${list.length}주`}</span>${icon.down}</summary><div class="in"><ul>${list.map(row).join('')}</ul></div></details>`;
  };
  return `<h1 class="page-title">가정예배</h1>${draftLine()}<p>한 주에 한 번, 집에서 10분쯤 드리는 예배입니다. 혼자 드리셔도 좋고, 멀리 있는 가족과 전화로 함께 드리셔도 좋습니다. 요일은 우리 집에 맞게 정하시면 됩니다.</p>${famNote()}<p class="count"><b>${did(WEEKS)}</b> / ${C.family.weeks}주 드렸습니다</p>
  ${cur ? `<a class="btn fill wide" href="#family-${cur.n}">${icon.family}<span>${cur.n}주 가정예배 펼치기</span></a>` : ''}${links([['home', 'pray', '우리 가족 기도', homeLine()]])}<div class="gap">${[0, 13, 26, 39].map(i => group(WEEKS.slice(i, i + 13))).join('')}</div>`;
}
function familyPage(w) {
  const i = WEEKS.indexOf(w), prev = WEEKS[i - 1], next = WEEKS[i + 1], note = (store.fam(today)[w.n] || {}).note || '';
  const part = (name, body) => `<section class="part"><h2>${name}</h2>${body}</section>`, para = t => `<p>${esc(t)}</p>`;
  return `<a class="more back" href="#family">${icon.left}<span>52주 모아 보기</span></a><p class="soft">${w.n}주</p><h1 class="page-title tight">${esc(w.title)}</h1>${draftLine()}${famNote()}${w.note ? `<details class="guide"><summary><span>인도하시는 분께</span><span class="n"></span>${icon.down}</summary><div class="in">${para(w.note)}</div></details>` : ''}<article class="worship">
  ${part('여는 말', `<div class="read">${para(w.open)}</div>`)}${w.hymn ? part('찬송', `<p><strong>새찬송가 ${esc(w.hymn[0])}장</strong> ${esc(w.hymn[1])}</p>`) : ''}
  ${part('말씀 읽기', `<p><strong>${refText(w)}</strong></p><a class="btn wide gap" href="${esc(familyUrl(w))}" ${ext}>${icon.book}<span>본문 펼치기</span></a><p class="soft small gap">${w.ch}${w.code === 'PSA' ? '편' : '장'}이 열리면 ${w.v[0]}절부터 ${w.v[1]}절까지 읽어 주세요. 인터넷이 안 될 때는 성경책을 펴 주세요.</p>`)}
  ${part('말씀 나누기', `<div class="read">${w.message.map(para).join('')}</div>`)}
  ${part('함께 이야기하기', `<ol class="ask read">${w.ask.map(q => `<li><span>${esc(q)}</span></li>`).join('')}</ol>`)}
  ${part('우리 가족 기도', homeBody(true))}
  ${part('이번 주에 해 볼 일', `<div class="read">${para(w.doing)}</div>`)}${part('마치는 기도', `<div class="read">${para(w.pray)}</div>`)}</article>
  <div class="gap">${familyBtn(w)}</div><section class="card gap"><div class="notebox first" data-save="family" data-key="${w.n}"><label for="fam-${w.n}">우리 집 한 줄</label><textarea id="fam-${w.n}" ${room(NOTE_MAX, note)} placeholder="함께 나눈 이야기를 적어 두세요.">${esc(note)}</textarea>${saved}</div></section>
  <div class="turn gap">${prev ? `<a class="btn plain" href="#family-${prev.n}">${icon.left}<span>앞 주</span></a>` : '<span></span>'}${next ? `<a class="btn plain" href="#family-${next.n}"><span>다음 주</span>${icon.right}</a>` : ''}</div>`;
}

// 우리 가족 기도: 기도수첩과 따로 둡니다. 휴대폰을 돌려 보아도 혼자 적은 기도는 보이지 않습니다.
const askOf = (id, done = false) => store.data.asks.filter(x => x.who === id && !!x.done === done);
const homeLine = () => { const n = store.data.people.length; return n ? `가족 ${n}명 · 기도 제목 ${store.data.asks.filter(x => !x.done).length}개` : '함께 앉아 기도 제목을 나눕니다'; };
function homeBody(inside) {
  const list = store.data.people, yes = store.data.asks.filter(x => x.done).length;
  const item = x => `<li class="line-item"><button class="textbtn" data-act="ask-edit" data-id="${x.id}" aria-label="${esc(x.text)}, 고치기와 응답 적기"><span class="pre">${esc(x.text)}</span></button>${icon.right}</li>`;
  const items = p => askOf(p.id).length ? `<ul>${askOf(p.id).map(item).join('')}</ul>` : '<p class="soft">아직 적은 기도 제목이 없습니다.</p>';
  // 예배 순서 안에서는 짧게, 따로 연 화면에서는 이름과 차례까지 고칠 수 있게 보여 줍니다.
  const one = p => inside
    ? `<div class="person"><div class="who"><h3>${esc(p.name)}</h3><button class="markbtn" data-act="ask-new" data-id="${p.id}" aria-label="${esc(p.name)} 기도 제목 더하기">더하기</button></div>${items(p)}</div>`
    : `<section class="card person"><div class="who"><h3>${esc(p.name)}</h3><button class="linkbtn" data-act="person" data-id="${p.id}" aria-label="${esc(p.name)} 이름과 차례 고치기">이름·차례</button></div>${items(p)}<button class="btn wide gap" data-act="ask-new" data-id="${p.id}">${icon.plus}<span>기도 제목 더하기</span></button></section>`;
  const top = inside ? '<p class="soft">서로의 기도 제목을 하나씩 들어 보세요. 말하고 싶은 만큼만 나누면 됩니다.</p>' : '';
  return `${top}<p class="small soft">이 휴대폰에만 저장됩니다.</p>${list.length ? `${inside ? `<section class="card gap">${list.map(one).join('')}</section>` : `<p class="small soft">적은 글을 누르면 고치거나 응답을 적을 수 있습니다.</p><div class="gap">${list.map(one).join('')}</div>`}<button class="btn fill wide gap" data-act="pray-together">${icon.pray}<span>함께 기도하기</span></button>` : '<p class="gap">엄마, 할머니, 민준처럼 집에서 부르는 이름을 적으면 됩니다. 혼자이시면 내 이름 하나만 적으셔도 좋습니다.</p>'}<button class="btn ${list.length ? 'plain' : 'fill'} wide gap" data-act="person-new">${icon.plus}<span>가족 더하기</span></button>${inside && list.length ? `<a class="more" href="#home">가족에게 보내기${yes ? ', 응답받은 기도 보기' : ''}</a>` : ''}`;
}
function screenHome() {
  const name = id => (store.data.people.find(x => x.id === id) || {}).name || '', yes = store.data.asks.filter(x => x.done).sort(newest('done'));
  return `<a class="more back" href="#family">${icon.left}<span>가정예배</span></a><h1 class="page-title tight">우리 가족 기도</h1><p>가족이 함께 보며 기도 제목을 나누는 자리입니다. 혼자 적는 기도수첩의 글은 여기에 나오지 않습니다.</p>${homeBody()}
  ${yes.length ? `<h2>함께 감사드려요</h2><section class="card"><ul>${yes.map(x => `<li class="line-item"><button class="textbtn" data-act="pray-yes" data-id="${x.id}"><span class="small soft">${esc(name(x.who))} · ${dated(x.done)} 응답</span><strong class="pre">${esc(x.text)}</strong>${x.answer ? `<span class="pre">${esc(x.answer)}</span>` : ''}</button></li>`).join('')}</ul></section>` : ''}
  <h2>멀리 있는 가족과 나누기</h2><section class="card"><p>고른 기도 제목만 글로 만들어 ${TEST ? '복사합니다' : '보냅니다'}. 앱이 스스로 보내는 일은 없습니다. 가족의 휴대폰과 저절로 이어지지는 않습니다.</p>${store.data.asks.some(x => !x.done) ? '<button class="btn wide gap" data-act="send">가족에게 보내기</button>' : ''}<button class="btn plain wide gap" data-act="receive">받은 기도 제목 넣기</button></section>`;
}
function personSheet(id) {
  const l = store.data.people, i = l.findIndex(x => x.id === id), x = l[i];
  openSheet(`<h2>${x ? '이름과 차례 고치기' : '가족 더하기'}</h2><div class="form" data-save="person" data-key="${id}"><label for="p-name">집에서 부르는 이름</label><input type="text" id="p-name" ${room(NAME_MAX, x && x.name)} autocomplete="off" placeholder="예: 할머니" value="${esc(x ? x.name : '')}">${saved}</div><div class="stack">${x && l.length > 1 ? `<div class="turn"><button class="btn" data-act="shift" data-id="${id}" data-k="-1" ${i ? '' : 'disabled'}>앞으로</button><button class="btn" data-act="shift" data-id="${id}" data-k="1" ${i < l.length - 1 ? '' : 'disabled'}>뒤로</button></div><p class="soft small" aria-live="polite">${l.length}명 가운데 ${i + 1}번째입니다.</p>` : ''}<button class="btn fill wide" data-act="close">다 적었어요</button>${x ? dropBtn('people', id, '이 이름 지우기') : ''}</div>`);
  if (!x) $('#p-name').focus();
}
let asking = '';
function askSheet(id, who) {
  const x = find('asks', id); asking = x ? x.who : who; const p = find('people', asking); if (!p) return;
  openSheet(`<h2>${esc(p.name)}의 기도 제목</h2><div class="form big" data-save="ask" data-key="${id}"><label for="ask-text">무엇을 위해 함께 기도할까요?</label><textarea class="grow1" id="ask-text" ${room(PRAY_MAX, x && x.text)}>${esc(x ? x.text : '')}</textarea>${saved}</div><div class="stack"><button class="btn fill wide" data-act="close">다 적었어요</button>${x ? `<button class="btn wide" data-act="pray-yes" data-id="${id}">응답받았어요</button>${dropBtn('asks', id, '이 기도 제목 지우기')}` : ''}</div>`);
  if (!x) $('#ask-text').focus();
}
function togetherSheet(i) {
  const l = store.data.people, p = l[i]; if (!p) return; view.who = i;
  const list = askOf(p.id), last = i === l.length - 1;
  openSheet(`<div class="together"><p class="soft" aria-live="polite">${l.length > 1 ? `${l.length}명 가운데 ${i + 1}번째` : '함께 기도하기'}</p><h2>${esc(p.name)}</h2>${list.length ? `<ul>${list.map(x => `<li class="pre">${esc(x.text)}</li>`).join('')}</ul>` : '<p>적어 둔 기도 제목이 없습니다. 오늘 하루의 건강과 평안을 위해 기도해 주세요.</p>'}</div><div class="stack"><div class="turn">${i ? `<button class="btn" data-act="together" data-k="${i - 1}">${icon.left}<span>앞 사람</span></button>` : '<span></span>'}${last ? '' : `<button class="btn fill" data-act="together" data-k="${i + 1}"><span>다음 사람</span>${icon.right}</button>`}</div><button class="btn ${last ? 'fill' : 'plain'} wide" data-act="close">${last ? '기도를 마쳤어요' : '그만하기'}</button></div>`);
}
function sendSheet(msg = '', on = []) {
  const box = x => `<label class="pickrow"><input type="checkbox" value="${x.id}" ${on.includes(x.id) ? 'checked' : ''}><span class="pre">${esc(x.text)}</span></label>`;
  openSheet(`<h2>가족에게 보내기</h2><p>보낼 기도 제목을 골라 주세요. 고른 것만 글로 만듭니다.</p>${store.data.people.filter(p => askOf(p.id).length).map(p => `<fieldset><legend>${esc(p.name)}</legend>${askOf(p.id).map(box).join('')}</fieldset>`).join('')}${msg ? `<p class="bar warn" role="alert">${msg}</p>` : ''}<div class="stack">${!TEST && navigator.share ? '<button class="btn fill wide" data-act="send-go">보내기</button><button class="btn wide" data-act="send-copy">글로 복사하기</button>' : '<button class="btn fill wide" data-act="send-copy">글로 복사하기</button>'}${closeBtn('그만두기')}</div>`);
}
async function send(copy) {
  const on = [...sheet.querySelectorAll('input:checked')].map(x => x.value); if (!on.length) { sendSheet('아직 고른 기도 제목이 없습니다.'); return; }
  const text = shareText(store.data.people.map(p => ({ name: p.name, asks: askOf(p.id).filter(x => on.includes(x.id)).map(x => x.text) })), monthDay(today));
  if (!copy) { try { await navigator.share({ text }); sheet.close(); return; } catch (e) { if (e.name === 'AbortError') return; } }
  copyText(text, '기도 제목을 복사했습니다. 가족에게 보내는 메시지에 붙여 넣으세요.');
}
let received = null;
function receiveSheet(msg = '', text = '') {
  openSheet(`<h2>받은 기도 제목 넣기</h2><p>가족이 보낸 글 전체를 붙여 넣어 주세요.</p><textarea class="codebox gap" id="got" aria-label="받은 글">${esc(text)}</textarea>${msg ? `<p class="bar warn" role="alert">${msg}</p>` : ''}<div class="stack"><button class="btn fill wide" data-act="receive-see">미리 보기</button>${closeBtn('그만두기')}</div>`);
}
function receiveSee() {
  const text = $('#got').value, r = readShared(text), list = store.fresh(r.list), old = r.list.length - list.length;
  if (!r.list.length) { receiveSheet("기도 제목을 찾지 못했습니다. '가족에게 보내기'로 만든 글 전체를 붙여 넣었는지 살펴 주세요.", text.slice(0, 20000)); return; }
  received = list;
  const names = [...new Set(list.map(x => x.name))], odd = [r.cut ? '글의 끝부분이 빠진 것 같습니다. 마지막 기도 제목이 온전한지 살펴 주세요.' : '', r.odd ? `알아보지 못한 줄 ${r.odd}개는 넣지 않습니다.` : ''].filter(Boolean).join(' ');
  openSheet(`<h2>${list.length ? `새 기도 제목 ${list.length}개` : '새로 넣을 것이 없습니다'}</h2>${names.map(n => `<h3 class="gap">${esc(n)}</h3><ul class="dots">${list.filter(x => x.name === n).map(x => `<li>${esc(x.text)}</li>`).join('')}</ul>`).join('')}${old ? `<p class="soft gap">이미 있는 ${old}개는 다시 넣지 않습니다.</p>` : ''}${odd ? `<p class="bar warn" role="alert">${odd}</p>` : ''}<div class="stack">${list.length ? '<button class="btn fill wide" data-act="receive-yes">넣기</button>' : ''}${closeBtn(list.length ? '그만두기' : '닫기')}</div>`);
}

// ── 말씀 나눔 ────────────────────────────────
// 앞날의 나눔지는 그 주일이 되어야 보입니다. 시험판의 예시만 먼저 보여 줍니다.
const nanumList = () => NANUM.weeks.filter(w => w.sample || w.date <= today).sort((a, b) => a.date < b.date ? 1 : -1);
const nanumNow = w => w.sample || diffDays(w.date, today) < 7;
const nanumLink = w => `nanum-${w.date.replace(/-/g, '')}`;
const ASKS = [['open', '마음문 열기'], ['look', '말씀의 은혜 나누기'], ['act', '결단과 적용']];
const asksOf = w => ASKS.filter(([k]) => w[k].length); // 결단과 적용이 따로 없는 주도 있습니다
const verses = t => esc(t).replace(/\d+(?::\d+)?[-·]\d+절?/g, '<span class="nb">$&</span>'); // 54-55절이 두 줄로 갈라지지 않게
const TOGETHER = '주여 한 번 부르고, 공동 기도제목으로 함께 통성기도 후 마무리 기도해 주세요.';
const nanumTag = w => w.draft ? '초안' : w.sample ? '예시' : nanumNow(w) ? '이번 주' : '지난 나눔지';
function nanumCard() {
  const w = nanumList()[0]; if (!w) return '';
  return `<h2>${nanumNow(w) ? '이번 주 말씀 나눔' : '말씀 나눔'}</h2><section class="card"><p class="soft">${nanumNow(w) && !w.sample ? '' : `${nanumTag(w)} · `}${dated(w.date)} 구역모임지</p><p class="motto">${esc(w.title)}</p><p class="soft">${refText(w)}</p><a class="btn wide gap" href="#${nanumLink(w)}">${icon.nanum}<span>나눔지 펼치기</span></a></section>`;
}
function screenNanum(sub) {
  const list = nanumList(), w = list.find(x => nanumLink(x) === `nanum-${sub}`); if (w) return nanumPage(w);
  const row = x => `<li><a class="week ${nanumNow(x) ? 'now' : ''}" href="#${nanumLink(x)}"><span class="when">${md(x.date)}<span class="small soft">${x.date.slice(0, 4)}</span></span><span class="grow"><strong>${esc(x.title)}</strong><span class="kind">${[refText(x), x === list[0] ? nanumTag(x) : '', store.data.nanum[x.date] ? '적은 글 있음' : ''].filter(Boolean).join(' · ')}</span></span>${icon.right}</a></li>`;
  return `<h1 class="page-title">말씀 나눔</h1><p>구역모임지를 구역이나 가정에서 함께 나누는 자리입니다.</p>${list.length ? `<section class="card list gap"><ul>${list.map(row).join('')}</ul></section>` : '<div class="empty"><p class="motto">주일마다 구역모임지가 올라옵니다</p><p class="soft">새 나눔지가 나오면 이 자리와 오늘 화면에서 보실 수 있습니다.</p></div>'}`;
}
const sermonPart = s => `<details class="guide"><summary><span>주일 말씀 요약</span><span class="n"></span>${icon.down}</summary><div class="in read"><p><strong>${esc(s.title)}</strong><br>${refText(s)}</p>${s.parts.map(x => `${x.head ? `<h3>${esc(x.head)}</h3>` : ''}<p>${verses(x.text)}</p>`).join('')}</div></details>`;
function nanumPage(w) {
  const mine = store.data.nanum[w.date] || {}, shown = new Set(asksOf(w).flatMap(([k]) => w[k].map((_, i) => `${k}${i + 1}`))), rest = Object.keys(mine).filter(k => !shown.has(k));
  const part = (name, body) => `<section class="part"><h2>${name}</h2>${body}</section>`;
  const asks = ([k, name]) => part(name, `<div data-save="nanum" data-key="${w.date}" data-part="${k}"><ol class="ask read">${w[k].map((q, i) => `<li><div><label for="n-${k}${i + 1}">${verses(q)}</label><textarea class="grow1" rows="1" id="n-${k}${i + 1}" ${room(STUDY_MAX, mine[`${k}${i + 1}`])} placeholder="내 생각을 적어 보세요.">${esc(mine[`${k}${i + 1}`] || '')}</textarea></div></li>`).join('')}</ol>${saved}</div>`);
  return `<a class="more back" href="#nanum">${icon.left}<span>나눔지 모아 보기</span></a><p class="soft">${nanumTag(w)} · ${w.date.slice(0, 4)}년 ${monthDay(w.date)} 구역모임지</p><h1 class="page-title tight">${esc(w.title)}</h1>${w.draft ? '<p class="soft small draft">목사님 검토 전 초안</p>' : ''}<article class="worship">
  ${part('찬송', `<p><strong>새찬송가 ${esc(w.hymn[0])}장</strong> ${esc(w.hymn[1])}</p>`)}${part('말씀 읽기', `<p><strong>${refText(w)}</strong></p><a class="btn wide gap" href="${esc(C.bible.main(w.code, w.ch))}" ${ext}>${icon.book}<span>본문 펼치기</span></a>`)}
  ${asksOf(w).map(asks).join('')}${rest.length ? part('앞서 적은 글', rest.map(k => `<p class="pre">${esc(mine[k])}</p>`).join('')) : ''}${part('함께 드리는 기도', `${w.prayers ? `<p class="soft lead">${TOGETHER}</p>` : ''}<div class="read">${w.pray.split('\n').map(t => `<p>${esc(t)}</p>`).join('')}</div>`)}${w.sermon ? sermonPart(w.sermon) : ''}${w.prayers ? part('공동 기도제목', `<ol class="ask read wish">${w.prayers.map(x => `<li><div><strong>${esc(x.head)}</strong><p>${esc(x.text)}</p></div></li>`).join('')}</ol><p class="soft">각자의 기도제목도 함께 나눕니다.</p>`) : ''}</article>
  <button class="btn wide gap" data-act="nanum-copy" data-id="${w.date}">나눔지 글로 복사하기</button><p class="soft small gap">내가 적은 글은 복사되지 않고 이 휴대폰에만 있습니다.</p>`;
}
const nanumText = w => [`구역모임지${w.draft ? ' 초안' : ''} (${w.date.slice(0, 4)}년 ${monthDay(w.date)})`, w.title, '', `찬송: 새찬송가 ${w.hymn[0]}장 ${w.hymn[1]}`, `성경: ${w.ref}`, ...asksOf(w).flatMap(([k, name]) => ['', `[${name}]`, ...w[k].map((q, i) => `${i + 1}. ${q}`)]), '', '[함께 드리는 기도]', ...(w.prayers ? [TOGETHER] : []), w.pray, ...(w.sermon ? ['', '[주일 말씀 요약]', w.sermon.title, w.sermon.ref, ...w.sermon.parts.flatMap(x => ['', ...(x.head ? [x.head] : []), x.text])] : []), ...(w.prayers ? ['', '[공동 기도제목]', ...w.prayers.map((x, i) => `${i + 1}. ${x.head} - ${x.text}`)] : [])].join('\n');

// ── 나의 기록 ────────────────────────────────
const links = rows => `<section class="card list"><ul>${rows.map(([h, i, t, d]) => `<li><a class="go" href="#${h}">${icon[i]}<span class="grow"><strong>${t}</strong><span class="kind">${d}</span></span>${icon.right}</a></li>`).join('')}</ul></section>`;
const find = (kind, id) => store.data[kind].find(x => x.id === id);
const dated = iso => `${iso.slice(0, 4) === today.slice(0, 4) ? '' : `${iso.slice(0, 4)}년 `}${monthDay(iso)}`;
const newest = key => (a, b) => a[key] < b[key] ? 1 : a[key] > b[key] ? -1 : b.at - a.at;
const toMy = `<a class="more back" href="#my">${icon.left}<span>나의 기록</span></a>`;
function screenMy() {
  const d = store.data, b = book(), m = PLAN.filter(p => b.notes[p.id] || b.study[p.id]).length, now = d.prayers.filter(x => !x.done).length, yes = d.prayers.length - now, t = Object.keys(d.thanks).length, s = counts(d).nanum;
  return `<h1 class="page-title">나의 기록</h1>${links([
    ['table-notes', 'note', '묵상', m ? `${m}개 장에 적었습니다` : '말씀을 읽고 적은 글이 모입니다'],
    ['thanks', 'thanks', '감사일기', t ? `${t}일 적었습니다` : '하루 한 줄부터 적어 보세요'],
    ['pray', 'pray', '기도수첩', d.prayers.length ? `기도 중 ${now}개${yes ? ` · 응답 ${yes}개` : ''}` : '기도 제목을 적어 두고 기도합니다'],
    ['sermons', 'pen', '설교 노트', d.sermons.length ? `${d.sermons.length}개 적었습니다` : '설교에서 마음에 남은 말씀을 적습니다'], ...(s ? [['nanum', 'nanum', '말씀 나눔', `물음 ${s}개에 적었습니다`]] : [])])}
  <p class="soft gap">여기에 적은 글은 이 휴대폰에만 있습니다. 교회나 다른 사람에게 보내지 않습니다.</p><a class="more" href="#settings-keep">기록을 따로 보관하기</a>`;
}

// 감사일기
function screenThanks() {
  if (!view.day) view.day = today;
  if (!view.cal) view.cal = view.day.slice(0, 7);
  const day = view.day, all = store.data.thanks, list = all[day] || [], m = view.cal, first = m + '-01';
  const show = Math.max(list.length, Math.min(THANKS, Math.max(view.lines, list.length || 1)));
  const lines = Array.from({ length: show }, (_, i) => `<li><span class="no" aria-hidden="true">${i + 1}</span><textarea class="grow1" rows="1" ${room(THANKS_MAX, list[i])} aria-label="감사 ${i + 1}">${esc(list[i] || '')}</textarea></li>`).join('');
  const cells = Array.from({ length: diffDays(first, addDays(first, 32).slice(0, 7) + '-01') }, (_, i) => {
    const d = addDays(first, i), k = (all[d] || []).length;
    return `<button class="day ${d === today ? 'today' : ''} ${k ? 'has' : ''}" data-act="day" data-k="${d}" ${d > today ? 'disabled' : ''} aria-pressed="${d === day}" aria-label="${fullDay(d)}${k ? `, 감사 ${k}줄` : ''}"><span>${i + 1}</span></button>`;
  }).join('');
  const wrote = Object.keys(all).filter(d => d.startsWith(m)).sort().reverse();
  return `${toMy}<h1 class="page-title tight">감사일기</h1><section class="card"><h2 class="day-title">${day === today ? '오늘, ' : ''}${dated(day)} ${dayName(day)}</h2><p class="soft">작은 일이라도 좋습니다. 떠오르는 만큼만 적으세요.</p>
  <div data-save="thanks" data-key="${day}"><ol class="lines">${lines}</ol>${show < THANKS ? `<button class="btn plain wide gap" data-act="line">${icon.plus}<span>한 줄 더 적기</span></button>` : ''}${saved}</div>${day === today ? '' : '<button class="btn wide gap" data-act="day" data-k="">오늘 감사 적기</button>'}</section>
  <div class="monthbar"><button data-act="cal" data-k="-1" aria-label="이전 달">${icon.left}</button><h2>${m.slice(0, 4)}년 ${+m.slice(5)}월</h2><button data-act="cal" data-k="1" ${m >= today.slice(0, 7) ? 'disabled' : ''} aria-label="다음 달">${icon.right}</button></div>
  <div class="cal">${WEEK.map((d, i) => `<span class="wd">${i ? d : '주일'}</span>`).join('')}${'<span></span>'.repeat(weekday(first))}${cells}</div><p class="soft small gap">지난 날짜를 누르면 그날의 감사를 적거나 고칠 수 있습니다. 점은 감사를 적은 날입니다.</p>
  ${wrote.length ? `<h2>${+m.slice(5)}월에 적은 감사</h2><section class="card"><ul>${wrote.map(d => `<li class="line-item"><button class="textbtn" data-act="day" data-k="${d}"><span class="small soft">${shortDay(d)}</span>${all[d].map(t => `<strong class="pre">${esc(t)}</strong>`).join('')}</button></li>`).join('')}</ul></section>` : ''}`;
}

// 기도수첩
function screenPray() {
  const now = store.data.prayers.filter(x => !x.done).sort(newest('on')), yes = store.data.prayers.filter(x => x.done).sort(newest('done'));
  const asking = x => `<section class="card"><p class="pre">${esc(x.text)}</p><p class="soft small gap">${dated(x.on)}부터</p><div class="row gap"><button class="btn" data-act="pray-yes" data-id="${x.id}">응답받았어요</button><button class="btn plain" data-act="pray-edit" data-id="${x.id}">고치기</button></div></section>`;
  const answered = x => `<section class="card"><p class="pre">${esc(x.text)}</p><p class="did gap"><span class="stamp">${icon.check}</span>${dated(x.done)} 응답</p>${x.answer ? `<p class="pre gap">${esc(x.answer)}</p>` : ''}<button class="btn plain wide gap" data-act="pray-yes" data-id="${x.id}">고치기</button></section>`;
  return `${toMy}<h1 class="page-title tight">기도수첩</h1><p class="bar flat">기도 제목은 이 휴대폰에만 있고 아무에게도 보내지 않습니다. 휴대폰을 함께 쓰는 분은 볼 수 있습니다.</p><button class="btn fill wide" data-act="pray-new">${icon.plus}<span>기도 제목 적기</span></button>
  ${now.length ? `<h2>기도 중 ${now.length}개</h2>${now.map(asking).join('')}` : `<div class="empty"><p class="motto">${yes.length ? '기도 중인 제목이 없습니다' : '아직 적은 기도 제목이 없습니다'}</p><p class="soft">가족과 이웃, 나를 위한 기도를 적어 두고 하나씩 기도해 보세요.</p></div>`}${yes.length ? `<h2>응답받은 기도 ${yes.length}개</h2>${yes.map(answered).join('')}` : ''}`;
}
const dropBtn = (k, id, t) => `<button class="btn danger wide" data-act="drop" data-k="${k}" data-id="${id}">${t}</button>`;
function praySheet(id) {
  const x = find('prayers', id);
  openSheet(`<h2>${x ? '기도 제목 고치기' : '기도 제목 적기'}</h2><div class="form" data-save="prayer" data-key="${id}"><label for="pray-text">무엇을 위해 기도할까요?</label><textarea class="grow1" id="pray-text" ${room(PRAY_MAX, x && x.text)}>${esc(x ? x.text : '')}</textarea>${saved}</div><div class="stack"><button class="btn fill wide" data-act="close">다 적었어요</button>${x ? dropBtn('prayers', id, '이 기도 제목 지우기') : ''}</div>`);
  if (!x) $('#pray-text').focus();
}
const kindOf = id => find('asks', id) ? 'asks' : 'prayers';
function answerSheet(id) {
  const kind = kindOf(id); if (!find(kind, id)) return;
  if (!find(kind, id).done) store.put(kind, { ...find(kind, id), done: today });
  const x = find(kind, id);
  openSheet(`<h2>응답받은 기도</h2><p class="pre">${esc(x.text)}</p><div class="form" data-save="answer" data-key="${id}"><label for="done-day">응답받은 날</label><input type="date" id="done-day" value="${x.done}" max="${today}"><label for="done-text">어떻게 응답하셨나요?</label><textarea id="done-text" ${room(THANKS_MAX, x.answer)} placeholder="한 줄로 남겨 두세요. 비워 두셔도 됩니다.">${esc(x.answer || '')}</textarea>${saved}</div><div class="stack"><button class="btn fill wide" data-act="close">다 적었어요</button><button class="btn plain wide" data-act="pray-back" data-id="${id}">아직 기도 중으로 되돌리기</button>${dropBtn(kind, id, '이 기도 제목 지우기')}</div>`);
}

// 설교 노트
function screenSermons() {
  const list = [...store.data.sermons].sort(newest('on'));
  const row = x => `<li class="line-item"><button class="textbtn" data-act="sermon" data-id="${x.id}"><span class="small soft">${dated(x.on)}${x.ref ? ` · ${esc(x.ref)}` : ''}</span><strong>${esc(x.title || '제목 없이 적은 노트')}</strong>${x.text ? `<span class="cut">${esc(x.text)}</span>` : ''}</button></li>`;
  return `${toMy}<h1 class="page-title tight">설교 노트</h1><button class="btn fill wide" data-act="sermon-new">${icon.plus}<span>새로 적기</span></button>${list.length ? `<section class="card gap"><ul>${list.map(row).join('')}</ul></section>` : '<div class="empty"><p class="motto">아직 적은 노트가 없습니다</p><p class="soft">예배를 드리거나 설교 영상을 보며 마음에 남은 말씀을 적어 보세요.</p></div>'}<a class="more" href="#listen">말씀 듣기로 가기</a>`;
}
function sermonSheet(id) {
  const old = find('sermons', id), x = old || { on: today, title: '', ref: '', text: '' };
  openSheet(`<h2>설교 노트</h2><div class="form" data-save="sermon" data-key="${id}"><label for="s-on">날짜</label><input type="date" id="s-on" value="${x.on}"><label for="s-title">설교 제목</label><input type="text" id="s-title" ${room(TITLE_MAX, x.title)} value="${esc(x.title)}"><label for="s-ref">성경 본문</label><input type="text" id="s-ref" ${room(TITLE_MAX, x.ref)} placeholder="예: 누가복음 15장" value="${esc(x.ref)}"><label for="s-text">마음에 남은 말씀</label><textarea class="tall" id="s-text" ${room(SERMON_MAX, x.text)}>${esc(x.text)}</textarea>${saved}</div><div class="stack"><button class="btn fill wide" data-act="close">다 적었어요</button>${old ? dropBtn('sermons', id, '이 노트 지우기') : ''}</div>`);
}

// ── 더보기 ───────────────────────────────────
const screenMore = () => `<h1 class="page-title">더보기</h1>${links([['nanum', 'nanum', '말씀 나눔', '구역모임지로 함께 나눕니다'], ['listen', 'listen', '말씀 듣기', '설교 영상과 라디오 방송'], ['spoon', 'spoon', '은혜 한 스푼', '짧은 영상으로 듣는 성경 이야기'], ['church', 'church', '예배와 교회', '예배 시간, 오시는 길, 연락처'], ['schedule', 'schedule', '교회 일정', '달마다 있는 예배와 모임'], ['settings', 'settings', '설정과 도움말', '글씨 크기, 기록 보관, 홈 화면에 추가']])}`;

// ── 예배와 교회 ──────────────────────────────
const times = rows => `<table class="times"><tbody>${rows.map(r => `<tr><th scope="row">${esc(r[0])}</th><td>${esc(r[1])}<span>${esc(r[2])}</span></td></tr>`).join('')}</tbody></table>`;
function screenChurch() {
  const k = C.contact, w = C.worship;
  return `<h1 class="page-title">예배와 교회</h1><section class="card"><h3>예배 시간</h3>${times(w.main)}</section><section class="card"><h3>교회학교와 청년부</h3>${times(w.school)}</section><section class="card"><h3>교육과 전도 모임</h3>${times(w.group)}</section><p class="soft small gap">${esc(w.basis)}</p>
  <h2>오시는 길</h2><section class="card"><p><strong>${esc(k.address)}</strong></p><p class="soft">우편번호 ${esc(k.zip)}</p><div class="row gap"><a class="btn" href="${esc(k.naver)}" ${ext}>${icon.pin}<span>네이버 지도</span></a><a class="btn" href="${esc(k.kakao)}" ${ext}>${icon.pin}<span>카카오맵</span></a></div></section>
  <h2>연락처</h2><section class="card"><div class="row"><a class="btn fill" href="tel:${k.phone}">${icon.phone}<span>교회 전화<br><span class="num">${k.phone}</span></span></a><a class="btn" href="tel:${k.office}">${icon.phone}<span>교역자실<br><span class="num">${k.office}</span></span></a></div><a class="btn plain wide gap" href="${esc(k.homepage)}" ${ext}>교회 홈페이지 열기</a><p class="soft small gap">${esc(k.homepageText)} · 휴대폰에 따라 '안전하지 않은 연결'이라는 안내가 먼저 나올 수 있습니다.</p></section>`;
}

// ── 교회 일정 ────────────────────────────────
const SM = [...new Set(C.schedule.map(e => e[0].slice(0, 7)))].sort();
function screenSchedule() {
  if (!view.sched) view.sched = SM.includes(today.slice(0, 7)) ? today.slice(0, 7) : today < SM[0] ? SM[0] : SM[SM.length - 1];
  const m = view.sched, list = C.schedule.filter(e => e[0].slice(0, 7) <= m && (e[1] || e[0]).slice(0, 7) >= m);
  const name = x => (+x.slice(0, 4) === C.reading.year ? '' : `${x.slice(0, 4)}년 `) + `${+x.slice(5)}월`;
  return `<h1 class="page-title">교회 일정</h1><div class="chips" role="group" aria-label="달 고르기">${SM.map(x => `<button data-act="sched" data-k="${x}" aria-pressed="${x === m}">${name(x)}</button>`).join('')}</div>${+m.slice(0, 4) === C.reading.year ? mottoCard(m + '-01') : ''}<section class="card gap"><ul>${list.map(eventRow).join('')}</ul></section><p class="soft small gap">${esc(C.scheduleBasis)}</p>`;
}

// ── 설정과 도움말 ────────────────────────────
const step = (t, d) => `<li><div>${t}</div>${d ? `<figure>${d}</figure>` : ''}</li>`;
const fold = (name, open, body) => `<details ${open ? 'open' : ''}><summary><span>${name}</span><span class="n"></span>${icon.down}</summary><div class="in">${body}</div></details>`;
function installHelp() {
  if (TEST) return '<h2 id="install">홈 화면에 추가하기</h2><section class="card"><p>휴대폰 홈 화면에 아이콘을 두는 방법은 앱의 정식 주소가 정해지면 이 자리에 나옵니다.</p></section>';
  return `<h2 id="install">홈 화면에 추가하는 방법</h2>${standalone() ? '<p class="bar flat">이미 홈 화면에서 열어 쓰고 계십니다.</p>' : installEvent ? '<button class="btn fill wide" data-act="install-now">지금 홈 화면에 추가하기</button>' : ''}<div class="gap">
  ${fold('아이폰 (사파리)', isIOS, `<ol class="steps">${step(`사파리로 이 앱을 열고, 주소창 옆의 <strong>점&nbsp;세&nbsp;개</strong> ${mark.dotsH} 를 누릅니다.`, draw.iphone1)}${step(`<strong>공유</strong> ${mark.share} 를 누릅니다.`, draw.iphone2)}${step('목록을 위로 밀어 올려 <strong>홈 화면에 추가</strong>를 누릅니다. <strong>웹 앱으로 열기</strong>가 보이면 켜 두세요.', draw.iphone3)}${step('<strong>추가</strong>를 누르면 홈 화면에 아이콘이 생깁니다. 앞으로는 그 아이콘으로 열어 주세요.')}</ol><p class="soft small">점 세 개 대신 <strong>공유</strong> 단추가 바로 보이면 그것을 누르시면 됩니다.</p><p class="soft small">크롬으로 여셨다면 주소창 오른쪽의 공유 단추를 누르고 같은 방법으로 하시면 됩니다.</p>`)}
  ${fold('갤럭시', isAndroid && !isKakao, `<ol class="steps">${step(`이 앱을 열고, 화면 위나 아래에 있는 <strong>점&nbsp;세&nbsp;개</strong> ${mark.dots} 를 누릅니다.`, draw.galaxy1)}${step(`${mark.plus} <strong>현재 페이지 추가</strong>를 누릅니다.`, draw.galaxy2)}${step('<strong>웹 앱으로 설치</strong>를 누릅니다.', draw.galaxy3)}${step('<strong>홈 화면에 추가</strong>를 누르면 홈 화면에 아이콘이 생깁니다. 앞으로는 그 아이콘으로 열어 주세요.', draw.galaxy4)}</ol><p class="soft small">메뉴에 <strong>홈 화면에 추가</strong>가 바로 보이면 그것을 누르시면 됩니다.</p>`)}
  ${fold('카카오톡에서 열렸을 때', isKakao, `<p>카카오톡 안에서는 홈 화면에 추가할 수 없습니다.</p><ol class="steps">${step('안드로이드: 오른쪽 아래 메뉴에서 <strong>다른 브라우저로 열기</strong>를 누릅니다.')}${step('아이폰: 아래쪽 <strong>공유</strong> 단추를 누르고 <strong>사파리</strong>를 고릅니다.')}</ol><p class="soft small">잘 안 되면 휴대폰의 기본 카메라로 QR코드를 다시 찍어 주세요.</p>`)}</div>`;
}
const TEST_DAYS = [['', '오늘'], ['2027-01-03', '읽기를 시작하기 전날'], ['2027-01-04', '읽기를 시작하는 날'], ['2027-01-09', '첫 토요일'], ['2027-03-17', '3월의 평일'], ['2027-12-31', '마지막 날'], ['2028-01-01', '마친 뒤']];
// 기록이 무엇무엇 있는지 빠짐없이 적습니다(설정, 가져오기, 지우기 화면이 함께 씁니다).
function tally(d) {
  const k = counts(d), row = (name, n, unit) => n ? `<li><span>${name}</span><strong>${n}${unit}</strong></li>` : '';
  const part = (x, pre = '') => row(pre + '읽은 말씀', x.read, '장') + row(pre + '한 줄 묵상', x.notes, '개') + row(pre + '묵상 노트', x.study, '개') + row(pre + '가정예배', x.family, '주') + row(pre + '우리 집 한 줄', x.familyNotes, '개');
  const body = part(k) + row('감사일기', k.thanks, '일') + row('기도 제목', k.prayers, '개') + row('설교 노트', k.sermons, '개') + row('말씀 나눔에 적은 글', k.nanum, '개') + row('우리 가족 기도의 이름', k.people, '명') + row('우리 가족 기도 제목', k.asks, '개') + part(k.trial, '연습 ');
  return body ? `<ul class="tally">${body}</ul>` : '<p>아직 남긴 기록이 없습니다.</p>';
}
function screenSettings() {
  const s = store.data.settings;
  const pick = (k, v, t, c = '') => `<button class="${c}" data-act="set" data-k="${k}" data-v="${v}" aria-pressed="${String(s[k]) === String(v)}">${t}</button>`;
  const license = TEST ? '' : ` <a href="fonts/LICENSE-Pretendard-OFL.txt" ${ext}>프리텐다드 사용권</a>, <a href="fonts/LICENSE-GowunBatang-OFL.txt" ${ext}>고운바탕 사용권</a>`;
  return `<h1 class="page-title">설정과 도움말</h1>
  <section class="card"><h3>글씨 크기</h3><div class="choice sizes">${pick('size', 1, '보통', 's1')}${pick('size', 2, '크게', 's2')}${pick('size', 3, '아주 크게', 's3')}</div></section>
  ${installHelp()}
  <h2 id="keep">내 기록</h2>${store.aside().length ? '<section class="card"><p>예전에 읽지 못한 기록을 따로 보관해 두었습니다. 글로 복사해 교회에 보여 주시면 살릴 수 있는지 살펴볼 수 있습니다. 적으신 글이 들어 있을 수 있으니 믿는 분께만 보여 주세요.</p><button class="btn wide gap" data-act="aside-copy">읽지 못한 기록을 글로 복사하기</button></section>' : ''}<section class="card">${tally(store.data)}<p class="soft">휴대폰을 바꾸거나 인터넷 기록을 지우면 사라질 수 있습니다. 가끔 ${TEST ? '글로 복사해' : '파일로'} 보관해 두세요. 묵상, 감사, 기도 제목, 설교 노트, 우리 가족 기도까지 모두 들어가니 나만 보는 곳에 두시기를 권합니다.</p><div class="row gap">${TEST ? '' : '<button class="btn" data-act="export-file">파일로 보관하기</button>'}<button class="btn" data-act="export-copy">글로 복사하기</button></div>${TEST ? `<p class="soft small gap">${NO_FILE}</p>` : ''}<button class="btn plain wide gap" data-act="import">보관한 기록 가져오기</button><button class="btn danger wide gap" data-act="clear">기록 모두 지우기</button></section>
  <h2>개인정보 안내</h2><section class="card"><p>이 앱은 회원 이름이나 전화번호를 묻지 않습니다. 읽은 표시와 묵상, 감사, 기도 제목, 설교 노트, 말씀 나눔에 적은 글, 가정예배와 우리 가족 기도(집에서 부르는 이름 포함)는 모두 이 휴대폰에만 저장되며, 앱이 교회나 다른 사람에게 보내지 않습니다. 우리 가족 기도는 직접 골라 보내실 때만 밖으로 나갑니다.</p><p class="gap">성경 본문, 설교 영상, 지도를 열 때는 대한성서공회, 유튜브, 네이버, 카카오의 화면으로 연결되며 그곳의 방침을 따릅니다.</p></section>
  <h2>이 앱에 대하여</h2><section class="card"><p>${esc(C.name)} · ${esc(C.church)}</p><p class="soft small gap">성경 본문은 대한성서공회 누리집의 개역개정판으로 연결합니다. 글꼴은 프리텐다드와 고운바탕을 줄여 썼습니다(SIL 오픈 폰트 라이선스).${license}</p><p class="soft small" id="ver">${TEST ? '시험판' : ''}</p>${TEST ? `<label class="soft small" for="day">다른 날 화면 미리 보기</label><select id="day">${TEST_DAYS.map(([v, t]) => `<option value="${v}" ${v === sim ? 'selected' : ''}>${t}</option>`).join('')}</select>` : ''}</section>`;
}

// ── 화면 바꾸기 ──────────────────────────────
const TABS = [['today', '오늘'], ['table', '읽기표'], ['family', '가정예배'], ['my', '나의 기록'], ['more', '더보기']];
// 화면: [함수, 이름, 아래 단추 가운데 어디에 드는지]
const SCREENS = {
  today: [screenToday, '오늘', 'today'], table: [screenTable, '읽기표', 'table'], family: [screenFamily, '가정예배', 'family'], home: [screenHome, '우리 가족 기도', 'family'],
  my: [screenMy, '나의 기록', 'my'], thanks: [screenThanks, '감사일기', 'my'], pray: [screenPray, '기도수첩', 'my'], sermons: [screenSermons, '설교 노트', 'my'],
  more: [screenMore, '더보기', 'more'], nanum: [screenNanum, '말씀 나눔', 'more'], listen: [screenListen, '말씀 듣기', 'more'], spoon: [screenSpoon, '은혜 한 스푼', 'more'], church: [screenChurch, '예배와 교회', 'more'], schedule: [screenSchedule, '교회 일정', 'more'], settings: [screenSettings, '설정과 도움말', 'more']
};
const route = () => { const [a, b = ''] = location.hash.slice(1).split('-'); return [Object.hasOwn(SCREENS, a) ? a : 'today', b]; };
function bars() {
  const out = [];
  if (sim) out.push(`<p class="bar">${sim.slice(0, 4)}년 ${fullDay(sim)} 화면을 미리 보고 있습니다. 여기서 누른 표시는 진짜 기록과 섞이지 않습니다. <button class="linkbtn" data-act="now">오늘로 돌아가기</button></p>`);
  if (store.problem === 'blocked') out.push(store.full
    ? '<div class="bar warn"><p><strong>휴대폰의 저장 공간이 가득 차서 기록을 저장하지 못하고 있습니다.</strong> 지금 화면에 적은 글은 아직 저장되지 않았습니다. 앱을 닫지 말고 먼저 글로 복사해 두신 뒤, 사진이나 쓰지 않는 앱을 지워 공간을 비워 주세요. 비공개 창이면 일반 창으로 열어 주세요.</p><div class="row gap"><button class="btn" data-act="export-copy">글로 복사하기</button><button class="btn" data-act="retry">다시 저장하기</button></div></div>'
    : '<p class="bar warn">이 브라우저에서는 기록을 저장하지 못하고 있습니다. 비공개 창이면 일반 창으로 열어 주시고, 저장 공간이 부족한지도 살펴 주세요.</p>');
  if (store.problem === 'broken') out.push('<div class="bar warn"><p>저장된 기록을 읽지 못해 새로 시작합니다. <strong>읽지 못한 기록은 따로 보관해 두었습니다.</strong> 보관해 둔 다른 기록이 있으면 설정에서 가져와 주세요.</p><button class="btn gap" data-act="aside-copy">읽지 못한 기록을 글로 복사하기</button></div>');
  if (store.problem === 'newer') out.push('<p class="bar warn">앱이 아직 옛 판이라 기록을 바꿀 수 없습니다. 앱을 껐다가 다시 열어 주세요.</p>');
  if (C.movedTo) out.push(`<div class="bar"><p><strong>앱 주소가 바뀌었습니다.</strong> 기록을 가지고 새 주소로 옮겨 주세요.</p>${isIOS ? `<p class="small gap">① 기록을 복사합니다. ② 새 주소를 열어 홈 화면에 추가합니다. ③ 새 아이콘으로 열고, 설정의 '보관한 기록 가져오기'에 붙여 넣습니다.</p><div class="row"><button class="btn" data-act="export-copy">기록 복사하기</button><a class="btn fill" href="${esc(C.movedTo)}" ${ext}>새 주소 열기</a></div>` : '<button class="btn fill" data-act="move">기록 가지고 옮기기</button>'}</div>`);
  if (inApp) out.push(`<div class="bar"><p><strong>${isKakao ? '카카오톡' : '다른 앱'} 안에서 열렸습니다.</strong> 기록을 잘 보관하려면 ${isIOS ? '사파리' : '크롬이나 삼성 인터넷'}에서 열어 주세요.</p>${isKakao ? '<button class="btn fill" data-act="outside">브라우저로 열기</button> ' : ''}<a class="more" href="#settings">여는 방법 보기</a></div>`);
  $('#bars').innerHTML = out.join('');
}
let shown = '';
function render({ move = false } = {}) {
  const [name, sub] = route(), [make, full, under] = SCREENS[name];
  $('#main').innerHTML = make(sub); growAll();
  $('.tabs').innerHTML = `<ul>${TABS.map(([k, t]) => `<li><a href="#${k}" ${k === under ? 'aria-current="page"' : ''}>${icon[k]}<span>${t}</span></a></li>`).join('')}</ul>`;
  document.title = TEST ? C.name : `${full} · ${C.name}`;
  bars();
  const chip = $('.chips [aria-pressed="true"]'); if (chip) chip.parentElement.scrollLeft = chip.offsetLeft - 60;
  if (name === 'settings' && !TEST) version();
  if (move) { scrollTo(0, 0); $('#main').focus({ preventScroll: true }); if (name === 'settings' && sub === 'keep') $('#keep').scrollIntoView(); }
  shown = location.hash; play();
}
// 누른 자리와 화면 위치를 지킨 채 다시 그립니다.
function refresh(act, id) {
  flushNote(); const y = scrollY, [name] = route();
  if (name === 'table') { $('#seg').innerHTML = segBody(); bars(); } else if (name !== 'listen') render();
  scrollTo(0, y);
  if (act && !sheet.open) { const el = $(`#main [data-act="${act}"]${id ? `[data-id="${id}"]` : ''}`); if (el) el.focus({ preventScroll: true }); }
}
async function version() {
  try { const k = (await caches.keys()).find(x => x.startsWith('malsseum-')); if (k && $('#ver')) $('#ver').textContent = `앱 판 번호 ${k.slice(9)}`; } catch { /* 표시만 생략 */ }
}

// ── 알림과 창 ────────────────────────────────
let toastTimer = 0;
const hush = () => { clearTimeout(toastTimer); $('#toast').innerHTML = ''; };
function toast(text, ...acts) {
  hush();
  $('#toast').innerHTML = `<div><span>${esc(text)}</span>${acts.map(([t, a, id]) => `<button data-act="${a}" data-id="${id}">${t}</button>`).join('')}</div>`;
  toastTimer = setTimeout(hush, acts.length ? 8000 : 4500);
}
const sheet = $('#sheet');
// 창에 적는 것 가운데 다른 창에서 지울 수 있는 것: 이미 저장된 것이면 표시해 두어, 지워진 뒤에 되살리지 않습니다.
const KIND = { prayer: 'prayers', sermon: 'sermons', person: 'people', ask: 'asks' };
const markHad = box => { const k = box && KIND[box.dataset.save]; if (k && find(k, box.dataset.key)) box.dataset.had = '1'; };
function openSheet(html) { hush(); sheet.innerHTML = html; markHad($('[data-save]', sheet)); const h = $('h2', sheet); if (h) h.id = 'sheet-title'; if (!sheet.open) sheet.showModal(); sheet.scrollTop = 0; growAll(sheet); }
const closeBtn = (t = '닫기') => `<button class="btn plain wide" data-act="close">${t}</button>`;
function chapterSheet(id) {
  const p = BY_ID.get(id);
  openSheet(`<h2>${title(p)}</h2><p class="soft">${fullDay(p.date)} 말씀</p><div class="stack">${readLink(p)}${readBtn(p)}</div>${noteBox(p)}<div class="stack">${closeBtn()}</div>`);
}
function celebrate(id) {
  const p = BY_ID.get(id), b = book(), pre = trial() ? 'trial:' : '';
  if (readCount(b.read) === TOTAL && !store.data.seen[pre + 'all']) {
    store.see(pre + p.code); store.see(pre + 'all');
    openSheet(`${sunrise(1, 'art')}<h2>신약성경 260장을 모두 읽으셨습니다</h2><p>마태복음 1장부터 요한계시록 22장까지, 말씀과 함께 걸어오신 길을 축하드립니다.</p><div class="stack"><button class="btn fill wide" data-act="close">감사합니다</button></div>`);
    return true;
  }
  if (bookDone(b.read, p.code) && !store.data.seen[pre + p.code]) {
    store.see(pre + p.code);
    const done = BOOKS.filter(x => bookDone(b.read, x[0])).length;
    openSheet(`${sunrise(readCount(b.read) / TOTAL, 'art')}<h2>${p.book}${eul(p.book)} 다 읽으셨습니다</h2><p>신약성경 27권 가운데 ${done}권을 마치셨습니다.</p><div class="stack"><button class="btn fill wide" data-act="close">계속 읽기</button></div>`);
    return true;
  }
  return false;
}
function setRead(id, on, act) {
  flushNote();
  const ok = store.setRead(id, on, today), p = BY_ID.get(id);
  if (on && navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  const inSheet = sheet.open;
  if (inSheet) { chapterSheet(id); $('[data-act="read"]', sheet).focus({ preventScroll: true }); }
  refresh(act, id);
  if (!ok) { toast(FAIL); return; }
  if (on && celebrate(id)) return;
  if (!inSheet) toast(on ? `${title(p)}, 읽음으로 표시했습니다.` : `${title(p)} 표시를 지웠습니다.`, ['되돌리기', on ? 'undo-on' : 'undo-off', id], ...(act === 'cell' ? [['본문·묵상', 'open', id]] : []));
}

const FAIL = '기록을 저장하지 못했습니다. 위쪽 안내를 확인해 주세요.';
let undone = {};
function setFamily(n, on, undoing) {
  flushNote(); undone = { n, on: (store.fam(today)[n] || {}).on || '' };
  const ok = store.setFamily(n, { on }, today);
  if (on && navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  hush(); refresh('family', n);
  if (!ok) toast(FAIL); else if (!undoing) toast(on ? `${n}주 가정예배를 드렸다고 표시했습니다.` : '표시를 지웠습니다.', ['되돌리기', 'family-undo', n]);
}

// ── 기록 보관과 가져오기 ─────────────────────
async function exportFile() {
  const name = `말씀동행_기록_${today}.txt`, text = `말씀동행 읽기 기록 (${today})\n이 글 전체를 앱의 설정, '보관한 기록 가져오기'에 넣으면 됩니다.\n\n${exportText(store.data)}\n`;
  const file = new File([text], name, { type: 'text/plain' });
  if ((isIOS || isAndroid) && navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file], title: name }); return; } catch (e) { if (e.name === 'AbortError') return; }
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = name; document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000); toast('기록 파일을 내려받았습니다.');
}
function exportCopy() {
  copyText(exportText(store.data), '기록을 복사했습니다. 메모장이나 나에게 보내는 메시지에 붙여 넣어 두세요.', '복사할 기록');
}
async function copyText(text, done, label = '복사할 글') {
  try { await navigator.clipboard.writeText(text); if (sheet.open) sheet.close(); toast(done); }
  catch {
    openSheet(`<h2>글로 복사하기</h2><p>아래 글을 길게 눌러 모두 복사해 주세요.</p><textarea class="codebox" readonly aria-label="${label}">${esc(text)}</textarea><div class="stack">${closeBtn()}</div>`); $('textarea', sheet).select();
  }
}
function importSheet(err = '', text = '') {
  openSheet(`<h2>보관한 기록 가져오기</h2><p>복사해 둔 글을 붙여 넣${TEST ? '어 주세요' : '거나, 보관한 파일을 골라 주세요'}. 지금 있는 기록은 지워지지 않고 합쳐집니다.</p><textarea class="codebox gap" id="code" aria-label="복사해 둔 기록">${esc(text)}</textarea>${err ? `<p class="bar warn" role="alert">${esc(err)}</p>` : ''}<div class="stack"><button class="btn fill wide" data-act="import-go">붙여 넣은 글 가져오기</button>${TEST ? '' : '<button class="btn wide" data-act="import-file">파일 고르기</button>'}${closeBtn('그만두기')}</div><input type="file" id="file" accept=".txt,text/plain" hidden>`);
}
let incoming = null;
function tryImport(text) {
  const r = importText(text);
  if (r.error) { importSheet(r.error, text.length < 20000 ? text : ''); return; }
  incoming = r.data;
  openSheet(`<h2>이 기록을 가져올까요?</h2>${tally(incoming)}<p class="soft gap">지금 이 휴대폰에 있는 기록과 합칩니다.${trial() ? '' : ' 연습 기록은 가져오지 않습니다.'}</p><div class="stack"><button class="btn fill wide" data-act="import-yes">가져오기</button>${closeBtn('그만두기')}</div>`);
}

// 다른 날 화면 미리 보기를 바꿉니다.
function setSim(day) {
  flushNote(); const s = store.data.settings;
  sim = isIso(day) ? day : ''; today = getToday(); store = new Store(area, { sim: !!sim });
  if (sim) store.data.settings = { ...s };
  Object.assign(view, { month: '', sched: '', open: '', more: 30, day: '', cal: '', lines: 0, study: '' });
  applySettings(); location.hash = '#today'; render({ move: true });
}

// ── 누르기 ───────────────────────────────────
const undo = on => el => { const id = el.dataset.id; hush(); store.setRead(id, on, today); if (sheet.open) chapterSheet(id); refresh(); };
const ACT = {
  read: el => setRead(el.dataset.id, !book().read[el.dataset.id], 'read'),
  cell: el => setRead(el.dataset.id, !book().read[el.dataset.id], 'cell'),
  'undo-on': undo(false), 'undo-off': undo(true),
  open: el => chapterSheet(el.dataset.id),
  // 같은 이름이거나 이름이 지워져서 저장하지 않았으면 바로 닫지 않고 한 번 알려 줍니다. 다시 누르면 닫습니다.
  close: () => {
    flushNote(); const box = $('[data-same="1"]', sheet);
    if (box) { box.dataset.same = '2'; $('[data-saved]', box).className = 'bar warn'; $('input, textarea', box).focus(); return; }
    sheet.close();
  },
  now: () => { if (asked) location.href = location.pathname; else setSim(''); },
  seg: el => { view.seg = el.dataset.k; view.more = 30; setHash('#table'); render(); $('.seg [aria-pressed="true"]').focus({ preventScroll: true }); },
  month: el => { if (!el.dataset.k) return; const label = el.getAttribute('aria-label'); view.month = el.dataset.k; refresh(); const b = $(`.monthbar [aria-label="${label}"]`); if (b && !b.disabled) b.focus({ preventScroll: true }); },
  more: () => { view.more += 60; refresh(); },
  sched: el => { view.sched = el.dataset.k; render(); $('.chips [aria-pressed="true"]').focus({ preventScroll: true }); },
  set: el => { const { k, v } = el.dataset, ok = store.setting(k, k === 'size' ? +v : v); applySettings(); refresh(); $(`[data-act="set"][data-k="${k}"][data-v="${v}"]`).focus({ preventScroll: true }); if (!ok) toast('이 설정은 저장되지 않습니다.'); },
  install: () => { if (installEvent) return ACT['install-now'](); location.hash = '#settings'; setTimeout(() => $('#install').scrollIntoView(), 80); },
  'install-now': async () => { const e = installEvent; installEvent = null; if (e) { e.prompt(); await e.userChoice; } refresh(); },
  'install-later': () => { store.see('install'); refresh(); },
  'export-file': exportFile, 'export-copy': exportCopy, import: () => importSheet(),
  'import-go': () => tryImport($('#code').value), 'import-file': () => $('#file').click(),
  'import-yes': () => { if (!incoming) return; const ok = store.merge(incoming); incoming = null; store.startIfDue(today); sheet.close(); render(); toast(ok ? '기록을 가져왔습니다.' : '저장하지 못해 가져오지 않았습니다. 있던 기록은 그대로입니다.'); },
  clear: () => openSheet(`<h2>기록을 모두 지울까요?</h2><p>아래 기록이 모두 지워지고 되돌릴 수 없습니다. 먼저 보관해 두시기를 권합니다.</p>${tally(store.data)}${store.aside().length ? '<p class="bar warn">읽지 못해 따로 보관해 둔 기록도 함께 지워집니다.</p>' : ''}<p class="soft">글씨 크기는 그대로 둡니다.</p><div class="stack"><button class="btn wide" data-act="${TEST ? 'export-copy' : 'export-file'}">${TEST ? '글로 복사하기' : '파일로 보관하기'}</button>${TEST ? `<p class="soft small">${NO_FILE}</p>` : ''}<button class="btn danger wide" data-act="clear-yes">모두 지우기</button>${closeBtn('그만두기')}</div>`),
  'clear-yes': () => { const ok = store.clear(); sheet.close(); render(); toast(ok ? '기록을 모두 지웠습니다.' : '기록을 지우지 못했습니다.'); },
  retry: () => { flushNote(); const ok = store.save(); bars(); toast(ok ? '저장했습니다.' : FAIL); },
  'aside-copy': () => copyText(store.aside().join('\n\n'), '읽지 못한 기록을 복사했습니다. 메모장에 붙여 넣어 두세요.', '읽지 못한 기록'),
  move: () => {
    flushNote(); const text = exportText(store.data);
    // 글이 많으면 주소에 다 실리지 않으므로 복사해서 옮깁니다.
    if (text.length < 30000) { location.href = `${C.movedTo}#import=${encodeURIComponent(text)}`; return; }
    openSheet(`<h2>기록이 많아 복사해서 옮깁니다</h2><ol class="steps"><li><div>기록을 복사합니다.</div></li><li><div>새 주소를 열고, 설정의 '보관한 기록 가져오기'에 붙여 넣습니다.</div></li></ol><div class="stack"><button class="btn wide" data-act="export-copy">기록 복사하기</button><a class="btn fill wide" href="${esc(C.movedTo)}" ${ext}>새 주소 열기</a>${closeBtn()}</div>`);
  },
  family: el => setFamily(+el.dataset.id, (store.fam(today)[el.dataset.id] || {}).on ? '' : today),
  'family-undo': () => setFamily(undone.n, undone.on, true),
  day: el => { flushNote(); view.day = el.dataset.k || today; view.cal = view.day.slice(0, 7); view.lines = 0; render({ move: true }); },
  line: () => { flushNote(); const n = (store.data.thanks[view.day] || []).length; view.lines = n + 1; refresh(); const t = document.querySelectorAll('.lines textarea')[n]; if (t) t.focus(); },
  cal: el => { const label = el.getAttribute('aria-label'); view.cal = addDays(view.cal + '-01', +el.dataset.k > 0 ? 32 : -1).slice(0, 7); refresh(); const b = $(`.monthbar [aria-label="${label}"]`); if (b && !b.disabled) b.focus({ preventScroll: true }); },
  'pray-new': () => praySheet(newId()), 'pray-edit': el => praySheet(el.dataset.id), 'pray-yes': el => answerSheet(el.dataset.id),
  'pray-back': el => { flushNote(); store.sync(); const k = kindOf(el.dataset.id), ok = store.put(k, { ...find(k, el.dataset.id), done: '' }); sheet.close(); toast(ok ? '다시 기도 중으로 옮겼습니다.' : FAIL); },
  'person-new': () => personSheet(newId()), person: el => personSheet(el.dataset.id),
  shift: el => { flushNote(); const { id, k } = el.dataset; store.shift(id, +k); personSheet(id); const b = $(`[data-act="shift"][data-k="${k}"]`, sheet); (b && !b.disabled ? b : $('[data-act="shift"]:not([disabled])', sheet)).focus(); },
  'ask-new': el => askSheet(newId(), el.dataset.id), 'ask-edit': el => askSheet(el.dataset.id),
  'pray-together': () => togetherSheet(0), together: el => { togetherSheet(+el.dataset.k); $('.stack .fill', sheet).focus({ preventScroll: true }); },
  send: () => sendSheet(), 'send-go': () => send(false), 'send-copy': () => send(true),
  receive: () => receiveSheet(), 'receive-see': receiveSee,
  'receive-yes': () => { if (!received) return; const r = store.receive(received, today); received = null; sheet.close(); toast(r.ok ? `기도 제목 ${r.n}개를 넣었습니다.` : FAIL); },
  'nanum-copy': el => { const w = NANUM.weeks.find(x => x.date === el.dataset.id); copyText(nanumText(w), '나눔지를 복사했습니다. 보낼 곳에 붙여 넣으세요.'); },
  'sermon-new': () => sermonSheet(newId()), sermon: el => sermonSheet(el.dataset.id),
  drop: el => {
    flushNote(); store.sync(); const { k, id } = el.dataset, x = find(k, id), pr = k === 'prayers' || k === 'asks'; if (!x) return;
    if (k === 'people') {
      const n = store.data.asks.filter(y => y.who === id).length;
      openSheet(`<h2>이 이름을 지울까요?</h2><p>${esc(x.name)}</p><p class="gap">${n ? `함께 적은 기도 제목 ${n}개도 모두 지워집니다(응답받은 것 포함). ` : ''}되돌릴 수 없습니다.</p><div class="stack"><button class="btn danger wide" data-act="drop-yes" data-k="people" data-id="${id}">지우기</button>${closeBtn('그만두기')}</div>`); return;
    }
    openSheet(`<h2>${pr ? '이 기도 제목을' : '이 설교 노트를'} 지울까요?</h2><p class="cut">${esc(pr ? x.text : [dated(x.on), x.title, x.ref, x.text].filter(Boolean).join(' · '))}</p><p class="gap">${pr ? (x.done ? '응답받은 날과 적은 글도 함께 지워집니다. ' : '') : '날짜, 제목, 본문, 적은 글이 함께 지워집니다. '}되돌릴 수 없습니다.</p><div class="stack"><button class="btn danger wide" data-act="drop-yes" data-k="${k}" data-id="${id}">지우기</button>${closeBtn('그만두기')}</div>`);
  },
  'drop-yes': el => { const ok = store.drop(el.dataset.k, el.dataset.id); sheet.close(); toast(ok ? '지웠습니다.' : FAIL); },
  'play-close': () => player.close(),
  outside: () => { location.href = 'kakaotalk://web/openExternal?url=' + encodeURIComponent(location.href); }
};
document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]');
  if (el && ACT[el.dataset.act]) ACT[el.dataset.act](el); else if (e.target === sheet) sheet.close();
});

// 글은 쓰는 동안 저절로 저장합니다. 칸 묶음(data-save)마다 한꺼번에 읽어 저장합니다.
// 바뀐 칸만 씁니다. f(i, 저장된 글): 칸을 건드리지 않았으면 저장된 글 그대로, 그사이 다른 창에서도 바뀌었으면 두 글을 합친 것.
// d 는 날짜 칸(합치지 않음)입니다.
const SAVE = {
  note: (k, f) => store.setNote(k, f(0, book().notes[k]), today),
  study: (k, f) => { const l = book().study[k] || []; return store.setStudy(k, PROMPTS.map((_, i) => f(i, l[i])), today); },
  thanks: (k, f, d, box) => { const els = fields(box); return store.setThanks(k, mergeLines(store.data.thanks[k] || [], els.map(drawn), els.map(typed))); },
  family: (k, f) => store.setFamily(+k, { note: f(0, (store.fam(today)[k] || {}).note) }, today),
  prayer: (k, f) => { const x = find('prayers', k) || {}; return store.put('prayers', { on: today, ...x, id: k, text: f(0, x.text) }); },
  person: (k, f) => store.put('people', { id: k, name: f(0, (find('people', k) || {}).name) }),
  ask: (k, f) => { const x = find('asks', k) || { who: asking }; return find('people', x.who) ? store.put('asks', { on: today, ...x, id: k, text: f(0, x.text) }) : 'gone'; },
  nanum: (k, f, d, box) => { const w = store.data.nanum[k] || {}, at = i => `${box.dataset.part}${i + 1}`; return store.setNanum(k, Object.fromEntries(fields(box).map((_, i) => [at(i), f(i, w[at(i)])]))); },
  answer: (k, f, d) => { const x = find(kindOf(k), k); if (!x) return 'gone'; const on = d(0, x.done); return store.put(kindOf(k), { ...x, done: isIso(on) && on <= today ? on : today, answer: f(1, x.answer) }); },
  sermon: (k, f, d) => { const x = find('sermons', k) || {}, on = d(0, x.on); return store.put('sermons', { id: k, on: isIso(on) ? on : today, title: f(1, x.title), ref: f(2, x.ref), text: f(3, x.text) }); }
};
const fields = box => [...box.querySelectorAll('input, textarea')];
const even = (el, t) => String(t || '').replace(/\r\n?/g, '\n').replace(el.tagName === 'INPUT' ? /\n/g : /$^/, '').trim();
// drawn: 화면에 그렸을 때(또는 마지막으로 저장했을 때)의 글, typed: 지금 글
const drawn = el => even(el, el.was ?? el.defaultValue), typed = el => even(el, el.value);
let noteTimer = 0, pending = null, stale = false;
const SAID = { same: '같은 이름이 이미 있어서 저장하지 않았습니다. 조금 다르게 적어 주세요.', gone: '다른 창에서 지워져서 저장하지 못했습니다. 적은 글을 복사해 두신 뒤 새로 적어 주세요.' };
function flushNote() {
  clearTimeout(noteTimer); if (!pending) return;
  const box = pending; pending = null; store.sync();
  const { save, key } = box.dataset, els = fields(box), out = els.map(typed);
  const pick = join => (i, kept) => { const was = drawn(els[i]), now = typed(els[i]), t = even(els[i], kept); out[i] = now === was ? t : t === was || !t ? now : join(now, t); return now === was ? kept || '' : out[i]; };
  const gone = box.dataset.had && !find(KIND[save], key);
  const ok = gone ? 'gone' : SAVE[save](key, pick((now, t) => both(now, t)), pick(now => now), box), s = $('[data-saved]', box);
  markHad(box);
  // 저장한 글을 새 기준으로 삼고, 다른 창의 글이 합쳐졌으면 화면에도 보여 줍니다(커서 자리는 그대로).
  if (ok === true || ok === false) els.forEach((el, i) => {
    el.was = out[i]; if (typed(el) === out[i] || el.type === 'date') return;
    const from = el.selectionStart, to = el.selectionEnd; if (el.maxLength >= 0) el.maxLength = Math.max(el.maxLength, out[i].length);
    el.value = out[i]; if (document.activeElement === el) el.setSelectionRange(from, to); if (el.matches('.grow1')) grow(el);
  });
  // 내용이 비면(null) 적지 않습니다. 이미 적은 것은 '지우기'로만 지웁니다.
  if (s) s.textContent = SAID[ok] || (ok === null ? (['prayers', 'sermons', 'people', 'asks'].some(k => find(k, key)) ? '비어 있어서 앞에 적은 글을 그대로 두었습니다.' : KEPT) : !ok ? '저장하지 못했습니다.' : out.some(Boolean) ? '저장했습니다. 이 휴대폰에만 있습니다.' : KEPT);
  if (SAID[ok]) box.dataset.same = '1'; else { if (s && box.dataset.same) s.className = 'small soft'; delete box.dataset.same; }
  if (ok === false) bars();
}
// 다른 창에서 바뀐 기록을 화면에 보입니다. 적던 칸에 커서가 있으면 같은 칸으로 돌려놓습니다.
function catchUp() {
  if (pending || sheet.open) { stale = true; return; }
  stale = false; store.sync(); applySettings();
  const list = () => [...document.querySelectorAll('#main input, #main textarea')], el = document.activeElement, i = list().indexOf(el), at = i < 0 ? 0 : el.selectionStart, text = i < 0 ? '' : typed(el);
  refresh(); const to = i < 0 ? null : list()[i]; if (to && typed(to) === text) { to.focus({ preventScroll: true }); to.setSelectionRange(at, at); }
}
// 높이를 다시 잴 때 화면이 튀지 않도록 보던 자리를 지킵니다.
const grow = el => { const y = scrollY, t = sheet.scrollTop; el.style.height = 'auto'; el.style.height = `${el.scrollHeight + 3}px`; if (scrollY !== y) scrollTo(0, y); if (sheet.scrollTop !== t) sheet.scrollTop = t; };
function growAll(root = document) { root.querySelectorAll('.grow1').forEach(el => { if (el.offsetParent) grow(el); }); }
document.addEventListener('input', e => {
  if (e.target.matches('.grow1')) grow(e.target);
  const box = e.target.closest('[data-save]'); if (!box) return;
  if (pending && pending !== box) flushNote();
  pending = box; clearTimeout(noteTimer); noteTimer = setTimeout(flushNote, 500);
});
document.addEventListener('focusout', flushNote);
document.addEventListener('change', async e => {
  if (e.target.id === 'day') { setSim(e.target.value); return; }
  if (e.target.id !== 'file' || !e.target.files[0]) return;
  const f = e.target.files[0];
  if (f.size > 2e7) importSheet('파일이 너무 큽니다. 말씀동행에서 보관한 파일인지 살펴 주세요.'); else tryImport(await f.text());
});
document.addEventListener('toggle', e => {
  const d = e.target; if (!d.dataset) return;
  if ('study' in d.dataset) { if (d.isConnected) view.study = d.open ? d.dataset.id : ''; if (d.open) growAll(d); return; }
  if (!d.dataset.book) return;
  if (d.open) { view.open = d.dataset.book; document.querySelectorAll('[data-book][open]').forEach(x => { if (x !== d) x.open = false; }); }
}, true);
sheet.addEventListener('close', () => { flushNote(); incoming = null; received = null; sheet.innerHTML = ''; if (stale) store.sync(); stale = false; if (route()[0] !== 'listen') refresh(); });

const applySettings = () => { document.documentElement.dataset.size = store.data.settings.size; };
const typing = () => !!document.activeElement && ['TEXTAREA', 'INPUT'].includes(document.activeElement.tagName);

// 새 주소로 옮겨 올 때 주소 뒤에 실려 온 기록
const carrying = () => location.hash.startsWith('#import=');
function carried() {
  let code = ''; try { code = decodeURIComponent(location.hash.slice(8)); } catch { /* 아래에서 안내 */ }
  setHash('#today'); render(); tryImport(code);
}
addEventListener('hashchange', () => {
  flushNote(); if (sheet.open) sheet.close();
  // 영상은 보던 화면 위에 열고, 닫으면 그 화면을 보던 자리 그대로 둡니다.
  if (clipNow()) { stepped = true; play(); return; }
  const over = !!last; stopPlay(); stepped = false;
  if (carrying()) carried(); else if (over && location.hash === shown) { document.title = `${SCREENS[route()[0]][1]} · ${C.name}`; backToClip(); } else render({ move: true });
});
addEventListener('storage', e => { if (e.key !== store.key) return; if (typing() && document.hasFocus()) stale = true; else catchUp(); });
addEventListener('focus', () => { if (stale) catchUp(); });
for (const n of ['online', 'offline']) addEventListener(n, () => { if (route()[0] === 'listen') render(); else if (player.open) play(); });
addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvent = e; if (route()[0] === 'settings') refresh(); });
addEventListener('appinstalled', () => { installEvent = null; store.see('install'); if (!typing()) refresh(); });
addEventListener('pagehide', flushNote);

// 날짜가 바뀌면 화면도 바꿉니다.
const started = () => trial() ? '가정예배 연습 기록은 지웠습니다. 이제부터 남기시는 기록은 그대로 보관됩니다.' : '오늘부터 시작입니다. 연습 기록은 지웠습니다.';
function tick() {
  const t = getToday(); if (t === today) return;
  flushNote(); today = t; Object.assign(view, { month: '', sched: '', day: '', cal: '', lines: 0 });
  const cleared = store.startIfDue(today); if (sheet.open) sheet.close(); render();
  if (cleared) toast(started());
}
setInterval(tick, 30000);

// 새 판은 받아 두었다가 앱을 다시 볼 때 바꿉니다.
let fresh = false, reg = null;
if (!TEST && 'serviceWorker' in navigator) {
  const had = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (had) fresh = true; });
  addEventListener('load', async () => { try { reg = await navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }); } catch (e) { console.warn('오프라인 준비를 하지 못했습니다', e); } });
  setInterval(() => { if (reg && navigator.onLine) reg.update().catch(() => {}); }, 3600000);
}
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') { flushNote(); return; }
  tick(); if (stale) catchUp();
  if (store.problem === 'blocked' && store.save()) bars();
  if (fresh && !sheet.open && !player.open && !typing()) { location.reload(); return; }
  if (reg && navigator.onLine) reg.update().catch(() => {});
});

applySettings();
const clearedNow = store.startIfDue(today);
if (carrying()) carried(); else render();
if (clearedNow) toast(started());
