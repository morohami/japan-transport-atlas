import { spotAt } from '../../data/terrain-pref';
import { terrainById, terrainCases, type TerrCase } from '../../data/terrainCases';
export type Item = { id: string; name: string };
const of = (k: TerrCase['type'], only?: (id: string) => boolean): Item[] => terrainCases.filter((b) => b.type === k && (!only || only(b.id))).map((b) => ({ id: b.id, name: b.name }));
const at = (x: Item) => { const c = terrainById.get(x.id)!; return spotAt[x.id] ?? c.pass?.at ?? (c.type.startsWith('port') ? c.pins[0]?.at : undefined) ?? [(c.box[0] + c.box[2]) / 2, (c.box[1] + c.box[3]) / 2]; };
/** 列島にそって、北東から南西へ */ const north = (l: Item[]) => [...l].sort((a, b) => at(b)[0] + at(b)[1] - at(a)[0] - at(a)[1]);
/** 東海道を、江戸から京へ */ const west = (l: Item[]) => [...l].sort((a, b) => at(b)[0] - at(a)[0]);
const N = '北から南へ', W = '江戸から京へ', K = '街道ごとに江戸から';
/** 東海道のうち、海を渡った所 */
const sea = new Set(['imagire', 'shichiri']);
/** 五街道の国境のうち、川が境でない所（尾根・坂・平らな土地と、全体の一覧） */
const land = new Set(['k-sakaigi', 'k-shinchaya', 'k-nemonogatari', 'k-kobotoke', 'k-nogi', 'k-sakai-myojin', 'k-all']);
/** 川・山・海路・港。その中を、選んだ決まりごとに分ける。[名前, 場所, 決まり, 並び順] */
export const terrainTops: [string, [string, Item[], string, string][]][] = [
  ['川', [
    ['川の付け替え', north(of('river')), '本流の行き先が変わったか、10km以上の流れを新しく掘った川', N],
    ['東海道の川', west(of('crossing', (x) => !sea.has(x))), '東海道で、橋がなく、船か人の足で渡った主な川', W],
    ['橋', of('bridge'), '隅田川に架かる道路の橋すべて', ''],
    ['川の国境', of('border', (x) => !land.has(x)), '江戸時代の五街道が、昔の国の境の川を越える所', K],
  ]],
  ['山', [
    ['山越え', north(of('pass')), '街道の難所で、3km以内を長さ3km以上のトンネルが抜けた所。箱根・三国・大山は、離れた所で抜けた例', N],
    ['陸の国境', of('border', (x) => land.has(x)), '江戸時代の五街道が、尾根や坂、平らな土地で昔の国の境を越える所', K],
  ]],
  ['海路', [
    ['海峡と湾', north(of('strait')), '3km以上の橋かトンネルで、鉄道か高速道路が渡る海', N],
    ['東海道の海', west(of('crossing', (x) => sea.has(x))), '東海道で、船で渡った海', W],
    ['西廻り航路', of('port-west'), '1672年に開いた航路の起点と、幕府が決めた寄港地', '船の進む順'],
  ]],
  ['港', [
    ['開国の港', north(of('port-open')), '1858年の条約で、外国に開くと決まった5つの港', N],
    ['コンテナの港', north(of('port-box')), '外国とのコンテナが年200万TEU以上の港。横浜と神戸も当てはまる', N],
    ['古代の港', north(of('port-old')), '古代に、外国の使いを泊める館があった港', N],
  ]],
];
/** その場所が入っている、大きな分け方 */
export const topOf = (id: string) => terrainTops.find((t) => t[1].some((g) => g[1].some((x) => x.id === id))) ?? terrainTops[0];
