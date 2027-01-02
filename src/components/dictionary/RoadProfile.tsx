import { useLayoutEffect, useRef, useState } from 'react';
import raw from '../../data/road-profile.json';
import { useStore } from '../../lib/store';
interface Profile { name: string; ends: [string, string]; h: number[]; passes: { id?: string; name: string; m: number; at: number; about?: true }[]; tunnels: { name: string; year: number; kind: string; a: [number, number]; b: [number, number] }[] }
const all = raw as unknown as Record<string, Profile>;
export const hasProfile = (cor: string) => cor in all;
/** 道の、山の高さの横顔。左右は地図とそろえてある。year までに開いたトンネルが、山の下に出る。fresh より後のトンネルには、名前を添える */
export function RoadProfile({ cor, year, fresh }: { cor: string; year: number; fresh: number }) {
  const { d } = useStore(); const box = useRef<HTMLDivElement>(null); const [{ w: W, h: H }, set] = useState({ w: 0, h: 0 }); const p = all[cor];
  useLayoutEffect(() => { const e = box.current; if (!e) return; const f = () => set({ w: e.clientWidth, h: e.clientHeight }); f(); const o = new ResizeObserver(f); o.observe(e); return () => o.disconnect(); }, [cor]);
  if (!p) return null; const small = H < 80, T = small ? 18 : 24, B = 17, top = Math.max(300, ...p.h), X = (t: number) => t * W, Y = (m: number) => T + (1 - m / top) * (H - T - B), f = small ? 12 : 14; const d0 = p.h.map((m, i) => `${X(i / (p.h.length - 1)).toFixed(1)},${Y(m).toFixed(1)}`).join('L');
  const title = `${p.name}${p.name.endsWith('線') ? 'ぞいの土地' : ''}の高さ`, put: number[][] = [[0, 0, title.length * 13 + 14, 17]], mark = [1000, 500, 200].find((v) => v < top * 0.8)!; const free = (b: number[]) => b[0] >= -1 && b[2] <= W + 1 && !put.some((q) => q[0] < b[2] + 6 && q[2] > b[0] - 6 && q[1] < b[3] && q[3] > b[1]);
  /* 高い峠の名前から置く。置けなければ、出さない */ const names = [...p.passes].sort((a, b) => b.m - a.m).flatMap((q) => { const t = `${q.name} ${q.about ? '約' : ''}${q.m.toLocaleString()}m`, n = (q.name.length + (q.about ? 1 : 0)) * f + f * 0.3 + (q.m.toLocaleString().length * 0.6 + 0.95) * f, y = Y(q.m) - 8; for (const x of [X(q.at) - n / 2, X(q.at) + 7, X(q.at) - n - 7]) { const c = [x, y - f, x + n, y + 3]; if (free(c)) { put.push(c); return [{ ...q, t, x: x + n / 2, y }]; } } return []; });
  const open = p.tunnels.filter((q) => q.year <= year), said = open.filter((q) => q.year > fresh).sort((a, b) => b.b[0] - b.a[0] - (a.b[0] - a.a[0])).flatMap((q) => { const n = q.name.length * f, y = Math.min(H - B - 5, Y((q.a[1] + q.b[1]) / 2) + 4); for (const x of [X(q.b[0]) + 9, X(q.a[0]) - n - 9]) { const c = [x, y - f, x + n, y + 3]; if (free(c)) { put.push(c); return [{ ...q, x, y }]; } } return []; });
  return <div className="rp" ref={box}>{W > 0 && <svg width={W} height={H} role="img" aria-label={`${title}。${p.passes.map((q) => `${q.name}${q.m}メートル`).join('、')}`}>
    <path className="rp-m" d={`M0,${H - B}L${d0}L${W},${H - B}Z`} /><line className="rp-k" x1={0} x2={W} y1={Y(mark)} y2={Y(mark)} /><path className="rp-l" d={'M' + d0} />
    {open.map((q) => <line key={q.name} className={`rp-t k-${q.kind}${q.year > fresh ? ' on' : ''}`} x1={X(q.a[0])} x2={Math.max(X(q.b[0]), X(q.a[0]) + 5)} y1={Math.min(Y(q.a[1]), H - B - 4)} y2={Math.min(Y(q.b[1]), H - B - 4)}><title>{q.name}（{q.year}年）</title></line>)}
    <text className="rp-h" x={0} y={12}>{title}</text>{[0, W - 42].map((x) => [x, Y(mark) - 12, x + 42, Y(mark) + 2]).filter(free).slice(-1).map((c) => <text key="k" className="rp-h" x={c[0] ? W : 0} y={Y(mark) - 3} textAnchor={c[0] ? 'end' : undefined}>{mark.toLocaleString()}m</text>)}{said.map((q) => <text key={q.name} className="rp-s" x={q.x} y={q.y} style={{ fontSize: f - 1 }}>{q.name}</text>)}
    {names.map((q) => <g key={q.name} className={q.id ? 'rp-p go' : 'rp-p'} onClick={q.id ? () => d({ t: 'pick', key: 'terr', id: q.id!, tab: 'terr' }) : undefined}><path d={`M${X(q.at) - 4},${Y(q.m) - 1}l4,-6l4,6z`} /><text x={q.x} y={q.y} style={{ fontSize: f }} textAnchor="middle">{q.t}</text></g>)}
    <text x={0} y={H - 3}>{p.ends[0]}</text><text x={W} y={H - 3} textAnchor="end">{p.ends[1]}</text></svg>}</div>;
}
