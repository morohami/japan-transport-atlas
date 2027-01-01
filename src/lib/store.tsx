import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from 'react';
import { modes } from '../data/modes';
import { nodeById } from '../data/nodes';
import { routeById } from '../data/routes';
import { landmarkById } from '../data/landmarks';
import { postById } from '../data/posts';
import type { EraId, LngLat, ScaleId, TransportMode } from '../types/atlas';
import { boxOf, type Box } from './geo';
import type { Go } from './links';
import { eraEnd, eraOfYear, YEAR0, YEARX } from './net';
import { sweepMs, type Sweep } from './sweep';
import { storyById, type Beat, type Do } from '../data/stories';
import { whatIfById, type WhatIfId } from '../data/whatIf';
export type Tab = 'index' | 'map' | 'cor' | 'terr' | 'sta' | 'speed' | 'tree' | 'chron' | 'src';
/** それぞれの画面で、いま開いている項目 */
export interface Picks { cor: string; terr: string; trip: string; pair: string }
/** mark=関所・橋など、post=宿場、shin=新幹線の駅、line=色分けした路線、han=藩のエリア */
export type SelType = 'node' | 'route' | 'mark' | 'post' | 'shin' | 'line' | 'han' | 'sta' | 'nr';
export type Selection = { type: SelType; id: string } | null;
export type LayerKey = 'terrain' | 'gsi' | 'gsiSwipe' | 'stations' | 'marks' | 'lines' | 'han';
export interface State { tab: Tab; era: EraId; /** 明治からあとの、地図に出す年 */ year: number; grow: number; /** 時代を替えたとき、年の順に延ばす範囲 */ sweep: Sweep | null; /** 増えると、街道や航路の線を引き直す */ draw: number; /** 前に見ていた時代 */ era0: number; scale: ScaleId; modes: ReadonlySet<TransportMode>; terrain: boolean; gsi: boolean; /** いまの地図を重ねているあいだ、めくり棒で左右に見比べるか */ gsiSwipe: boolean; stations: boolean; marks: boolean; lines: boolean; han: boolean; /** 一点へ飛んだときの表示範囲 */ focus: Box | null; /** 地名検索などで打った印 */ pin: { at: LngLat; name: string } | null; sel: Selection; /** 選んだ道筋。解除するか、別の道筋を選ぶまで、時代や範囲を変えても残る */ highlight: readonly string[]; highlightLabel: string; /** 「表示範囲を戻す」で戻る先 */ cam: 'scale' | 'hl'; /** 増えると、範囲に合わせて寄る */ fit: number; /** 増えると、倍率は変えずに、選んだ所が見える位置へずらす */ hop: number; treeSel: string | null; pick: Picks; dictSource: string | null; /** 読んでいる物語。id が 0 のときは、3本から選ぶところ */ story: Reading | null; /** 「もしこの道がなかったら」で開いている事例と、抜いているか */ whatIf: { id: WhatIfId; cut: boolean } | null }
export interface Reading { id: number; step: number; /** この場面で、いくつめの一手を待っているか */ at: number; /** この場面の一手を、ぜんぶ済ませたか */ done: boolean }
type Action =
  | { t: 'tab'; tab: Tab } | { t: 'pick'; key: keyof Picks; id: string; tab?: Tab } | { t: 'era'; era: EraId } | { t: 'year'; year: number; /** 0でなければ、その年の線をこの時間で延ばす */ ms?: number } | { t: 'scale'; scale: ScaleId } | { t: 'mode'; mode: TransportMode } | { t: 'modesAll'; on: boolean } | { t: 'did'; /** 画面の中で済ませた一手。物語だけが使う */ id: string }
  | { t: 'toggle'; key: LayerKey } | { t: 'select'; sel: Selection } | { t: 'clearHighlight' } | { t: 'clearPin' } | { t: 'tree'; id: string | null }
  | { t: 'jump'; routeIds: readonly string[]; label: string; era?: EraId } | { t: 'jumpNode'; id: string } | { t: 'jumpMark'; id: string } | { t: 'jumpPost'; id: string } | { t: 'jumpNr'; id: string; y: number; box: Box } | { t: 'jumpSta'; id: string; at: readonly [number, number]; from: number; to: number } | { t: 'jumpShin'; id: string; at: readonly [number, number]; from: number } | { t: 'jumpHan'; id: string; at: readonly [number, number] } | { t: 'zoomTo'; sel: Selection; box: Box } | { t: 'show'; era: EraId; scale: ScaleId; on: LayerKey } | { t: 'source'; id: string | null } | { t: 'go'; go: Go } | { t: 'place'; at: readonly [number, number]; name?: string } | { t: 'story'; id: number | null; step?: number } | { t: 'whatIf'; id: WhatIfId | null; cut?: boolean } | { t: 'act' } | { t: 'film'; from?: number };
