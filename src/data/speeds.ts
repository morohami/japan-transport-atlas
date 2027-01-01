import type { SourceId } from './sources';
export type Cargo = '人' | '書状' | '荷物';
/** min〜max は時間。公的な資料で確かめた値だけ。資料が「約」「前後」と書く値は、そのまま目安として扱う */
export interface Speed { id: string; year: string; name: string; cargo: Cargo; from: string; to: string; min: number; max: number; text: string; kind: '目安' | '最も速い例' | '所要時間' | '見込み'; relay?: true; note: string; sourceIds: SourceId[]; back?: true; open?: true }
const D = 24;
export const speeds: readonly Speed[] = [
  { id: 'walk', year: '江戸時代', name: '歩いて旅する', cargo: '人', from: '江戸', to: '京', min: 13 * D, max: 15 * D, text: '13〜15日前後', kind: '目安', note: '約495.5km。15日なら1日に約33kmを歩く計算になる。', sourceIds: ['SRC-36', 'SRC-02'] },
  { id: 'taru', year: '江戸時代', name: '樽廻船', cargo: '荷物', from: '西宮・大坂', to: '江戸', min: 10 * D, max: 10 * D, text: '10日以上', kind: '目安', open: true, back: true, note: '酒樽を運ぶ船。風と潮しだいで変わる。', sourceIds: ['SRC-36d'] },
  { id: 'tsugi', year: '江戸時代', name: '継飛脚', cargo: '書状', from: '江戸', to: '京', min: 3 * D, max: 4 * D, text: '3〜4日', kind: '目安', relay: true, note: '幕府の公用だけ。宿場ごとに人が代わる。', sourceIds: ['SRC-36b'] },
  { id: 'machi', year: '江戸時代', name: '町飛脚の急ぎ便', cargo: '書状', from: '江戸', to: '大坂', min: 3 * D, max: 3 * D, text: '3日', kind: '最も速い例', relay: true, note: '3日で届けさせると4両2分。ふつうの人には手が出ない値段だった。', sourceIds: ['SRC-36c'] },
  { id: 'shinshu', year: '江戸時代', name: '新酒番船', cargo: '荷物', from: '西宮・大坂', to: '江戸', min: 3 * D, max: 3 * D, text: '最速で3日かからず', kind: '最も速い例', back: true, note: '新酒を運ぶ年に一度の競走。ふだんの船の速さではない。', sourceIds: ['SRC-36d'] },
  { id: 'rail1889', year: '1889年', name: '東海道線の直通列車', cargo: '人', from: '新橋', to: '神戸', min: 20, max: 20, text: '約20時間', kind: '所要時間', note: '東海道線が全通した年。', sourceIds: ['SRC-36e'] },
  { id: 'rail1912', year: '1912年', name: '特別急行列車', cargo: '人', from: '新橋', to: '神戸', min: 13, max: 13, text: '約13時間', kind: '所要時間', note: '新橋〜下関の特急のうち、神戸まで。', sourceIds: ['SRC-36e'] },
  { id: 'truck1959', year: '1959年', name: 'トラック（高速道路の前）', cargo: '荷物', from: '東京', to: '大阪', min: 14, max: 15, text: '14〜15時間', kind: '目安', note: '法律の速さを守っていては、この時間では着けない。運転手の組合が国会でそう訴えた。', sourceIds: ['SRC-142f'] },
  { id: 'truck1986', year: '1986年', name: 'トラック（東名・名神）', cargo: '荷物', from: '東京', to: '大阪', min: 7, max: 7, text: '約7時間', kind: '目安', note: '高速道路がつながり、時間は半分になった。国会での議員の発言による。', sourceIds: ['SRC-142g'] },
  { id: 'src', year: '2004年〜', name: '貨物電車（スーパーレールカーゴ）', cargo: '荷物', from: '東京', to: '大阪', min: 6, max: 6, text: '約6時間', kind: '所要時間', note: 'トラックと同じくらいの速さ。', sourceIds: ['SRC-36f'] },
  { id: 'shin1964', year: '1964年', name: '東海道新幹線（開業時）', cargo: '人', from: '東京', to: '新大阪', min: 4, max: 4, text: '4時間', kind: '所要時間', note: '翌年には3時間10分になった。', sourceIds: ['SRC-06'] },
  { id: 'shin2020', year: '2020年', name: '東海道新幹線（最短）', cargo: '人', from: '東京', to: '新大阪', min: 2 + 21 / 60, max: 2 + 21 / 60, text: '2時間21分', kind: '所要時間', note: '最高速度285km/h。', sourceIds: ['SRC-06'] },
  { id: 'linear', year: '時期は未定', name: 'リニア中央新幹線', cargo: '人', from: '東京（品川）', to: '大阪', min: 67 / 60, max: 67 / 60, text: '1時間7分', kind: '見込み', note: '名古屋までは40分。設計の上での最高速度は505km/h。', sourceIds: ['SRC-07k'] },
];
