// 읽기 기록 보관. 모든 기록은 이 휴대폰 안에만 있습니다.
import { CONFIG } from './config.js';
import { BY_ID, isIso } from './plan.js';

// 2판: 묵상 노트(study), 감사일기(thanks), 기도수첩(prayers), 설교 노트(sermons), 가정예배(family),
// 말씀 나눔에 적은 글(nanum), 우리 가족 기도(people 가족, asks 기도 제목)를 더했습니다.
// 1판 기록은 읽을 때 그대로 2판 모양에 담깁니다.
const SCHEMA = 2;
export const NOTE_MAX = 300, STUDY = 4, STUDY_MAX = 500, THANKS = 5, THANKS_MAX = 200, PRAY_MAX = 300, TITLE_MAX = 100, SERMON_MAX = 3000, NAME_MAX = 20;
const KEY = 'malsseum.record';

const blankTrial = () => ({ read: {}, notes: {}, study: {}, family: {} });
const blank = () => ({ schema: SCHEMA, read: {}, notes: {}, study: {}, thanks: {}, prayers: [], sermons: [], family: {}, nanum: {}, people: [], asks: [], trial: blankTrial(), settings: { size: 1, theme: 'light' }, seen: {} });
const plain = o => o && typeof o === 'object' && !Array.isArray(o) ? o : {};
const size = o => Object.keys(o).length;
const isId = k => typeof k === 'string' && /^[a-z0-9]{6,24}$/.test(k);
// 저장하거나 읽거나 합칠 때 글을 자르지 않습니다. 글자 수 한도는 적는 칸(maxlength)에서만 지킵니다.
const str = v => typeof v === 'string' ? v.trim() : '';
const stamp = v => Number.isFinite(v) && v > 0 ? v : 0;
const JOIN = ' / ';
// 서로 다른 두 글을 모두 남깁니다. 한쪽이 다른 쪽을 품고 있으면 긴 쪽만 남깁니다.
export const both = (a, b) => !a || (b || '').includes(a) ? b || '' : !b || a.includes(b) ? a : `${a}${JOIN}${b}`;
// 감사일기: 화면에 그렸던 줄(was)과 지금 줄(now)을 견주어 바뀐 줄만 저장된 줄(kept)에 옮깁니다.
export function mergeLines(kept, was, now) {
  const out = [...kept];
  now.forEach((v, i) => {
    const w = was[i] || ''; if (v === w) return;
    const at = w ? (out[i] === w ? i : out.indexOf(w)) : -1;
    if (at >= 0) { if (v) out[at] = v; else out.splice(at, 1); return; }
    if (!v) return;
    // 새 줄은 화면에서 바로 앞이나 바로 뒤에 있던 줄 곁에 넣습니다.
    const near = (from, by) => { for (let j = from; j >= 0 && j < now.length; j += by) if (now[j] && out.includes(now[j])) return out.indexOf(now[j]); return -1; };
    const k = near(i - 1, -1), n = k < 0 ? near(i + 1, 1) : -1;
    out.splice(k >= 0 ? k + 1 : n >= 0 ? n : out.length, 0, v);
  });
  return out;
}

