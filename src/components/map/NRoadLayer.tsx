import { memo, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { CELL } from '../../lib/net';
import { ALL3, nrShown, type NRoad, type NRoads } from '../../lib/nroads';
import { useView } from './AtlasMap';
const FINE = 7;
/** その年に番号のある国道。引いた地図では1〜58号、寄ると全部 */
export const NRoadLines = memo(function NRoadLines({ data, year }: { data: NRoads; year: number }) {
  const v = useDeferredValue(useView()); const fine = v.k >= FINE, all = v.k >= ALL3; const m = 0.15; const key = fine ? [Math.floor((-m * v.w - v.x) / v.k / CELL), Math.floor((-m * v.h - v.y) / v.k / CELL), Math.floor(((1 + m) * v.w - v.x) / v.k / CELL), Math.floor(((1 + m) * v.h - v.y) / v.k / CELL)].join() : '';
  const [a, b] = useMemo(() => { let a = '', b = ''; if (!key) { for (const r of data.list) { if (r.y > year || (r.n > 58 && !all)) continue; if (r.n <= 58) a += data.coarse.get(r.n); else b += data.coarse.get(r.n); } return [a, b]; }
    const [x0, y0, x1, y1] = key.split(',').map(Number); const seen = new Set<object>(); for (let i = x0; i <= x1; i++) for (let j = y0; j <= y1; j++) for (const p of data.cells.get(`${i},${j}`) ?? []) { if (p.r.y > year || seen.has(p)) continue; seen.add(p); if (p.r.n <= 58) a += p.d; else b += p.d; } return [a, b]; }, [data, year, key, all]);
  return <g className="nr">{b && <path className="nr-b" d={b} />}<path className="nr-a" d={a} /></g>;
});
/** 番号の札。動きが止まってから、重ならない分だけ置く。選んだ道は太く描いて、札も必ず出す */
export function NRoadMarks({ data, year, on, call, selected }: { data: NRoads; year: number; /** 国道を出しているか。消していても、選んだ道は描く */ on: boolean; /** 物語で押してもらう番号。重なっても必ず出す */ call?: number; selected?: string }) {
  const live = useView(), v = useDeferredValue(live); const ref = useRef<SVGGElement>(null); const sel = selected ? data.by.get(+selected) : undefined; const [put, set] = useState<{ r: NRoad; x: number; y: number }[]>([]);
  useEffect(() => { const t = setTimeout(() => { if (!on || v.k < 1.6) { set([]); return; } const out: { r: NRoad; x: number; y: number }[] = []; const gap = v.w < 700 ? 74 : 92; /* 駅と町の名前には重ねない */ const svg = ref.current?.ownerSVGElement, o0 = svg?.getBoundingClientRect(); const names = svg && o0 ? [...svg.querySelectorAll('.sta-name text,.nd text')].map((e) => { const b = e.getBoundingClientRect(); return [b.left - o0.left - 13, b.top - o0.top - 11, b.right - o0.left + 13, b.bottom - o0.top + 11]; }) : [];
    for (const r of data.list) { if (r.y > year || !nrShown(r.n, v.k) || r === sel) continue; let last = -1e9, run = 0; for (const p of r.pts) for (let i = 1; i < p.length; i++) { run += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]) * v.k; if (run - last < 420) continue; const x = p[i][0] * v.k + v.x, y = p[i][1] * v.k + v.y; if (x < 10 || y < 10 || x > v.w - 10 || y > v.h - 10 || names.some((b) => x > b[0] && x < b[2] && y > b[1] && y < b[3]) || out.some((o) => Math.abs(o.x * v.k + v.x - x) < gap && Math.abs(o.y * v.k + v.y - y) < gap * 0.6)) continue; out.push({ r, x: p[i][0], y: p[i][1] }); last = run; } if (out.length > 90) break; } set(out); }, 170); return () => clearTimeout(t); }, [data, year, on, v, sel]);
  const hit = sel ?? (call && on ? data.by.get(call) : undefined); const mid = useMemo(() => { if (!hit?.pts.length) return null; const p = [...hit.pts].sort((a, b) => b.length - a.length)[0]; return p[p.length >> 1]; }, [hit]);
  const Tag = ({ n, x, y, c = '' }: { n: number; x: number; y: number; c?: string }) => <g transform={`translate(${x},${y})`} className={`nr-tag${c}`} data-nr={n}><g className="unscale"><path d="M-11,-8.5Q0,-12 11,-8.5Q12.6,-7.6 11.8,-5.4Q8,4.5 1.6,9.6Q0,10.6 -1.6,9.6Q-8,4.5 -11.8,-5.4Q-12.6,-7.6 -11,-8.5Z" /><text y={0.6}>{n}</text></g></g>;
  return <g ref={ref} className="nr-top">{sel && <><path className="nr-case" d={sel.pts.map((p) => 'M' + p.map((q) => q[0].toFixed(3) + ',' + q[1].toFixed(3)).join('L')).join('')} /><path className="nr-sel" d={sel.pts.map((p) => 'M' + p.map((q) => q[0].toFixed(3) + ',' + q[1].toFixed(3)).join('L')).join('')} /></>}{put.filter((o) => o.r.n !== call).map((o) => <Tag key={o.r.n + ':' + o.x} n={o.r.n} x={o.x} y={o.y} />)}{hit && mid && <Tag n={hit.n} x={mid[0]} y={mid[1]} c=" on" />}</g>;
}
