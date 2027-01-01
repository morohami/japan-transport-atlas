import { ArrowRight } from 'lucide-react';
import { scenesAt } from '../data/hiza';
import { useStore } from '../lib/store';
import { openScene } from './lab/roads';
/** その宿場に出てくる『東海道中膝栗毛』の狂歌と、場面へ行くボタン */
export function HizaHere({ id }: { id: string }) {
  const { d } = useStore(); const l = scenesAt(id); if (!l.length) return null; const poem = l.find(({ x }) => x.poem)?.x.poem;
  return <aside className="hz-here">{poem && <blockquote lang="ja"><p>{poem[0]}</p><p>{poem[1]}</p></blockquote>}<div><p>『東海道中膝栗毛』</p>{l.map(({ x, i }) => <button key={x.id} onClick={() => { openScene(i); d({ t: 'pick', key: 'trip', id: 'hiza', tab: 'sta' }); }}>{x.title}<ArrowRight size={16} /></button>)}</div></aside>;
}
