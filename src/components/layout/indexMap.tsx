import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { corridors } from '../../data/corridors';
import { eras } from '../../data/eras';
import { journeys } from '../../data/journeys';
import { modeById } from '../../data/modes';
import { routeById, routes } from '../../data/routes';
import { techTree } from '../../data/techTree';
import { chapters } from '../../data/zukan';
import { routePath, toXY } from '../../lib/geo';
import type { useStore } from '../../lib/store';
import { terrainTops } from '../lab/terrainTops';
import { Sheet, sheets, spot } from '../lab/TerrainPick';
/** 目次の地図と、その上に出すもの */
export type Box = [number, number, number, number]; export type XY = [number, number];
export const JP: Box = [129.4, 31.0, 145.9, 45.5], TK: Box = [135.3, 34.15, 140.3, 36.0];
export const still = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
type Action = Parameters<ReturnType<typeof useStore>['d']>[0];
const short = (s: string) => s.replace(/（.*/, '');
const q = sheets[0], mid = sheets[1], W = q.w * q.k, H = q.h * q.k;
/** 地形の日本地図。box が、余白（左・上・右・下）を除いた所におさまるように寄る。中の svg は地図の単位で、--u をかけると画面の1pxになる */
export function IndexMap({ box, inset, children, onAt, onOut, onTap }: { box: Box; inset: Box; children: ReactNode; /** さわっている所。地図の単位と、1単位の px */ onAt: (p: XY, k: number) => void; onOut: () => void; onTap: (p: XY, k: number) => void }) {
  const ref = useRef<HTMLDivElement>(null), svg = useRef<SVGSVGElement>(null), [[w, h], set] = useState<XY>([0, 0]);
  useLayoutEffect(() => { const e = ref.current!, f = () => set([e.clientWidth, e.clientHeight]), ro = new ResizeObserver(f); f(); ro.observe(e); return () => ro.disconnect(); }, []);
  const [x0, y1] = toXY([box[0], box[1]]), [x1, y0] = toXY([box[2], box[3]]), aw = Math.max(40, w - inset[0] - inset[2]), ah = Math.max(40, h - inset[1] - inset[3]), k = Math.min(aw / (x1 - x0), ah / (y1 - y0));
  const tx = inset[0] + aw / 2 - ((x0 + x1) / 2 - q.x) * k, ty = inset[1] + ah / 2 - ((y0 + y1) / 2 - q.y) * k;
  const at = (e: { clientX: number; clientY: number }, f: (p: XY, k: number) => void) => { const r = svg.current!.getBoundingClientRect(), u = r.width / W; f([q.x + (e.clientX - r.left) / u, q.y + (e.clientY - r.top) / u], u); };
  return <div ref={ref} className="mk-map" onPointerMove={(e) => e.pointerType === 'mouse' && at(e, onAt)} onPointerLeave={onOut} onClick={(e) => at(e, onTap)}>{w > 0 && <div className="mk-cam" style={{ width: W, height: H, transform: `translate(${tx}px,${ty}px) scale(${k})`, '--u': 1 / k } as CSSProperties}>
    <Sheet q={q} style={{ position: 'absolute', left: 0, top: 0, width: W, height: H, transform: 'none' }} />{k > 2.2 && <Sheet q={mid} style={{ position: 'absolute', left: mid.x - q.x, top: mid.y - q.y, width: mid.w * mid.k, height: mid.h * mid.k, transform: 'none', opacity: 1 }} />}
    <svg ref={svg} viewBox={`${q.x} ${q.y} ${W} ${H}`}>{children}</svg></div>}</div>;
}
/** n 個を、ms ごとに順に出す。hold の間は止まる */
export function useTurn(n: number, ms: number, hold: boolean, set: (f: (i: number) => number) => void) { useEffect(() => { if (hold || n < 2 || still()) return; const t = setInterval(() => set((i) => (i + 1) % n), ms); return () => clearInterval(t); }, [n, ms, hold, set]); }
export interface Line { id: string; d: string; c: string; sea: boolean }
const lineOf = (id: string): Line => { const r = routeById.get(id)!; return { id, d: routePath(r), c: modeById[r.mode].color, sea: r.mode === 'sea_route' }; };
function make() {
  const road = journeys.find((j) => j.id === 'tokaido')!, print = (n: number, dx: number, dy: number) => { const i = road.stops.findIndex((x) => x.post?.id === `tokaido-${n}`); return { n, i, name: short(road.stops[i].name), at: toXY(road.stops[i].at) as XY, dx, dy }; };
  return {
    tokaido: lineOf('edo-tokaido'),
    /** 広重の絵を立てる宿場。dx・dy は、絵をどちら側へ出すか */ prints: [print(10, -0.62, -1), print(24, 0.1, 1), print(42, -0.2, -1), print(53, 0.35, 1)],
    eras: eras.map((e) => ({ id: e.id, name: e.short, sub: e.periodLabel, lines: routes.filter((r) => r.eraId === e.id && r.mode !== 'air').map((r) => lineOf(r.id)) })).filter((e) => e.lines.length),
    spots: terrainTops.flatMap(([top, gs], i) => gs.flatMap(([, xs]) => xs.map((x) => ({ id: x.id, name: short(x.name), sub: top, at: spot(x.id) as XY, i })))),
    cor: corridors.map((c) => ({ id: c.id, name: short(c.name), sub: '', lines: c.routeIds.map((r) => routeById.get(r)!).filter((r) => r.mode !== 'air' && (r.mode !== 'sea_route' || c.id === 'setouchi')).map((r) => lineOf(r.id)) })),
    tech: techTree.map((t) => ({ id: t.id, name: short(t.name), sub: '', lines: t.unlockedRouteIds.map(lineOf) })).filter((t) => t.lines.length > 1),
    /** コラムの問い。話を足したり替えたりするときは、ここだけ直す。go は押したときに開くもの */ asks: chapters.flatMap(([, l]) => l).map((x) => ({ id: x.id, name: x.q, sub: x.name, at: spot(x.terr ?? x.id) as XY, go: { t: 'read', id: x.id } as Action })),
  };
}
let made: ReturnType<typeof make> | undefined; export const stuff = () => (made ??= make());
export const Lines = ({ l, c, cls = '' }: { l: readonly Line[]; c?: string; cls?: string }) => <g className={`mk-ls ${cls}`}>{l.map((x) => <path key={x.id} d={x.d} className={x.sea ? 'sea' : undefined} style={{ stroke: c ?? x.c }} pathLength={x.sea ? undefined : 1} />)}</g>;
export const Tag = ({ at, children, side = 'r', big }: { at: XY; children: ReactNode; side?: 'l' | 'r' | 't'; big?: boolean }) => <g className={`mk-tag${big ? ' big' : ''}`} transform={`translate(${at[0]},${at[1]})`}><g className="mk-u"><circle r={big ? 6 : 4} /><text x={side === 'l' ? -11 : side === 't' ? 0 : 11} y={side === 't' ? -12 : 5} textAnchor={side === 'l' ? 'end' : side === 't' ? 'middle' : 'start'}>{children}</text></g></g>;
/** いちばん近いもの。r px より遠ければ -1 */
export const near = (l: readonly { at: XY }[], [x, y]: XY, k: number, r: number) => { let b = -1, m = r / k; l.forEach((p, i) => { const s = Math.hypot(p.at[0] - x, p.at[1] - y); if (s < m) { m = s; b = i; } }); return b; };
