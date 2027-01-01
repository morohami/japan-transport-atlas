import { ArrowRight } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { Ask } from '../../lab/Reading';
import { toXY } from '../../../lib/geo';
import { info, Japan, JP, keys, Lines, Runner, stuff, TK, topColor, useGo, useTurn, type Box, type Key } from './parts';
/** 案1：日本地図がメニュー。項目にさわると、地図がその中身に変わる */
const Tag = ({ at, children, side = 'r', big }: { at: [number, number]; children: ReactNode; side?: 'l' | 'r' | 't'; big?: boolean }) => <g className={`an-tag${big ? ' big' : ''}`} transform={`translate(${at[0]},${at[1]})`}><g className="an-u"><circle r={big ? 6 : 4} /><text x={side === 'l' ? -11 : side === 't' ? 0 : 11} y={side === 't' ? -12 : 5} textAnchor={side === 'l' ? 'end' : side === 't' ? 'middle' : 'start'}>{children}</text></g></g>;
const show = ['tone', 'hakone', 'oyashirazu', 'usui', 'kanmon-strait', 'p-hakodate', 'p-kobe', 'kitakami', 'seikan'];
export function useScene(k: Key) {
  const x = stuff(), on = k !== 'first' && k !== 'terr', n = k === 'map' ? x.eras.length : k === 'cor' ? x.cor.length : k === 'tree' ? x.tech.length : k === 'zukan' ? x.asks.length : 1, i = useTurn(n, k === 'zukan' ? 3000 : k === 'map' ? 1500 : 1900, on, k);
  const old = x.cor.flatMap((c) => c.lines); let cap: [string, string] = ['', ''], body: ReactNode = null, box: Box = JP;
  if (k === 'first') { box = TK; cap = ['東海道', '495.5km、53の宿場']; body = <><Lines l={[x.tokaido]} c="#1d1600" cls="under" /><Lines l={[x.tokaido]} c="#ffc43d" cls="main" /><Runner d={x.tokaido.d} r={1.7} /><Tag at={toXY([139.7744, 35.6838])} big side="t">東京</Tag><Tag at={toXY([135.7745, 35.0093])} big side="t">京都</Tag><Tag at={toXY([139.02, 35.19])} side="t">箱根</Tag><Tag at={toXY([138.156, 34.84])} side="t">大井川</Tag></>; }
  if (k === 'map') { cap = [x.eras[i].name, x.eras[i].when]; body = x.eras.slice(0, i + 1).map((e, j) => <Lines key={e.name} l={e.lines} cls={`draw${j < i ? ' past' : ''}`} />); }
  if (k === 'terr') { cap = ['', '']; body = <>{x.spots.map((p, j) => <g key={p.id} className="an-pin" style={{ animationDelay: `${j * 9}ms` }} transform={`translate(${p.at[0]},${p.at[1]})`}><g className="an-u"><circle r={5} style={{ fill: topColor[p.i] }} /></g></g>)}{x.spots.filter((p) => show.includes(p.id)).map((p) => <Tag key={p.id} at={p.at}>{p.name}</Tag>)}</>; }
  if (k === 'cor') { cap = [x.cor[i].name, '']; body = <><Lines l={old} c="#dcebf5" cls="thin" /><Lines key={i} l={x.cor[i].lines} c="#ffc43d" cls="main draw" /></>; }
  if (k === 'tree') { cap = [x.tech[i].name, '']; body = <><Lines l={old} c="#dcebf5" cls="thin" /><Lines key={i} l={x.tech[i].lines} cls="main draw" /></>; }
  if (k === 'zukan') { cap = [x.asks[i].q, x.asks[i].name]; body = <>{x.asks.map((p, j) => <g key={p.id} className={`an-ask${j === i ? ' on' : ''}`} transform={`translate(${p.at[0]},${p.at[1]})`}><g className="an-u"><circle className="h" r={18} /><circle r={j === i ? 10 : 6} /></g></g>)}</>; }
  return { box, cap, body };
}
export function A1() {
  const go = useGo(); const [k, pick] = useState<Key>('first'), [auto, stop] = useState(true); const { box, cap, body } = useScene(k); const small = matchMedia('(max-width:860px)').matches;
  /* さわるまでは、順に見せていく */ useEffect(() => { if (!auto) return; const t = setTimeout(() => pick(keys[(keys.indexOf(k) + 1) % keys.length]), k === 'map' ? 11500 : 7000); return () => clearTimeout(t); }, [auto, k]);
  const look = (x: Key) => { stop(false); pick(x); };
  return <div className="a1"><Japan box={box} inset={small ? [6, 10, 6, 10] : [430, 20, 20, 20]}><g key={k} className="an-in">{body}</g></Japan>
    <div className={`a1-cap${k === 'zukan' ? ' ask' : ''}`} key={cap[0]}>{cap[0] && <strong>{k === 'zukan' ? <Ask q={cap[0]} /> : cap[0]}</strong>}{cap[1] && <span>{cap[1]}</span>}</div>
    {k === 'terr' && <ul className="a1-key">{['川', '山', '海路', '港'].map((t, i) => <li key={t}><i style={{ background: topColor[i] }} />{t}</li>)}</ul>}
    <nav className="a1-m" aria-label="目次">{keys.map((x) => { const I = info[x].icon; return <button key={x} className={`${x === 'first' ? 'top1' : ''}${x === k ? ' on' : ''}`} onPointerEnter={(e) => e.pointerType === 'mouse' && look(x)} onFocus={(e) => e.currentTarget.matches(':focus-visible') && look(x)} onClick={() => go(x)}>{x === 'first' ? <><small>はじめの1話</small><strong>東京から京都まで、<br />どうやって行く？</strong><em>読んでみる<ArrowRight size={18} /></em></> : <><I size={26} /><span><strong>{info[x].name}</strong><small>{info[x].line}</small></span><ArrowRight size={20} className="ar" /></>}</button>; })}
      <p><button onClick={() => go('chron')}>年表</button><button onClick={() => go('src')}>出典</button></p></nav></div>;
}
