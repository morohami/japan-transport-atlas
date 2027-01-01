import { useDeferredValue } from 'react';
import { toXY } from '../../lib/geo';
import type { LngLat } from '../../types/atlas';
import { useView } from '../map/AtlasMap';
export interface StopDot { key: string; at: LngLat; name: string; past: boolean; on: boolean; /** 関所・渡しなど */ mark?: boolean; go: () => void }
/** 道の上の点と名前。地図は動かさないので、名前は重ならない分だけ出す。いまの所と両端を先に置く */
export function StopDots({ list }: { list: readonly StopDot[] }) {
  const v = useDeferredValue(useView()); const near = v.k >= 45; const pt = list.map((q) => { const [x, y] = toXY(q.at); return { q, x, y, a: x * v.k + v.x, b: y * v.k + v.y }; }); const put: number[][] = []; const names = new Map<string, [number, number]>();
  const now = pt.find((p) => p.q.on); if (now) put.push([now.a - 10, now.b - 10, now.a + 10, now.b + 10]);
  /* 名前で、ほかの点を隠さない */ for (const p of pt) put.push([p.a - 3, p.b - 3, p.a + 3, p.b + 3]);
  const order = [now, pt[0], pt[pt.length - 1], ...pt]; if (v.w) for (const p of order) { if (!p || names.has(p.q.key) || p.a < 4 || p.b < 4 || p.a > v.w - 4 || p.b > v.h - 4) continue; const s = p.q.on ? 20 : 14.5, w = p.q.name.length * s; for (const [dx, dy] of [[-w / 2, p.q.on ? -17 : -10], [-w / 2, s + 9], [13, s * 0.35], [-w - 13, s * 0.35]]) { const b = [p.a + dx - 1, p.b + dy - s, p.a + dx + w + 1, p.b + dy + 3]; if (b[0] < 0 || b[2] > v.w || b[1] < 0 || put.some((q) => q[0] < b[2] && q[2] > b[0] && q[1] < b[3] && q[3] > b[1])) continue; put.push(b); names.set(p.q.key, [dx, dy]); break; } }
  return <>{[...pt].sort((a, b) => +a.q.on - +b.q.on).map(({ q, x, y }) => { const n = names.get(q.key), r = q.on ? 9 : near ? 5.5 : 3.6; return <g key={q.key} transform={`translate(${x},${y})`} className={`jn-dot${q.on ? ' on' : q.past ? ' past' : ''}${q.mark ? ' mk-d' : ''}${near ? '' : ' far'}`} onClick={() => !q.on && q.go()}><g className="unscale"><circle className="jn-hit" r={11} />{q.mark ? <path d={`M0,-${r + 2}L${r + 2},0L0,${r + 2}L-${r + 2},0Z`} /> : <circle r={r} />}{n && <text x={n[0]} y={n[1]}>{q.name}</text>}</g></g>; })}</>;
}
