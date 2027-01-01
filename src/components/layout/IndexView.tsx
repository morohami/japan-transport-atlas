import { useState, type ReactNode } from 'react';
import { civicsTree } from '../../data/civicsTree';
import { corridors } from '../../data/corridors';
import { eras } from '../../data/eras';
import { facts } from '../../data/generated';
import { modeById } from '../../data/modes';
import { routeById } from '../../data/routes';
import { sources } from '../../data/sources';
import { techTree } from '../../data/techTree';
import { landPath, routePath, toXY } from '../../lib/geo';
import { useStore, type Tab } from '../../lib/store';
import type { EraId } from '../../types/atlas';
import { terrainTops } from '../lab/terrainTops';
import { reliefOf } from '../lab/TerrainCase';
import { chapters, sheets } from '../../data/zukan';
import { parts, scenes } from '../../data/hiza';
import { openScene } from '../lab/roads';
import { pairs } from '../lab/SpeedView';
import { nroadData } from '../../lib/nroads';
import { useLazy } from '../map/Overlays';
import { journeys } from '../../data/journeys';
import { stories } from '../../data/stories';
import { tales } from '../../data/tale';
import { Stage } from '../Stage';
import { RingMark } from '../map/TaleRing';
import { RoadMark } from '../map/TaleRoad';
const [x0, y0] = toXY([129.2, 45.7]), [x1, y1] = toXY([146.2, 30.9]); const VB = `${x0} ${y0} ${x1 - x0} ${y1 - y0}`;
const line = corridors.map((c) => c.routeIds.map((r) => routeById.get(r)!).filter((r) => r.mode !== 'air' && (r.mode !== 'sea_route' || c.id === 'setouchi') && r.eraId !== 5).map((r) => ({ id: r.id, d: routePath(r), c: modeById[r.mode].ink })));
const small = (s: string) => s.replace(/（.*/, '');
/** 番号から国道を引く。開いたときに読む */
function NRoadIndex() {
  const { d } = useStore(); const [open, set] = useState(false); const { data, failed, again } = useLazy(open, nroadData);
  return <details className="ix-nr" onToggle={(e) => set(e.currentTarget.open)}><summary>国道を番号で選ぶ</summary>{data ? <p>{data.list.map((r) => <button key={r.n} title={`${r.from}→${r.to}`} onClick={() => d({ t: 'jumpNr', id: String(r.n), y: r.y, box: r.box })}>{r.n}</button>)}</p> : <p>{failed ? <button onClick={again}>読み込めなかった。もう一度読む</button> : '読み込み中'}</p>}</details>;
}
/** 全体の目次。どの項目も、その中身へ直接飛ぶ */
export function IndexView() {
  const { d } = useStore(); const go = (tab: Tab) => d({ t: 'tab', tab });
  const Row = ({ n, tab, name, by, q, children }: { n: number; tab: Tab; name: string; /** 右に並ぶものを、何で選ぶか */ by: string; q: string; children: ReactNode }) => <section className="ix-row"><p className="ix-n" aria-hidden>{n}</p><header><h3><button onClick={() => go(tab)}>{name}</button></h3><p>{q}</p></header><div className="ix-in"><p className="ix-by">{by}</p>{children}</div></section>;
  const chron = (id: number) => { go('chron'); /* 年表の画面は開くときに読む。出るまで待ってから動かす */ let n = 0; const seek = () => { const e = document.getElementById('age-' + id); if (e) e.scrollIntoView(); else if (n++ < 100) setTimeout(seek, 60); }; setTimeout(seek, 60); };
  return <div className="ix"><svg width={0} height={0} aria-hidden className="cor-defs"><defs><path id="ix-land" d={landPath} /></defs></svg>
    <header className="ix-h"><h2>目次</h2><p>古代の官道から、いまの新幹線・高速道路・空港まで。どの項目からでも読める。</p></header>
    <section className="ix-tales" aria-label="物語"><button style={{ background: '#ffc43d', color: '#1d1600' }} onClick={() => d({ t: 'tale', step: 0, id: 'tokaido' })}><RoadMark /><small>{tales.tokaido.open.span}</small><strong>{tales.tokaido.open.title}</strong><span>{tales.tokaido.open.lead}</span></button><button style={{ background: '#9fd93a', color: '#12210a' }} onClick={() => d({ t: 'tale', step: 0, id: 'yamanote' })}><RingMark /><small>{tales.yamanote.open.span}</small><strong>{tales.yamanote.open.title}</strong><span>{tales.yamanote.open.lead}</span></button><button style={{ background: '#cfa8ff', color: '#1d0f33' }} onClick={() => d({ t: 'tale', step: 0, id: 'hakone' })}><Stage story={stories[0]} /><small>{tales.hakone.open.span}</small><strong>{tales.hakone.open.title}</strong><span>{tales.hakone.open.lead}</span></button>{stories.filter((x) => x.id !== 1).map((x) => <button key={x.id} style={{ background: x.color, color: x.ink }} onClick={() => d({ t: 'story', id: x.id })}><Stage story={x} /><small>{x.span}</small><strong>{x.title}</strong><span>{x.who}</span></button>)}</section>
    <Row n={1} tab="map" name="地図" by="時代を選ぶ" q="いつ、どこに道と線路ができたか。年を動かすと、線が駅の順に延びる。"><ol className="ix-eras">{eras.map((e) => <li key={e.id}><button onClick={() => { d({ t: 'clearHighlight' }); d({ t: 'era', era: e.id as EraId }); go('map'); }}><b>{e.short}</b><span>{e.periodLabel}</span></button></li>)}</ol><p className="ix-l ix-film"><button onClick={() => d({ t: 'film' })}>タイムラプス<small>明治から未来まで、線路と高速道路が延びる</small></button></p><NRoadIndex /></Row>
    <Row n={2} tab="terr" name="地形" by="場所を選ぶ" q="川の流れをどう変え、山と海をどう越えたか。港と国境は、なぜそこなのか。">{terrainTops.map(([top, gs]) => <section key={top} className="ix-top"><h4>{top}</h4><dl className="ix-dl">{gs.map(([l, xs]) => <div key={l}><dt>{l}</dt><dd>{xs.map((x) => <button key={x.id} onClick={() => d({ t: 'pick', key: 'terr', id: x.id, tab: 'terr' })}>{x.name}</button>)}</dd></div>)}</dl></section>)}</Row>
    <Row n={3} tab="cor" name="道筋" by="道筋を選ぶ" q="1本の道をたどる。時代ごとに何が通り、途中に何があり、どれだけ速くなったか。"><ul className="ix-cor">{corridors.map((c, i) => <li key={c.id}><button onClick={() => d({ t: 'pick', key: 'cor', id: c.id, tab: 'cor' })}><svg viewBox={VB} aria-hidden><use href="#ix-land" />{line[i].map((l) => <path key={l.id} d={l.d} />)}</svg><b>{small(c.name)}</b></button></li>)}</ul>
      <section className="ix-top"><h4>宿場</h4><p className="ix-l">{journeys.map((t) => <button key={t.id} onClick={() => d({ t: 'pick', key: 'trip', id: t.id, tab: 'sta' })}>{t.name}<small>{t.from}→{t.to}</small></button>)}</p></section>
      <section className="ix-top"><h4>膝栗毛</h4><p className="ix-by">『東海道中膝栗毛』の{scenes.length}場面。弥次さん喜多さんと江戸から大坂へ</p><p className="ix-l">{parts.map((p) => <button key={p.id} onClick={() => { openScene(scenes.findIndex((x) => x.part === p.id)); d({ t: 'pick', key: 'trip', id: 'hiza', tab: 'sta' }); }}>{p.name}<small>{scenes.filter((x) => x.part === p.id).length}</small></button>)}</p></section>
      <section className="ix-top"><h4>速さ</h4><p className="ix-l">{pairs.map((p) => <button key={p.t} onClick={() => d({ t: 'pick', key: 'pair', id: p.ab.join('|'), tab: 'speed' })}>{p.t}</button>)}</p></section></Row>
    <Row n={4} tab="tree" name="技術と制度" by="項目を選ぶ" q="何ができるようになり、誰が決めたから、次の道が開いたか。"><dl className="ix-dl">{([['技術', techTree], ['制度', civicsTree]] as const).map(([l, xs]) => <div key={l}><dt>{l}</dt><dd>{xs.map((n) => <button key={n.id} onClick={() => d({ t: 'go', go: { k: 'tree', id: n.id } })}>{small(n.name)}</button>)}</dd></div>)}</dl></Row>
    <Row n={5} tab="zukan" name="コラム" by="問いを選ぶ" q="道は、地形と町をどうしたか。ひとつの問いを、絵と短い文で読む。"><button className="ix-zk" aria-label="コラムの一覧を開く" onClick={() => go('zukan')}><span aria-hidden>{sheets.map((x) => <img key={x.id} src={reliefOf(x.id)} alt="" />)}</span></button><dl className="ix-dl">{chapters.map(([t, l]) => <div key={t}><dt>{t}</dt><dd>{l.map((x) => <button key={x.id} onClick={() => d({ t: 'read', id: x.id })}>{x.q}</button>)}</dd></div>)}<div><dt>町をよける</dt><dd><button onClick={() => d({ t: 'tale', step: 0, id: 'yamanote' })}>{tales.yamanote.open.title}</button></dd></div></dl></Row>
    <h2 className="ix-sub">調べる</h2>
    <Row n={6} tab="chron" name="年表" by="時代を選ぶ" q="路線と施設の、年・長さ・役わり。"><p className="ix-l">{eras.slice(0, 6).map((e) => <button key={e.id} onClick={() => chron(e.id)}>{e.short}<small>{facts.filter((f) => f.eraId === e.id && f.sourceIds.length).length}</small></button>)}</p></Row>
    <Row n={7} tab="src" name="出典" by="資料を見る" q="数字と名前を確かめた資料。"><p className="ix-l"><button onClick={() => go('src')}>{sources.length}件の一覧</button></p></Row>
  </div>;
}
