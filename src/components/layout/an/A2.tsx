import { ArrowRight } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { techTree } from '../../../data/techTree';
import { civicsTree } from '../../../data/civicsTree';
import { landPath } from '../../../lib/geo';
import { Ground, info, Lines, Runner, stuff, topColor, useGo, useTurn, VB, type Key } from './parts';
/** 案2：地図を重ねる。地形の上に、道、線路、決まり、問いが1枚ずつ乗る */
const order: Key[] = ['terr', 'cor', 'map', 'tree', 'zukan'];
const nodes = [...techTree.map((t) => ({ id: t.id, tier: t.tier, pre: t.prerequisites, c: '#6db3ff' })), ...civicsTree.map((t) => ({ id: t.id, tier: t.tier, pre: t.prerequisites, c: '#52dd86' }))];
const seat = new Map<string, [number, number]>(); { const n: Record<number, number> = {}; for (const x of nodes) { const j = (n[x.tier] = (n[x.tier] ?? -1) + 1); const u = (x.tier - 3.5) * 128, v = x.c === '#6db3ff' ? -42 + j * 44 : 92 + j * 44; seat.set(x.id, [690 + u * 0.839 + v * 0.545, 405 - u * 0.545 + v * 0.839]); } }
export function A2() {
  const go = useGo(), x = stuff(), [k, look] = useState<Key | null>(null), i = useTurn(x.eras.length + 2, 1300, true, 'm'), j = useTurn(x.cor.length, 1700, true, 'c'), a = useTurn(x.asks.length, 2200, true, 'z');
  const plate: Record<string, ReactNode> = {
    terr: <>{x.spots.map((p) => <circle key={p.id} cx={p.at[0]} cy={p.at[1]} r={8} fill={topColor[p.i]} stroke="#0c2334" strokeWidth={1.5} />)}<Lines l={[x.tokaido]} c="#ffc43d" cls="main" /><Runner d={x.tokaido.d} r={7} /></>,
    cor: <><Lines l={x.cor.flatMap((c) => c.lines)} c="#ffe3a1" cls="mid" /><Lines key={j} l={x.cor[j].lines} c="#ffc43d" cls="main draw" /></>,
    map: <>{x.eras.slice(2, Math.max(3, Math.min(x.eras.length, i + 1))).map((e) => <Lines key={e.name} l={e.lines} cls="mid draw" />)}</>,
    tree: <>{nodes.flatMap((n) => n.pre.map((p) => { const s = seat.get(p), t = seat.get(n.id)!; return s && <path key={n.id + p} className="ln" d={`M${s}L${t}`} stroke={n.c} />; }))}{nodes.map((n) => { const [u, v] = seat.get(n.id)!; return <rect key={n.id} x={u - 27} y={v - 15} width={54} height={30} rx={6} fill={n.c} transform={`rotate(-33 ${u} ${v})`} />; })}</>,
    zukan: <>{x.asks.map((p, n) => <circle key={p.id} cx={p.at[0]} cy={p.at[1]} r={n === a ? 20 : 10} fill={n === a ? '#ffc43d' : '#fff'} className="qq" />)}</>,
  };
  return <div className={`a2${k ? ' hot' : ''}`}>
    <button className="a2-f" onClick={() => go('first')}><small>はじめの1話</small><strong>東京から京都まで、<br />どうやって行く？</strong><em>読んでみる<ArrowRight size={18} /></em></button>
    <div className="a2-s" aria-hidden>{order.map((id, n) => <div key={id} className={`a2-p p-${id}${k === id ? ' on' : ''}`} style={{ '--n': n } as React.CSSProperties} onPointerEnter={(e) => e.pointerType === 'mouse' && look(id)} onPointerLeave={() => look(null)} onClick={() => go(id)}>{id === 'terr' && <Ground />}<svg viewBox={VB}>{id !== 'terr' && <path className="sil" d={landPath} />}{plate[id]}</svg></div>)}</div>
    <nav className="a2-m" aria-label="目次">{[...order].reverse().map((id) => { const n = order.indexOf(id); return <button key={id} className={k === id ? 'on' : ''} style={{ '--n': n } as React.CSSProperties} onPointerEnter={(e) => e.pointerType === 'mouse' && look(id)} onPointerLeave={() => look(null)} onFocus={() => look(id)} onBlur={() => look(null)} onClick={() => go(id)}><strong>{info[id].name}</strong><small>{info[id].line}</small></button>; })}</nav>
    <p className="a2-e"><button onClick={() => go('chron')}>年表</button><button onClick={() => go('src')}>出典</button></p></div>;
}
