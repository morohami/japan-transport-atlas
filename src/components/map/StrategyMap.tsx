import { Castle, Landmark as LandmarkIcon, Layers, Map as MapIcon, Mountain, Palette, TrainFront, X } from 'lucide-react';
import type { ZoomTransform } from 'd3-zoom';
import { lazy, Suspense, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { modes } from '../../data/modes';
import { nodes } from '../../data/nodes';
import { routeById, routes } from '../../data/routes';
import { boxOf, scaleBoxes, toXY, useRealGeo } from '../../lib/geo';
import { actOf, beatOf, isTarget, telling, useStore } from '../../lib/store';
import { TaleHot } from '../../lib/taleHot';
import type { LngLat, Route, ScaleId, TransportMode } from '../../types/atlas';
import { EraSlider } from '../layout/EraSlider';
import { AtlasMap, Pin, type MapNode, type MapRoute } from './AtlasMap';
import { colorData, hanShapes, lineOpen, railData, type RailData } from '../../lib/lazyData';
import { eraEnd, staOpen, isOpen, isPast, nearest, netData, since, YEAR0, YEAR1, type Net } from '../../lib/net';
import { byName } from '../../lib/stations';
import type { SelType } from '../../lib/store';
import { ColorLines, LineDone, NetGrow, NetLines, NetStations } from './NetLayer';
import { NRoadLines, NRoadMarks } from './NRoadLayer';
import { nroadAt, nroadData } from '../../lib/nroads';
import { NetSweep, NRoadGrow } from './NetSweep';
import { FutureNames, FutureWay } from './FutureLayer';
import { calm, filmPending, runYears, startOf, stopYears, useSweepState, type Sweep } from '../../lib/sweep';
import { growth } from '../../lib/grow';
import { PlanLayer } from './PlanLayer';
import { future } from '../../data/future';
import { landmarkById } from '../../data/landmarks';
import { callsOf, tales } from '../../data/tale';
import { ColumnLayer } from './ColumnLayer';
import { spotNo } from '../../lib/spots';
import { ringOwn, TaleRing } from './TaleRing';
import { TaleRoad } from './TaleRoad';
import { HanLabels, HanLayer, MarkLayer, PostLayer, RailLayer, ShinLayer, useLazy } from './Overlays';
const loadDrawer = () => import('./Drawer').then((m) => ({ default: m.Drawer })), Drawer = lazy(loadDrawer);
const Kept = lazy(() => import('./Story').then((m) => ({ default: m.Kept })));
import { GrewBox } from './YearBar';
const scales: [ScaleId, string][] = [['national', '全国'], ['kanto', '首都圏'], ['chukyo', '中京'], ['kansai', '関西']];
export function useMobile() { const q = '(max-width: 767px)'; const [m, set] = useState(() => matchMedia(q).matches); useEffect(() => { const l = matchMedia(q); const f = () => set(l.matches); l.addEventListener('change', f); return () => l.removeEventListener('change', f); }, []); return m; }
/** その範囲に駅がある会社だけの、色の一覧 */
function LineLegend({ data, box, selected, onPick, mobile, shut }: { shut?: boolean; data: RailData; box: readonly number[]; selected?: string; onPick: (id: string) => void; mobile: boolean }) {
  const [open, set] = useState(!mobile && !shut && innerWidth >= 1280); const by = useMemo(() => { const m = new Map<string, RailData['lines']>(); for (const l of data.lines) if (l.center[0] > box[0] && l.center[0] < box[2] && l.center[1] > box[1] - 0.2 && l.center[1] < box[3] + 0.2) m.set(l.company, [...(m.get(l.company) ?? []), l]); return [...m]; }, [data, box]);
  return <section className={`linelegend${open ? '' : ' shut'}`} aria-label="路線の色"><button className="layers-h" aria-expanded={open} onClick={() => set(!open)}><Palette size={15} />路線の色</button>{open && <div className="ll-body">{by.map(([c, ls]) => <div key={c}><h3>{c}</h3><ul>{ls.map((l) => <li key={l.id}><button aria-pressed={l.id === selected} onClick={() => { onPick(l.id); if (mobile) set(false); }}><i style={{ background: l.color ?? '#b9c4c9' }} />{l.name.replace(/（伊勢崎線.*$/, '')}</button></li>)}</ul></div>)}</div>}</section>;
}
/** 地図で駅を押せる倍率 */
const DOTS = 6;
/** 都市圏の路線と、路線ごとの色を出す倍率 */
const CITY = 4;
const metros: readonly ScaleId[] = ['kanto', 'chukyo', 'kansai']; const metroXY = metros.map((id) => { const [a, b, c, e] = scaleBoxes[id], [x0, y0] = toXY([a, e]), [x1, y1] = toXY([c, b]); return [x0, y0, x1, y1]; });
/** 路線ごとの色のデータがある範囲か。ここだけ、色つきの線に差し替える */
const inMetro = (x: number, y: number) => metroXY.some((q) => x > q[0] && x < q[2] && y > q[1] && y < q[3]);
const metroAt = ([x, y]: LngLat) => metros.find((id) => { const [a, b, c, e] = scaleBoxes[id]; return x > a - 0.25 && x < c + 0.25 && y > b - 0.25 && y < e + 0.25; });
/** 道筋の線から近い町だけを残す（地図の単位。3.5＝およそ8km） */
const along = (ids: readonly string[]) => { const ls = ids.map((id) => routeById.get(id)!.coordinates.map(toXY)); return (x: number, y: number) => ls.some((l) => l.some(([bx, by], i) => { if (!i) return Math.hypot(bx - x, by - y) < 3.5; const [ax, ay] = l[i - 1], dx = bx - ax, dy = by - ay, u = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(ax + u * dx - x, ay + u * dy - y) < 3.5; })); };
/** 古代は都から、江戸は日本橋から、遠くへ延びる。1ミリ秒に進む長さ（地図の単位） */
const PACE = 0.16, heart: Record<number, [number, number]> = { 1: toXY([135.75, 35]), 2: toXY([139.774, 35.684]) };
const reachOf = (r: Route) => { const p = r.coordinates.map(toXY), len = p.reduce((v, q, i) => (i ? v + Math.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1]) : 0), 0); return { a: p[0], z: p[p.length - 1], len }; };
/** 線が延びはじめる時刻と、延びきるまでの時間 */
function timing(r: Route, w: Sweep | null): Pick<MapRoute, 'wait' | 'span' | 'back'> { const { a, z, len } = reachOf(r), c = heart[r.eraId], span = Math.max(500, Math.min(2200, len / PACE)); if (!c || w) return { /* 年の分からない線は、その時代が始まる年から */ wait: w && r.eraId > 2 ? startOf(w, since[r.id] ?? (eraEnd[r.eraId - 1] ?? YEAR0 - 1) + 1) : 0, span: Math.min(1400, span) }; const da = Math.hypot(a[0] - c[0], a[1] - c[1]), dz = Math.hypot(z[0] - c[0], z[1] - c[1]); return { wait: (Math.min(da, dz) * 1.1) / PACE, span, back: dz < da }; }
/** 前に引いた回。ほかの画面から戻ったときは、待たずに引く */ let drawnAt = -1; let startedId = 0;
/** 年ごとに延びる順を、手の空いたときに先に計算しておく。前に済んだ年は、すぐ終わる */
function warm(net: Net) { let y = YEAR0, id = 0; const step = () => { growth(net, y++); if (y <= YEAR1) id = window.setTimeout(step, 12); }; id = window.setTimeout(step, 300); return () => clearTimeout(id); }
const camera: { key: string; t: ZoomTransform | null } = { key: '', t: null };
/** 物語で残す線が、もうあるか。時代の区切りでなく、開いた年で見る */ const keptOpen = (id: string, era: number, year: number) => { const r = routeById.get(id)!; return era < 3 ? r.eraId <= era : !isPast(r, era, year) && (since[id] ?? 0) <= year; };
/** 物語で押してもらう駅 */
const Beacon = ({ at, name, onPick }: { at: LngLat; name: string; onPick: () => void }) => { const [x, y] = toXY(at); return <g transform={`translate(${x},${y})`} className="beacon" role="button" tabIndex={0} aria-label={name} onClick={(e) => { e.stopPropagation(); onPick(); }} onKeyDown={(e) => { if (e.key === 'Enter') onPick(); }}><g className="unscale"><circle r={24} className="bc-hit" /><circle r={9} /></g></g>; };
/** 京都で、話の地名と重なる駅の名前 */ const tripOwn = ['京都', '三条', '三条京阪'];
const isFuture = (id: string) => future.some((f) => f.id === id);
export function StrategyMap() {
  const { s, d } = useStore(); const mobile = useMobile(); const [open, setOpen] = useState(() => !matchMedia('(max-width: 767px)').matches);
  /* 画面が低いと二つの小窓が重なるので、片方だけを開く */ const [grew, setGrew] = useState(() => !mobile && innerHeight >= 900); const low = mobile || innerHeight < 900; const openGrew = (v: boolean) => { setGrew(v); if (v) d({ t: 'did', id: 'grew' }); if (v && low) setOpen(false); }, openLayers = (v: boolean) => { setOpen(v); if (v && low) setGrew(false); };
  /** 物語の場面と、そこで出しておく線。道の入り切りは、読む人だけがする */ /** 横で読む話。その段の線だけを太く出す。線も、道の入り切りも、ふだんの地図のまま */ const tdef = tales[s.taleId], told = telling(s) ? tdef.steps[s.tale!] : null, bare = !!told && !!tdef.net, /* 山手線の話では、駅と町の名前を輪の側で出す */ loop = !!told && tdef.id === 'yamanote', /* 送るだけで読むコラム */ own = !!told && !!tdef.own, /* 東京から京都までの話。地名は、その段で使うものだけを出す */ trip = !!told && tdef.id === 'tokaido', /* まだ押していないボタン */ wait = told ? callsOf(told).filter((c) => (c.k === 'mode' ? s.modes.has(c.mode) === !!told.on?.includes(c.mode) : c.k === 'layer' ? s[c.key] === !!told.show?.includes(c.key) : true)) : [], next = wait.length === 1 && wait[0].k === 'next' ? wait[0] : undefined, calls = (k: string, id: string) => (wait.some((c) => c.k === k && (c.k === 'mode' ? c.mode : c.k === 'layer' ? c.key : '') === id) ? 'call' : undefined), { hot } = useContext(TaleHot); const beat = beatOf(s.story), keep = useMemo<readonly string[] | undefined>(() => (told ? (hot ? [hot] : told.all ? tdef.lines.map((l) => l.id) : told.keep ? told.keep.filter((id) => s.modes.has(routeById.get(id)!.mode)) : told.line ? [told.line] : []) : beat?.keep), [told, hot, beat, tdef, s.modes]), act = actOf(s.story); const keptNow = keep?.filter((id) => s.era === 7 || keptOpen(id, s.era, s.year)) ?? []; const uses = (k: string) => !!beat?.do.some((x) => x.k === k || (x.k === 'did' && x.id === k)); const panel = !beat || uses('only') || uses('mode') || uses('layer');
  /* 物語で使う枠は、閉じた所から始める（パソコンの「道」だけは、はじめから開く）。済んだら、携帯では枠を閉じて地図を見せる */ const scene = s.story && `${s.story.id}.${s.story.step}`; useEffect(() => { if (!scene || !beat) return; if (panel) setOpen(!mobile); if (uses('grew')) setGrew(false); wide0.current = 0; }, [scene]); const inPanel = act?.k === 'only' || act?.k === 'mode' || act?.k === 'layer'; useEffect(() => { if (scene && mobile && !inPanel) setOpen(false); }, [scene, inPanel]); // eslint-disable-line
  /* 話の途中で地点を押したとき、説明がすぐ開くように、先に読んでおく */ useEffect(() => { if (s.tale !== null) loadDrawer().catch(() => {}); }, [s.tale !== null]); // eslint-disable-line
  const hl = s.highlight; const [zone, setZone] = useState<ScaleId | 'city' | null>(null);
  useRealGeo(s.era >= 2 || hl.length > 0);
  /** いま寄っている都市圏。手で拡大しても、ボタンで寄っても同じ */ const wide0 = useRef(0); const onArea = useCallback((k: number, at: LngLat) => { setZone(k < CITY ? 'national' : metroAt(at) ?? 'city'); /* 物語：はじめの倍率から、1.5倍より寄ったか */ wide0.current = Math.min(wide0.current || k, k); if (k > wide0.current * 1.5) d({ t: 'did', id: 'zoom' }); }, [d]); const city = zone !== null && zone !== 'national', legendAt = city && zone !== 'city' ? zone : null;
  const selRoute = s.sel?.type === 'route' ? s.sel.id : undefined;
  const back = useRef(drawnAt); useEffect(() => { drawnAt = s.draw; }, [s.draw]);
  const shown = useMemo<MapRoute[]>(() => {
    const open = (r: Route) => isOpen(r, s.era, s.year);
    /* 道筋を選んでいるあいだは、その道筋だけ。まだ開いていない線は細く */ if (hl.length) { const l = routes.filter((r) => hl.includes(r.id) || r.id === selRoute); /* 古い道から順に */ const order = [...l].sort((a, b) => a.eraId - b.eraId || (since[a.id] ?? 0) - (since[b.id] ?? 0)), gap = Math.min(380, 3600 / l.length); return l.map((r) => ({ route: r, state: open(r) || isPast(r, s.era, s.year) ? 'hl' : 'next', wait: order.indexOf(r) * gap })); }
    const again = back.current === s.draw;
    return routes.filter((r) => r.id === selRoute || (keep?.includes(r.id) && (told || keptOpen(r.id, s.era, s.year)) && !isFuture(r.id)) || ((open(r) || (s.era === 7 && r.eraId === 7)) && !r.aside && s.modes.has(r.mode) && !(bare && r.mode === 'conventional') && (city || !r.metro))).map((r) => ({ route: r, state: keep?.includes(r.id) && keptOpen(r.id, s.era, s.year) ? 'hl' : !open(r) ? 'next' : r.eraId === s.era || r.id === selRoute ? 'now' : 'ghost', ...(again ? {} : timing(r, s.sweep)), sprout: !again && s.draw > 0 && r.eraId < s.era && r.eraId > s.era0 }));
  }, [s.era, s.era0, s.draw, s.sweep, s.year, s.modes, hl, city, selRoute, keep, told, bare]);
  const selNode = s.sel?.type === 'node' ? s.sel.id : undefined;
  const shownNodes = useMemo<MapNode[]>(() => { const near = hl.length ? along(hl) : beat ? along([...(keep ?? []), ...(s.modes.size < 5 ? routes.filter((r) => s.modes.has(r.mode) && isOpen(r, s.era, s.year) && !/^nr-/.test(r.id)).map((r) => r.id) : [])]) : null; return (loop || trip || own || (mobile && (beat?.plan || uses('plan'))) ? [] : nodes).filter((n) => !near || n.id === selNode || near(...toXY(n.coordinates))).map((n) => ({ node: n, locked: n.from > s.era })); }, [s.era, s.year, s.modes, hl, selNode, keep, beat, mobile, loop, trip]); // eslint-disable-line
  const unlocked = useMemo(() => new Set(routes.filter((r) => r.eraId <= s.era).map((r) => r.mode)), [s.era]);
  const canLines = s.era >= 3, latest = s.year >= YEAR1; const showLines = canLines && city && !hl.length && s.lines && s.modes.has('conventional'); const showHan = s.era === 2 && s.han;
  const rail = useLazy(showLines, railData), han = useLazy(showHan, hanShapes); const pick = useCallback((type: SelType) => (id: string) => d({ t: 'select', sel: { type, id } }), [d]);
  const pickPost = useMemo(() => pick('post'), [pick]), pickShin = useMemo(() => pick('shin'), [pick]), pickMark = useMemo(() => pick('mark'), [pick]), pickLine = useMemo(() => pick('line'), [pick]), pickHan = useMemo(() => pick('han'), [pick]);
  const zoomLine = (id: string) => { const l = rail.data?.lines.find((x) => x.id === id); if (l) { const [a, b, c, e] = l.box, px = Math.max(0.01, (c - a) * 0.08), py = Math.max(0.01, (e - b) * 0.08); d({ t: 'zoomTo', sel: { type: 'line', id }, box: [a - px, b - py, c + px, e + py] }); } };
  const netOn = s.era >= 3 && !hl.length; const net = useLazy(s.era >= 3, netData); const past = useLazy(showLines && !latest, colorData); const colored = showLines && !!rail.data && latest, old = showLines && !latest ? past.data : null;
  /** 凡例に出す路線。その年に走っているものだけ */ const legend = useMemo(() => (latest ? rail.data : past.data && rail.data ? { ...rail.data, lines: past.data.lines.filter((c) => lineOpen(c, s.year)).map((c) => c.line) } : null), [latest, rail.data, past.data, s.year]);
  /** 明治からあとの鉄道網が読めたら、年ごとの延びる順を裏で計算しておく */
  useEffect(() => { if (!net.data) return; return warm(net.data); }, [net.data]);
  /** 国道は1952年から。この番号の仕組みができた年 */ const nrWant = netOn && s.year >= 1952 && s.modes.has('national_road'); const nr = useLazy(nrWant || s.sel?.type === 'nr', nroadData); const nrOn = nrWant && !!nr.data;
  const pickStation = useCallback((x: number, y: number, r: number, k: number) => { if (!net.data || !netOn || !s.stations || k < DOTS) return false; const m = colored && rail.data ? rail.data.lines.flatMap((l) => l.pts).map((p) => ({ p, d: Math.hypot(p.x - x, p.y - y) })).filter((o) => o.d < r).sort((a, b) => a.d - b.d)[0] : undefined; const q = (m && byName(net.data, m.p.name, m.p.x, m.p.y)) ?? nearest(net.data, x, y, r, (p) => staOpen(p, s.year) && (k >= 22 || !p.tram)); if (!q) return false; d({ t: 'select', sel: { type: 'sta', id: String(q.id) } }); return true; }, [net.data, netOn, s.stations, s.year, d, colored, rail.data]);
  const pickPoint = useCallback((x: number, y: number, r: number, k: number, on?: Element | null) => { const tag = on?.closest<SVGElement>('[data-nr]')?.dataset.nr; if (tag) { d({ t: 'select', sel: { type: 'nr', id: tag } }); return true; } if (pickStation(x, y, r, k)) return true; const q = nrOn && nr.data ? nroadAt(nr.data, x, y, r * 0.8, k, s.year) : undefined; if (!q) return false; d({ t: 'select', sel: { type: 'nr', id: String(q.n) } }); return true; }, [pickStation, nrOn, nr.data, s.year, d]);
  const selOf = (t: SelType) => (s.sel?.type === t ? s.sel.id : undefined); const hideIds = useMemo(() => new Set(showLines && rail.data ? rail.data.lines.map((l) => l.routeId).filter(Boolean) : []), [showLines, rail.data]);
  const growing = netOn && s.grow > 0 && !!net.data;
  /* 時代を替えると、前の時代の終わりから、年の順に線が延びる。終わったら、ふだんの線に静かに入れ替える */
  const sw = useSweepState(), pending = filmPending(s.sweep, sw);
  const waitNr = !!s.sweep?.film && nrWant && !nr.data && !nr.failed;
  useLayoutEffect(() => { const w = s.sweep; if (!w || !netOn || calm()) { stopYears(); return; } if (!net.data || waitNr) return; if (startedId === w.id) return; startedId = w.id; runYears(w, true); }, [s.sweep, netOn, net.data, waitNr]);
  useEffect(() => () => stopYears(), []);
  const run = sw.active && s.sweep && sw.id === s.sweep.id ? { w: s.sweep, end: sw.end } : null;
  const moving = !!run && !run.end, filmMoving = (moving && !!run.w.film) || pending, baseYear = moving ? run.w.from : pending ? YEAR0 - 1 : s.year, on = { rail: s.modes.has('conventional'), shin: s.modes.has('shinkansen'), road: s.modes.has('expressway') };
  const drawn = useMemo(() => shown.filter((r) => !(filmMoving && r.route.eraId >= 3) && (r.route.id === s.sel?.id || (!hideIds.has(r.route.id) && !(nrOn && /^nr-\d$/.test(r.route.id))))), [shown, hideIds, s.sel, nrOn, filmMoving]);
  /** 1年ずつ進めるときの国道 */ const step = growing && !run;
  /** 物語では、話に出る線だけ。通し再生では2026年から見込み線を出す */ const soonIds = trip ? ['sk-linear', 'sk-linear-2'] : told ? undefined : keep?.filter(isFuture); const soon = s.era === 7 && !hl.length && (!filmMoving || (sw.year !== null && sw.year > YEAR1)) && (soonIds ? soonIds.length > 0 : s.modes.has('shinkansen'));
  const markWhy = s.era <= 3 ? '' : '古代・江戸・明治で使える';
  const onNodePick = useCallback((id: string) => d({ t: 'select', sel: { type: 'node', id } }), [d]);
  const onRoutePick = useCallback((id: string) => d({ t: 'select', sel: { type: 'route', id } }), [d]);
  const onBgPick = useCallback(() => d({ t: 'select', sel: null }), [d]);
  const home = hl.length && s.cam === 'hl' ? boxOf(hl.flatMap((id) => routeById.get(id)!.coordinates)) : scaleBoxes[s.scale], f = s.focus;
  /** 物語を読んでいるあいだは、札の場所を空ける。物語と関係のない所を押したら、ふだんの説明を開く */ const tale = !!s.story; const drawer = !!s.sel && !(tale && isTarget(beat, s.sel)); const inset = told ? (mobile ? { top: 80, left: 0, right: 0, bottom: 0 } : { top: 110, left: open && !own ? 330 : 30, right: 40, bottom: 10 }) : tale && !drawer ? (mobile ? { top: s.era >= 3 ? 158 : 62, left: 10, right: 10, bottom: Math.max(290, Math.min(330, innerHeight * 0.4)) + 8 } : { top: s.era >= 3 ? 176 : 100, right: f || innerWidth < 1400 ? 430 : 0, left: f ? (innerWidth < 1200 ? 20 : panel && open ? 345 : 220) : innerWidth < 1400 ? 20 : 130, bottom: 24 }) : mobile ? { top: s.era >= 3 ? (hl.length ? 236 : 166) : (hl.length ? 130 : 110), left: 8, right: 8, bottom: drawer ? Math.round((innerHeight - 84) * 0.56) : 60 } : { top: s.scale === 'national' && !hl.length ? 14 : 78, right: drawer ? 420 : 0, left: open ? (s.scale === 'national' && !hl.length ? (innerWidth < 1280 && !drawer ? 290 : 120) : 190) : 0, bottom: hl.length ? 60 : 14 };
  return <><div data-call={next?.at} data-next={next ? tdef.steps[s.tale! + 1]?.era : undefined} className={`stage${told ? ' told' : ''}${trip ? ' trip' : ''}${own ? ' own' : ''}${showHan ? " show-han" : ""}${tale ? ` telling${panel ? ' t-panel' : ''}${uses('scale') ? ' t-scale' : ''}${uses('grew') ? ' t-grew' : ''}${uses('zoom') ? ' t-zoom' : ''}${s.story?.id ? '' : ' t-pick'}` : ''}`}>
    <AtlasMap label="日本の交通網の地図" near={!!beat?.pin && s.story!.done} routes={drawn} nodes={shownNodes} selected={s.sel?.type === 'node' || s.sel?.type === 'route' ? s.sel.id : null} box={f ?? home} home={home} spot={f} follow={f ? { at: [(f[0] + f[2]) / 2, (f[1] + f[3]) / 2], key: s.hop } : undefined} fitKey={`${s.fit}|${s.scale}`} onPoint={pickPoint} onArea={onArea} keep={camera} under={<>{nrOn && nr.data && <NRoadLines data={nr.data} year={step ? s.year - 1 : baseYear} />}{nrOn && nr.data && step && <NRoadGrow key={s.year} data={nr.data} year={s.year} />}{netOn && net.data && <NetLines net={net.data} year={baseYear} grow={growing} own={moving ? undefined : old?.own} hideIn={colored && !moving ? inMetro : undefined} {...on} />}{run && net.data && <NetSweep key={run.w.id} net={net.data} nr={nrOn ? nr.data : null} w={run.w} end={run.end} {...on} />}{showHan && han.data && <HanLayer data={han.data} selected={selOf('han')} onPick={pickHan} />}</>} hide={own ? '江戸湾、東京湾' : trip ? '東京湾、木曽川、淀川、大阪湾' : undefined} terrain={s.terrain} gsi={s.gsi} inset={inset} drawKey={s.draw} onNode={onNodePick} onRoute={onRoutePick} onBackground={onBgPick}>
      {colored && !moving && rail.data && <RailLayer data={rail.data} skip={trip ? tripOwn : undefined} selected={selOf('line')} onPick={pickLine} />}{old && !moving && <ColorLines data={old} year={s.year} grow={growing} selected={selOf('line')} onPick={pickLine} />}{showHan && han.data && <HanLabels data={han.data} />}
      {!hl.length && (selOf('post') || (s.stations && s.era === 2 && s.modes.has('edo_road'))) && <PostLayer only={!(s.stations && s.era === 2 && s.modes.has('edo_road'))} selected={selOf('post')} onPick={pickPost} />}{beat?.posts && s.story!.done && s.era === 2 && <PostLayer road="tokaido" selected={selOf('post')} onPick={pickPost} />}{growing && net.data && <NetGrow key={s.year} net={net.data} year={s.year} ms={s.grow} hideIn={colored ? inMetro : undefined} rail={s.modes.has('conventional')} shin={s.modes.has('shinkansen')} road={s.modes.has('expressway')} stations={s.stations} />}{netOn && net.data && s.stations && <NetStations net={net.data} year={s.year} grow={growing} hideIn={colored ? inMetro : undefined} selected={selOf('sta')} quiet={loop ? ringOwn : undefined} />}{own && told.trip && <ColumnLayer step={told} i={spotNo(tdef.id, s.tale!)} small={mobile} />}{told && trip && <TaleRoad step={told} faint={s.era > 1 && !s.modes.has('edo_road')} road1={told.keep?.includes('nr-1') && nrOn ? nr.data?.coarse.get(1) : undefined} small={mobile} />}{wait.map((c) => c.k === 'sel' && c.type === 'mark' && s.sel?.type !== 'mark' && <Beacon key={c.id} at={landmarkById.get(c.id)!.at} name={landmarkById.get(c.id)!.name} onPick={() => pickMark(c.id)} />)}{told && tdef.id === 'yamanote' && <TaleRing year={s.era < 3 ? 0 : s.year} more={told.more} picked={selOf('sta') && net.data?.stations[+selOf('sta')!]?.name} small={mobile} />}{!hl.length && s.stations && s.era >= 4 && s.modes.has('shinkansen') && <ShinLayer year={s.year} selected={selOf('shin')} onPick={pickShin} />}
      {nr.data && s.era >= 3 && !hl.length && (nrOn || selOf('nr')) && <NRoadMarks data={nr.data} year={s.year} on={nrOn && !moving} call={uses('nr') && s.modes.size === 1 ? 17 : undefined} selected={selOf('nr')} />}
      {!hl.length && <MarkLayer era={s.era} umaya={s.stations} other={s.marks} selected={selOf('mark')} onPick={pickMark} />}{old && <LineDone data={old} year={s.year} ms={s.grow} />}{soon && <FutureWay year={s.year} only={soonIds} />}{beat && (beat.plan || (uses('plan') && s.story!.done)) && <PlanLayer />}{act?.k === 'sta' && <Beacon at={act.at} name={act.name} onPick={() => d({ t: 'select', sel: { type: 'sta', id: act.id } })} />}{beat?.pin && <Pin at={beat.pin.at} name={beat.pin.name} />}{soon && <FutureNames only={soonIds} onPick={(id) => d({ t: 'select', sel: { type: 'route', id } })} />}
    </AtlasMap>
    <EraSlider net={net.data}>{!told && s.era >= 3 && !hl.length && <GrewBox net={net.data} open={grew} onOpen={openGrew} />}</EraSlider>
    <div className="scale-switch" role="group" aria-label="ズーム"><span>ズーム</span>{scales.map(([id, l]) => <button key={id} data-scale={id} aria-pressed={tale ? s.scale === id : zone === id} onClick={() => d({ t: 'scale', scale: id })}>{l}</button>)}</div>
    {hl.length > 0 && <div className="hl-chip"><span>{s.highlightLabel}</span>{shown.some((r) => r.state === 'next') && <small>点線＝まだない</small>}<button onClick={() => { d({ t: 'clearHighlight' }); }} aria-label="絞り込みを解除"><X size={14} />解除</button></div>}
    {netOn && (!net.data || waitNr) && (!told || on.rail || on.shin || on.road || nrWant) && <p className="net-wait" role="status">{net.failed ? <>鉄道網を読み込めなかった<button onClick={net.again}>もう一度読む</button></> : <><i />鉄道網を読み込み中</>}</p>}
    {showLines && legend && legendAt && legend.lines.length > 0 && <LineLegend key={legendAt} data={legend} box={scaleBoxes[legendAt]} selected={selOf('line')} onPick={zoomLine} mobile={mobile} shut={!!told} />}
    {showLines && !legend && <div className="han-key"><b>路線の色</b><em>{rail.failed || past.failed ? '読み込めなかった。「路線の色」を押し直すと再び読む。' : '読み込み中…'}</em></div>}
    {showHan && <div className="han-key"><b>幕末の領分</b><span><i className="k-han" />藩</span><span><i className="k-baku" />幕領・旗本</span><span><i className="k-other" />相給・寺社ほか</span><em>1868年1月{han.failed ? '読み込めなかった。押し直すと再び読む。' : han.data ? '' : '読み込み中…'}</em></div>}
    {(() => {
      const openModes = modes.filter((m) => unlocked.has(m.id as TransportMode));
      const lockedModes = modes.filter((m) => !unlocked.has(m.id as TransportMode));
      const allOpenOn = openModes.every((m) => s.modes.has(m.id));
      return <section className={`layers${open && panel ? '' : ' shut'}${panel ? '' : keptNow.length ? ' fold' : ' fold none'}`} aria-label="道">
        <div className="layers-t"><button className="layers-h" onClick={() => openLayers(!open)} aria-expanded={open}><Layers size={15} />道</button>{open && panel && !hl.length && openModes.length > 1 && <button className="layers-all" onClick={() => d({ t: 'modesAll', on: !allOpenOn })}>{allOpenOn ? 'すべて選択解除' : 'すべて選択'}</button>}</div>
        {!panel && keptNow.length > 0 && <Suspense fallback={null}><Kept ids={keptNow} onPick={onRoutePick} /></Suspense>}
        {open && panel && !hl.length && <><div className="layers-m">{openModes.map((m) => { const on = s.modes.has(m.id); return <button key={m.id} data-mode={m.id} className={calls('mode', m.id)} aria-pressed={on} onClick={() => d({ t: 'mode', mode: m.id })}><i style={{ background: m.color }} />{m.label}</button>; })}</div>
          {lockedModes.length > 0 && <p className="layers-soon">後の時代：{lockedModes.map((m) => m.short).join('・')}</p>}
          <h3 className="layers-k">レイヤー</h3>
          <div className="layers-x"><button className={calls('layer', 'stations')} aria-pressed={s.stations} onClick={() => d({ t: 'toggle', key: 'stations' })}><TrainFront size={13} />{s.era === 1 ? '駅家' : s.era === 2 ? '宿場' : '駅'}</button>{!markWhy && <button className={calls('layer', 'marks')} aria-pressed={s.marks} onClick={() => d({ t: 'toggle', key: 'marks' })}><LandmarkIcon size={13} />関所・橋</button>}{s.era === 2 && <button data-layer="han" className={calls('layer', 'han')} aria-pressed={showHan} onClick={() => d({ t: 'toggle', key: 'han' })}><Castle size={13} />藩</button>}{canLines && <button className={calls('layer', 'lines')} aria-pressed={s.lines} onClick={() => d({ t: 'toggle', key: 'lines' })}><Palette size={13} />路線の色</button>}</div>
          <div className="layers-f"><button className={calls('layer', 'terrain')} aria-pressed={s.terrain} onClick={() => d({ t: 'toggle', key: 'terrain' })}><Mountain size={13} />地形</button><button data-layer="gsi" className={calls('layer', 'gsi')} aria-pressed={s.gsi} onClick={() => d({ t: 'toggle', key: 'gsi' })} title="国土地理院の、いまの道路や町名が入った地図を重ねる。通信が必要"><MapIcon size={13} />いまの地図を重ねる</button></div>
          <p className="gsi-msg">いまの地図を読み込めなかった</p>
          {mobile && <p className="credit-m">© OpenStreetMap・国土地理院・国土数値情報{s.gsi && '・地理院タイル'}{showHan && '・CODH（CC BY-SA 4.0）'} <button onClick={() => d({ t: 'tab', tab: 'src' })}>出典</button></p>}</>}
      </section>;
    })()}
    <p className="credit">© OpenStreetMap contributors・国土地理院・国土数値情報{s.gsi && '・地理院タイル'}{showHan && '・CODH（CC BY-SA 4.0）'}を加工<button onClick={() => d({ t: 'tab', tab: 'src' })}>出典</button></p>
  </div>{drawer && <Suspense fallback={null}><Drawer /></Suspense>}</>;
}
