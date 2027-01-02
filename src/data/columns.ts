import { komeWay } from './taleKome';
import { hayasaWay, hayasaWide } from './taleHayasa';
import { hizaWay } from './taleHiza';
import { minatoWay } from './taleMinato';
import { climbWide, togeWay } from './taleToge';
import { umiWay, umiWide } from './taleUmi';
import type { Leg, TaleId } from './tale';
import type { Box } from '../lib/geo';
import type { LngLat } from '../types/atlas';
/** コラムの7本。1本目から順に読むと、前の終わりが次の問いになる。id のないものは「これから」と出る */
export interface Column { n: number; /** 番号のかわりに出す名。続きものの外に置く話 */ tag?: string; id?: TaleId; q: string; place: string; /** 札の絵の範囲 */ box: Box; /** 日本地図の番号を置く所と、線を引く先 */ pin: LngLat; spot?: LngLat; /** 札と日本地図で、模型の走る道 */ way: readonly Leg[]; /** 7本を重ねる終わりの図で出す道。なければ way */ wide?: readonly Leg[]; /** その場所の細かい陰影（terr の絵） */ pic?: string; /** 前のコラムから、このコラムへ渡す文 */ from?: string }
const B = (q: string) => q.split('、');
export const columns: readonly Column[] = [
  { n: 1, id: 'tokaido', q: '東京から京都まで、どうやって行く？', place: '東海道', box: [135.3, 34.4, 140.2, 36.0], pin: [138.2, 33.6], spot: [138.2, 34.75], way: [{ by: 'man', route: 'edo-tokaido', from: [139.7744, 35.6838], to: [135.7745, 35.0093] }] },
  { n: 2, id: 'kome', q: '江戸の米は、どこから来た？', place: '酒田・下関・江戸', box: [129.8, 32.6, 142.0, 39.2], pin: [133.6, 37.2], way: komeWay, from: '東海道は、人の歩く道だった。では、江戸に集まった人が毎日食べる米は、どの道を通ってきたのだろう。' },
  { n: 3, id: 'minato', q: '外国の船は、なぜ横浜に着いた？', place: '浦賀・横浜', box: [138.85, 34.5, 140.6, 35.7], pin: [141.6, 34.3], spot: [139.66, 35.42], way: minatoWay, from: '浦賀の沖に来た船は、港を開いてほしいと求める。ところが、開いた港は浦賀ではなかった。' },
  { n: 4, id: 'toge', q: '汽車は、山をどう登った？', place: '碓氷峠', box: [138.56, 36.31, 138.8, 36.42], pin: [137.4, 37.9], spot: [138.68, 36.36], pic: 'usui', way: togeWay, wide: climbWide, from: '日本の鉄道は、港へ行く短い線から始まった。次は、山の向こうである。' },
  { n: 5, id: 'yamanote', q: '山手線は、なぜ丸いのか', place: '東京', box: [139.6, 35.6, 139.86, 35.755], pin: [142.3, 35.9], spot: [139.76, 35.69], pic: 'yamanote', way: [{ by: 'den', route: 'rl-yamanote', from: [0, 0], to: [0, 0] }], from: '高崎から来た汽車は、上野で行き止まりだった。群馬の生糸を横浜の港まで運ぶには、東京の町をどう抜けるか。その答えが、いまも町を回っている。' },
  { n: 6, id: 'umi', q: '線路は、海をどう渡った？', place: '津軽海峡・瀬戸内海', box: [139.7, 40.75, 141.5, 41.9], pin: [138.7, 41.3], spot: [140.3, 41.3], pic: 'seikan', way: umiWay, wide: umiWide, from: '東京の線路は、四十年かけて輪になった。そのころ、本州の端では、線路が海の手前で切れていた。' },
  { n: 7, id: 'hayasa', q: '東京から大阪まで、あと何分縮まる？', place: '新幹線・高速道路・リニア', box: [135.1, 34.3, 140.2, 36.0], pin: [134.2, 32.9], spot: [135.5, 34.7], way: hayasaWay, wide: hayasaWide, from: '四つの島は、線路でつながった。次に縮めるのは、時間である。' },
];
/** 続きものの外に置く話。1本だけで開く */
export const extras: readonly Column[] = [{ n: 8, tag: '番外', id: 'hiza', q: '弥次さん喜多さんは、いつ懲りる？', place: '東海道中膝栗毛', box: [135.9, 34.35, 140.0, 35.95], pin: [136.2, 33.0], spot: [136.5134, 34.6559], way: hizaWay, from: '東海道を歩いた二人の、笑い話。うまいことを思いついては、裏目に出る。' }];
/** 一覧に並べるもの、ぜんぶ */ export const shelf: readonly Column[] = [...columns, ...extras];
export const readable = shelf.filter((c): c is Column & { id: TaleId } => !!c.id);
export const columnOf = (id: TaleId) => shelf.find((c) => c.id === id);
/** 続けて読む順。ここに無い話は、1本だけで開く */
export const chainOf = (id: TaleId): readonly TaleId[] => (columns.some((c) => c.id === id) ? columns.flatMap((c) => c.id ?? []) : [id]);
/** 「、」のあとで折り返せる形 */ export const phrases = B;
