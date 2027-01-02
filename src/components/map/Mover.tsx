import { useLayoutEffect, useRef } from 'react';
import boat from '../../assets/trip/boat.webp';
import den from '../../assets/trip/den.webp';
import exp from '../../assets/trip/exp.webp';
import ferry from '../../assets/trip/ferry.webp';
import horse from '../../assets/trip/horse.webp';
import man from '../../assets/trip/man.webp';
import shin from '../../assets/trip/shin.webp';
import ship from '../../assets/trip/ship.webp';
import steam from '../../assets/trip/steam.webp';
import train from '../../assets/trip/train.webp';
import truck from '../../assets/trip/truck.webp';
import { routeById } from '../../data/routes';
import type { Leg, Mover } from '../../data/tale';
import { linePath, roadShape, routePath, toXY } from '../../lib/geo';
import { ease, legAt } from '../../lib/scrub';
import type { LngLat } from '../../types/atlas';
const SHEET: Record<Mover, string> = { ship, boat, horse, steam, train, shin, den, man, ferry, exp, truck }, SIZE: Record<Mover, number> = { ship: 92, boat: 70, horse: 62, steam: 92, train: 86, shin: 84, den: 80, man: 104, ferry: 92, exp: 84, truck: 76 };
export const place = (at: LngLat) => { const [x, y] = toXY(at); return `translate(${x},${y})`; };
/** 道の一区間の線。from と to が同じなら、その道を全部 */
export const legPath = (l: Leg) => { if (l.pts) return linePath([...l.pts]); if (l.from[0] === l.to[0]) return routePath(routeById.get(l.route)!); const d = roadShape(l.route)?.cut(l.from, l.to) ?? ''; /* 航路の線は沖で終わるので、港まで足す */ if (d && l.dock) return `M${toXY(l.from).join()}L${d.slice(1)}`; return d && l.route === 'edo-kitamae' ? `${d}L${toXY(l.to).join()}` : d; };
export const weight = (l: Leg) => l.w ?? 1;
export const Road = ({ legs, k = '' }: { legs: readonly Leg[]; k?: string }) => { const d = legs.map(legPath).join(''); return <g className={k}><path className="cx-c" d={d} /><path className="cx-l" d={d} /></g>; };
/** 模型の1こま。deg は進む向き（0が右、反時計まわり） */
export const turn = (el: SVGSVGElement, by: Mover, deg: number, z: number) => { const g = ((Math.round(deg / 15) % 24) + 24) % 24, im = el.firstElementChild!; el.setAttribute('viewBox', `${(g % 6) * 198} ${Math.floor(g / 6) * 192} 198 192`); el.setAttribute('width', `${z}`); el.setAttribute('height', `${z}`); el.setAttribute('x', `${-z / 2}`); el.setAttribute('y', `${-z * 0.66}`); if (im.getAttribute('href') !== SHEET[by]) im.setAttribute('href', SHEET[by]); };
export const Model = ({ at }: { at: React.Ref<SVGSVGElement> }) => <svg ref={at} overflow="hidden"><image width={1188} height={768} /></svg>;
/** 道の上を進む模型。通ったあとに色が残る。clock は、送りの位置か、くり返す時計 */
export function Move({ legs, clock, size = 1, a, b }: { legs: readonly Leg[]; clock: (f: (v: number) => void) => void; size?: number; /** はじめと終わりに止まる割合 */ a?: number; b?: number }) {
  const g = useRef<SVGGElement>(null), lines = useRef<(SVGPathElement | null)[]>([]), img = useRef<SVGSVGElement>(null), last = useRef(0), len = useRef<number[]>([]); const ds = legs.map(legPath), ws = legs.map(weight), key = ds.join();
  const show = useRef((_: number) => {}); show.current = (v) => {
    last.current = v; const L = len.current; if (!L.length || !L[0]) return; const [n, q] = legAt(ws, ease(v, a, b)); lines.current.forEach((p, k) => { if (!p) return; p.style.strokeDasharray = `${L[k]} ${L[k] + 1}`; p.style.strokeDashoffset = `${k < n ? 0 : k > n ? L[k] : L[k] * (1 - q)}`; });
    const p = lines.current[n]; if (!p || !L[n] || !g.current || !img.current) return; const s = L[n] * q, w = L[n] * 0.03, m = p.getPointAtLength(s), x = p.getPointAtLength(Math.min(L[n], s + w)), y = p.getPointAtLength(Math.max(0, s - w)); g.current!.setAttribute('transform', `translate(${m.x},${m.y})`); turn(img.current!, legs[n].by, (Math.atan2(y.y - x.y, x.x - y.x) * 180) / Math.PI, SIZE[legs[n].by] * size); };
  useLayoutEffect(() => { len.current = lines.current.slice(0, legs.length).map((p) => p?.getTotalLength() ?? 0); show.current(last.current); }, [key]); // eslint-disable-line
  clock((v) => show.current(v));
  return <><g>{ds.map((d, k) => <path key={k} className="cx-l" d={d} ref={(e) => { lines.current[k] = e; }} />)}</g><g ref={g} className="cx-mv"><g className="unscale"><Model at={img} /></g></g></>;
}
