import { ArrowRight } from 'lucide-react';
import { tales } from '../../data/tale';
import { useStore } from '../../lib/store';
import { RoadMark } from '../map/TaleRoad';
/** はじめて見る人が最初に読む1話。目次とコラムの、いちばん上に置く */
export function FirstTale() {
  const { d } = useStore(), { title, lead } = tales.tokaido.open, [a, b] = title.split('、');
  return <button className="first-tale" onClick={() => d({ t: 'tale', step: 0, id: 'tokaido' })}>
    <small>はじめの1話</small><strong><span>{a}、</span><span>{b}</span></strong><em>{lead}</em><b>読んでみる<ArrowRight size={18} /></b>
    <span className="ft-road" aria-hidden><RoadMark /><i>京都</i><i>東京</i><i className="ft-top">箱根</i></span></button>;
}
/** その次の1話。すべての画面を通して読む */
export function NextTale() {
  const { d } = useStore(), { title, lead } = tales.who.open;
  return <button className="next-tale" onClick={() => d({ t: 'tale', step: 0, id: 'who' })}><small>つぎの1話</small><strong>{title}</strong><em>{lead}</em><ArrowRight size={22} /></button>;
}
