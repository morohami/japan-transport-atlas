import type { LngLat } from '../types/atlas';
import { toXY, type Box } from './geo';
import { CELL, touch } from './net';
/** 一般国道459路線。1つの番号に1本の線。重いので、使うときだけ読む */
export interface NRoad { n: number; /** いまの番号になった日（年月日の8けた） */ on: number; y: number; km: number; from: string; to: string; say: string; before: string; via: string[]; pts: [number, number][][]; box: Box; /** 道のない海の区間の長さ(km) */ sea: number }
interface Piece { r: NRoad; d: string }
export interface NRoads { list: NRoad[]; by: Map<number, NRoad>; coarse: Map<number, string>; cells: Map<string, Piece[]>; near: Map<string, [NRoad, [number, number], [number, number]][]> }
type Raw = [number, number, number, string, string, string, string, string, number[][], number];
const line = (p: readonly (readonly [number, number])[], f: number) => 'M' + p.map((q) => q[0].toFixed(f) + ',' + q[1].toFixed(f)).join('L');
/** 押した所の近くの道を引くための升目 */ const NEAR = 2;
let data: Promise<NRoads> | undefined;
export const nroadData = () => (data ??= import('../data/nroads.json').then((m) => {
  const list: NRoad[] = [], coarse = new Map<number, string>(), cells: NRoads['cells'] = new Map(), near: NRoads['near'] = new Map();
  for (const [n, on, km, from, to, say, before, via, g, sea] of m.default as unknown as Raw[]) {
    let a = 999, b = 999, c = -999, d = -999; const pts = g.map((l) => { let x = 0, y = 0; const o: [number, number][] = []; for (let i = 0; i < l.length; i += 2) { x += l[i]; y += l[i + 1]; const lon = x / 1e4, lat = y / 1e4; a = Math.min(a, lon); c = Math.max(c, lon); b = Math.min(b, lat); d = Math.max(d, lat); o.push(toXY([lon, lat] as LngLat) as [number, number]); } return o; });
    const r: NRoad = { n, on, y: Math.floor(on / 1e4), km, from, to, say, before, via: via ? via.split(' ') : [], pts, box: [a, b, c, d], sea }; list.push(r);
    coarse.set(n, pts.map((p) => { let px = -99, py = -99; return line(p.filter((q, i) => { const k = !i || i === p.length - 1 || Math.hypot(q[0] - px, q[1] - py) > 0.35; if (k) [px, py] = q; return k; }), 2); }).join(''));
    for (const p of pts) for (let i = 0; i < p.length - 1; i += 40) { const q = p.slice(i, i + 41), e = { r, d: line(q, 3) }; for (const k of touch(q, CELL)) { const o = cells.get(k); if (o) o.push(e); else cells.set(k, [e]); } }
    for (const p of pts) for (let i = 1; i < p.length; i++) for (const k of touch([p[i - 1], p[i]], NEAR)) { const o = near.get(k), e: [NRoad, [number, number], [number, number]] = [r, p[i - 1], p[i]]; if (o) o.push(e); else near.set(k, [e]); }
  }
  return { list, by: new Map(list.map((r) => [r.n, r])), coarse, cells, near };
}).catch((e) => { data = undefined; throw e; }));
/** その倍率で出す番号か。引いた地図では、もとの一級国道と沖縄の58号だけ */
export const ALL3 = 3; export const nrShown = (n: number, k: number) => n <= 58 || k >= ALL3;
/** 押した所にいちばん近い国道。重なる所では、番号の小さい方 */
export function nroadAt(d: NRoads, x: number, y: number, r: number, k: number, year: number): NRoad | undefined {
  let best: NRoad | undefined, m = r; const c = Math.ceil(r / NEAR); const cx = Math.floor(x / NEAR), cy = Math.floor(y / NEAR);
  for (let i = -c; i <= c; i++) for (let j = -c; j <= c; j++) for (const [q, a, b] of d.near.get(`${cx + i},${cy + j}`) ?? []) { if (q.y > year || !nrShown(q.n, k)) continue; const dx = b[0] - a[0], dy = b[1] - a[1], u = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1))), h = Math.hypot(a[0] + u * dx - x, a[1] + u * dy - y); if (h < m - 1e-6 || (best && Math.abs(h - m) < 1e-6 && q.n < best.n)) { m = h; best = q; } }
  return best;
}
export const dayJa = (on: number) => `${Math.floor(on / 1e4)}年${Math.floor(on / 100) % 100}月${on % 100}日`;
