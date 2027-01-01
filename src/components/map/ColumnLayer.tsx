import { useRef } from 'react';
import { columns } from '../../data/columns';
import { oldWay, rice } from '../../data/taleKome';
import type { TaleStep } from '../../data/tale';
import { linePath, toXY } from '../../lib/geo';
import { ease, useScrub } from '../../lib/scrub';
import type { LngLat } from '../../types/atlas';
import { legPath, Move, place, Road } from './Mover';
export const riceAt = (v: number) => Math.min(rice.length - 1, Math.floor(ease(v, 0.1, 0.9) * rice.length));
/** 敦賀に着いた米の量を、山の道の太さで見せる。数字は下の図に出す */
function Thick({ i }: { i: number }) { const g = useRef<SVGGElement>(null), d = oldWay.map(legPath).join(''); useScrub(i, (v) => { const r = rice[riceAt(v)]; g.current?.style.setProperty('--n', `${(r[4] + r[5]) / 2}`); }); return <g ref={g} className="cx-thick"><path className="cx-c" d={d} /><path className="cx-l" d={d} /></g>; }
function Fire({ i, at, when }: { i: number; at: LngLat; when: number }) { const g = useRef<SVGGElement>(null); useScrub(i, (v) => g.current?.classList.toggle('on', ease(v) >= when)); return <g ref={g} className="cx-fire" transform={place(at)}><g className="unscale"><circle r={34} /><circle r={18} /><circle r={7} /></g></g>; }
/** 送りに合わせて、7本のうち何本目まで出すか */ export const sevenAt = (v: number) => Math.min(7, 1 + Math.floor(ease(v, 0.06, 0.82) * 6.99));
/** 7本の道を、読んだ順に重ねる */
function Seven({ i, small }: { i: number; small: boolean }) { const g = useRef<SVGGElement>(null); useScrub(i, (v) => { const n = sevenAt(v); g.current?.querySelectorAll('.cx-7').forEach((e, k) => { e.classList.toggle('on', k < n); e.classList.toggle('now', k === n - 1); }); });
  return <g ref={g}>{columns.map((c) => { const [x, y] = toXY(c.pin), s = c.spot && toXY(c.spot), d = (c.wide ?? c.way).map(legPath).join(''); return <g key={c.n} className="cx-7"><path className="cx-c" d={d} /><path className="cx-l" d={d} />{s && <line x1={x} y1={y} x2={s[0]} y2={s[1]} />}<g transform={`translate(${x},${y})`}><g className="unscale"><circle r={small ? 12 : 16} /><text y={small ? 5 : 6} textAnchor="middle">{c.n}</text></g></g></g>; })}</g>; }
/** コラムの段で、地図の上に重ねるもの。i は、続けて読む文の中での段の番号 */
export function ColumnLayer({ step, i, small }: { step: TaleStep; i: number; small: boolean }) {
  const b = step.trip!; const end = b.go?.at(-1)?.to;
  return <g className="cx" aria-hidden>
    {b.draw?.map((q, k) => <path key={k} className={`cx-${q.k}`} d={q.k === 'land' || q.k === 'pier' ? linePath([...q.pts]).replace(/Z?$/, 'Z') : linePath([...q.pts])} />)}
    {b.thin && <path className="cx-thin" d={b.thin.map(legPath).join('')} />}{b.was && <Road legs={b.was} k={b.thick ? 'cx-was faint' : b.was[0].route === 'edo-tokaido' ? 'cx-road' : 'cx-was'} />}{b.two && <><Road legs={b.two[1]} k="cx-b" /><Road legs={b.two[0]} k="cx-a" /></>}{b.thick && <Thick i={i} />}{b.seven && <Seven i={i} small={small} />}
    {b.fire && <Fire key={`f-${i}`} i={i} at={b.fire[0]} when={b.fire[1]} />}{b.go && <Move key={`m-${i}`} legs={b.go} size={small ? 0.78 : 1} clock={(f) => useScrub(i, f)} />}
    {b.names.map(([t, at, side]) => { const on = !side && end && Math.hypot(at[0] - end[0], at[1] - end[1]) < 0.02 + (step.box ? (step.box[2] - step.box[0]) * 0.03 : 0), c = side === 't' || side === 'b'; return <g key={t} transform={place(at)} className="cx-n"><g className="unscale"><circle r={5.5} /><text x={c ? 0 : side === 'l' ? -12 : on ? 34 : 12} y={side === 't' ? -13 : side === 'b' ? 24 : 5} textAnchor={c ? 'middle' : side === 'l' ? 'end' : 'start'}>{t}</text></g></g>; })}
    {b.tags?.map(([t, at, k]) => <g key={t} transform={place(at)} className={`cx-tag ${k}`}><g className="unscale"><rect x={-t.length * 8 - 13} y={-18} width={t.length * 16 + 26} height={36} rx={18} /><text y={6} textAnchor="middle">{t}</text></g></g>)}
  </g>;
}
