import raw from '../../data/tale-tokaido.json';
import { routeById } from '../../data/routes';
import { routePath, toXY } from '../../lib/geo';
import type { TaleStep } from '../../data/tale';
/** 東京から京都までの話で、地図と下の図に出すもの */
const data = raw as Record<'edo-tokaido' | 'rl-tokaido', number[]>, way = routePath(routeById.get('edo-tokaido')!);
/** ずっと残す東海道の線と、その段で使う地名 */
export function TaleRoad({ step, faint, road1, small }: { step: TaleStep; /** 国道を出しているあいだ、1号を太くする */ road1?: string; /** 携帯では、右端の名前が切れないよう点の上に置く */ small: boolean; /** 街道を出していないあいだは、うすい点線で残す */ faint: boolean }) { return <g className="tr" aria-hidden>{road1 && <><path className="tw-case" d={road1} /><path className="tw-r1" d={road1} /></>}{faint && (step.box ? <><path className="tw-case" d={way} /><path className="tw-way on" d={way} /></> : <path className="tw-way" d={way} />)}{step.pins?.map(([n, lng, lat, at]) => { const side = at ?? (small && lng > 139 ? 't' : undefined); const [x, y] = toXY([lng, lat]), l = side === 'l', c = side === 't' || side === 'b'; return <g key={n} transform={`translate(${x},${y})`}><g className="unscale"><circle r={4.5} /><text x={l ? -11 : c ? 0 : 11} y={side === 't' ? -12 : side === 'b' ? 22 : 4.5} textAnchor={l ? 'end' : c ? 'middle' : 'start'}>{n}</text></g></g>; })}</g>; }
/** 道の高さ。地図と同じに、右が東京、左が京都。横は東西の位置 */
const E = 139.79, W = 135.75, marks: Record<string, [name: string, lng: number, to?: number]> = { hakone: ['箱根', 139.02], oi: ['大井川', 138.156], sea: ['七里の渡し', 136.908, 136.695], suzuka: ['鈴鹿峠', 136.345], gotenba: ['御殿場', 138.93], seki: ['関ヶ原', 136.47] };
export function RoadCut({ road, w, h }: { road: NonNullable<TaleStep['road']>; w: number; h: number }) {
  const small = h < 120, T = small ? 34 : 48, B = small ? 20 : 24, X = (lng: number) => 20 + ((lng - W) / (E - W)) * (w - 40), Y = (m: number) => h - B - (m / 900) * (h - T - B), line = (id: keyof typeof data) => { const p = data[id]; let d = ''; for (let i = 0; i < p.length; i += 2) d += (i ? 'L' : 'M') + X(p[i]).toFixed(1) + ',' + Y(p[i + 1]).toFixed(1); return d; };
  const high = (id: keyof typeof data, lng: number) => { const p = data[id]; let m = 0; for (let i = 0; i < p.length; i += 2) if (Math.abs(p[i] - lng) < 0.03) m = Math.max(m, p[i + 1]); return m; }, rail = !!road.rail;
  return <svg className="tf tf-ring" width={w} height={h} role="img" aria-label={`東京から京都までの、道の高さ。${road.hot?.map((k) => marks[k][0]).join('、') ?? ''}`}>
    <line x1={20} x2={w - 20} y1={Y(0)} y2={Y(0)} /><path className="tf-g" d={line('edo-tokaido') + `L${X(data['edo-tokaido'].at(-2)!)},${Y(0)}L${X(data['edo-tokaido'][0])},${Y(0)}Z`} /><path className={rail ? 'tw-old' : 'tw-l'} d={line('edo-tokaido')} />{rail && <path className="tw-rail" d={line('rl-tokaido')} pathLength={1} />}
    <line className={`tw-sea${road.hot?.includes('sea') ? ' on' : ''}`} x1={X(marks.sea[1])} x2={X(marks.sea[2]!)} y1={Y(0)} y2={Y(0)} />
    {(road.hot ?? []).map((k, i) => { const [n, a, b] = marks[k], x = X(b ? (a + b) / 2 : a), on = k === 'gotenba' || k === 'seki' ? 'rl-tokaido' : 'edo-tokaido', y = Y(high(on, a)), up = rail && on === 'edo-tokaido' ? 12 : 12; return <g key={k} className="tw-hot" style={{ animationDelay: `${i * 0.12}s` }}><circle cx={x} cy={y} r={5} /><text x={x} y={Math.max(14, y - up)} textAnchor="middle">{n}</text></g>; })}
    <text className="tf-e" x={w - 20} y={h - 6} textAnchor="end">{road.ends?.[0] ?? '日本橋'}</text><text className="tf-e" x={20} y={h - 6}>{road.ends?.[1] ?? '三条大橋'}</text>
    <text x={20} y={small ? 14 : 22}>{rail ? '黄：東海道の高さ　桃：線路の高さ' : '東海道の高さ'}</text>
    {road.big && <text className="tc-km" x={w - 20} y={small ? 22 : 32} textAnchor="end"><tspan>{road.big[0]} </tspan><tspan className="tw-n">{road.big[1]}</tspan><tspan>{road.big[2]}</tspan></text>}
  </svg>;
}
/** 目次の札に描く、東海道の高さ */
export const RoadMark = () => { const p = data['edo-tokaido'], x = (i: number) => (((p[i] - W) / (E - W)) * 100).toFixed(1), y = (i: number) => (40 - (p[i + 1] / 860) * 36).toFixed(1); let q = ''; for (let i = 0; i < p.length; i += 2) q += (i ? 'L' : 'M') + x(i) + ',' + y(i); return <svg viewBox="0 0 100 42" preserveAspectRatio="none" aria-hidden><path d={q} fill="none" stroke="currentColor" vectorEffect="non-scaling-stroke" strokeWidth={4} strokeLinejoin="round" /></svg>; };
