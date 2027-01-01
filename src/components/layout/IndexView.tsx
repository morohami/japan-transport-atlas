import { ArrowRight, BookImage, GitFork, Map as MapIcon, Mountain, Play, Route as RouteIcon } from 'lucide-react';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { tales } from '../../data/tale';
import { useStore, type Tab } from '../../lib/store';
import type { EraId } from '../../types/atlas';
import { Ask } from '../lab/Reading';
import { seen } from '../lab/roads';
import { IndexMap, JP, Lines, near, still, stuff, Tag, TK, useTurn, type Box, type XY } from './indexMap';
import { toXY } from '../../lib/geo';
import './index-view.css';
const arts = import.meta.glob(['../../assets/art/tokaido-from.webp', '../../assets/art/tokaido-from-l.webp', '../../assets/art/tokaido-10.webp', '../../assets/art/tokaido-24.webp', '../../assets/art/tokaido-42.webp', '../../assets/art/tokaido-53.webp'], { eager: true, query: '?url', import: 'default' }) as Record<string, string>, art = (n: string | number) => arts[`../../assets/art/tokaido-${n}.webp`];
type Key = 'first' | 'map' | 'terr' | 'cor' | 'tree' | 'zukan';
const keys: Key[] = ['first', 'map', 'terr', 'cor', 'tree', 'zukan'];
const info: Record<Exclude<Key, 'first'>, [string, string, typeof MapIcon]> = { map: ['地図', 'いつ、どこに道ができたか', MapIcon], terr: ['地形', '川・山・海を、どう越えたか', Mountain], cor: ['道筋', '1本の道を、昔からいままで', RouteIcon], tree: ['技術と制度', '何ができて、誰が決めたか', GitFork], zukan: ['コラム', 'ひとつの問いを、読む', BookImage] };
const dots = ['#6db3ff', '#ffb35c', '#5fe0d0', '#ff9ec4'], pace: Partial<Record<Key, number>> = { map: 1500, cor: 1900, tree: 1900, zukan: 3000 };
const phone = () => matchMedia('(max-width:860px)').matches, touch = () => !matchMedia('(hover:hover)').matches;
/** 目次。日本地図がメニューになっていて、項目にさわると、地図がその中身に変わる。地図の上のものを押すと、そこへ直接飛ぶ */
export function IndexView() {
  const { d } = useStore(), x = stuff(), [k, setK] = useState<Key>('first'), [i, setI] = useState(0), [hold, setHold] = useState(false), [auto, setAuto] = useState(true), small = phone();
  const list: readonly { id: string | number; name: string; sub: string }[] = k === 'map' ? x.eras : k === 'terr' ? x.spots : k === 'cor' ? x.cor : k === 'tree' ? x.tech : k === 'zukan' ? x.asks : [];
  const show = useCallback((n: Key) => { setK(n); setI(n === 'terr' ? -1 : 0); setHold(false); }, []), look = (n: Key) => { setAuto(false); if (n !== k) show(n); };
  /* ななめに通りすぎただけでは替えない */ const wait = useRef(0), aim = (n: Key) => ({ onPointerEnter: (e: React.PointerEvent) => { if (e.pointerType !== 'mouse') return; clearTimeout(wait.current); wait.current = window.setTimeout(() => look(n), 110); }, onPointerLeave: () => clearTimeout(wait.current), onFocus: (e: React.FocusEvent) => { if (e.currentTarget.matches(':focus-visible')) look(n); } }); useEffect(() => () => clearTimeout(wait.current), []);
  useTurn(k === 'terr' ? 1 : list.length, pace[k] ?? 9e6, hold, setI);
  /* さわるまでは、項目を順に見せていく */ useEffect(() => { if (!auto || hold || still()) return; const t = setTimeout(() => show(keys[(keys.indexOf(k) + 1) % keys.length]), k === 'map' ? 11500 : 8000); return () => clearTimeout(t); }, [auto, hold, k, show]);
  const tale = () => d({ t: 'tale', step: 0, id: 'tokaido' }), go = (tab: Tab) => { if (tab === 'map') d({ t: 'clearHighlight' }); d({ t: 'tab', tab }); };
  /** いま地図に出ているものを開く */
  const open = (n = i) => { const it = list[n]; if (k === 'first') return tale(); if (!it) return go(k); const id = String(it.id);
    if (k === 'map') { d({ t: 'clearHighlight' }); d({ t: 'era', era: it.id as EraId }); d({ t: 'tab', tab: 'map' }); } else if (k === 'terr') d({ t: 'pick', key: 'terr', id, tab: 'terr' }); else if (k === 'cor') d({ t: 'pick', key: 'cor', id, tab: 'cor' }); else if (k === 'tree') d({ t: 'go', go: { k: 'tree', id } }); else d({ t: 'read', id }); };
  const post = (n: number) => { seen.set('tokaido', n); d({ t: 'pick', key: 'trip', id: 'tokaido', tab: 'sta' }); };
  /* 地図の上で、いちばん近い点を選ぶ。指のときは、1度目で名前が出て、名前を押すと開く */
  const pts = k === 'terr' ? x.spots : k === 'zukan' ? x.asks : null, on = (n: number) => { setI(n); setHold(true); setAuto(false); };
  const at = (p: XY, u: number) => { if (!pts) return; const n = near(pts, p, u, 26); if (n >= 0) { if (n !== i || !hold) on(n); } else if (hold) { setHold(false); if (k === 'terr') setI(-1); } };
  const tap = (p: XY, u: number) => { if (!pts) return; const n = near(pts, p, u, touch() ? 34 : 26); if (n >= 0) { if (touch()) on(n); else open(n); } };
  const out = () => { if (touch()) return; setHold(false); if (k === 'terr') setI(-1); };
  const base = x.cor.flatMap((c) => c.lines), it = list[i]; let box: Box = JP, body: ReactNode = null, name: ReactNode = it?.name ?? '', sub = it?.sub ?? '';
  if (k === 'first') { box = TK; name = '東海道'; sub = '495.5km、53の宿場'; const w = small ? 78 : 156, h = w * 0.655, gap = small ? 22 : 54; body = <><Lines l={[x.tokaido]} c="#1d1600" cls="under" /><Lines l={[x.tokaido]} c="#ffc43d" cls="main" />
    {x.prints.filter((p) => !small || p.n === 10 || p.n === 42).map((p) => { const cx = p.dx * w, top = p.dy < 0 ? -gap - h : gap; return <g key={p.n} className="mk-print" transform={`translate(${p.at[0]},${p.at[1]})`} role="button" tabIndex={0} aria-label={`${p.name}の絵と宿場を開く`} onClick={() => post(p.i)} onKeyDown={(e) => { if (e.key === 'Enter') post(p.i); }}><g className="mk-u"><line y2={p.dy * gap} x2={cx * 0.5} /><circle r={4.5} /><g className="mk-pic"><rect x={cx - w / 2 - 4} y={top - 4} width={w + 8} height={h + (small ? 8 : 30)} rx={2} /><image href={art(p.n)} x={cx - w / 2} y={top} width={w} height={h} preserveAspectRatio="xMidYMid slice" />{!small && <text x={cx} y={top + h + 18} textAnchor="middle">{p.name}</text>}</g></g></g>; })}
    {!still() && <circle className="mk-run" r={1.7}><animateMotion path={x.tokaido.d} dur="7s" repeatCount="indefinite" /></circle>}<Tag at={toXY([139.7744, 35.6838]) as XY} big side="t">東京</Tag><Tag at={toXY([135.7745, 35.0093]) as XY} big side="t">京都</Tag></>; }
  if (k === 'map') body = x.eras.slice(0, i + 1).map((e, j) => <Lines key={e.id} l={e.lines} cls={`draw${j < i ? ' past' : ''}`} />);
  if (k === 'terr') body = <>{x.spots.map((p, j) => <g key={p.id} className="mk-pin" style={{ animationDelay: `${j * 9}ms` }} transform={`translate(${p.at[0]},${p.at[1]})`}><g className="mk-u"><circle r={5} style={{ fill: dots[p.i] }} /></g></g>)}{i >= 0 && it && <g className="mk-here" transform={`translate(${x.spots[i].at[0]},${x.spots[i].at[1]})`}><g className="mk-u"><circle r={11} /></g></g>}</>;
  if (k === 'cor') body = <><Lines l={base} c="#dcebf5" cls="thin" /><Lines key={i} l={x.cor[i].lines} c="#ffc43d" cls="main draw" />{x.cor.map((c, j) => <g key={c.id} className="mk-hit" onPointerEnter={(e) => e.pointerType === 'mouse' && on(j)} onPointerLeave={(e) => e.pointerType === 'mouse' && setHold(false)} onClick={() => (touch() ? on(j) : open(j))}>{c.lines.map((l) => <path key={l.id} d={l.d} />)}</g>)}</>;
  if (k === 'tree') body = <><Lines l={base} c="#dcebf5" cls="thin" /><Lines key={i} l={x.tech[i].lines} cls="main draw" /></>;
  if (k === 'zukan') { name = it && <Ask q={it.name} />; body = <>{x.asks.map((p, j) => <g key={p.id} className={`mk-ask${j === i ? ' on' : ''}`} transform={`translate(${p.at[0]},${p.at[1]})`}><g className="mk-u"><circle className="h" r={18} /><circle r={j === i ? 10 : 6} /></g></g>)}</>; }
  const [a, b] = tales.tokaido.open.title.split('、'), next = tales.who.open;
  return <div className={`mk at-${k}`}><IndexMap box={box} inset={small ? [6, 10, 6, 10] : [430, 20, 20, k === 'map' ? 92 : 20]} onAt={at} onOut={out} onTap={tap}><g key={k} className="mk-in">{body}</g></IndexMap>
    {it || k === 'first' ? <button className={`mk-cap${k === 'zukan' ? ' ask' : ''}`} onClick={() => open()} onPointerEnter={(e) => e.pointerType === 'mouse' && setHold(true)} onPointerLeave={out}><span key={k + i}><strong>{name}</strong><small>{sub}<ArrowRight size={18} /></small></span></button> : <ul className="mk-key">{['川', '山', '海路', '港'].map((t, j) => <li key={t}><i style={{ background: dots[j] }} />{t}</li>)}</ul>}
    {k === 'map' && !small && <div className="mk-eras" onPointerLeave={() => setHold(false)}>{x.eras.map((e, j) => <button key={e.id} className={j === i ? 'on' : j < i ? 'past' : undefined} onPointerEnter={(v) => v.pointerType === 'mouse' && on(j)} onFocus={(v) => v.currentTarget.matches(':focus-visible') && on(j)} onClick={() => open(j)}>{e.name}</button>)}<button className="film" onClick={() => d({ t: 'film' })}><Play size={15} fill="currentColor" />タイムラプス</button></div>}
    <nav className="mk-m" aria-label="目次"><button className={`mk-first${k === 'first' ? ' on' : ''}`} {...aim('first')} onClick={tale}><img src={art('from-l')} alt="" /><small>はじめの1話</small><strong>{a}、<br />{b}</strong><em>読んでみる<ArrowRight size={18} /></em></button>
      <button className="mk-next" onClick={() => d({ t: 'tale', step: 0, id: 'who' })}><small>つぎの1話</small><strong>{next.title}</strong><ArrowRight size={18} /></button>
      {keys.slice(1).map((n) => { const [l, by, I] = info[n as 'map']; return <button key={n} className={`mk-i${n === k ? ' on' : ''}`} {...aim(n)} onClick={() => go(n as Tab)}><I size={26} /><span><strong>{l}</strong><small>{by}</small></span><ArrowRight size={20} className="ar" /></button>; })}
      <p><button onClick={() => go('chron')}>年表</button><button onClick={() => go('src')}>出典</button><cite>絵：歌川広重「東海道五拾三次」</cite></p></nav></div>;
}