// 밖에서 들어온 값은 아는 모양만 받아들입니다.
function cleanRead(o) { const r = {}; for (const [k, v] of Object.entries(plain(o))) if (BY_ID.has(k) && isIso(v)) r[k] = v; return r; }
function cleanNotes(o) { const r = {}; for (const [k, v] of Object.entries(plain(o))) if (BY_ID.has(k) && typeof v === 'string' && v.trim()) r[k] = v; return r; }
function cleanStudy(o) { const r = {}; for (const [k, v] of Object.entries(plain(o))) if (BY_ID.has(k) && Array.isArray(v)) { const a = Array.from({ length: STUDY }, (_, i) => str(v[i])); if (a.some(Boolean)) r[k] = a; } return r; }
function cleanThanks(o) { const r = {}; for (const [k, v] of Object.entries(plain(o))) if (isIso(k) && Array.isArray(v)) { const a = v.map(str).filter(Boolean); if (a.length) r[k] = a; } return r; }
function cleanFamily(o) { const r = {}; for (const [k, v] of Object.entries(plain(o))) { const n = +k, x = plain(v); if (String(n) !== k || !Number.isInteger(n) || n < 1 || n > CONFIG.family.weeks) continue; const w = {}; if (isIso(x.on)) w.on = x.on; const t = str(x.note); if (t) w.note = t; if (w.on || w.note) r[k] = w; } return r; }
const isSpot = k => /^(open|look|act)[1-8]$/.test(k); // 말씀 나눔의 물음 자리
function cleanNanum(o) { const r = {}; for (const [k, v] of Object.entries(plain(o))) { if (!isIso(k)) continue; const w = {}; for (const [q, t] of Object.entries(plain(v))) if (isSpot(q) && str(t)) w[q] = str(t); if (size(w)) r[k] = w; } return r; }
function cleanList(list, shape) { const r = new Map(); for (const v of Array.isArray(list) ? list : []) { const x = plain(v); if (!isId(x.id) || r.has(x.id)) continue; const y = shape(x); if (y) r.set(x.id, { id: x.id, ...y, at: stamp(x.at) }); } return [...r.values()]; }
const prayer = x => { const text = str(x.text); if (!text || !isIso(x.on)) return null; return { text, on: x.on, ...(isIso(x.done) ? { done: x.done } : {}), ...(str(x.answer) ? { answer: str(x.answer) } : {}) }; };
// 우리 가족 기도: 사람은 부르는 이름만, 기도 제목은 누구(who)의 것인지 함께 적습니다.
const flat = v => typeof v === 'string' ? v.replace(/\s+/g, ' ').trim() : '';
const person = x => { const name = flat(x.name); return name ? { name } : null; };
const ask = x => { const y = prayer(x); return y && isId(x.who) ? { who: x.who, ...y } : null; };
const SHAPE = { prayers: prayer, people: person, asks: ask };
const sermon = x => { const y = { on: x.on, title: str(x.title), ref: str(x.ref), text: str(x.text) }; return isIso(x.on) && (y.title || y.ref || y.text) ? y : null; };
export function normalize(raw) {
  const d = blank(), o = plain(raw), s = plain(o.settings), t = plain(o.trial);
  d.read = cleanRead(o.read); d.notes = cleanNotes(o.notes); d.study = cleanStudy(o.study);
  d.thanks = cleanThanks(o.thanks); d.prayers = cleanList(o.prayers, prayer); d.sermons = cleanList(o.sermons, sermon); d.family = cleanFamily(o.family);
  d.nanum = cleanNanum(o.nanum); d.people = cleanList(o.people, person); d.asks = cleanList(o.asks, ask).filter(x => d.people.some(y => y.id === x.who));
  d.trial = { read: cleanRead(t.read), notes: cleanNotes(t.notes), study: cleanStudy(t.study), family: cleanFamily(t.family) };
  if ([1, 2, 3].includes(s.size)) d.settings.size = s.size;
  // 밝기의 처음 값은 밝게입니다. 예전 판의 'auto'는 고른 것인지 처음 값인지 알 수 없어 한 번 밝게로 바뀌고, 새로 고른 '휴대폰에 맞춤'은 phone 으로 적습니다.
  if (['phone', 'light', 'dark'].includes(s.theme)) d.settings.theme = s.theme;
  for (const [k, v] of Object.entries(plain(o.seen))) if (v === true) d.seen[k] = true;
  return d;
}
// 기록이 몇 개씩 있는지. 지우기 전과 가져오기 전에 그대로 보여 줍니다.
export function counts(d) {
  const part = x => ({ read: size(x.read), notes: size(x.notes), study: size(x.study), family: Object.values(x.family).filter(w => w.on).length, familyNotes: Object.values(x.family).filter(w => w.note).length });
  return { ...part(d), thanks: size(d.thanks), prayers: d.prayers.length, sermons: d.sermons.length, nanum: Object.values(d.nanum).reduce((n, w) => n + size(w), 0), people: d.people.length, asks: d.asks.length, trial: part(d.trial) };
}
export const newId = () => Date.now().toString(36) + Math.floor(Math.random() * 1679616).toString(36).padStart(4, '0');

