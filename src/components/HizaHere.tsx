import { ArrowRight } from 'lucide-react';
import { scenesAt } from '../data/hiza';
import { useStore } from '../lib/store';
import { openScene } from './lab/roads';
/** その宿場に出てくる『東海道中膝栗毛』の場面へ行くボタン */
export function HizaHere({ id }: { id: string }) {
  const { d } = useStore(); const l = scenesAt(id); if (!l.length) return null;
  return <div className="hz-here"><p>『東海道中膝栗毛』の場面</p>{l.map(({ x, i }) => <button key={x.id} onClick={() => { openScene(i); d({ t: 'pick', key: 'trip', id: 'hiza', tab: 'sta' }); }}>{x.title}<ArrowRight size={16} /></button>)}</div>;
}
