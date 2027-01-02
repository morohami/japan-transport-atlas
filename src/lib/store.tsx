import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from 'react';
import { modes } from '../data/modes';
import { nodeById } from '../data/nodes';
import { routeById } from '../data/routes';
import { landmarkById } from '../data/landmarks';
import { postById } from '../data/posts';
import type { EraId, ScaleId, TransportMode } from '../types/atlas';
import { boxOf, type Box } from './geo';
import type { Go } from './links';
import { eraEnd, eraOfYear, YEAR0, YEAR1, YEARX } from './net';
import { sweepMs, type Sweep } from './sweep';
import { storyById, type Beat, type Do } from '../data/stories';
import { tales, type TaleId } from '../data/tale';
import { columnOf } from '../data/columns';
export type Tab = 'index' | 'map' | 'cor' | 'terr' | 'zukan' | 'sta' | 'speed' | 'tree' | 'chron' | 'src';
/** それぞれの画面で、いま開いている項目 */
export interface Picks { cor: string; terr: string; trip: string; pair: string }
/** mark=関所・橋など、post=宿場、shin=新幹線の駅、line=色分けした路線、han=藩のエリア */
export type SelType = 'node' | 'route' | 'mark' | 'post' | 'shin' | 'line' | 'han' | 'sta' | 'nr';
export type Selection = { type: SelType; id: string } | null;
export type LayerKey = 'terrain' | 'gsi' | 'stations' | 'marks' | 'lines' | 'han';
export interface State { tab: Tab; /** 一か所の地図で読む話の、いま読んでいる所。読んでいなければ null */ tale: number | null; /** どの話か */ taleId: TaleId; /** 地図でない画面の段で、読む人が選んでいる所 */ taleAt: string; era: EraId; /** 明治からあとの、地図に出す年 */ year: number; grow: number; /** 時代を替えたとき、年の順に延ばす範囲 */ sweep: Sweep | null; /** 増えると、街道や航路の線を引き直す */ draw: number; /** 前に見ていた時代 */ era0: number; scale: ScaleId; modes: ReadonlySet<TransportMode>; terrain: boolean; gsi: boolean; stations: boolean; marks: boolean; lines: boolean; han: boolean; /** 一点へ飛んだときの表示範囲 */ focus: Box | null; sel: Selection; /** 選んだ道筋。解除するか、別の道筋を選ぶまで、時代や範囲を変えても残る */ highlight: readonly string[]; highlightLabel: string; /** 「表示範囲を戻す」で戻る先 */ cam: 'scale' | 'hl'; /** 増えると、範囲に合わせて寄る */ fit: number; /** 増えると、倍率は変えずに、選んだ所が見える位置へずらす */ hop: number; treeSel: string | null; pick: Picks; dictSource: string | null; /** 読んでいる物語。id が 0 のときは、3本から選ぶところ */ story: Reading | null; /** 「さがす」の問いに、AIが選んだ場面 */ tour: Tour | null; /** コラムで開いている1枚と、開いたときの年の番号 */ read: { id: string; at: number } | null; /** 地形で、場所を選ぶ画面を出しているか */ terrList: boolean }
export interface Tour { q: string; a: string; /** ぴったりの答えはなく、近い場面だけ */ loose?: boolean; scenes: readonly string[]; at: number }
export interface Reading { id: number; step: number; /** この場面で、いくつめの一手を待っているか */ at: number; /** この場面の一手を、ぜんぶ済ませたか */ done: boolean }
type Action =
  | { t: 'terrList'; /** 下見に出す場所 */ id?: string } | { t: 'tab'; tab: Tab } | { t: 'pick'; key: keyof Picks; id: string; tab?: Tab } | { t: 'era'; era: EraId } | { t: 'year'; year: number; /** 0でなければ、その年の線をこの時間で延ばす */ ms?: number } | { t: 'scale'; scale: ScaleId } | { t: 'mode'; mode: TransportMode } | { t: 'modesAll'; on: boolean } | { t: 'did'; /** 画面の中で済ませた一手。物語だけが使う */ id: string }
  | { t: 'toggle'; key: LayerKey } | { t: 'select'; sel: Selection } | { t: 'clearHighlight' } | { t: 'tree'; id: string | null }
  | { t: 'jump'; routeIds: readonly string[]; label: string; era?: EraId } | { t: 'jumpNode'; id: string } | { t: 'jumpMark'; id: string } | { t: 'jumpPost'; id: string } | { t: 'jumpSta'; id: string; at: readonly [number, number]; year: number; shin?: boolean } | { t: 'jumpNr'; id: string; y: number; box: Box } | { t: 'zoomTo'; sel: Selection; box: Box } | { t: 'show'; era: EraId; scale: ScaleId; on: LayerKey } | { t: 'source'; id: string | null } | { t: 'go'; go: Go } | { t: 'place'; at: readonly [number, number] } | { t: 'story'; id: number | null; step?: number } | { t: 'act' } | { t: 'film' } | { t: 'tale'; /** 読んでいる所。null で終わり */ step: number | null; id?: TaleId } | { t: 'taleAt'; v: string } | ({ t: 'tour' } & Omit<Tour, 'at'>) | { t: 'tourAt'; at: number } | { t: 'read'; id: string; at?: number };