export class Store {
  // area: localStorage 같은 저장 공간. sim: 날짜 미리 보기일 때는 진짜 기록과 다른 칸을 씁니다.
  constructor(area, { sim = false } = {}) {
    this.area = area; this.key = sim ? KEY + '.preview' : KEY;
    this.problem = ''; this.full = false; this.last = null; this.data = blank(); this.load();
  }
  // last: 이 창이 마지막으로 읽거나 쓴 글. full: 읽기는 되는데 쓰기가 안 되는 경우(저장 공간이 가득 참).
  load() {
    let raw = null;
    try { raw = this.area.getItem(this.key); } catch { this.problem = 'blocked'; return; }
    if (raw === null || raw === undefined) return;
    const d = this.read(raw); if (!d) return;
    this.data = d; this.last = raw;
  }
  // 저장된 글을 읽습니다. 읽을 수 없는 기록은 버리지 않고 따로 옮겨 둡니다. 옮겨 둘 수도 없으면 저장을 멈춥니다(덮어쓰지 않음).
  read(raw) {
    try {
      const o = JSON.parse(raw);
      if (!o || typeof o !== 'object') throw new Error('shape');
      if (o.schema > SCHEMA) this.problem = 'newer';
      return normalize(o);
    } catch {
      try { this.setAside(raw); this.problem = 'broken'; this.last = raw; } catch { this.problem = 'blocked'; this.full = true; }
      return null;
    }
  }
  slot(i) { return `${this.key}.broken${i ? i + 1 : ''}`; }
  setAside(raw) { const l = this.aside(); if (l.includes(raw)) return; const k = this.slot(l.length); this.area.setItem(k, raw); if (this.area.getItem(k) !== raw) throw new Error('not kept'); }
  // 읽지 못해 따로 보관해 둔 기록들
  aside() { const l = []; try { for (let t; (t = this.area.getItem(this.slot(l.length))) !== null && t !== undefined;) l.push(t); } catch { /* 막힌 저장 공간 */ } return l; }
  save() {
    if (this.problem === 'newer') return false;
    let readable = false;
    try {
      const now = this.area.getItem(this.key); readable = true;
      // 저장이 막혀 있던 동안 다른 창이 남긴 기록이 있으면 덮지 않고 합칩니다.
      if (this.problem === 'blocked' && now !== null && now !== undefined && now !== this.last) {
        const d = this.read(now); if (this.problem === 'newer') return false;
        if (d) this.join(d); else if (this.problem === 'blocked') return false;
      }
      const text = JSON.stringify(this.data);
      this.area.setItem(this.key, text);
      if (this.area.getItem(this.key) !== text) throw new Error('not kept');
      this.last = text; this.full = false; if (this.problem === 'blocked') this.problem = '';
      return true;
    } catch { this.problem = 'blocked'; this.full = readable; return false; }
  }
  // 시작 전에는 연습 기록, 시작한 뒤에는 진짜 기록을 씁니다.
  book(today) { return today < CONFIG.reading.start ? this.data.trial : this.data; }
  fam(today) { return today < CONFIG.family.start ? this.data.trial.family : this.data.family; }
  // 시작일이 되면 연습 기록은 사라집니다. 가정예배는 1월 3일, 읽기는 1월 4일입니다.
  startIfDue(today) {
    const t = this.data.trial; let gone = false;
    if (today >= CONFIG.family.start && size(t.family)) { t.family = {}; gone = true; }
    if (today >= CONFIG.reading.start && (size(t.read) || size(t.notes) || size(t.study))) {
      t.read = {}; t.notes = {}; t.study = {}; gone = true;
      this.data.seen = Object.fromEntries(Object.entries(this.data.seen).filter(([k]) => !k.startsWith('trial:')));
    }
    if (gone) this.save();
    return gone;
  }
  // 같은 앱이 두 창에 열려 있을 때 다른 창에서 남긴 기록을 먼저 읽어 옵니다.
  sync() { if (!this.problem || this.problem === 'broken') this.load(); }
  setRead(id, on, today) { this.sync(); const b = this.book(today); if (on) b.read[id] = today; else delete b.read[id]; return this.save(); }
  setNote(id, text, today) { this.sync(); const b = this.book(today), t = text.trim(); if (t) b.notes[id] = t; else delete b.notes[id]; return this.save(); }
  setStudy(id, list, today) { this.sync(); const b = this.book(today), a = Array.from({ length: STUDY }, (_, i) => str(list[i])); if (a.some(Boolean)) b.study[id] = a; else delete b.study[id]; return this.save(); }
  setThanks(date, list) { this.sync(); const a = list.map(str).filter(Boolean); if (a.length) this.data.thanks[date] = a; else delete this.data.thanks[date]; return this.save(); }
  setFamily(n, part, today) {
    this.sync(); const f = this.fam(today), w = { ...f[n], ...part };
    if ('note' in part) w.note = str(part.note);
    if (!w.on) delete w.on; if (!w.note) delete w.note;
    if (w.on || w.note) f[n] = w; else delete f[n];
    return this.save();
  }
  // 말씀 나눔: 보이는 물음의 글만 바꾸고 나머지는 그대로 둡니다.
  setNanum(date, part) { this.sync(); const w = { ...this.data.nanum[date] }; for (const [k, v] of Object.entries(part)) { const t = str(v); if (t) w[k] = t; else delete w[k]; } if (size(w)) this.data.nanum[date] = w; else delete this.data.nanum[date]; return this.save(); }
  // 기도와 설교 노트 한 건을 새로 적거나 고칩니다. 내용이 모두 비면 적지 않고 앞의 글을 그대로 둡니다.
  put(kind, item) {
    this.sync(); const list = this.data[kind], y = (SHAPE[kind] || sermon)(item); if (!y) return null;
    if (kind === 'people' && list.some(x => x.id !== item.id && x.name === y.name)) return 'same';
    const i = list.findIndex(x => x.id === item.id), x = { id: item.id, ...y, at: Date.now() };
    if (i < 0) list.push(x); else list[i] = x;
    return this.save();
  }
  drop(kind, id) { this.sync(); this.data[kind] = this.data[kind].filter(x => x.id !== id); if (kind === 'people') this.data.asks = this.data.asks.filter(x => x.who !== id); return this.save(); }
  // 가족의 차례를 한 칸 옮깁니다.
  shift(id, by) { this.sync(); const l = this.data.people, i = l.findIndex(x => x.id === id), j = i + by; if (i < 0 || j < 0 || j >= l.length) return true; [l[i], l[j]] = [l[j], l[i]]; return this.save(); }
  // 받은 글에서 읽은 기도 제목 가운데 없는 것만 더합니다. 있던 것은 바꾸지 않습니다.
  fresh(list) { const l = this.data.people, known = new Set(this.data.asks.map(x => `${(l.find(y => y.id === x.who) || {}).name}\n${flat(x.text)}`)); return list.filter(x => { const k = `${x.name}\n${x.text}`, n = !known.has(k); known.add(k); return n; }); }
  receive(list, today) {
    this.sync(); let n = 0;
    for (const { name, text } of this.fresh(list)) {
      const base = `${Date.now().toString(36)}${(n++).toString(36).padStart(3, '0')}${Math.floor(Math.random() * 46656).toString(36).padStart(3, '0')}`;
      let who = this.data.people.find(x => x.name === name); if (!who) { who = { id: base + 'p', name, at: Date.now() }; this.data.people.push(who); }
      this.data.asks.push({ id: base + 'a', who: who.id, text, on: today, at: Date.now() });
    }
    return { ok: this.save(), n };
  }
  setting(k, v) { this.sync(); this.data.settings[k] = v; return this.save(); }
  see(k) { this.sync(); this.data.seen[k] = true; return this.save(); }
  // 기록만 지우고 글씨 크기 같은 설정은 남깁니다.
  clear() { const s = this.data.settings, n = this.aside().length; this.data = blank(); this.data.settings = s; if (this.problem === 'broken') this.problem = ''; try { this.last = this.area.getItem(this.key); for (let i = n - 1; i >= 0; i--) this.area.removeItem(this.slot(i)); } catch { /* 없으면 그만 */ } return this.save(); }
  // 두 기록을 합칩니다. 어느 쪽 글도 버리지 않고, 같은 기록을 두 번 가져와도 늘어나지 않습니다.
  // 저장하지 못하면 앞의 기록으로 되돌리고 false 를 돌려줍니다.
  merge(incoming) {
    this.sync(); const before = JSON.stringify(this.data); this.join(incoming);
    if (this.save()) return true;
    this.data = normalize(JSON.parse(before)); return false;
  }
  join(incoming) {
    for (const [a, b] of [[this.data, incoming], [this.data.trial, incoming.trial]]) {
      for (const [k, v] of Object.entries(b.read)) if (!a.read[k] || v < a.read[k]) a.read[k] = v;
      for (const [k, v] of Object.entries(b.notes)) a.notes[k] = both(a.notes[k], v);
      for (const [k, v] of Object.entries(b.study)) a.study[k] = v.map((x, i) => both(a.study[k] && a.study[k][i], x));
      for (const [k, v] of Object.entries(b.family)) {
        const w = { ...a.family[k] };
        if (v.on && (!w.on || v.on < w.on)) w.on = v.on;
        if (v.note) w.note = both(w.note, v.note);
        a.family[k] = w;
      }
    }
    for (const [k, v] of Object.entries(incoming.thanks)) this.data.thanks[k] = [...new Set([...(this.data.thanks[k] || []), ...v])];
    for (const [k, v] of Object.entries(incoming.nanum)) { const w = { ...this.data.nanum[k] }; for (const [q, t] of Object.entries(v)) w[q] = both(w[q], t); this.data.nanum[k] = w; }
    // 가족은 같은 이름이면 같은 사람으로 봅니다. 이름이 서로 다르게 고쳐졌으면 둘 다 적어 둡니다('엄마 / 어머니').
    const who = new Map(), people = this.data.people;
    for (const x of incoming.people) {
      const same = people.find(y => y.name === x.name) || people.find(y => y.name.split(JOIN).includes(x.name)), mine = people.find(y => y.id === x.id);
      if (mine) { if (x.at > mine.at && !same) { mine.name += JOIN + x.name; mine.at = x.at; } who.set(x.id, mine.id); } else if (same) who.set(x.id, same.id); else { people.push(x); who.set(x.id, x.id); }
    }
    const asks = incoming.asks.map(x => ({ ...x, who: who.get(x.who) })).filter(x => this.data.asks.some(y => y.id === x.id) || !this.data.asks.some(y => y.who === x.who && y.text === x.text));
    // 같은 기도, 같은 노트를 양쪽에서 다르게 고쳤으면 글은 둘 다 남기고, 날짜 같은 나머지는 나중에 고친 쪽을 씁니다.
    for (const [kind, got] of [['prayers', incoming.prayers], ['sermons', incoming.sermons], ['asks', asks]]) for (const x of got) {
      const list = this.data[kind], i = list.findIndex(y => y.id === x.id);
      if (i < 0) { list.push(x); continue; }
      const mine = list[i], y = { ...(x.at > mine.at ? x : mine) };
      for (const f of ['text', 'answer', 'title', 'ref']) { const t = both(mine[f], x[f]); if (t) y[f] = t; }
      list[i] = y;
    }
  }
}

