import { plan1973 } from '../../data/plan1973';
import { toXY } from '../../lib/geo';
const ds = plan1973.map((l) => 'M' + l.map((p) => toXY(p).map((v) => v.toFixed(2)).join()).join('L'));
/** 1973年に出そろった新幹線の計画 */
export const PlanLayer = () => <g className="plan73" aria-label="1973年の新幹線の計画">{ds.map((d, i) => <g key={d} style={{ animationDelay: i * 110 + 'ms' }}><path d={d} /><path d={d} /></g>)}</g>;
