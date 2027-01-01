import { select } from 'd3-selection';
import { reach } from '../../lib/net';
import 'd3-transition';
import { Focus, MoveHorizontal } from 'lucide-react';
import { zoom, zoomIdentity, zoomTransform, type D3ZoomEvent, type ZoomBehavior, type ZoomTransform } from 'd3-zoom';
import { createContext, memo, useCallback, useContext, useDeferredValue, useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react';
import chukyo from '../../assets/relief-chukyo-kansai.webp';
import kanto from '../../assets/relief-kanto.webp';
import national from '../../assets/relief-national.webp';
import { modeById } from '../../data/modes';
import { majorNodeIds } from '../../data/nodes';
import relief from '../../data/relief.json';
import { terrainLabels as baseLabels } from '../../data/terrain';
import { borderPath, coastPath, fineLand, fromXY, isReal, lakePaths, landPath, partsIn, riverPaths, routePath, toXY, useRealGeo, type Box, type FineLand } from '../../lib/geo';
import type { AtlasNode } from '../../data/nodes';
import type { LngLat, Route } from '../../types/atlas';
import { GsiTiles } from './GsiTiles';

export type RouteState = 'now' | 'ghost' | 'hl' | 'dim' | /** まだ開いていない */ 'next' | /** もしなかったらで抜いた線 */ 'cut';
/** wait・span・back・sprout は、線を引き直すときだけ使う。wait=延びはじめるまで(ms)、span=延びきるまで(ms)、back=終点の側から、sprout=破線の線も延ばす */
export interface MapRoute { route: Route; state: RouteState; wait?: number; span?: number; back?: boolean; sprout?: boolean }
export interface MapNode { node: AtlasNode; locked: boolean }
/** いまの表示範囲。重ねるものが、画面に入る分だけを描くために使う */
export interface View { x: number; y: number; k: number; w: number; h: number }
const ViewCtx = createContext<View>({ x: 0, y: 0, k: 1, w: 0, h: 0 }); export const useView = () => useContext(ViewCtx);
interface Props {
  /** 空いた所を押したとき。地図の単位の位置と、押した点とみなす半径。何かを選んだら true */ onPoint?: (x: number, y: number, r: number, k: number, on?: Element) => boolean;
  routes: MapRoute[]; nodes?: MapNode[]; selected?: string | null; box: Box; fitKey: string; /** 「表示範囲を戻す」で戻る範囲。なければ box */ home?: Box; /** 倍率は変えず、この点が見えないときだけ地図をずらす。margin は端からの余白（画面に対する割合） */ follow?: { at: LngLat; key: string | number; margin?: number }; /** 「選んだ所を拡大」で寄る範囲 */ spot?: Box | null; terrain?: boolean; gsi?: boolean; /** いまの地図をめくり棒で左右に見比べる */ gsiSwipe?: boolean; /** この場所だけの細かい陰影。中は全国の陰影を出さない */ detail?: { href: string; box: Box; full?: boolean };
  /** ドロワーなどで隠れる余白(px) */ inset?: { top?: number; right?: number; bottom?: number; left?: number };
  /** 町なかまで寄ってよい */ near?: boolean; onNode?: (id: string) => void; onRoute?: (id: string) => void; onBackground?: () => void; /** 見ている倍率と、まん中の場所 */ onArea?: (k: number, at: LngLat) => void; /** ほかの画面へ行って戻ったとき、前の倍率と位置から始めるための覚え */ keep?: { key: string; t: ZoomTransform | null };   /** 路線の下に敷くもの（藩のエリアなど） */ under?: ReactNode; children?: ReactNode; label: string; controls?: boolean; drawKey?: string | number; /** 点と同じ名前の地名は出さない（、で区切る） */ hide?: string; /** 最初から関東・中京関西の細かい陰影も出す（宿場など） */ hiRelief?: boolean;
}
const place = (m: { west: number; north: number; east: number; south: number }) => { const [x, y] = toXY([m.west, m.north]), [x2, y2] = toXY([m.east, m.south]); return { x, y, width: x2 - x, height: y2 - y }; };
const Relief = memo(function Relief({ detail, hi }: { detail?: { href: string; box: Box; full?: boolean }; hi: boolean }) {
  const q = detail && place({ west: detail.box[0], south: detail.box[1], east: detail.box[2], north: detail.box[3] });
  /* 細かい陰影がある所は、全国の粗い陰影をくり抜く。重ねると、海岸が四角い段々になる */ const n = place(relief.national), hole = [relief.kanto, relief['chukyo-kansai']].map((q) => { const b = place(q); return `M${b.x},${b.y}h${b.width}v${b.height}h${-b.width}z`; });
  return <>{q && <><defs><clipPath id="relief-c"><path clipRule="evenodd" d={`M${n.x},${n.y}h${n.width}v${n.height}h${-n.width}zM${q.x},${q.y}h${q.width}v${q.height}h${-q.width}z`} /></clipPath></defs><image className="relief-one" href={detail.href} {...q} preserveAspectRatio="none" /></>}<g className="relief" clipPath={q && 'url(#relief-c)'}><defs><clipPath id="relief-a"><path clipRule="evenodd" d={`M${n.x},${n.y}h${n.width}v${n.height}h${-n.width}z${hole[0]}`} /></clipPath><clipPath id="relief-b"><path clipRule="evenodd" d={`M${n.x},${n.y}h${n.width}v${n.height}h${-n.width}z${hole[1]}`} /></clipPath></defs><g className="relief-lo"><g><image href={national} {...n} preserveAspectRatio="none" /></g></g>{hi && <g className="relief-hi"><image href={kanto} {...place(relief.kanto)} preserveAspectRatio="none" /><image href={chukyo} {...place(relief['chukyo-kansai'])} preserveAspectRatio="none" /></g>}</g></>;
});
const Base = memo(function Base({ terrain, detail, hi }: { terrain: boolean; detail?: { href: string; box: Box; full?: boolean }; hi: boolean }) {
  return <>
    <path className="land" d={landPath} /><Fine />{terrain && <Relief detail={detail} hi={hi} />}
    <path className="coast" d={coastPath} /><path className="border" d={borderPath} /><FineLines />
    <g className="water">{lakePaths.map((r, i) => <path key={i} className="lake" d={r.d} />)}{riverPaths.map((r) => <path key={r.name} d={r.d} />)}</g>{terrain && detail?.full && <image className="relief-full" href={detail.href} {...place({ west: detail.box[0], south: detail.box[1], east: detail.box[2], north: detail.box[3] })} preserveAspectRatio="none" />}
  </>;
});
/** 拡大すると、細かい海岸線に差し替える。見えている地方が全部そろうまでは、粗い線のまま出す */
function useFine() {
  const v = useDeferredValue(useView()); const [f, set] = useState<ReadonlyMap<number, FineLand>>(new Map()); const on = v.k >= 12 && v.w > 0; const m = 0.35, a = (-m * v.w - v.x) / v.k, b = (-m * v.h - v.y) / v.k, c = ((1 + m) * v.w - v.x) / v.k, d = ((1 + m) * v.h - v.y) / v.k; const need = on ? partsIn(a, b, c, d) : [], key = need.join();
  useEffect(() => { let live = true; for (const n of need) if (!f.has(n)) fineLand(n).then((x) => { if (live) set((o) => (o.has(n) ? o : new Map(o).set(n, x))); }, () => {}); return () => { live = false; }; }, [key]); // eslint-disable-line
  if (!on || need.some((n) => !f.has(n))) return null; const all = need.map((n) => f.get(n)!); return (k: keyof FineLand) => all.flatMap((l) => l[k]).filter((q) => q.box[0] < c && q.box[2] > a && q.box[1] < d && q.box[3] > b).map((q) => q.d).join('');
}
function Fine() { const see = useFine(); return see && <g className="fine"><path className="land" d={see('land')} /></g>; }
function FineLines() { const see = useFine(); return see && <g className="fine"><path className="coast" d={see('coast')} /><path className="border" d={see('border')} /></g>; }
type PassLabel = { t: string; at: LngLat; kind: 'pass'; tier: 'm' };
let passCache: PassLabel[] | null = null;
let passPromise: Promise<PassLabel[]> | null = null;
const loadPassLabels = (): Promise<PassLabel[]> => {
  if (passCache) return Promise.resolve(passCache);
  return (passPromise ??= import('../../data/terrainCases').then((m) => (passCache = m.terrainCases.filter((c) => c.pass).map((c) => ({ t: c.pass!.name, at: c.pass!.at, kind: 'pass' as const, tier: 'm' as const })))));
};
const Labels = memo(function Labels({ hide, zoomed }: { hide?: string; zoomed: boolean }) {
  const [passes, setPasses] = useState<PassLabel[]>(() => passCache ?? []);
  useEffect(() => {
    if (!zoomed || passCache) { if (passCache && !passes.length) setPasses(passCache); return; }
    let live = true;
    loadPassLabels().then((l) => { if (live) setPasses(l); }, () => {});
    return () => { live = false; };
  }, [zoomed, passes.length]);
  const allLabels = useMemo(() => (passes.length ? [...baseLabels, ...passes] : baseLabels), [passes]);
  return <g className="tlabels" aria-hidden>{allLabels.filter((l) => !hide?.split('、').includes(l.t)).map((l) => { const [x, y] = toXY(l.at); return <g key={l.t} transform={`translate(${x},${y})`} className={`tl tl-${l.kind} tier-${l.tier}`}><g className="unscale">{l.kind === 'pass' && <path d="M-4,3 L0,-4 L4,3Z" />}<text y={l.kind === 'pass' ? 14 : 0}>{l.t}</text></g></g>; })}</g>;
});
const RouteLine = memo(function RouteLine({ route: r, state, on, onRoute, wait = 0, span = 1100, back, sprout, geoReady: _g }: MapRoute & { on: boolean; onRoute?: (id: string) => void; geoReady: boolean }) {
  const m = modeById[r.mode], d = routePath(r); const w = r.pax ? 1.2 + (r.pax / 9859940) * 3.4 : m.width; const v = { '--c': m.color, '--w': w + 'px', '--dl': Math.round(wait) + 'ms', '--dt': Math.round(span) + 'ms', '--o': back ? -1 : 1 } as React.CSSProperties;
  const live = state === 'now' || state === 'hl';
  /* 破線は、実線のまま延ばしてから破線に替える */ const [drawing, setDrawing] = useState(!!sprout || (live && !!r.status)); const one = drawing || (live && !r.status) ? 1 : undefined;
  return <g className={`rt rt-${r.mode} rt-${state}${isReal(r.id) ? ' rt-real' : ''}${r.status ? ' rt-plan' : ''}${drawing ? ' rt-sprout' : ''}${on ? ' rt-on' : ''}`} style={v} data-route={r.id}>
    {(state === 'ghost' || state === 'cut') && <path className="rt-under" d={d} />}{live && <><path className="rt-case" d={d} pathLength={one} /><path className="rt-glow" d={d} pathLength={one} /></>}
    <path className="rt-line" d={d} pathLength={one} onAnimationEnd={drawing ? () => setDrawing(false) : undefined} />
    {onRoute && state !== 'dim' && <path className="rt-hit" d={d} onClick={(e) => { e.stopPropagation(); onRoute(r.id); }}><title>{r.name}</title></path>}
  </g>;
});
const born0 = {}; const major = new Set(majorNodeIds);
const anchor: Record<string, [number, number, string]> = { nihonbashi: [12, 4, 'start'], aqualine: [12, 24, 'start'], yokohama: [-11, 14, 'end'], kyoto: [2, -12, 'middle'], osaka: [-4, 22, 'end'], nagoya: [6, 21, 'start'], honshi: [-10, -8, 'end'], kanmon: [-8, 20, 'end'], hakata: [-14, 23, 'start'], kanazawa: [-12, 4, 'end'], 'sakata-niigata': [-12, 4, 'end'], shintomei: [10, 18, 'start'], sapporo: [-12, 4, 'end'], shinjuku: [-10, 0, 'end'], shibuya: [-10, 8, 'end'], shinagawa: [10, 10, 'start'], ikebukuro: [-10, -5, 'end'], musashikosugi: [-11, 4, 'end'], goka: [-12, -4, 'end'], haneda: [11, 8, 'start'] };
/** 名前を出す段階の境目（倍率） */
export const zoomSteps = [6, 12, 20, 30, 44, 62, 110, 200];
export function AtlasMap({ routes, nodes = [], selected, box, fitKey, terrain = true, gsi = false, gsiSwipe = false, detail, inset, onNode, onRoute, onBackground, onPoint, onArea, keep, under, children, label, controls = true, drawKey, hide, home, follow, spot, hiRelief = false, near }: Props) {
  const wrap = useRef<HTMLDivElement>(null), svg = useRef<SVGSVGElement>(null), g = useRef<SVGGElement>(null), zb = useRef<ZoomBehavior<HTMLDivElement, unknown>>(null);
  const clipId = useId(), clipRect = useRef<SVGRectElement>(null), barRef = useRef<HTMLDivElement>(null), splitRef = useRef(0.5);
  const [split, setSplit] = useState(0.5);
  const swipeOn = gsi && gsiSwipe;
  const applyClip = useCallback((f: number, t: { x: number; y: number; k: number }) => {
    const { w, h } = size.current, r = clipRect.current; if (!w || !h || !r) return;
    r.setAttribute('x', String((f * w - t.x) / t.k));
    r.setAttribute('y', String(-t.y / t.k - 4000));
    r.setAttribute('width', String(Math.max(0, ((1 - f) * w) / t.k + 4000)));
    r.setAttribute('height', String(h / t.k + 8000));
  }, []);
  const setSwipe = useCallback((next: number) => {
    const f = Math.min(0.95, Math.max(0.05, next));
    splitRef.current = f;
    if (barRef.current) barRef.current.style.left = `${f * 100}%`;
    if (wrap.current) applyClip(f, zoomTransform(wrap.current));
    setSplit(f);
  }, [applyClip]);
  const [view, setView] = useState({ x: 0, y: 0, k: 1 }); const size = useRef({ w: 0, h: 0 }); const boxRef = useRef(box); boxRef.current = box; const insRef = useRef(inset); insRef.current = inset;
  const goal = useRef<ZoomTransform | null>(null); const keyRef = useRef(fitKey); keyRef.current = fitKey;
  const go2 = useCallback((t: ZoomTransform, ms: number) => {
    const s = select(wrap.current!); const calm = matchMedia('(prefers-reduced-motion: reduce)').matches || document.hidden; s.interrupt();
    if (ms && !calm) { goal.current = t; s.transition().duration(ms).call(zb.current!.transform, t).on('end', () => { goal.current = null; }); } else { goal.current = null; s.call(zb.current!.transform, t); }
  }, []);
  /* 川幅まで焼いた絵がある所は、もっと寄れる */ const deep = useRef(false); deep.current = !!detail?.full; /* 町なかまで寄る場面 */ const nearRef = useRef(false); nearRef.current = !!near;
  const fit = useCallback((ms: number, to?: Box) => {
    const { w, h } = size.current; if (!w || !zb.current || !svg.current) return; const i = insRef.current ?? {}; const [a, b, c, d] = to ?? boxRef.current; const [x0, y0] = toXY([a, d]), [x1, y1] = toXY([c, b]);
    const L = (i.left ?? 0) + 16, R = (i.right ?? 0) + 16, T = (i.top ?? 0) + 12, B = (i.bottom ?? 0) + 12; const aw = Math.max(80, w - L - R), ah = Math.max(80, h - T - B);
    const least = deep.current ? 0.05 : 1, k = Math.min(deep.current ? 2400 : nearRef.current ? 1200 : 170, Math.max(0.35, Math.min(aw / Math.max(x1 - x0, least), ah / Math.max(y1 - y0, least)))); const t = zoomIdentity.translate(L + aw / 2 - (k * (x0 + x1)) / 2, T + ah / 2 - (k * (y0 + y1)) / 2).scale(k);
    go2(t, ms);
  }, [go2]);
  useEffect(() => {
    const el = svg.current!, box = wrap.current!; let raf = 0, drawn = 0, at = zoomIdentity;
    const z = zoom<HTMLDivElement, unknown>().filter((e) => (!e.ctrlKey || e.type === 'wheel') && !e.button && !(e.target as Element).closest('.zoomer,.swipe-bar')).scaleExtent([0.35, 2600]).translateExtent([[-500, -400], [1700, 1500]]).on('zoom', (e: D3ZoomEvent<HTMLDivElement, unknown>) => {
      const t = e.transform; if (keep) { keep.t = t; keep.key = keyRef.current; } /* 動いているあいだは、描いてある絵を1枚のまま動かす。線の太さと文字は、合間に描き直す。毎コマ描き直すと、都市圏で引っかかる */
      const draw = () => { clearTimeout(raf); drawn = performance.now(); at = t; el.style.transform = ''; const n = g.current!; n.setAttribute('transform', t.toString()); n.style.setProperty('--k', String(t.k)); applyClip(splitRef.current, t); el.dataset.tier = t.k < 2.6 ? 'n' : t.k < 7 ? 'm' : 'c'; if (t.k >= 26) el.dataset.near = ''; else delete el.dataset.near; el.dataset.z = String(zoomSteps.filter((q) => t.k >= q).length); setView({ x: t.x, y: t.y, k: t.k }); drawn = performance.now(); };
      const f = t.k / at.k, x = t.x - at.x * f, y = t.y - at.y * f, { w, h } = size.current; const far = f < 0.6 || f > 1.8 || (f > 0.95 && f < 1.05 && (Math.abs(x) > w * 0.2 || Math.abs(y) > h * 0.2));
      clearTimeout(raf); if (!drawn || (far && performance.now() - drawn > 250)) { draw(); return; } el.style.transform = `translate(${x}px,${y}px) scale(${f})`; raf = window.setTimeout(draw, 120);
    });
    zb.current = z; const s = select(box); s.call(z).on('dblclick.zoom', null);
    const ro = new ResizeObserver(([e]) => { const p = size.current, w = e.contentRect.width, h = e.contentRect.height; size.current = { w, h }; /* 画面の大きさが少し変わっただけなら、倍率も中心も保つ */ if (p.w && w && Math.abs(w - p.w) < p.w * 0.2 && !goal.current) { const t = zoomTransform(box); go2(zoomIdentity.translate(t.x + (w - p.w) / 2, t.y + (h - p.h) / 2).scale(t.k), 0); } else if (!p.w && keep?.t && keep.key === keyRef.current) go2(keep.t, 0); else fit(0); }); ro.observe(wrap.current!);
    return () => { ro.disconnect(); clearTimeout(raf); s.interrupt(); s.on('.zoom', null); };
  }, [fit, go2, applyClip]); // eslint-disable-line
  useEffect(() => { if (swipeOn && wrap.current) applyClip(splitRef.current, zoomTransform(wrap.current)); }, [swipeOn, view, applyClip]);
  /* 選んだ拠点がドロワーやシートの下に隠れるときだけ、見える範囲の中央へ寄せる */
  useEffect(() => {
    const n = nodes.find((x) => x.node.id === selected)?.node; const { w, h } = size.current; if (!n || !w || !svg.current) return;
    const i = insRef.current ?? {}, t = goal.current ?? zoomTransform(wrap.current!); const [px, py] = t.apply(toXY(n.coordinates)); const L = (i.left ?? 0) + 24, R = w - (i.right ?? 0) - 24, T = (i.top ?? 0) + 24, B = h - (i.bottom ?? 0) - 24;
    if (px >= L && px <= R && py >= T && py <= B) return; go2(zoomIdentity.translate(t.x + (L + R) / 2 - px, t.y + (T + B) / 2 - py).scale(t.k), 400);
  }, [selected]); // eslint-disable-line
  useEffect(() => { fit(900); }, [fitKey, fit]);
  useEffect(() => {
    const { w, h } = size.current; if (!follow || !w || !svg.current) return; const i = insRef.current ?? {}, t = goal.current ?? zoomTransform(wrap.current!), [px, py] = t.apply(toXY(follow.at)); const m = follow.margin ?? 0.06; const l = i.left ?? 0, r = w - (i.right ?? 0), a = i.top ?? 0, b = h - (i.bottom ?? 0);
    const q = wrap.current!.getBoundingClientRect(); const over = document.elementFromPoint(q.left + px, q.top + py); const seen = !!over && svg.current.contains(over);
    if (seen && px >= l + (r - l) * m && px <= r - (r - l) * m && py >= a + (b - a) * m && py <= b - (b - a) * m) return; go2(zoomIdentity.translate(t.x + (l + r) / 2 - px, t.y + (a + b) / 2 - py).scale(t.k), 600);
  }, [follow?.key]); // eslint-disable-line
  const press = (e: React.MouseEvent) => { if (!onPoint || !svg.current || (e.target as Element).closest('.nd,.mk,.post')) return; const r = wrap.current!.getBoundingClientRect(), t = zoomTransform(wrap.current!); if (onPoint((e.clientX - r.left - t.x) / t.k, (e.clientY - r.top - t.y) / t.k, reach(e.target) / t.k, t.k, e.target as Element)) e.stopPropagation(); };
  const by = (f: number) => { if (svg.current && zb.current) select(wrap.current!).transition().duration(220).call(zb.current.scaleBy, f); };
  const order = useMemo(() => { const p = { dim: 0, next: 0, cut: 1, ghost: 1, now: 2, hl: 3 }; return [...routes].sort((a, b) => p[a.state] - p[b.state]); }, [routes]);
  /* 延びる順番は、引き直すときに決めて、あとは変えない。あとから加わった線は、すぐに延びる */ const born = useRef<{ key: unknown; m: Map<string, Pick<MapRoute, 'wait' | 'span' | 'back' | 'sprout'>> }>({ key: born0, m: new Map() }); if (born.current.key !== drawKey) born.current = { key: drawKey, m: new Map(routes.map(({ route, wait, span, back, sprout }) => [route.id, { wait, span, back, sprout }])) };
  /* いま見ている所を知らせる。動きが止まってから */
  const areaRef = useRef(onArea); areaRef.current = onArea; useEffect(() => { const t = setTimeout(() => { const { w, h } = size.current; if (!w || !areaRef.current) return; const i = insRef.current ?? {}; areaRef.current(view.k, fromXY(((i.left ?? 0) + (w - (i.right ?? 0) - (i.left ?? 0)) / 2 - view.x) / view.k, ((i.top ?? 0) + (h - (i.bottom ?? 0) - (i.top ?? 0)) / 2 - view.y) / view.k)); }, 140); return () => clearTimeout(t); }, [view]);
  const geoReady = useRealGeo(false);
  const zoomed = view.k >= 2.6;
  const ctx = useMemo<View>(() => ({ ...view, w: size.current.w, h: size.current.h }), [view]);
  const clipX = size.current.w ? (split * size.current.w - view.x) / view.k : 0;
  const clipY = -view.y / view.k - 4000;
  const clipW = size.current.w ? Math.max(0, ((1 - split) * size.current.w) / view.k + 4000) : 0;
  const clipH = size.current.h ? size.current.h / view.k + 8000 : 10000;
  const topI = inset?.top ?? 0, botI = inset?.bottom ?? 0;
  const minY = Math.max(topI + 32, size.current.w >= 768 ? 220 : 120);
  const maxY = Math.max(minY, size.current.h - botI - 32);
  const knobY = size.current.h ? Math.round(Math.min(maxY, Math.max(minY, topI + (size.current.h - topI - botI) * 0.28))) : undefined;
  const dragFrom = (clientX: number) => {
    const r = wrap.current?.getBoundingClientRect(); if (!r || !r.width) return;
    setSwipe((clientX - r.left) / r.width);
  };
  return <ViewCtx.Provider value={ctx}><div ref={wrap} className="atlas">
    <svg ref={svg} role="group" aria-label={label} onClickCapture={press} onClick={() => onBackground?.()}>
      <g ref={g}>
        {swipeOn && <defs><clipPath id={clipId}><rect ref={clipRect} x={clipX} y={clipY} width={clipW} height={clipH} /></clipPath></defs>}
        <g className="base"><Base terrain={terrain} detail={detail} hi={hiRelief || zoomed} /></g>{under}{gsi && <GsiTiles view={view} size={size.current} clipId={swipeOn ? clipId : undefined} />}<Labels hide={hide} zoomed={zoomed} />
        <g key={drawKey}>{order.map((r) => <RouteLine key={r.route.id} route={r.route} state={r.state} {...born.current.m.get(r.route.id)} on={selected === r.route.id} onRoute={onRoute} geoReady={geoReady} />)}</g>
        {children}
        {nodes.map(({ node: n, locked }) => { const [x, y] = toXY(n.coordinates); const [lx, ly, ta] = anchor[n.id] ?? [11, 4, 'start']; const go = (e: React.SyntheticEvent) => { e.stopPropagation(); onNode?.(n.id); };
          return <g key={n.id} transform={`translate(${x},${y})`} className={`nd${major.has(n.id) ? ' nd-major' : ''} nd-${n.scale} nd-${n.category}${locked ? ' nd-locked' : ''}${selected === n.id ? ' nd-on' : ''}`} role="button" tabIndex={0} aria-label={n.name} data-node={n.id} onClick={go} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(e); } }}>
            <g className="unscale"><circle className="nd-hit" r={17} /><circle className="nd-halo" r={11} />{n.category === 'bottleneck_town' ? <path className="nd-dot" d="M0,-7.5L7.5,0L0,7.5L-7.5,0Z" /> : <circle className="nd-dot" r={6} />}<text x={lx} y={ly} textAnchor={ta as 'start'}>{n.name}</text></g></g>; })}
      </g>
    </svg>
    {swipeOn && <div ref={barRef} className="swipe-bar" role="slider" tabIndex={0} aria-label="昔の地図といまの地図の境目" aria-orientation="horizontal" aria-valuemin={5} aria-valuemax={95} aria-valuenow={Math.round(split * 100)} style={{ left: `${split * 100}%` }}
      onPointerDown={(e) => { e.stopPropagation(); e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId); dragFrom(e.clientX); }}
      onPointerMove={(e) => { if (!e.currentTarget.hasPointerCapture(e.pointerId)) return; e.stopPropagation(); dragFrom(e.clientX); }}
      onPointerUp={(e) => { if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId); }}
      onPointerCancel={(e) => { if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId); }}
      onClick={(e) => e.stopPropagation()}
      onKeyDown={(e) => {
        if (e.key === 'ArrowLeft') { e.preventDefault(); e.stopPropagation(); setSwipe(splitRef.current - (e.shiftKey ? 0.1 : 0.03)); }
        else if (e.key === 'ArrowRight') { e.preventDefault(); e.stopPropagation(); setSwipe(splitRef.current + (e.shiftKey ? 0.1 : 0.03)); }
        else if (e.key === 'Home') { e.preventDefault(); e.stopPropagation(); setSwipe(0.05); }
        else if (e.key === 'End') { e.preventDefault(); e.stopPropagation(); setSwipe(0.95); }
      }}>
      <span className="swipe-line" aria-hidden />
      <span className="swipe-knob" style={knobY ? { top: knobY } : undefined} aria-hidden>
        <span className="swipe-tag swipe-l">昔の地図</span>
        <span className="swipe-grip"><MoveHorizontal size={16} /></span>
        <span className="swipe-tag swipe-r">いまの地図</span>
      </span>
    </div>}
    {controls && <div className="zoomer" role="group" aria-label="拡大・縮小">{spot && <button onClick={() => fit(700, spot)} aria-label="選んだ所を拡大" title="選んだ所を拡大"><Focus size={18} /></button>}<button onClick={() => by(1.6)} aria-label="拡大">＋</button><button onClick={() => by(1 / 1.6)} aria-label="縮小">−</button><button onClick={() => fit(500, home)} aria-label="表示範囲を戻す" title="表示範囲を戻す">⟲</button></div>}
  </div></ViewCtx.Provider>;
}
export const Pin = ({ at, name, note }: { at: LngLat; name: string; note?: string }) => { const [x, y] = toXY(at); return <g transform={`translate(${x},${y})`} className="pin"><g className="unscale"><circle r={13} className="pin-halo" /><circle r={6} /><text y={-16} textAnchor="middle">{name}</text>{note && <text y={25} textAnchor="middle" className="pin-note">{note}</text>}</g></g>; };