const all = () => new Set(modes.map((m) => m.id));
const init: State = { tab: 'map', era: 1, year: 1945, grow: 0, sweep: null, draw: 0, era0: 0, scale: 'national', modes: all(), terrain: true, gsi: false, gsiSwipe: true, stations: true, marks: true, lines: true, han: false, focus: null, pin: null, sel: null, highlight: [], highlightLabel: '', cam: 'scale', fit: 0, hop: 0, treeSel: null, pick: { cor: 'tokaido', terr: 'tone', trip: 'tokaido', pair: 'walk|shin2020' }, dictSource: null, story: null, whatIf: null };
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
let sweeps = 0;
/** 物語を閉じて通常の表示設定へ戻す */
const endStory = (s: State): Partial<State> => {
  if (!s.story) return {};
  const b0 = beatOf(s.story);
  return { story: null, sel: isTarget(b0, s.sel) ? null : s.sel, modes: all(), stations: true, marks: true, han: false, gsi: false, sweep: null };
};
function reducer(s: State, a: Action): State {
  switch (a.t) {
    case 'tab': {
      const x = actOf(s.story);
      const guided = x?.k === 'tab' && x.tab === a.tab;
      const drop = !!s.story && !guided && (a.tab !== s.tab || a.tab === 'map');
      return { ...s, ...(drop ? endStory(s) : {}), tab: a.tab };
    }
    case 'pick': return { ...s, ...(a.tab && a.tab !== s.tab ? endStory(s) : {}), tab: a.tab ?? s.tab, pick: { ...s.pick, [a.key]: a.id } };
    /* 時代や年を動かしても、開いている説明は閉じない */
    case 'year': return { ...s, year: a.year, grow: a.ms ?? 0, sweep: !a.ms && a.year > s.year + 1 ? { id: ++sweeps, from: s.year, to: a.year, ms: 500 } : null, era: eraOfYear(a.year) as EraId };
    case 'era': { const to = eraEnd[a.era], from = s.era < 3 ? YEAR0 - 1 : Math.min(s.year, eraEnd[a.era - 1] ?? YEAR0 - 1); return { ...s, era: a.era, era0: s.era, draw: s.draw + 1, year: to ?? s.year, grow: 0, sweep: to ? { id: ++sweeps, from, to, ms: a.era === 7 ? 5200 : sweepMs(to - from) } : null, focus: a.era === s.era || s.story ? s.focus : null, }; }
    case 'scale': return { ...s, scale: a.scale, cam: 'scale', focus: null, pin: null, whatIf: null, fit: s.fit + 1 };
    case 'mode': { const m = new Set(s.modes); if (m.has(a.mode)) m.delete(a.mode); else m.add(a.mode); return { ...s, modes: m }; }
    case 'did': return s;
    case 'modesAll': return { ...s, modes: a.on ? all() : new Set() };
    case 'toggle': return { ...s, [a.key]: !s[a.key] };
    case 'select': return { ...s, sel: a.sel, focus: null, pin: a.sel ? null : s.pin };
    case 'zoomTo': return { ...s, sel: a.sel, pin: null, whatIf: null, focus: a.box, ...(a.sel?.type === 'line' || a.sel?.type === 'nr' ? { fit: s.fit + 1 } : near(s, s.scale)) };
    case 'clearHighlight': return { ...s, draw: s.draw + 1, era0: s.era, sweep: null, highlight: [], highlightLabel: '' };
    case 'clearPin': return { ...s, pin: null };
    case 'tree': return { ...s, treeSel: a.id };
    case 'source': return { ...s, ...endStory(s), tab: 'src', dictSource: a.id };
    case 'jump': {
      const rs = a.routeIds.map((id) => routeById.get(id)!); /* 道筋ごと開くときは、現代まで。未来の線は点線で出る */ const top = Math.max(...rs.map((r) => r.eraId)), era = a.era ?? ((rs.length > 1 ? Math.min(6, top) : top) as EraId);
      /* 地図の中で押したときは、時代も出すものも変えない。選んだ路線は、設定にかかわらず描く */
      if (s.tab === 'map' && rs.length === 1 && !s.whatIf) { const [x0, y0, x1, y1] = boxOf(rs[0].coordinates); return { ...s, ...endStory(s), pin: null, sel: { type: 'route', id: rs[0].id }, focus: [x0 - 0.1, y0 - 0.1, x1 + 0.1, y1 + 0.1], hop: s.hop + 1 }; }
      if (s.tab === 'map' && !s.whatIf) return { ...s, ...endStory(s), pin: null, draw: s.draw + 1, sweep: null, focus: null, highlight: a.routeIds, highlightLabel: a.label, cam: 'hl', sel: s.sel?.type === 'route' && a.routeIds.includes(s.sel.id) ? s.sel : null, fit: s.fit + 1 };
      return { ...s, ...endStory(s), tab: 'map', whatIf: null, pin: null, draw: s.draw + 1, sweep: null, grow: 0, era, year: eraEnd[era] ?? s.year, focus: null, highlight: a.routeIds, highlightLabel: a.label, cam: 'hl', sel: rs.length === 1 ? { type: 'route', id: rs[0].id } : null, fit: s.fit + 1 };
    }
    case 'jumpNode': { const n = nodeById.get(a.id)!; const era = Math.max(s.era, n.from) as EraId; return { ...s, ...endStory(s), tab: 'map', whatIf: null, pin: null, era, year: era === s.era ? s.year : eraEnd[era] ?? s.year, sel: { type: 'node', id: a.id }, ...(s.tab === 'map' ? {} : { highlight: [], highlightLabel: '' }), focus: null, ...near(s, n.region === 'kanto' ? 'kanto' : 'national') }; }
    case 'jumpMark': { const l = landmarkById.get(a.id)!, r = l.near ? 0.06 : 0.55; return { ...s, ...endStory(s), tab: 'map', whatIf: null, pin: null, era: l.eraId, year: eraEnd[l.eraId] ?? s.year, ...(l.kind === 'umaya' ? { stations: true } : { marks: true }), sel: { type: 'mark', id: a.id }, highlight: [], highlightLabel: '', focus: [l.at[0] - r, l.at[1] - r * 0.8, l.at[0] + r, l.at[1] + r * 0.8], ...near(s, l.near ? 'kanto' : 'national') }; }
    case 'jumpPost': { const p = postById.get(a.id)!; return { ...s, ...endStory(s), tab: 'map', whatIf: null, pin: null, era: 2, stations: true, modes: new Set(s.modes).add('edo_road'), sel: { type: 'post', id: a.id }, highlight: [], highlightLabel: '', focus: [p.at[0] - 0.4, p.at[1] - 0.32, p.at[0] + 0.4, p.at[1] + 0.32], ...near(s, s.scale) }; }
    case 'jumpNr': { const ok = s.era >= 3 && s.year >= a.y, [x0, y0, x1, y1] = a.box, p = Math.max(0.03, (x1 - x0) * 0.1), q = Math.max(0.03, (y1 - y0) * 0.1); return { ...s, ...endStory(s), tab: 'map', whatIf: null, pin: null, ...(ok ? {} : { era: 6 as EraId, year: eraEnd[6] }), modes: new Set(s.modes).add('national_road'), sel: { type: 'nr', id: a.id }, highlight: [], highlightLabel: '', focus: [x0 - p, y0 - q, x1 + p, y1 + q], fit: s.fit + 1 }; }
    case 'jumpSta': { const ok = s.era >= 3 && s.year >= a.from && s.year <= a.to, year = ok ? s.year : Math.min(a.to, Math.max(a.from, 2025)), era = eraOfYear(year) as EraId; return { ...s, tab: 'map', story: null, whatIf: null, pin: null, era, year, stations: true, modes: new Set(s.modes).add('conventional'), sel: { type: 'sta', id: a.id }, highlight: [], highlightLabel: '', focus: [a.at[0] - 0.18, a.at[1] - 0.14, a.at[0] + 0.18, a.at[1] + 0.14], fit: s.fit + 1 }; }
    case 'jumpShin': { const ok = s.era >= 4 && s.year >= a.from, year = ok ? s.year : Math.max(a.from, eraEnd[6]), era = eraOfYear(year) as EraId; return { ...s, tab: 'map', story: null, whatIf: null, pin: null, era, year, stations: true, modes: new Set(s.modes).add('shinkansen'), sel: { type: 'shin', id: a.id }, highlight: [], highlightLabel: '', focus: [a.at[0] - 0.3, a.at[1] - 0.24, a.at[0] + 0.3, a.at[1] + 0.24], fit: s.fit + 1 }; }
    case 'jumpHan': return { ...s, tab: 'map', story: null, whatIf: null, pin: null, era: 2, han: true, sel: { type: 'han', id: a.id }, highlight: [], highlightLabel: '', focus: [a.at[0] - 0.65, a.at[1] - 0.52, a.at[0] + 0.65, a.at[1] + 0.52], fit: s.fit + 1 };
    case 'place': { const r = a.name ? 0.14 : 0.5, q = a.name ? 0.11 : 0.4; return { ...s, tab: 'map', story: null, whatIf: null, sel: null, pin: a.name ? { at: [a.at[0], a.at[1]], name: a.name } : null, highlight: [], highlightLabel: '', focus: [a.at[0] - r, a.at[1] - q, a.at[0] + r, a.at[1] + q], fit: s.fit + 1 }; }
    case 'whatIf': {
      if (a.id === null) return { ...s, whatIf: null, focus: null, fit: s.fit + 1 };
      if (a.cut !== undefined && s.whatIf?.id === a.id) return { ...s, whatIf: { id: a.id, cut: a.cut } };
      const c = whatIfById.get(a.id); if (!c) return s;
      return { ...s, tab: 'map', story: null, sel: null, pin: null, highlight: [], highlightLabel: '', whatIf: { id: a.id, cut: a.cut ?? false }, focus: c.box, fit: s.fit + 1 };
    }
    case 'go': switch (a.go.k) { case 'route': return reducer(s, { t: 'jump', routeIds: [a.go.id], label: routeById.get(a.go.id)!.name }); case 'terr': return reducer(s, { t: 'pick', key: 'terr', id: a.go.id, tab: 'terr' }); case 'mark': return reducer(s, { t: 'jumpMark', id: a.go.id }); case 'post': return reducer(s, { t: 'jumpPost', id: a.go.id }); case 'node': return reducer(s, { t: 'jumpNode', id: a.go.id }); case 'tree': return { ...s, tab: 'tree', treeSel: a.go.id }; }
    // eslint-disable-next-line no-fallthrough
    case 'story': {
      const b0 = beatOf(s.story); if (a.id === null) return { ...s, story: null, sel: isTarget(b0, s.sel) ? null : s.sel, modes: all(), stations: true, marks: true, han: false, gsi: false, draw: s.draw + 1, era0: s.era, sweep: null };
      const step = a.step ?? 0, story: Reading = { id: a.id, step, at: 0, done: false }, b = beatOf(story); if (!b) return { ...s, tab: 'map', whatIf: null, pin: null, story, sel: null };
      const era = (b.year ? eraOfYear(b.year) : b.era ?? s.era) as EraId;
      return { ...s, tab: 'map', whatIf: null, pin: null, story, sel: null, highlight: [], highlightLabel: '', han: false, gsi: false, terrain: true, lines: true, stations: b.on === 'all' || !!b.stations, marks: b.on === 'all' || !!b.marks, modes: b.on === 'all' ? all() : new Set(b.on), treeSel: null, scale: 'national', cam: 'scale', era, era0: era === s.era ? s.era0 : s.era, year: b.year ?? eraEnd[era] ?? s.year, grow: 0, sweep: null, draw: era === s.era ? s.draw : s.draw + 1, focus: b.box, fit: s.fit + 1, pick: b.do.reduce((v, x) => (x.k === 'tab' && x.pick ? { ...v, [x.pick[0]]: x.pick[1] } : v), s.pick) };
    }
    /* 押す所が見つからない人のために、待っている一手を代わりに打つ */
    case 'act': { const x = actOf(s.story); if (!x) return s; switch (x.k) { case 'era': return reducer(s, { t: 'era', era: x.era }); case 'year': return reducer(s, { t: 'year', year: x.year }); case 'scale': return { ...reducer(s, { t: 'scale', scale: x.scale }) }; case 'mode': return { ...s, modes: new Set(s.modes).add(x.mode) }; case 'only': return { ...s, modes: new Set([x.mode]) }; case 'layer': return { ...s, [x.layer]: true }; case 'tab': return { ...s, tab: x.tab }; case 'tree': return { ...s, treeSel: x.id }; case 'did': case 'plan': return s; default: return reducer(s, { t: 'select', sel: { type: x.k, id: x.id } }); } }
    // eslint-disable-next-line no-fallthrough
    case 'film': {
      const hasNet = (['conventional', 'shinkansen', 'expressway', 'national_road'] as const).some((m) => s.modes.has(m));
      const start = a.from !== undefined && a.from > YEAR0 && a.from < YEARX ? a.from : YEAR0 - 1;
      const ms = Math.max(3500, Math.round(22000 * ((YEARX - start) / (YEARX - (YEAR0 - 1)))));
      return { ...s, tab: 'map', story: null, whatIf: null, pin: null, era: 7, era0: start < YEAR0 ? 2 : s.era, year: YEARX, grow: 0, sweep: { id: ++sweeps, from: start, to: YEARX, ms, film: true }, draw: s.draw + 1, scale: 'national', cam: 'scale', focus: null, fit: s.fit + 1, sel: null, highlight: [], highlightLabel: '', modes: hasNet ? s.modes : all() };
    }
    case 'show': return { ...s, ...endStory(s), whatIf: null, pin: null, modes: new Set(s.modes).add(a.era === 2 ? 'edo_road' : a.on === 'lines' ? 'conventional' : 'shinkansen'), tab: 'map', era: a.era, year: eraEnd[a.era] ?? s.year, scale: a.scale, [a.on]: true, sel: null, focus: null, highlight: [], highlightLabel: '', fit: s.fit + 1 };
  }
}
/** いま見ている所。変わったら、戻る先として前の画面を覚える */
const where = (s: State) => s.tab + '|' + (s.tab === 'map' ? (s.whatIf ? `whatif${s.whatIf.id}` : s.story && (!s.sel || isTarget(beatOf(s.story), s.sel)) ? `story${s.story.id}.${s.story.step}` : s.sel ? s.sel.type + s.sel.id : s.pin ? 'pin' + s.pin.name : s.highlightLabel) : s.tab === 'tree' ? s.treeSel ?? '' : s.tab === 'cor' ? s.pick.cor : s.tab === 'terr' ? s.pick.terr : s.tab === 'sta' ? s.pick.trip : s.tab === 'speed' ? s.pick.pair : '');
const tabName: Record<Tab, string> = { index: '目次', map: '地図', cor: '道筋', terr: '地形', sta: '宿場', speed: '速さ', tree: '技術と制度', chron: '年表', src: '出典' };
interface Past { s: State; name: string; scroll: [string, number][] }
const box = '.drawer-body,.tree-detail,.case-card,.page,.dict,.ix,.jn,.lab-body';
/** 戻るボタンに書く名前。開いている項目の見出しを使う */
const heading = (s: State) => document.querySelector('main .case-k, main .drawer h2, main .tree-detail h2, main .case-card h2, main .cor article h2, main .jn h3')?.textContent?.trim() || tabName[s.tab];
const Ctx = createContext<{ s: State; d: (a: Action) => void; back: () => void; past: string | null } | null>(null);
export function StoreProvider({ children }: { children: ReactNode }) {
  const [v, set] = useState<{ s: State; past: Past[] }>({ s: init, past: [] }); const cur = useRef(v);
  const d = useCallback((a: Action) => { const { s, past } = cur.current; let n = settle(reducer(s, a), a); /* 時代を替える以外の道で年が変わったら、延ばすのをやめる */ if (n.sweep && n.sweep === s.sweep && (n.year !== s.year || n.era !== s.era)) n = { ...n, sweep: null }; const w = where(n); const closing = n.tab === s.tab && w.endsWith('|'); const from = where(s); const keep = w !== from && !closing && !(n.tab === s.tab && from.endsWith('|') && a.t !== 'go'); const last = past.at(-1);
    cur.current = { s: n, past: keep && !(last && where(last.s) === from) ? [...past.slice(-39), { s, name: heading(s), scroll: [...document.querySelectorAll(box)].filter((e) => e.scrollTop > 0).map((e) => [e.className.split(' ')[0], e.scrollTop]) }] : past }; set(cur.current); }, []);
  const back = useCallback(() => { const { past } = cur.current; const p = past.at(-1); if (!p) return; const c = cur.current.s, same = c.scale === p.s.scale && c.highlight === p.s.highlight && c.whatIf?.id === p.s.whatIf?.id && c.story?.id === p.s.story?.id && c.story?.step === p.s.story?.step; cur.current = { s: { ...p.s, fit: same ? c.fit : c.fit + 1, hop: c.hop + 1 }, past: past.slice(0, -1) }; set(cur.current); const put = () => p.scroll.forEach(([c, y]) => document.querySelector('.' + c)?.scrollTo(0, y)); requestAnimationFrame(() => requestAnimationFrame(put)); setTimeout(put, 160); }, []);
  const c = useMemo(() => ({ s: v.s, d, back, past: v.past.at(-1)?.name ?? null }), [v, d, back]); return <Ctx.Provider value={c}>{children}</Ctx.Provider>; }
export function useStore() { const v = useContext(Ctx); if (!v) throw new Error('StoreProvider がない'); return v; }
