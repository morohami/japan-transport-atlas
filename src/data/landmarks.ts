import type { EraId, LngLat } from '../types/atlas';
import type { SourceId } from './sources';
export type LandmarkKind = 'umaya' | 'seki' | 'kido' | 'watashi' | 'hashi' | 'teisha';
export interface Landmark {
  id: string; name: string; kind: LandmarkKind; eraId: EraId; at: LngLat; road: string; year: string; text: string; sourceIds: SourceId[];
  /** 近くに寄ったときだけ名前を出す（江戸市中のように密な所） */ near?: true;
  /** 位置の決め方で断っておくこと */ posNote?: string;
}
export const kindLabel: Record<LandmarkKind, string> = { umaya: '駅家（うまや）', seki: '関所', kido: '大木戸', watashi: '渡し', hashi: '隅田川の橋', teisha: '停車場' };
const NOW = '点は、いまの橋の位置。架け替えで当時の位置からずれている場合がある。';
/** 名の知られた関所・橋などの一覧。全部ではない。位置は文化遺産オンラインの所在地、無いものは Wikipedia の座標 */
export const landmarks: readonly Landmark[] = [
  { id: 'umaya-yama', name: '野磨駅家跡', kind: 'umaya', eraId: 1, at: [134.3228, 34.8467], road: '山陽道', year: '7世紀後半〜', text: '兵庫県上郡町に残る駅家（うまや）の跡。山陽道は最も重んじられた道で、駅家は瓦葺き・白壁の建物に整えられたとされる。道に面して門を開き、塀の中に正殿と脇殿が並んでいた。', sourceIds: ['SRC-30b', 'SRC-30'] },
  { id: 'seki-suzuka', name: '鈴鹿関跡', kind: 'seki', eraId: 1, at: [136.3818, 34.8573], road: '東海道', year: '奈良時代', text: '不破関・愛発関とともに「三関」とされた、律令国家が最も重んじた関。天皇の死去や事変のときには、関を閉ざして守りを固めた。いまの亀山市関町、江戸時代の関宿の近くにあった。', sourceIds: ['SRC-31g', 'SRC-31h'] },
  { id: 'seki-fuwa', name: '不破関跡', kind: 'seki', eraId: 1, at: [136.46, 35.36], road: '東山道', year: '奈良時代', text: 'いまの岐阜県にあった、三関の一つ。残る愛発関（福井県）は、場所を示す確かな資料が見つからないため、地図に点を打っていない。', sourceIds: ['SRC-31h'] },
  { id: 'seki-shirakawa', name: '白河関跡', kind: 'seki', eraId: 1, at: [140.2293, 37.0471], road: '東山道', year: '古代', text: '奥州へ通じる東山道を押さえた関。発掘で、土塁と空堀に柵をめぐらした古代の守りの施設と分かった。', sourceIds: ['SRC-31i'] },
  { id: 'seki-hakone', name: '箱根関所', kind: 'seki', eraId: 2, at: [139.0262, 35.1924], road: '東海道', year: '〜明治初年', text: '江戸幕府が東海道の守りとして設けた関所。門が開いているのは、日の出（明け六つ）から日の入り（暮れ六つ）までだった。明治の初めに廃され、建物は取り払われた。礎石と石垣が残る。', sourceIds: ['SRC-31', 'SRC-142b'] },
  { id: 'seki-arai', name: '新居関所', kind: 'seki', eraId: 2, at: [137.5614, 34.6948], road: '東海道', year: '1600年〜1869年', text: '浜名湖の西岸にあり、船着場を備えた関所。1600年の創建とみられ、災害で移り、宝永5年（1708年）にいまの場所へ移った。安政2年（1855年）に改築した建物が残る。主要街道の関所の建物としては唯一の例。', sourceIds: ['SRC-31b'] },
  { id: 'seki-usui', name: '碓氷関所', kind: 'seki', eraId: 2, at: [138.7322, 36.3386], road: '中山道', year: '江戸時代', text: '碓氷峠の東のふもと、横川に置かれた中山道の関所。箱根・新居・福島とならぶ重要な関所とされる。関所跡から峠の熊野神社までの約8kmは、2025年3月に国の史跡「中山道」に加えられた。', sourceIds: ['SRC-31k', 'SRC-31f', 'SRC-31c'] },
  { id: 'seki-fukushima', name: '福島関所', kind: 'seki', eraId: 2, at: [137.7025, 35.8507], road: '中山道', year: '江戸時代', text: '木曽谷で川の両岸が最も狭まる所に置かれた関所。京都と江戸のほぼ中間にあたる。東海道の箱根・新居、中山道の碓氷とならぶ重要な関所だった。', sourceIds: ['SRC-31c'] },
  { id: 'seki-kobotoke', name: '小仏関所', kind: 'seki', eraId: 2, at: [139.266, 35.6415], road: '甲州道中', year: '江戸時代', text: '甲州道中の関所。もとは小仏峠にあり、1580年にふもとの駒木野へ移ったといわれる。いまの場所へは、江戸時代の天和年間（1681〜84年）ごろに近くから移された。明治維新のあとに廃され、石垣などが残る。', sourceIds: ['SRC-31d', 'SRC-31l'] },
  { id: 'seki-kurihashi', name: '栗橋関所（房川渡中田関所）', kind: 'seki', eraId: 2, at: [139.7025, 36.1424], road: '日光道中', year: '1624年〜1869年', text: '日光道中でただ一つの関所。利根川には橋を架けさせず、「房川渡し」の船で対岸の中田宿へ渡した。関所と渡し場の二重の関門だった。', sourceIds: ['SRC-31e'], posNote: '点は記念碑のあたり。関所そのものは、いまの利根川の河川敷にあったと考えられている。' },
  { id: 'seki-tochimoto', name: '栃本関所', kind: 'seki', eraId: 2, at: [138.8626, 35.9448], road: '秩父往還', year: '江戸初期〜明治維新', text: '東海道の箱根と中山道の横川の間にあり、江戸から甲州・信州へ向かう道の要所を押さえた関所。大村家が代々の関守をつとめた。', sourceIds: ['SRC-31j'] },
  { id: 'kido-takanawa', name: '高輪大木戸', kind: 'kido', eraId: 2, at: [139.7407, 35.6395], road: '東海道', year: '1710年〜明治維新', near: true, text: '江戸の東海道口に、宝永7年（1710年）に造られた。木戸を設けて出入りを警備した。伊能忠敬が全国測量の基点にした場所でもある。いまは道の東側の石組みだけが残る。', sourceIds: ['SRC-32'] },
  { id: 'kido-yotsuya', name: '四谷大木戸', kind: 'kido', eraId: 2, at: [139.7158, 35.6875], road: '甲州道中', year: '1616年〜', near: true, text: '甲州道中から江戸へ出入りする人と馬を調べるため、元和2年（1616年）に置かれた。玉川上水（1654年に羽村から開通）の終点でもある。', sourceIds: ['SRC-32b'] },
  { id: 'watashi-miya', name: '七里の渡し（宮）', kind: 'watashi', eraId: 2, at: [136.908, 35.12], road: '東海道', year: '江戸時代', text: '宮宿と桑名宿を海で結ぶ、東海道で唯一の海路。距離が七里（27.5km）だったことから名がついた。', sourceIds: ['SRC-34'] },
  { id: 'watashi-kuwana', name: '七里の渡し（桑名）', kind: 'watashi', eraId: 2, at: [136.6951, 35.0668], road: '東海道', year: '江戸時代', text: '海を渡って着く桑名側の渡し場。ここから先は、また陸の宿場を継いでいく。', sourceIds: ['SRC-34'] },
  { id: 'watashi-oi', name: '大井川の川越し（島田）', kind: 'watashi', eraId: 2, at: [138.156, 34.8316], road: '東海道', year: '江戸時代', text: '旅人は川越しの札を買い、人足の手を借りて川を渡った。札の値段は、川の深さで変わる。島田市の試算では、水が胸まである日に4人がかつぐ台に乗ると、あわせて468文、いまの約1万4000円になる。川越しを取りしきる川会所と、人足が控える番宿が、街道に沿って並んでいた。', sourceIds: ['SRC-34b', 'SRC-02', 'SRC-81b'] },
  { id: 'hashi-senju', name: '千住大橋', kind: 'hashi', eraId: 2, at: [139.7975, 35.7394], road: '日光道中・奥州道中', year: '1594年', near: true, text: '徳川家康が江戸に入ってから、隅田川に初めて架けた橋。渡った先の千住宿は、日光道中・奥州道中の最初の宿場。', sourceIds: ['SRC-33b', 'SRC-33'], posNote: NOW },
  { id: 'hashi-ryogoku', name: '両国橋', kind: 'hashi', eraId: 2, at: [139.7883, 35.6933], road: '隅田川', year: '1661年（1659年とも）', near: true, text: '隅田川で2番目の橋で、江戸の町なかでは最初。1657年の明暦の大火のあと、川向こうの本所などへ町を広げるのに合わせて架けられた。武蔵国と下総国をつなぐことから、この名がついた。', sourceIds: ['SRC-33', 'SRC-33c', 'SRC-33e'], posNote: NOW + '架けた年は1659年や1660年とする資料もある。' },
  { id: 'hashi-shin', name: '新大橋', kind: 'hashi', eraId: 2, at: [139.7919, 35.6875], road: '隅田川', year: '1693年', near: true, text: '隅田川で3番目の橋。初め「大橋」と呼ばれた両国橋に対して、新しい大橋と名づけられた。', sourceIds: ['SRC-33'], posNote: NOW },
  { id: 'hashi-eitai', name: '永代橋', kind: 'hashi', eraId: 2, at: [139.7875, 35.6764], road: '隅田川', year: '1698年', near: true, text: '隅田川で4番目の橋。「深川の大渡し」があった所に架けられた。1807年には祭りの人出で橋が落ち、500人をこえる人が亡くなったともいわれる。', sourceIds: ['SRC-33', 'SRC-33c', 'SRC-33d'], posNote: NOW + '架けた年を1696年とする説もある。' },
  { id: 'hashi-azuma', name: '吾妻橋', kind: 'hashi', eraId: 2, at: [139.7989, 35.71], road: '隅田川', year: '1774年', near: true, text: '隅田川で5番目の橋。民間が造り、渡る人から渡し賃を取る有料の橋だった。1876年にいまの名になった。', sourceIds: ['SRC-33'], posNote: NOW },
  { id: 'teisha-shimbashi', name: '旧新橋停車場', kind: 'teisha', eraId: 3, at: [139.7615, 35.666], road: '新橋〜横浜の鉄道', year: '1872年', near: true, text: '新橋〜横浜の鉄道の、東京側の始発駅。跡は、高輪築堤の跡とともに国の史跡になっている。', sourceIds: ['SRC-35', 'SRC-03b'] },
  { id: 'teisha-yokosuka', name: '横須賀停車場', kind: 'teisha', eraId: 3, at: [139.6549, 35.2842], road: '横須賀線', year: '1889年', near: true, text: '軍の求めで造られた鉄道の終点。横須賀線は1889年、軍港のある横須賀と大船を結んで開いた。それまで東京や横浜への荷は、おもに船で運んでいた。', posNote: '点は、いまの横須賀駅の位置。駅舎は1914年に移っている。', sourceIds: ['SRC-142k'] },
];
export const landmarkById = new Map(landmarks.map((l) => [l.id, l]));
