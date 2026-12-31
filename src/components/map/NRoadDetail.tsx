import { useLazy } from './Overlays';
import { dayJa, nroadData } from '../../lib/nroads';
import { useStore } from '../../lib/store';
import { Rich, Sources } from '../Rich';
/** 国道1本の説明 */
export function NRoadDetail({ id }: { id: string }) {
  const { s, d } = useStore(); const { data, failed, again } = useLazy(true, nroadData); const r = data?.by.get(+id); if (!r) return <section><p>{failed ? <>国道を読み込めなかった。<button className="btn" onClick={again}>もう一度読む</button></> : '読み込み中'}</p></section>;
  return <>
    <header className="sign sign-blue"><p className="sign-k">国道</p><h2>{r.n}号</h2><p className="sign-p">{r.from} → {r.to}</p></header>
    {(s.era < 3 || s.year < r.y) && <p className="not-yet"><span>いまの地図の年には、まだない番号。</span><button onClick={() => d({ t: 'year', year: r.y })}>{r.y}年の地図にする</button></p>}
    <section><p className="lead-p"><Rich text={r.say} /></p></section>
    <section><dl className="metrics"><div><dt>この番号になった日</dt><dd>{dayJa(r.on)}</dd></div>{r.km > 0 && <div><dt>総延長</dt><dd>{r.km}km</dd><dd className="m-p">海の区間、ほかの国道と重なる区間も含む</dd></div>}</dl>{r.before && <p>それまでは、{r.before}。</p>}{r.sea > 5 && <p>海の上か、まだ道のない区間が、合わせて約{r.sea}km。</p>}</section>
    {r.via.length > 0 && <section><h3>政令に書かれた経過地</h3><p className="nr-via">{r.via.map((x) => <span key={x}>{x}</span>)}</p></section>}
    <section><Sources ids={['SRC-52', 'SRC-52d', 'SRC-52e', 'SRC-39d']} text={r.say} /></section>
  </>;
}
