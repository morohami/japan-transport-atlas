import { ArrowRight, Play } from 'lucide-react';
import hak from '../../../assets/read/hakone-wide.webp';
import oya from '../../../assets/read/oyashirazu-wide.webp';
import { techTree } from '../../../data/techTree';
import { civicsTree } from '../../../data/civicsTree';
import { useStore } from '../../../lib/store';
import { Course } from '../../lab/TerrainPick';
import { art, info, Japan, JP, Lines, Runner, stuff, TK, useGo, useTurn } from './parts';
/** 案4：絵のタイル。ひとつずつが、中身の動く見本 */
const gs = [['#6db3ff', techTree], ['#52dd86', civicsTree]] as const;
const Net = () => { const at = new Map<string, [number, number]>(), all = gs.flatMap(([c, l], g) => { const n: Record<number, number> = {}; return l.map((t) => { const j = (n[t.tier] = (n[t.tier] ?? -1) + 1); at.set(t.id, [20 + (t.tier - 1) * 52, 14 + g * 74 + j * 24]); return { id: t.id, pre: t.prerequisites, c }; }); }); return <svg className="a4-net" viewBox="0 0 300 150" aria-hidden>{all.flatMap((n) => n.pre.map((p) => { const a = at.get(p), b = at.get(n.id)!; return a && <path key={n.id + p} d={`M${a}H${(a[0] + b[0]) / 2}V${b[1]}H${b[0]}`} stroke={n.c} pathLength={1} style={{ animationDelay: `${a[0] * 8}ms` }} />; }))}{all.map((n) => { const [x, y] = at.get(n.id)!; return <rect key={n.id} x={x - 12} y={y - 7} width={24} height={14} rx={3} fill={n.c} />; })}</svg>; };
export function A4() {
  const go = useGo(), { d } = useStore(), x = stuff(), i = useTurn(x.eras.length, 1500), a = useTurn(x.asks.length, 3400, true, 'z'), c = useTurn(x.cor.length, 2000, true, 'c');
  return <div className="a4">
    <button className="t-first" onClick={() => go('first')}><Japan box={TK} inset={[24, 24, 24, 150]}><Lines l={[x.tokaido]} c="#1d1600" cls="under" /><Lines l={[x.tokaido]} c="#ffc43d" cls="main" /><Runner d={x.tokaido.d} r={1.8} /></Japan><span><small>はじめの1話</small><strong>東京から京都まで、<br />どうやって行く？</strong></span><em>読んでみる<ArrowRight size={18} /></em></button>
    <button className="t-map" onClick={() => go('map')}><Japan box={JP} inset={[10, 10, 10, 10]}>{x.eras.slice(0, i + 1).map((e, j) => <Lines key={e.name} l={e.lines} cls={`draw${j < i ? ' past' : ''}`} />)}</Japan><i className="yr" key={i}>{x.eras[i].name}</i><span><strong>{info.map.name}</strong><small>{info.map.line}</small></span></button>
    <button className="t-terr" onClick={() => go('terr')}><img src={hak} alt="" /><span><strong>{info.terr.name}</strong><small>{info.terr.line}</small></span></button>
    <button className="t-cor" onClick={() => go('cor')}><Japan box={[129.6, 31.2, 143.5, 42.2]} inset={[6, 6, 6, 30]}><Lines l={x.cor.flatMap((q) => q.lines)} c="#dcebf5" cls="thin" /><Lines key={c} l={x.cor[c].lines} c="#ffc43d" cls="main draw" /></Japan><span><strong>{info.cor.name}</strong><small>{x.cor[c].name}</small></span></button>
    <button className="t-post" onClick={() => d({ t: 'pick', key: 'trip', id: 'tokaido', tab: 'sta' })}><img src={art(15)} alt="" /><span><strong>宿場</strong></span></button>
    <button className="t-tree" onClick={() => go('tree')}><Net /><span><strong>{info.tree.name}</strong></span></button>
    <button className="t-zk" onClick={() => go('zukan')}><img src={oya} alt="" /><span><strong>{info.zukan.name}</strong><q key={a}>{x.asks[a].q}</q></span></button>
    <button className="t-riv" onClick={() => d({ t: 'pick', key: 'terr', id: 'tone', tab: 'terr' })}><Course id="tone" big /><span><strong>利根川</strong></span></button>
    <button className="t-film" onClick={() => d({ t: 'film' })}><Play size={34} fill="currentColor" /><span><strong>タイムラプス</strong><small>1872→2053年</small></span></button>
    <p className="t-etc"><button onClick={() => go('chron')}>年表</button><button onClick={() => go('src')}>出典</button></p></div>;
}