const all = () => new Set(modes.map((m) => m.id));
const init: State = { terrList: true, tab: 'index', tale: null, taleId: 'tokaido', taleAt: '', era: 1, year: 1945, grow: 0, sweep: null, draw: 0, era0: 0, scale: 'national', modes: all(), terrain: true, gsi: false, stations: true, marks: true, lines: true, han: false, focus: null, sel: null, highlight: [], highlightLabel: '', cam: 'scale', fit: 0, hop: 0, treeSel: null, pick: { cor: 'tokaido', terr: 'tone', trip: 'tokaido', pair: 'walk|shin2020' }, dictSource: null, story: null, tour: null, read: null };
/** 待っている一手 */
export const actOf = (r: Reading | null): Do | undefined => (r && !r.done ? beatOf(r)?.do[r.at] : undefined);
/** いま読んでいる場面 */
export const beatOf = (r: Reading | null): Beat | undefined => (r ? storyById(r.id)?.beats[r.step] : undefined);
/** 物語の中で選ぶはずの線や点か。それ以外を押したら、ふだんの説明を開く */
export const isTarget = (b: Beat | undefined, sel: Selection) => !!b && !!sel && b.do.some((x) => x.k === sel.type && x.id === sel.id);
const met = (x: Do, s: State, a: Action): boolean => { switch (x.k) { case 'era': return s.era === x.era; case 'year': return s.year >= x.year; case 'scale': return s.scale === x.scale; case 'mode': return s.modes.has(x.mode); case 'only': return s.modes.size === 1 && s.modes.has(x.mode); case 'layer': return s[x.layer]; case 'tab': return s.tab === x.tab; case 'tree': return s.treeSel === x.id; case 'did': return a.t === 'act' || (a.t === 'did' && a.id === x.id); case 'plan': return a.t === 'act'; default: return s.sel?.type === x.k && s.sel.id === x.id; } };
/** 一手が済んだら、そのことを覚え、見せたい所へ寄る */
const settle = (s: State, a: Action): State => { const r = s.story, b = beatOf(r), x = actOf(r); if (!b || !r || !x || a.t === 'story' || !met(x, s, a)) return s; const at = r.at + 1, done = at >= b.do.length; return { ...s, story: { ...r, at: done ? r.at : at, done }, ...(done && b.zoom ? { focus: b.zoom, fit: s.fit + 1 } : {}) }; };
/** 地図を見ているあいだは倍率を変えない。ほかの画面から来たときだけ、その場所へ寄る */
const near = (s: State, scale: ScaleId) => (s.tab === 'map' ? { hop: s.hop + 1 } : { scale, fit: s.fit + 1 });
/** 話を横に出しているか。話の途中でほかの画面へ寄り道しているあいだは、ふだんの画面 */
export const telling = (s: State) => s.tale !== null && (tales[s.taleId].steps[s.tale]?.tab ?? 'map') === s.tab;
/** 読むのをやめて、ふだんの画面に戻る。道を1つも出していない話だったら、ぜんぶ出す */
const leave = (s: State): Partial<State> => (s.tale === null ? {} : { tale: null, sel: null, focus: null, fit: s.fit + 1, ...(s.modes.size ? {} : { modes: all(), stations: true, marks: true, lines: true }) });
/** その段に入ったときの、道とレイヤー */
const viewOf = (s: State, n: number): Partial<State> => { const x = tales[s.taleId].steps[n], has = (k: LayerKey) => !!x.show?.includes(k as never); return { ...(x.on ? { modes: new Set(x.on) } : {}), ...(x.show ? { stations: has('stations'), marks: has('marks'), lines: has('lines'), gsi: has('gsi'), terrain: has('terrain'), han: has('han') } : {}) }; };
let sweeps = 0;
function reducer(s: State, a: Action): State {
  switch (a.t) {
    case 'tab': return { ...s, /* 「コラム」は一覧へ、読んでいる途中の「地図」と、目次からの「地図」は、ふだんの地図へ。ほかの画面へ寄り道しただけなら、話は閉じない */ ...(a.tab === 'zukan' || (a.tab === 'map' && (s.tab === 'index' || (telling(s) && s.tab === 'map' && tales[s.taleId].own))) ? leave(s) : {}), tab: a.tab, /* 開いている「技術と制度」をもう一度押すと、路線図へ */ ...(a.tab === 'tree' && s.tab === 'tree' && !telling(s) ? { treeSel: null } : {}), /* 物語の途中は、話の場所をすぐ開く */ tour: null, terrList: !s.story };
    case 'tour': return { ...s, tab: 'terr', story: null, tour: { q: a.q, a: a.a, loose: a.loose, scenes: a.scenes, at: 0 } };
    case 'tourAt': return s.tour ? { ...s, tour: { ...s.tour, at: a.at } } : s;
    case 'terrList': return { ...s, tour: null, tab: 'terr', terrList: true, pick: a.id ? { ...s.pick, terr: a.id } : s.pick };
    case 'pick': return { ...s, tour: null, tab: a.tab ?? s.tab, pick: { ...s.pick, [a.key]: a.id }, terrList: a.key === 'terr' ? false : s.terrList };
    /* 時代や年を動かしても、開いている説明は閉じない */
    case 'year': if (s.tale !== null && telling(s)) { /* はじめの段は「いま」から始まる話もあるので、数えない */ const st = tales[s.taleId].steps, n = st.findLastIndex((x, i) => i > 0 && x.year !== undefined && x.year <= a.year); return { ...s, year: a.year, grow: a.ms ?? 0, sweep: !a.ms && a.year > s.year + 1 ? { id: ++sweeps, from: s.year, to: a.year, ms: 500 } : null, era: eraOfYear(a.year) as EraId, sel: null, ...(n !== s.tale && n > 0 ? viewOf(s, n) : {}), tale: n < 0 ? st.findIndex((x, i) => i > 0 && x.year !== undefined) : n }; }
      return { ...s, year: a.year, grow: a.ms ?? 0, sweep: !a.ms && a.year > s.year + 1 ? { id: ++sweeps, from: s.year, to: a.year, ms: 500 } : null, era: eraOfYear(a.year) as EraId };
    case 'era': if (telling(s)) { /* 話のない時代は、進むときは次の段、戻るときは前の段へ */ const st = tales[s.taleId].steps.map((x, i) => ({ e: x.era, i })).filter((x) => x.i > 0 || tales[s.taleId].steps[0].era <= tales[s.taleId].steps[1].era), near = a.era < s.era ? (st.filter((x) => x.e <= a.era).at(-1) ?? st[0]).e : st.find((x) => x.e >= a.era)?.e, n = st.find((x) => x.e === near)?.i; return reducer(s, { t: 'tale', step: n ?? st.at(-1)!.i }); }
    // eslint-disable-next-line no-fallthrough
    { const to = eraEnd[a.era], from = s.era < 3 ? YEAR0 - 1 : Math.min(s.year, eraEnd[a.era - 1] ?? YEAR0 - 1); return { ...s, era: a.era, era0: s.era, draw: s.draw + 1, year: to ?? s.year, grow: 0, sweep: to ? { id: ++sweeps, from, to, ms: a.era === 7 ? 5200 : sweepMs(to - from) } : null, focus: a.era === s.era || s.story ? s.focus : null, }; }
    case 'scale': return { ...s, scale: a.scale, cam: 'scale', focus: null, fit: s.fit + 1 };
    case 'mode': { const m = new Set(s.modes); if (m.has(a.mode)) m.delete(a.mode); else m.add(a.mode); return { ...s, modes: m }; }
    case 'did': return s;
    case 'read': return { ...s, /* 話の段が開くコラムの1枚は 'tale' の sheet から開くので、ここは通らない */ ...leave(s), tab: 'zukan', read: { id: a.id, at: a.at ?? 0 } };
    case 'modesAll': return { ...s, modes: a.on ? all() : new Set() };
    case 'toggle': return { ...s, [a.key]: !s[a.key] };
    case 'select': return { ...s, sel: a.sel, focus: telling(s) ? s.focus : null };
    case 'taleAt': return { ...s, taleAt: a.v, ...(s.tab === 'tree' ? { treeSel: a.v } : {}), ...(s.read ? { read: { ...s.read, at: +a.v } } : {}), ...(s.tab === 'speed' ? { pick: { ...s.pick, pair: a.v } } : {}) };
    case 'zoomTo': return { ...s, sel: a.sel, focus: a.box, ...(a.sel?.type === 'line' || a.sel?.type === 'nr' ? { fit: s.fit + 1 } : near(s, s.scale)) };
    case 'clearHighlight': return { ...s, draw: s.draw + 1, era0: s.era, sweep: null, highlight: [], highlightLabel: '' };
    case 'tree': return { ...s, treeSel: a.id };
    case 'source': return { ...s, tab: 'src', dictSource: a.id };
    case 'jump': {
      const rs = a.routeIds.map((id) => routeById.get(id)!); /* 道筋ごと開くときは、現代まで。未来の線は点線で出る */ const top = Math.max(...rs.map((r) => r.eraId)), era = a.era ?? ((rs.length > 1 ? Math.min(6, top) : top) as EraId);
      /* 地図の中で押したときは、時代も出すものも変えない。選んだ路線は、設定にかかわらず描く */
      if (s.tab === 'map' && rs.length === 1) { const [x0, y0, x1, y1] = boxOf(rs[0].coordinates); return { ...s, sel: { type: 'route', id: rs[0].id }, focus: [x0 - 0.1, y0 - 0.1, x1 + 0.1, y1 + 0.1], hop: s.hop + 1 }; }
      if (s.tab === 'map') return { ...s, draw: s.draw + 1, sweep: null, focus: null, highlight: a.routeIds, highlightLabel: a.label, cam: 'hl', sel: s.sel?.type === 'route' && a.routeIds.includes(s.sel.id) ? s.sel : null, fit: s.fit + 1 };
      return { ...s, tab: 'map', draw: s.draw + 1, sweep: null, grow: 0, era, year: eraEnd[era] ?? s.year, focus: null, highlight: a.routeIds, highlightLabel: a.label, cam: 'hl', sel: rs.length === 1 ? { type: 'route', id: rs[0].id } : null, fit: s.fit + 1 };
    }
    case 'jumpNode': { const n = nodeById.get(a.id)!; const era = Math.max(s.era, n.from) as EraId; return { ...s, tab: 'map', era, year: era === s.era ? s.year : eraEnd[era] ?? s.year, sel: { type: 'node', id: a.id }, ...(s.tab === 'map' ? {} : { highlight: [], highlightLabel: '' }), focus: null, ...near(s, n.region === 'kanto' ? 'kanto' : 'national') }; }
    case 'jumpMark': { const l = landmarkById.get(a.id)!, r = l.near ? 0.06 : 0.55; return { ...s, tab: 'map', era: l.eraId, year: eraEnd[l.eraId] ?? s.year, ...(l.kind === 'umaya' ? { stations: true } : { marks: true }), sel: { type: 'mark', id: a.id }, highlight: [], highlightLabel: '', focus: [l.at[0] - r, l.at[1] - r * 0.8, l.at[0] + r, l.at[1] + r * 0.8], ...near(s, l.near ? 'kanto' : 'national') }; }
    case 'jumpPost': { const p = postById.get(a.id)!; return { ...s, tab: 'map', era: 2, stations: true, modes: new Set(s.modes).add('edo_road'), sel: { type: 'post', id: a.id }, highlight: [], highlightLabel: '', focus: [p.at[0] - 0.4, p.at[1] - 0.32, p.at[0] + 0.4, p.at[1] + 0.32], ...near(s, s.scale) }; }
    /* 駅は、その年の地図で開く */ case 'jumpSta': { const year = Math.min(YEAR1, Math.max(YEAR0, a.year)); return { ...s, tab: 'map', era: eraOfYear(year) as EraId, era0: s.era, year, grow: 0, sweep: null, draw: s.draw + 1, stations: true, modes: new Set(s.modes).add('conventional').add('shinkansen'), sel: { type: a.shin ? 'shin' : 'sta', id: a.id }, highlight: [], highlightLabel: '', focus: [a.at[0] - 0.12, a.at[1] - 0.1, a.at[0] + 0.12, a.at[1] + 0.1], fit: s.fit + 1 }; }
    case 'jumpNr': { const ok = s.era >= 3 && s.year >= a.y, [x0, y0, x1, y1] = a.box, p = Math.max(0.03, (x1 - x0) * 0.1), q = Math.max(0.03, (y1 - y0) * 0.1); return { ...s, tab: 'map', ...(ok ? {} : { era: 6 as EraId, year: eraEnd[6] }), modes: new Set(s.modes).add('national_road'), sel: { type: 'nr', id: a.id }, highlight: [], highlightLabel: '', focus: [x0 - p, y0 - q, x1 + p, y1 + q], fit: s.fit + 1 }; }
    case 'place': return { ...s, tab: 'map', sel: null, highlight: [], highlightLabel: '', focus: [a.at[0] - 0.5, a.at[1] - 0.4, a.at[0] + 0.5, a.at[1] + 0.4], fit: s.fit + 1 };
    case 'go': switch (a.go.k) { case 'route': return reducer(s, { t: 'jump', routeIds: [a.go.id], label: routeById.get(a.go.id)!.name }); case 'terr': return reducer(s, { t: 'pick', key: 'terr', id: a.go.id, tab: 'terr' }); case 'mark': return reducer(s, { t: 'jumpMark', id: a.go.id }); case 'post': return reducer(s, { t: 'jumpPost', id: a.go.id }); case 'node': return reducer(s, { t: 'jumpNode', id: a.go.id }); case 'tree': return { ...s, tab: 'tree', treeSel: a.go.id }; }
    // eslint-disable-next-line no-fallthrough
    case 'story': {
      const b0 = beatOf(s.story); if (a.id === null) return { ...s, story: null, sel: isTarget(b0, s.sel) ? null : s.sel, modes: all(), stations: true, marks: true, han: false, gsi: false, draw: s.draw + 1, era0: s.era, sweep: null };
      const step = a.step ?? 0, story: Reading = { id: a.id, step, at: 0, done: false }, b = beatOf(story); if (!b) return { ...s, tab: 'map', story, sel: null };
      const era = (b.year ? eraOfYear(b.year) : b.era ?? s.era) as EraId;
      return { ...s, tab: 'map', story, sel: null, highlight: [], highlightLabel: '', han: false, gsi: false, terrain: true, lines: true, stations: b.on === 'all' || !!b.stations, marks: b.on === 'all' || !!b.marks, modes: b.on === 'all' ? all() : new Set(b.on), treeSel: null, scale: 'national', cam: 'scale', era, era0: era === s.era ? s.era0 : s.era, year: b.year ?? eraEnd[era] ?? s.year, grow: 0, sweep: null, draw: era === s.era ? s.draw : s.draw + 1, focus: b.box, fit: s.fit + 1, pick: b.do.reduce((v, x) => (x.k === 'tab' && x.pick ? { ...v, [x.pick[0]]: x.pick[1] } : v), s.pick) };
    }
    /* 押す所が見つからない人のために、待っている一手を代わりに打つ */
    case 'act': { const x = actOf(s.story); if (!x) return s; switch (x.k) { case 'era': return reducer(s, { t: 'era', era: x.era }); case 'year': return reducer(s, { t: 'year', year: x.year }); case 'scale': return { ...reducer(s, { t: 'scale', scale: x.scale }) }; case 'mode': return { ...s, modes: new Set(s.modes).add(x.mode) }; case 'only': return { ...s, modes: new Set([x.mode]) }; case 'layer': return { ...s, [x.layer]: true }; case 'tab': return { ...s, tab: x.tab, terrList: false }; case 'tree': return { ...s, treeSel: x.id }; case 'did': case 'plan': return s; default: return reducer(s, { t: 'select', sel: { type: x.k, id: x.id } }); } }
    // eslint-disable-next-line no-fallthrough
    /* 話の続くあいだ、地図の範囲は動かさない */
    case 'tale': { /* 終わっても、地図はそのまま。横の文と下の図だけが消える */ if (a.step === null) return { ...s, ...leave(s), read: null, ...(columnOf(s.taleId) ? { tab: 'zukan' } : {}) };
      const id = a.id ?? s.taleId, def = tales[id], x = def.steps[a.step], first = s.tale === null || id !== s.taleId, to = x.year ?? s.year, from = s.era < 3 ? YEAR0 - 1 : s.year, turn = x.era !== s.era, /* 年ごとに延びる線が、着いたときに出ている場面か */ grows = (x.on ?? def.modes).some((m) => m === 'conventional' || m === 'shinkansen' || m === 'expressway' || m === 'national_road');
      return { ...s, tab: x.tab ?? 'map', tour: null, read: x.sheet ? { id: x.sheet, at: +x.at! } : null, terrList: false, pick: { ...s.pick, ...x.pick, ...(x.tab === 'speed' ? { pair: x.at! } : {}) }, treeSel: x.tab === 'tree' ? x.at! : null, taleAt: x.at ?? '', story: null, tale: a.step, taleId: id, era: x.era, era0: turn ? s.era : s.era0, year: to, grow: 0, /* 先へ進むときは、ふだんの地図と同じに、年の順に線が延びる。話を開いたときと、線のない場面では、年だけが走らないよう、すぐにその年にする */ sweep: !first && !x.tab && s.tab === 'map' && grows && x.year && to > from ? { id: ++sweeps, from, to, ms: Math.min(1800, 500 + (to - from) * 40) } : null, draw: turn ? s.draw + 1 : s.draw, sel: null, highlight: [], highlightLabel: '', focus: x.box ?? def.box, ...(!first && ((x.box ?? def.box) !== s.focus || s.tab !== 'map') ? { fit: s.fit + 1 } : {}),
        ...(first ? { modes: new Set(def.modes), stations: true, marks: true, lines: false, terrain: true, han: false, gsi: false, cam: 'scale', scale: 'national', fit: s.fit + 1 } : {}), ...(first || a.step !== s.tale ? viewOf({ ...s, taleId: id }, a.step) : {}) }; }
    case 'film': {
      const hasNet = (['conventional', 'shinkansen', 'expressway', 'national_road'] as const).some((m) => s.modes.has(m));
      return { ...s, tab: 'map', story: null, era: 7, era0: 2, year: YEARX, grow: 0, sweep: { id: ++sweeps, from: YEAR0 - 1, to: YEARX, ms: 22000, film: true }, draw: s.draw + 1, scale: 'national', cam: 'scale', focus: null, fit: s.fit + 1, sel: null, highlight: [], highlightLabel: '', modes: hasNet ? s.modes : all() };
    }
    case 'show': return { ...s, modes: new Set(s.modes).add(a.era === 2 ? 'edo_road' : a.on === 'lines' ? 'conventional' : 'shinkansen'), tab: 'map', era: a.era, year: eraEnd[a.era] ?? s.year, scale: a.scale, [a.on]: true, sel: null, focus: null, highlight: [], highlightLabel: '', fit: s.fit + 1 };
  }
}
/** いま見ている所。変わったら、戻る先として前の画面を覚える */
const where = (s: State) => telling(s) ? 'map|tale' : s.tab + '|' + (s.tab === 'map' ? (s.story && (!s.sel || isTarget(beatOf(s.story), s.sel)) ? `story${s.story.id}.${s.story.step}` : s.sel ? s.sel.type + s.sel.id : s.highlightLabel) : s.tab === 'tree' ? s.treeSel ?? /* 携帯では、路線図と話が別の画面 */ (matchMedia('(max-width:767px)').matches ? '路線図' : '') : s.tab === 'cor' ? s.pick.cor : s.tab === 'terr' ? (s.tour ? 'tour' + s.tour.q : s.terrList ? '一覧' : s.pick.terr) : s.tab === 'zukan' ? s.read?.id ?? '目次' : s.tab === 'sta' ? s.pick.trip : s.tab === 'speed' ? s.pick.pair : '');
const tabName: Record<Tab, string> = { index: '目次', map: '地図', cor: '道筋', terr: '地形', zukan: 'コラム', sta: '宿場', speed: '速さ', tree: '技術と制度', chron: '年表', src: '出典' };
interface Past { s: State; name: string; scroll: [string, number][] }
const box = '.gp-l,.gp,.drawer-body,.tp-net,.case-card,.page,.dict,.ix,.jn,.lab-body,.rd,.zk';
/** 戻るボタンに書く名前。開いている項目の見出しを使う */
const heading = (s: State) => telling(s) ? 'コラム' : document.querySelector('main .rd h2, main .case-k, main .drawer h2, main .case-card h2, main .cor article h2, main .jn h3')?.textContent?.trim() || tabName[s.tab];
const Ctx = createContext<{ s: State; d: (a: Action) => void; back: () => void; past: string | null } | null>(null);
export function StoreProvider({ children }: { children: ReactNode }) {
  const [v, set] = useState<{ s: State; past: Past[] }>({ s: init, past: [] }); const cur = useRef(v);
  const d = useCallback((a: Action) => { const { s, past } = cur.current; let n = settle(reducer(s, a), a); /* 寄り道の先で駅や道を選んで地図へ来たときと、タイムラプスや物語を始めたときは、読んでいた話を閉じる */ if (n.tale !== null && a.t !== 'tab' && a.t !== 'tale' && ((!telling(s) && telling(n)) || a.t === 'film' || a.t === 'story')) n = { ...n, tale: null, ...(n.modes.size ? {} : { modes: all() }) }; /* ほかへ移ったら、コラムの1枚は閉じる */ if (n.read && a.t !== 'read' && !telling(n)) n = { ...n, read: null }; /* 時代を替える以外の道で年が変わったら、延ばすのをやめる */ if (n.sweep && n.sweep === s.sweep && (n.year !== s.year || n.era !== s.era)) n = { ...n, sweep: null }; const w = where(n); const closing = n.tab === s.tab && w.endsWith('|'); const from = where(s); const keep = w !== from && !closing && /* 駅から駅へ読み進めても、「←」1回で元の画面へ */ !(a.t === 'tree' && s.treeSel && n.treeSel) && !(n.tab === s.tab && from.endsWith('|') && a.t !== 'go'); const last = past.at(-1);
    cur.current = { s: n, past: keep && !(last && where(last.s) === from) ? [...past.slice(-39), { s, name: heading(s), scroll: [...document.querySelectorAll(box)].filter((e) => e.scrollTop > 0).map((e) => [e.className.split(' ')[0], e.scrollTop]) }] : past }; set(cur.current); }, []);
  const back = useCallback(() => { const { past } = cur.current; const p = past.at(-1); if (!p) return; const c = cur.current.s, same = c.scale === p.s.scale && c.highlight === p.s.highlight && c.story?.id === p.s.story?.id && c.story?.step === p.s.story?.step; const pick = p.s.terrList && p.s.tab === 'terr' && c.tab === 'terr' ? { ...p.s.pick, terr: c.pick.terr } : p.s.pick; /* 一覧へは、いま見ていた場所を選んだまま戻る */ cur.current = { s: { ...p.s, pick, fit: same ? c.fit : c.fit + 1, hop: c.hop + 1 }, past: past.slice(0, -1) }; set(cur.current); const put = () => p.scroll.forEach(([c, y]) => document.querySelector('.' + c)?.scrollTo(0, y)); requestAnimationFrame(() => requestAnimationFrame(put)); setTimeout(put, 160); }, []);
  const c = useMemo(() => ({ s: v.s, d, back, past: v.past.at(-1)?.name ?? null }), [v, d, back]); return <Ctx.Provider value={c}>{children}</Ctx.Provider>; }
export function useStore() { const v = useContext(Ctx); if (!v) throw new Error('StoreProvider がない'); return v; }
