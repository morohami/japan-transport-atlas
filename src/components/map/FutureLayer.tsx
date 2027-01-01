import { future } from '../../data/future';
import { routeById } from '../../data/routes';
import { routePath, toXY } from '../../lib/geo';
import { useSweepYear } from '../../lib/sweep';
/** これから延びる線の道筋。開くまでは、この点線だけが見える */
export function FutureWay({ year }: { year: number }) { const y = useSweepYear() ?? year; return <>{future.filter((f) => f.year > y).map((f) => { const p = routePath(routeById.get(f.id)!); return <g key={f.id} className="fu-way"><path d={p} /><path d={p} /></g>; })}</>; }
/** 線の名前と、見込みの時期。押すと説明が開く */
export const FutureNames = ({ onPick }: { onPick: (id: string) => void }) => <g className="fu">{future.map((f) => { const [x, y] = toXY(f.at); return <g key={f.id} transform={`translate(${x},${y})`}><g className="unscale"><path d={`M0,0L${f.dx * 0.8},${f.dy * 0.7}`} /><g role="button" tabIndex={0} textAnchor={f.side} transform={`translate(${f.dx},${f.dy})`} onClick={(e) => { e.stopPropagation(); onPick(f.id); }} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onPick(f.id); } }}><text y={-4}>{f.line}</text><text className="fu-t" y={13}>{f.when}</text></g></g></g>; })}</g>;
