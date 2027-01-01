import { BookImage, GitFork, Map as MapIcon, Mountain, Route as RouteIcon } from 'lucide-react';
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { corridors } from '../../../data/corridors';
import { eras } from '../../../data/eras';
import { modeById } from '../../../data/modes';
import { routeById, routes } from '../../../data/routes';
import { tales } from '../../../data/tale';
import { techTree } from '../../../data/techTree';
import { chapters } from '../../../data/zukan';
import { routePath, toXY } from '../../../lib/geo';
import { useStore, type Tab } from '../../../lib/store';
import { terrainTops } from '../../lab/terrainTops';
import { Sheet, sheets, spot } from '../../lab/TerrainPick';
/** 目次に並ぶもの。言葉はここだけ */
export type Key = 'first' | 'map' | 'terr' | 'cor' | 'tree' | 'zukan';
export const keys: Key[] = ['first', 'map', 'terr', 'cor', 'tree', 'zukan'];
export const info: Record<Key, { name: string; line: string; icon: typeof MapIcon }> = {
  first: { name: '東京から京都まで、どうやって行く？', line: tales.tokaido.open.lead, icon: RouteIcon },
  map: { name: '地図', line: 'いつ、どこに道ができたか', icon: MapIcon },
  terr: { name: '地形', line: '川・山・海を、どう越えたか', icon: Mountain },
  cor: { name: '道筋', line: '1本の道を、昔からいままで', icon: RouteIcon },
  tree: { name: '技術と制度', line: '何ができて、誰が決めたか', icon: GitFork },
  zukan: { name: 'コラム', line: 'ひとつの問いを、読む', icon: BookImage },
};
export function useGo() { const { d } = useStore(); return (k: Key | 'chron' | 'src') => { if (k === 'first') return d({ t: 'tale', step: 0, id: 'tokaido' }); if (k === 'map') d({ t: 'clearHighlight' }); d({ t: 'tab', tab: k as Tab }); }; }
export const still = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
export const short = (s: string) => s.replace(/（.*/, '');
/** n 個を、ms ごとに順に出す。key が変わると最初から */
export function useTurn(n: number, ms: number, on = true, key: unknown = 0) {
  const [st, set] = useState({ key, i: 0 }); const i = st.key === key ? st.i : 0;
  useEffect(() => { if (!on || still()) return; const t = setInterval(() => set((v) => ({ key, i: ((v.key === key ? v.i : 0) + 1) % n })), ms); return () => clearInterval(t); }, [n, ms, on, key]); return i;
}
export function useSize<T extends HTMLElement>() { const ref = useRef<T>(null), [z, set] = useState<[number, number]>([0, 0]); useLayoutEffect(() => { const e = ref.current!, ro = new ResizeObserver(() => set([e.clientWidth, e.clientHeight])); set([e.clientWidth, e.clientHeight]); ro.observe(e); return () => ro.disconnect(); }, []); return [ref, z] as const; }
const q = sheets[0]; export const W = q.w * q.k, H = q.h * q.k, VB = `${q.x} ${q.y} ${W} ${H}`;
export type Box = [number, number, number, number];
export const JP: Box = [129.4, 31.0, 145.9, 45.5], TK: Box = [135.3, 34.15, 140.3, 36.0];
/** 日本地図。box が、inset を除いた所におさまるように寄る。中の svg は地図の単位 */
export function Japan({ box, inset = [0, 0, 0, 0], children, className = '' }: { box: Box; /** 左・上・右・下の余白 */ inset?: Box; children?: ReactNode; className?: string }) {
  const [ref, [w, h]] = useSize<HTMLDivElement>(); const [x0, y1] = toXY([box[0], box[1]]), [x1, y0] = toXY([box[2], box[3]]), aw = Math.max(40, w - inset[0] - inset[2]), ah = Math.max(40, h - inset[1] - inset[3]), k = Math.min(aw / (x1 - x0), ah / (y1 - y0));
  const tx = inset[0] + aw / 2 - ((x0 + x1) / 2 - q.x) * k, ty = inset[1] + ah / 2 - ((y0 + y1) / 2 - q.y) * k;
  return <div ref={ref} className={`an-jp ${className}`}>{w > 0 && <div className="an-cam" style={{ width: W, height: H, transform: `translate(${tx}px,${ty}px) scale(${k})`, '--u': 1 / k } as React.CSSProperties}><Ground fine={k > 2.2} /><svg viewBox={VB}>{children}</svg></div>}</div>;
}
const all: React.CSSProperties = { position: 'absolute', inset: 0, width: '100%', height: '100%', transform: 'none' };
export const Ground = ({ fine }: { fine?: boolean }) => { const m = sheets[1]; return <><Sheet q={q} style={all} />{fine && <Sheet q={m} style={{ position: 'absolute', left: m.x - q.x, top: m.y - q.y, width: m.w * m.k, height: m.h * m.k, transform: 'none', opacity: 1 }} />}</>; };
/* ---- 地図に引く線 ---- */
export interface Line { id: string; d: string; c: string; sea: boolean }
const lineOf = (id: string, c?: string): Line => { const r = routeById.get(id)!; return { id, d: routePath(r), c: c ?? modeById[r.mode].color, sea: r.mode === 'sea_route' }; };
let made: ReturnType<typeof make> | undefined;
function make() {
  const road = routes.filter((r) => r.mode !== 'air');
  const spots = terrainTops.flatMap(([top, gs], i) => gs.flatMap(([, xs]) => xs.map((x) => ({ id: x.id, name: short(x.name), at: spot(x.id), top, i }))));
  return {
    tokaido: lineOf('edo-tokaido'),
    eras: eras.map((e) => ({ name: e.short, when: e.periodLabel, lines: road.filter((r) => r.eraId === e.id).map((r) => lineOf(r.id)) })).filter((e) => e.lines.length),
    cor: corridors.map((c) => ({ id: c.id, name: short(c.name), lines: c.routeIds.map((r) => routeById.get(r)!).filter((r) => r.mode !== 'air' && (r.mode !== 'sea_route' || c.id === 'setouchi')).map((r) => lineOf(r.id)) })),
    tech: techTree.map((t) => ({ name: short(t.name), lines: t.unlockedRouteIds.map((r) => lineOf(r)) })).filter((t) => t.lines.length > 1),
    spots, asks: chapters.flatMap(([, l]) => l).map((x) => ({ id: x.id, q: x.q, name: x.name, at: spot(x.terr ?? x.id) })),
  };
}
export const stuff = () => (made ??= make());
export const topColor = ['#6db3ff', '#ffb35c', '#5fe0d0', '#ff9ec4'];
export const Lines = ({ l, c, cls = '' }: { l: readonly Line[]; c?: string; cls?: string }) => <g className={`an-ls ${cls}`}>{l.map((x) => <path key={x.id} d={x.d} className={x.sea ? 'sea' : undefined} style={{ stroke: c ?? x.c }} pathLength={x.sea ? undefined : 1} />)}</g>;
/** 東海道の上を、旅人が走る */
export const Runner = ({ d, r = 4.5, dur = 7 }: { d: string; r?: number; dur?: number }) => still() ? null : <circle className="an-run" r={r}><animateMotion path={d} dur={`${dur}s`} repeatCount="indefinite" /></circle>;
const arts = import.meta.glob('../../../assets/art/tokaido-*.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
export const art = (n: string | number, big = true) => arts[`../../../assets/art/tokaido-${n}${big ? '-l' : ''}.webp`];
