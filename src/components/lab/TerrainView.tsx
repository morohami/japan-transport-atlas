import { useEffect, useRef } from 'react';
import { terrainCases, type TerrCase } from '../../data/terrainCases';
import { useStore } from '../../lib/store';
import { TerrainCase } from './TerrainCase';
import { Tour } from './Tour';
const of = (k: TerrCase['type']) => terrainCases.filter((b) => b.type === k).map((b) => ({ id: b.id, name: b.name }));
/** 地形の種類で分けた一覧。目次からも使う。3つめは、選んだ決まり */
export const terrain: [string, { id: string; name: string }[], string][] = [
  ['川の付け替え', of('river'), '本流の行き先が変わったか、10km以上の流れを新しく掘った川'],
  ['山越え', of('pass'), '街道の難所で、3km以内を長さ3km以上のトンネルが抜けた所。箱根・三国・大山は、離れた所で抜けた例'],
  ['海峡と湾', of('strait'), '3km以上の橋かトンネルで、鉄道か高速道路が渡る海'],
  ['東海道の川', of('crossing'), '東海道で、橋がなく、船か人の足で渡った主な川と海'],
  ['橋', of('bridge'), '隅田川に架かる道路の橋すべて'],
  ['西廻り航路の港', of('port-west'), '1672年に開いた航路の起点と、幕府が決めた寄港地'],
  ['開国の港', of('port-open'), '1858年の条約で、外国に開くと決まった5つの港'],
  ['コンテナの港', of('port-box'), '外国とのコンテナが年200万TEU以上の港。横浜と神戸も当てはまる'],
  ['古代の港', of('port-old'), '古代に、外国の使いを泊める館があった港'],
  ['五街道の国境', of('border'), '江戸の五街道が、昔の国の境を越える所'],
];
/** 地形の画面。「さがす」の問いにAIが場面を選んだときは、その問いの地図 */
export function TerrainView() { const { s } = useStore(); return s.tour ? <Tour t={s.tour} /> : <Cases />; }
function Cases() {
  const { s, d } = useStore(); const all = terrain.flatMap((g) => g[1]); const id = all.some((x) => x.id === s.pick.terr) ? s.pick.terr : all[0].id; const g = terrain.find((x) => x[1].some((y) => y.id === id))!;
  const listRef = useRef<HTMLUListElement>(null), catsRef = useRef<HTMLElement>(null);
  useEffect(() => {
    listRef.current?.querySelector<HTMLElement>('[aria-pressed="true"]')?.scrollIntoView({ block: 'center', inline: 'center', behavior: 'smooth' });
    catsRef.current?.querySelector<HTMLElement>('[aria-current]')?.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
  }, [id]);
  return <div className="lab-body solo terr">
    <header className="terr-h">
      <div className="terr-ht"><h2>地形と道</h2><p><b>{g[0]}</b>{g[2]}</p></div>
      <nav className="terr-cats" ref={catsRef} aria-label="地形の種類">{terrain.map(([l, xs]) => <button key={l} aria-current={g[0] === l ? 'true' : undefined} onClick={() => d({ t: 'pick', key: 'terr', id: xs[0].id })}>{l}<small>{xs.length}</small></button>)}</nav>
    </header>
    <div className="case"><ul className="case-list" ref={listRef} aria-label="地形の一覧">{terrain.flatMap(([l, xs]) => xs.map((x, i) => <li key={x.id}>{!i && <p className="cl-h">{l}</p>}<button aria-pressed={x.id === id} onClick={() => d({ t: 'pick', key: 'terr', id: x.id })}>{x.name}</button></li>))}</ul>
      <TerrainCase key={id} id={id} /></div></div>;
}
