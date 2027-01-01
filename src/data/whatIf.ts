import type { Box } from '../lib/geo';
import type { LngLat } from '../types/atlas';
import type { SourceId } from './sources';

export type WhatIfId = 'tanna' | 'shimizu' | 'seikan' | 'seto' | 'kanmon' | 'shinkansen';

export interface WhatIfCase {
  id: WhatIfId;
  name: string;
  short: string;
  /** 抜く対象（新しい幹線・トンネル・橋） */
  removeIds: readonly string[];
  /** 代わりに残る・戻る道筋（迂回・在来線・連絡船・街道） */
  fallbackIds: readonly string[];
  /** routes.ts に独立線がない連絡船などの補足線 */
  fallbackLine?: { name: string; pts: readonly LngLat[] };
  pins: readonly { at: LngLat; name: string; note?: string }[];
  box: Box;
  /** あるとき／抜いたときの確かな数字（すべて sourceIds の資料にある値のみ） */
  withFacts: readonly [string, string][];
  withoutFacts: readonly [string, string][];
  withText: string;
  withoutText: string;
  terr?: string;
  speedPair?: string;
  sourceIds: readonly SourceId[];
}

export const whatIfCases: readonly WhatIfCase[] = [
  {
    id: 'tanna',
    name: '丹那トンネル',
    short: '丹那トンネル',
    removeIds: ['rl-tanna'],
    fallbackIds: ['rl-tokaido', 'edo-tokaido'],
    pins: [
      { at: [139.0139, 35.1819], name: '箱根峠', note: '845m' },
      { at: [138.935, 35.3], name: '御殿場まわり' },
      { at: [139.078, 35.104], name: '熱海・丹那トンネル', note: '7,804m' },
    ],
    box: [138.75, 34.98, 139.35, 35.42],
    withFacts: [
      ['丹那トンネル', '7,804m（1934年開通）'],
      ['東京〜沼津', '2時間28分'],
    ],
    withoutFacts: [
      ['御殿場まわり', '熱海経由より38分長い'],
      ['箱根峠の高さ', '845m（街道）'],
    ],
    withText: '16年かけて熱海と三島のあいだに丹那トンネルを掘り、東海道本線は御殿場まわりから熱海経由へ切り替わった。東京から沼津まで2時間28分になり、御殿場まわりより38分短くなった。',
    withoutText: '丹那トンネルを抜くと、東海道本線は1889年の全通時と同じ御殿場まわりに戻る。箱根の山を避けて北へ迂回する急な坂が残り、東京から沼津まで38分長くかかる。',
    terr: 'hakone',
    sourceIds: ['SRC-03b', 'SRC-03e', 'SRC-65', 'SRC-65b', 'SRC-31'],
  },
  {
    id: 'shimizu',
    name: '清水トンネル（上越線）',
    short: '清水トンネル',
    removeIds: ['rl-joetsu'],
    fallbackIds: ['rl-shinetsu', 'edo-mikuni'],
    pins: [
      { at: [138.8228, 36.7663], name: '三国峠', note: '1,307m' },
      { at: [138.6546, 36.3695], name: '碓氷峠', note: '66.7‰' },
      { at: [138.915, 36.852], name: '清水トンネル' },
    ],
    box: [137.95, 36.05, 139.45, 37.95],
    withFacts: [
      ['上越線（清水トンネル）', '1931年開通'],
      ['新清水トンネル', '13.5km（1967年・複線化）'],
    ],
    withoutFacts: [
      ['信越本線まわり', '長野経由・碓氷峠66.7‰'],
      ['三国峠（三国街道）', '1,307m・冬は馬が通れず'],
    ],
    withText: '1931年、谷川岳の下を清水トンネルで抜けた上越線が開通した。前後の線路はループで高さをかせぎ、東京と日本海側を鉄道でいちばん短く結んだ。',
    withoutText: '清水トンネルを抜くと、東京から新潟へ向かう鉄道は長野と直江津を大回りする信越本線に戻る。山越えの三国峠は標高1,307mの雪山で、冬は馬が使えず人足が夏の5〜6倍必要だった。',
    terr: 'mikuni',
    sourceIds: ['SRC-42a', 'SRC-03b', 'SRC-62b', 'SRC-41e', 'SRC-41f', 'SRC-42j'],
  },
  {
    id: 'seikan',
    name: '青函トンネル',
    short: '青函トンネル',
    removeIds: ['rl-seikan-tunnel', 'sk-hokkaido'],
    fallbackIds: ['sea-seikan', 'rl-tohoku', 'rl-hakodate'],
    pins: [
      { at: [140.74, 40.85], name: '青森港' },
      { at: [140.71, 41.78], name: '函館港' },
      { at: [140.31, 41.39], name: '青函トンネル', note: '53.85km' },
    ],
    box: [139.9, 40.55, 141.55, 42.15],
    withFacts: [
      ['青函トンネル', '53.85km（1988年開通）'],
      ['北海道新幹線', '2016年 新函館北斗まで'],
    ],
    withoutFacts: [
      ['青函連絡船', '1908〜1988年・船で乗り継ぎ'],
      ['洞爺丸沈没事故', '1954年9月・台風で発生'],
    ],
    withText: '1988年3月13日に延長53.85kmの青函トンネルが開業し、本州と北海道が線路で直接つながった。2016年3月からは同じトンネルを北海道新幹線も通る。',
    withoutText: '青函トンネルを抜くと、本州と北海道の線路は津軽海峡で切れ、青森と函館のあいだは連絡船に戻る。1954年に台風で洞爺丸が沈んだような海難や荒天の危うさを抱えたままになる。',
    terr: 'seikan',
    sourceIds: ['SRC-23', 'SRC-61', 'SRC-03b', 'SRC-07'],
  },
  {
    id: 'seto',
    name: '瀬戸大橋',
    short: '瀬戸大橋',
    removeIds: ['br-seto'],
    fallbackIds: ['sea-uko'],
    pins: [
      { at: [133.953, 34.488], name: '宇野港' },
      { at: [134.049, 34.356], name: '高松港' },
      { at: [133.818, 34.385], name: '瀬戸大橋', note: '海の上9.4km' },
    ],
    box: [133.55, 34.2, 134.35, 34.75],
    withFacts: [
      ['岡山駅〜坂出駅', '40分（瀬戸大橋）'],
      ['海の上の区間', '9.4km（道路・鉄道併用）'],
    ],
    withoutFacts: [
      ['岡山駅〜坂出駅', '160分（宇高連絡船）'],
      ['紫雲丸沈没事故', '1955年・168人が犠牲'],
    ],
    withText: '1988年、四つの島を足がかりに六つの橋をつないだ瀬戸大橋が開通した。上を車、下を列車が通り、岡山駅から坂出駅までは160分から40分になった。',
    withoutText: '瀬戸大橋を抜くと、本州から四国へ列車で渡る道がなくなる。1910年に始まった宇高連絡船のように、宇野で汽車を降りて船へ乗り継ぎ、岡山から坂出まで160分かかる旅に戻る。',
    terr: 'honshi-case',
    sourceIds: ['SRC-18c', 'SRC-18e', 'SRC-02o', 'SRC-45b', 'SRC-03b', 'SRC-18'],
  },
  {
    id: 'kanmon',
    name: '関門鉄道トンネル',
    short: '関門鉄道トンネル',
    removeIds: ['rl-kanmon'],
    fallbackIds: ['rl-sanyo', 'rl-kagoshima'],
    fallbackLine: {
      name: '関門連絡船',
      pts: [[130.9375, 33.951], [130.9605, 33.9465]],
    },
    pins: [
      { at: [130.922, 33.95], name: '下関' },
      { at: [130.9605, 33.9465], name: '門司港', note: '旧連絡船のりば' },
    ],
    box: [130.65, 33.75, 131.25, 34.12],
    withFacts: [
      ['関門鉄道トンネル', '下り線3,614m（1942年開通）'],
      ['世界初', '海底の鉄道トンネル'],
    ],
    withoutFacts: [
      ['関門連絡船', '1901年開始・海峡で乗り換え'],
      ['線路の切れ目', '下関と門司で分断'],
    ],
    withText: '1942年、世界で最初の海底鉄道トンネルとして関門鉄道トンネルが開通した。7月に貨物列車、11月に旅客列車が走り始め、船に乗り換えずに本州と九州を行き来できるようになった。',
    withoutText: '関門鉄道トンネルを抜くと、本州の山陽本線は下関で止まり、九州の鹿児島本線は門司で止まる。乗客も貨物も、海峡のたびに連絡船へ乗り換えて渡ることになる。',
    terr: 'kanmon-strait',
    sourceIds: ['SRC-03b', 'SRC-03u', 'SRC-62', 'SRC-23e'],
  },
  {
    id: 'shinkansen',
    name: '東海道新幹線',
    short: '東海道新幹線',
    removeIds: ['sk-tokaido'],
    fallbackIds: ['rl-tokaido', 'rl-tanna'],
    pins: [
      { at: [139.767, 35.681], name: '東京' },
      { at: [136.882, 35.171], name: '名古屋' },
      { at: [135.5, 34.733], name: '新大阪' },
    ],
    box: [135.0, 34.2, 140.2, 36.2],
    withFacts: [
      ['東京〜新大阪', '最短2時間21分（285km/h）'],
      ['開業時の所要時間', '4時間（1964年）'],
    ],
    withoutFacts: [
      ['在来線の特急（1912年）', '新橋〜神戸 約13時間'],
      ['貨物電車（現代）', '東京〜大阪 約6時間'],
    ],
    withText: '東海道本線だけでは運びきれなくなったため、1964年10月1日に東海道新幹線が開業した。東京〜新大阪は4時間から最短2時間21分へ縮まり、泊まりがけの移動が日帰りになった。',
    withoutText: '東海道新幹線を抜くと、東京と大阪を高速で大量に結ぶ鉄路が消える。在来線だけでは運びきれず、1912年の特別急行では新橋〜神戸に約13時間かかった。日帰りは難しく、客は羽田―伊丹線（令和6年度510万人）などの空路や高速道路へ移る。',
    speedPair: 'rail1912|shin2020',
    sourceIds: ['SRC-05', 'SRC-06', 'SRC-07', 'SRC-36e', 'SRC-36f', 'SRC-27'],
  },
];

export const whatIfById = new Map(whatIfCases.map((c) => [c.id, c]));
export const whatIfForRoute = (routeId: string) => whatIfCases.find((c) => c.removeIds.includes(routeId));
