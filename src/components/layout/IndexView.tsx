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
import { terrain } from '../lab/TerrainView';
import { parts, scenes } from '../../data/hiza';
import { openScene } from '../lab/roads';
import { pairs } from '../lab/SpeedView';
import { nroadData } from '../../lib/nroads';
import { useLazy } from '../map/Overlays';
import { journeys } from '../../data/journeys';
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
  const chron = (id: number) => { go('chron'); setTimeout(() => document.getElementById('age-' + id)?.scrollIntoView(), 60); };
  return <div className="ix"><svg width={0} height={0} aria-hidden className="cor-defs"><defs><path id="ix-land" d={landPath} /></defs></svg>
    <header className="ix-h"><h2>日本の交通網と道の成り立ち</h2><p>古代の官道から現代の新幹線・高速道路・空港まで、地図と史料でたどる地理教材です。気になるところから開いてみてください。</p></header>
    <section className="ix-start" aria-label="おすすめの見方">
      <button onClick={() => { d({ t: 'clearHighlight' }); d({ t: 'era', era: 2 }); go('map'); }}><b>江戸の道と水運を地図で見る</b><span>五街道・北前船・幕末の藩を重ねてたどる</span></button>
      <button onClick={() => d({ t: 'pick', key: 'trip', id: 'tokaido', tab: 'sta' })}><b>浮世絵で東海道を歩く</b><span>日本橋から京都まで、広重の絵と53の宿場</span></button>
      <button onClick={() => d({ t: 'pick', key: 'pair', id: 'walk|shin2020', tab: 'speed' })}><b>江戸と新幹線の速さを比べる</b><span>徒歩15日と新幹線2時間21分を同じ地図で</span></button>
      <button onClick={() => { openScene(0); d({ t: 'pick', key: 'trip', id: 'hiza', tab: 'sta' }); }}><b>弥次さん喜多さんの膝栗毛</b><span>江戸から大坂まで50場面の掛け合いを読む</span></button>
    </section>
    <Row n={1} tab="map" name="地図" by="時代を選ぶ" q="いつ、どこに道と線路ができたかを時代ごとに見る。明治から先は、年を動かすと線路が開業の順に延びる。"><ol className="ix-eras">{eras.map((e) => <li key={e.id}><button onClick={() => { d({ t: 'clearHighlight' }); d({ t: 'era', era: e.id as EraId }); go('map'); }}><b>{e.short}</b><span>{e.periodLabel}</span></button></li>)}</ol><NRoadIndex /></Row>
    <Row n={2} tab="cor" name="道筋" by="道筋を選ぶ" q="同じ谷や海沿いを、古代から現代までどんな道が受け継いできたか。"><ul className="ix-cor">{corridors.map((c, i) => <li key={c.id}><button onClick={() => d({ t: 'pick', key: 'cor', id: c.id, tab: 'cor' })}><svg viewBox={VB} aria-hidden><use href="#ix-land" />{line[i].map((l) => <path key={l.id} d={l.d} />)}</svg><b>{small(c.name)}</b></button></li>)}</ul></Row>
    <Row n={3} tab="terr" name="地形" by="場所を選ぶ" q="川を付け替え、峠や海峡をどう越えてきたか。港や国境がその場所にある理由も地図で見る。"><dl className="ix-dl">{terrain.map(([l, xs]) => <div key={l}><dt>{l}</dt><dd>{xs.map((x) => <button key={x.id} onClick={() => d({ t: 'pick', key: 'terr', id: x.id, tab: 'terr' })}>{x.name}</button>)}</dd></div>)}</dl></Row>
    <Row n={4} tab="sta" name="宿場" by="街道を選ぶ" q="江戸の街道を、宿場から次の宿場へ1つずつ進む。関所や渡しも通る順に出る。東海道と中山道は、どの宿場にも江戸時代の絵がある。"><p className="ix-l">{journeys.map((t) => <button key={t.id} onClick={() => d({ t: 'pick', key: 'trip', id: t.id, tab: 'sta' })}>{t.name}<small>{t.from}→{t.to}</small></button>)}</p><p className="ix-by">『東海道中膝栗毛』の{scenes.length}場面。弥次さん喜多さんと江戸から大坂へ</p><p className="ix-l">{parts.map((p) => <button key={p.id} onClick={() => { openScene(scenes.findIndex((x) => x.part === p.id)); d({ t: 'pick', key: 'trip', id: 'hiza', tab: 'sta' }); }}>{p.name}<small>{scenes.filter((x) => x.part === p.id).length}</small></button>)}</p></Row>
    <Row n={5} tab="speed" name="速さ" by="比べるものを選ぶ" q="江戸から上方まで、15日の旅が2時間半になるまで。"><p className="ix-l">{pairs.map((p) => <button key={p.t} onClick={() => d({ t: 'pick', key: 'pair', id: p.ab.join('|'), tab: 'speed' })}>{p.t}</button>)}</p></Row>
    <Row n={6} tab="tree" name="技術と制度" by="項目を選ぶ" q="どんな技術と制度が、次の時代の道を開いたかを図でたどる。"><dl className="ix-dl">{([['技術', techTree], ['制度', civicsTree]] as const).map(([l, xs]) => <div key={l}><dt>{l}</dt><dd>{xs.map((n) => <button key={n.id} onClick={() => d({ t: 'go', go: { k: 'tree', id: n.id } })}>{small(n.name)}</button>)}</dd></div>)}</dl></Row>
    <h2 className="ix-sub">調べる</h2>
    <Row n={7} tab="chron" name="年表" by="時代を選ぶ" q="路線と施設の、年・長さ・役わり。"><p className="ix-l">{eras.slice(0, 6).map((e) => <button key={e.id} onClick={() => chron(e.id)}>{e.short}<small>{facts.filter((f) => f.eraId === e.id && f.sourceIds.length).length}</small></button>)}</p></Row>
    <Row n={8} tab="src" name="出典" by="資料を見る" q="数字と名前を確かめた資料。"><p className="ix-l"><button onClick={() => go('src')}>{sources.length}件の一覧</button></p></Row>
  </div>;
}