// ── 가족에게 보내는 글 ───────────────────────────
// 사람이 읽기 좋은 글이면서, 다른 휴대폰에 다시 붙여 넣을 수 있습니다.
const SHARE_HEAD = '우리 가족 기도', SHARE_END = "말씀동행 앱의 '받은 기도 제목 넣기'에 이 글 전체를 붙여 넣을 수 있습니다.";
export function shareText(groups, day) {
  return [`${SHARE_HEAD} (${day})`, ...groups.filter(g => g.asks.length).map(g => `\n[${g.name}]\n${g.asks.map(t => `- ${flat(t)}`).join('\n')}`), `\n${SHARE_END}`].join('\n');
}
// { list: [{name, text}], odd: 알아보지 못한 줄 수, cut: 끝이 빠진 것 같은지 }
export function readShared(text) {
  const list = []; let name = '', odd = 0, end = false;
  for (const raw of String(text || '').slice(0, 200000).split(/\r?\n/)) {
    const t = raw.trim(), who = /^\[(.+)\]$/.exec(t), one = /^-\s+(.+)$/.exec(t); if (!t || t.startsWith(SHARE_HEAD)) continue;
    if (t.startsWith('말씀동행 앱의')) { if (t === SHARE_END) end = true; continue; }
    if (who) { const n = flat(who[1]); name = n.length <= NAME_MAX * 2 + JOIN.length ? n : ''; if (!name) odd++; }
    else if (one && name && flat(one[1]).length <= SERMON_MAX && list.length < 200) list.push({ name, text: flat(one[1]) });
    else odd++;
  }
  return { list, odd, cut: !end };
}

// ── 기록 옮기기 ─────────────────────────────────
const HEAD = `말씀동행기록${SCHEMA}.`;
const sum = s => { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(36); };
const toB64 = s => { let b = ''; for (const c of new TextEncoder().encode(s)) b += String.fromCharCode(c); return btoa(b).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const fromB64 = s => new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)));

export function exportText(data) {
  const body = toB64(JSON.stringify({ ...data, settings: undefined, seen: undefined }));
  return `${HEAD}${body}.${sum(body)}`;
}
// 성공하면 { data }, 실패하면 { error }. 메신저가 넣은 줄바꿈이나 앞뒤 글은 걸러 냅니다.
export function importText(text) {
  const t = String(text || '').replace(/\s+/g, '');
  if (!t) return { error: '붙여 넣은 글이 없습니다.' };
  const m = t.match(/말씀동행기록(\d+)\.([A-Za-z0-9_-]+)\.([a-z0-9]+)/);
  if (!m && t.includes('말씀동행기록')) return { error: '기록의 일부가 빠진 것 같습니다. 처음부터 다시 복사해 주세요.' };
  if (!m) return { error: '말씀동행 기록이 아닌 것 같습니다. 복사한 글 전체를 붙여 넣었는지 살펴 주세요.' };
  if (+m[1] > SCHEMA) return { error: '더 새로운 앱에서 만든 기록입니다. 앱을 껐다가 다시 연 뒤 해 보세요.' };
  // 확인값 뒤에 다른 영문이 붙어 온 경우까지 살핍니다.
  if (!m[3].startsWith(sum(m[2]))) return { error: '기록의 일부가 빠진 것 같습니다. 처음부터 다시 복사해 주세요.' };
  try { return { data: normalize(JSON.parse(fromB64(m[2]))) }; } catch { return { error: '기록을 읽지 못했습니다. 다시 복사해 주세요.' }; }
}
