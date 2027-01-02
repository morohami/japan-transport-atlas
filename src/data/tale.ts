import type { SourceId } from './sources';
import type { EraId, LngLat, TransportMode } from '../types/atlas';
import { kome } from './taleKome';
import { minato } from './taleMinato';
import { hayasa } from './taleHayasa';
import { hiza } from './taleHiza';
import { toge } from './taleToge';
import { umi } from './taleUmi';
import { tokaido } from './taleTokaido';
import { yamanote } from './taleYamanote';
import type { Picks, Tab } from '../lib/store';
/** ふだんの地図の上で、場所を動かさずに読む話 */
/** 地図の線は、ふだんの地図にある線の番号（routes.ts）で書く。文の中の [[線|言葉]] は、さわると地図のその線が光る */
export type TaleLine = 'anc-tokaido' | 'edo-tokaido' | 'rl-tokaido' | 'rl-tanna' | 'sk-tokaido' | 'ex-tomei';
export const taleBox: [number, number, number, number] = [138.8, 35.055, 139.25, 35.395];
/** 下の図に出す名前と、いちばん高い所（m）。top が 0 なら数字は出さない */
export const taleLines: readonly { id: TaleLine; name: string; peak: string; top: number; ends: [string, string] }[] = [
  { id: 'anc-tokaido', name: '古代の東海道', peak: '足柄峠', top: 749, ends: ['国府津', '三島'] },
  { id: 'edo-tokaido', name: '江戸の東海道', peak: '', top: 850, ends: ['小田原', '三島'] },
  { id: 'rl-tokaido', name: '御殿場まわりの東海道線', peak: '御殿場', top: 457, ends: ['国府津', '沼津'] },
  { id: 'rl-tanna', name: '丹那まわりの東海道線', peak: '', top: 79, ends: ['国府津', '沼津'] },
  { id: 'sk-tokaido', name: '東海道新幹線', peak: '', top: 92, ends: ['小田原の東', '三島の西'] },
  { id: 'ex-tomei', name: '東名高速', peak: '', top: 0, ends: ['大井松田の東', '沼津'] },
];
/** 話のあいだ出しておく道の種類。はじめに一度だけ決め、途中では変えない。終わっても、そのまま残す */
export const taleModes: readonly TransportMode[] = ['ancient_road', 'edo_road', 'conventional', 'shinkansen', 'expressway'];
/** その段で、読む人に使ってもらう地図の道具。1段に1つ。文の中の {{言葉}} が、そのボタンになる。押しても、地図の上の本物を押しても同じ。next は、次の段の年や時代へ進む */
export type TaleCall = { k: 'mode'; mode: TransportMode } | { k: 'layer'; key: TaleLayer } | { k: 'next'; /** tab は上の画面の名前、go は画面を替えずに次へ */ at: 'era' | 'play' | 'tab' | 'go' } | { /** 地図でない画面の中で、開いておく所を替える */ k: 'at'; v: string } | { k: 'sta'; name: string; at: LngLat } | { /** 地図の上のもの。くわしい札が開く。mark は関所や渡し場、nr は国道の番号 */ k: 'sel'; type: 'mark' | 'nr'; id: string } | { /** ほかの画面を開く。「←物語」で戻る */ k: 'open'; tab: Tab } | { /** 「さがす」を開く */ k: 'find' };
/** その段のボタン。文に出てくる順 */ export const callsOf = (x: TaleStep): readonly TaleCall[] => x.calls ?? (x.call ? [x.call] : []);
export type TaleLayer = 'stations' | 'marks' | 'lines' | 'gsi' | 'terrain' | 'han';
/** 道の上を進む模型 */ export type Mover = 'ship' | 'boat' | 'horse' | 'steam' | 'train' | 'shin' | 'den' | 'man' | 'ferry' | 'exp' | 'truck';
/** 道の一区間。から・まで。w は、送りのうち何割で進むか。dock は、港から線をつなぐ。pts は、地図の線にない道（船の入る道筋など） */
export interface Leg { by: Mover; route: string; from: LngLat; to: LngLat; w?: number; dock?: true; pts?: readonly LngLat[] }
/** コラムの段で、地図に重ねるもの。go は、本文を送るのに合わせて進む道。was は通った道、thin はうすく残す道、two はくらべる2本の道 */
export interface Trip { go?: readonly Leg[]; was?: readonly Leg[]; thin?: readonly Leg[]; two?: readonly [readonly Leg[], readonly Leg[]]; names: readonly (readonly [string, LngLat, ('l' | 't' | 'b')?])[]; /** 道につける名前 */ tags?: readonly (readonly [string, LngLat, 'a' | 'b'])[]; /** ともる灯。送りがここまで来たらともる */ fire?: readonly [LngLat, number]; /** 敦賀に着いた米の量を、道の太さで見せる */ thick?: true; /** 7本のコラムの道を、順に重ねる */ seven?: true; /** 道・町・桟橋の形 */ draw?: readonly { k: 'road' | 'land' | 'pier' | 'dike'; pts: readonly LngLat[] }[] }
/** コラムの、地図の下の図 */ export type StripKind = 'rule' | 'pass' | 'hundred' | 'rice' | 'depth' | 'ports' | 'peaks' | 'slope' | 'under' | 'links' | 'strait' | 'quick' | 'times' | 'opens' | 'roads' | 'seven' | 'losses';
/** 掛け合いの1行。[話す人, せりふ]。話す人が空ならト書き */ export type Line = readonly [string, string];
export interface TaleStep { /** 場所の名。when のかわりに出す */ where?: string; /** 地の文と掛け合いを、読む順に。あれば text のかわりに出す（text には地の文だけを入れる） */ body?: readonly (string | readonly Line[])[]; /** 宿場の絵（postArt の番号） */ art?: string; trip?: Trip; strip?: StripKind; /** 下の図の、どこまで見せるか */ upto?: number; /** 左に開く画面。書かなければ地図 */ tab?: Tab; /** その画面で選んでおくもの */ pick?: Partial<Picks>; /** 地形は年の番号、宿場は宿の番号、技術と制度は箱、速さは2つの組 */ at?: string; /** コラムの1枚。at は年の番号 */ sheet?: string; /** この段に入ったときに出しておく道とレイヤー。書かなければ、前のまま */ on?: readonly TransportMode[]; show?: readonly TaleLayer[]; call?: TaleCall; /** ボタンが2つ以上の段。{{言葉}} の出てくる順に書く */ calls?: readonly TaleCall[]; /** この段だけ寄る範囲 */ box?: [number, number, number, number]; /** 地図に出す地名。l=左、t=上、b=下に名前を置く */ pins?: readonly (readonly [string, number, number, ('l' | 't' | 'b')?])[]; /** 下の図に東海道の高さを出す。hot=名前を出す所、rail=1889年の線路も重ねる、big=右上の数字 */ road?: { hot?: readonly string[]; rail?: boolean; big?: readonly [string, string, string]; ends?: readonly [string, string] }; /** 下の図。ring=輪を1本にほどいた図、rings=環の長さくらべ */ fig?: 'ring' | 'rings'; /** その道の種類を出しているときに、太く見せる線（routes.ts の番号） */ keep?: readonly string[]; /** 下の図で名前を出す駅 */ names?: readonly string[]; /** 地図の輪の上で、この段だけ名前を足す駅 */ more?: readonly string[]; era: EraId; /** 明治からあと。年の目盛りの位置 */ year?: number; when: string; head?: string; text: string[]; line?: TaleLine; /** 両側から掘る場面 */ dig?: { from: number; to: number }; /** 下の図を、丹那の山の断面にする */ sec?: boolean; /** 断層のずれを描く */ crack?: boolean; /** 道を全部、赤で出す */ all?: boolean; ids: SourceId[] }
export const taleOpen = { title: '箱根を、どう抜けるか', lead: '峠、汽車、トンネル、新幹線', span: '古代〜現代', down: '下へ読み進めると、時代が進む', end: 'この地図を、自由に歩く' };
/** 丹那トンネルの、年末までに掘れた長さ（m）。いちばん先の細い穴と、壁まで仕上がった分。『丹那隧道工事誌』の進行表（呎）から */
const Y = [1917, 1918, 1919, 1920, 1921, 1922, 1923, 1924, 1925, 1926, 1927, 1928, 1929, 1930, 1931, 1932, 1933, 1934]; const at = (l: number[]) => l.map((v, i) => [Y[i], v] as const);
export const dig = { length: 7804, east: at([0, 192, 622, 1308, 1362, 1385, 1867, 2519, 2739, 2739, 2799, 2969, 3050, 3271, 3402, 3626, 3902, 3902]), west: at([0, 107, 698, 1384, 1490, 1506, 1564, 2009, 2159, 2260, 2367, 2374, 3205, 3595, 3595, 3608, 3902, 3902]),
  eastDone: at([0, 0, 87, 262, 383, 928, 1293, 1983, 2346, 2577, 2668, 2737, 2782, 2992, 3256, 3432, 3804, 3902]), westDone: at([0, 0, 31, 448, 851, 1352, 1453, 1453, 1533, 2096, 2333, 2385, 2738, 3253, 3551, 3605, 3833, 3902]) };
const D = { from: 1917, to: 1934 };
export const taleSteps: readonly TaleStep[] = [
  { era: 1, when: '', text: ['東京から西へ向かうと、小田原の先で山にぶつかる。右手は富士山、左手は海。京都へ行くには、この箱根の山をなんとかしなければならない。', '越えるか、よけるか、くぐるか。千二百年のあいだに人が選んだ道を、この一枚の地図に重ねていこう。'], ids: [] },
  { era: 1, when: '800年ごろ', head: 'いちばん古い道は、よけていた', line: 'anc-tokaido', text: ['奈良や平安のころの東海道は、箱根を通っていない。北へ回って、[[anc-tokaido|足柄峠]]を越えていた。遠回りでも、箱根を越えるより百メートルほど低くてすむ。', '富士山の噴火で足柄の道がふさがったとき、かわりに箱根の道が開かれた。けれども使われたのは一年ほどで、人はまた足柄へ戻っていった。'], ids: ['SRC-139j'] },
  { era: 2, when: '1618年', head: '山の上に、宿場をつくる', line: 'edo-tokaido', text: ['鎌倉時代になると、山をまっすぐ越える道も使われるようになった。江戸の東海道は、そちらを選ぶ。谷ぞいを登り、芦ノ湖のほとりへ出る。小田原から三島まで八里、いまの三十二キロ。幕府は山越えの助けに、何もない湖畔へ[[edo-tokaido|箱根宿]]をつくった。小田原と三島から、五十軒ずつ引っ越させたという。', '三島へ下りる坂は、雨がふるとすねまで泥に沈んだ。はじめは竹を敷いた。毎年、竹が一万七千束、人手が三千人もいる。1680年、とうとう石を敷いた。'], ids: ['SRC-139g', 'SRC-139f', 'SRC-66b', 'SRC-139k'] },
  { era: 2, when: '1729年', head: '関所の前で、象がへたばる', line: 'edo-tokaido', text: ['湖のほとりには関所もあった。目を光らせた相手は、江戸を出ていく女の人である。係の老女が髪をほどかせ、証文に書かれた特徴と合うかどうか、一人ずつ確かめた。', 'この年の五月、ベトナム生まれの象が来た。将軍に見せるため、長崎から歩いてきたのである。さすがに疲れて、箱根宿で動けなくなった。まんじゅうとミカンで元気を取り戻し、関所の門をくぐって江戸へ向かった。'], ids: ['SRC-139h', 'SRC-139i', 'SRC-139t'] },
  { era: 3, year: 1889, when: '1889年', head: '汽車は、坂に弱い', line: 'rl-tokaido', text: ['東京と神戸が線路でつながった。だが[[rl-tokaido|東海道線]]は、箱根を通らない。汽車は急な坂が苦手で、長いトンネルを掘る技術もまだ足りなかった。そこで北へぐるりと回った。千年前の[[anc-tokaido|足柄路]]に近い道である。', 'それでも山越えはきつい。ふもとの山北には、列車を後ろから押す機関車が集められ、多いときは七百人あまりが働いた。煙で、スズメまで真っ黒だと言われた町である。'], ids: ['SRC-139u', 'SRC-139v', 'SRC-139m', 'SRC-139n'] },
  { era: 3, year: 1918, when: '1918年', head: '七年で、くぐるはずだった', line: 'rl-tanna', dig: D, sec: true, text: ['坂がいやなら、山の下を抜ければいい。熱海と函南の両側から、[[rl-tanna|丹那トンネル]]を掘りはじめた。長さは7,804メートル、予定は七年。', 'ここからは、年の棒を自分で動かしてみてもいい。下の図の穴は、当時の工事の記録どおりに延びていく。'], ids: ['SRC-139', 'SRC-65'] },
  { era: 3, year: 1921, when: '1921年', head: '十七人が、暗やみに残される', line: 'rl-tanna', dig: D, sec: true, text: ['四月一日の夕方、熱海側の穴がくずれた。十六人が亡くなり、十七人が奥に閉じこめられた。', '鉄の管をたたいても、返事はない。腹がへって、わらをかじった。気持ちが沈むと、追分節を大声で歌った。函南側の仲間も駆けつけ、穴を掘って十七人を助け出したのは、八日目の夜のことだった。', '棒を次の年へ動かしても、熱海側の穴はほとんど延びない。'], ids: ['SRC-139', 'SRC-139b', 'SRC-65b'] },
  { era: 3, year: 1925, when: '1925年', head: '芦ノ湖、三つ分の水', line: 'rl-tanna', dig: D, sec: true, text: ['前の年には函南側で泥水が噴き出し、十六人が亡くなった。この年には、一秒に三トン半もの水があふれた。', '水を逃がすための穴を何本も掘った。その長さを足すと、トンネルの二倍近くになる。', '工事で抜けた水は、ざっと芦ノ湖三つ分。地図の湖をながめると、その多さがわかる。'], ids: ['SRC-139', 'SRC-139b'] },
  { era: 3, year: 1927, when: '1927年', head: '真上の村で、水がかれる', line: 'rl-tanna', dig: D, sec: true, text: ['トンネルの真上に、丹那という小さな盆地がある。泉がわき、わさびが育ち、水車が昼も夜も回っていた。田んぼは、水が多すぎて困るほどだった。', 'その沢が、一本ずつかれていった。村の人は何度も役所へ願い出た。この年、見舞金が出て、水道も引かれたが、水は戻らなかった。', 'もともと牛も飼っていた村は、田んぼから牛乳へ仕事を移していく。いまの丹那牛乳である。'], ids: ['SRC-139b', 'SRC-139d', 'SRC-139e'] },
  { era: 3, year: 1930, when: '1930年', head: 'トンネルが、二メートルずれる', line: 'rl-tanna', dig: D, sec: true, crack: true, text: ['十一月二十六日の明け方、大地震が来た。掘っている穴を、断層が横切っていた。まっすぐだったはずのトンネルは、二メートルあまり横へずれた。', '両側の穴がうまく出会うように、まん中をゆるいS字に曲げることにした。'], ids: ['SRC-139', 'SRC-139c'] },
  { era: 3, year: 1933, when: '1933年', head: '向こうの灯が、見える', line: 'rl-tanna', dig: D, sec: true, crack: true, text: ['六月十七日の夜、壁がむくむくとふくらみ、細いのみの先が顔を出した。万歳の声があがる。鉄の管をさしこむと、熱海から函南へ風が吹きぬけ、向こうの灯がちらちら見えた。', '着工のときに植えた桜の苗木は、もう一人前の木になって花をつけていた。亡くなった人は、六十七人。'], ids: ['SRC-139b'] },
  { era: 3, year: 1934, when: '1934年', head: '山が、なくなった', line: 'rl-tanna', text: ['七年の予定が、十六年かかった。線路は十二キロ短くなり、いちばん高い所は457メートルから79メートルに下がった。図の[[rl-tokaido|前の線路]]とくらべると、山がなくなったように見える。', '熱海は、温泉の客でにぎわった。山北では、一日に百本あまり走っていた列車が、二十数本にへった。'], ids: ['SRC-139', 'SRC-65', 'SRC-139m'] },
  { era: 4, year: 1964, when: '1964年', head: '二本目は、すんなり掘れた', line: 'sk-tokaido', text: ['[[sk-tokaido|新幹線]]は、丹那トンネルの五十メートルほど北に、もう一本の穴をあけた。こんどは大きな事故もなく進んだ。前のトンネルが、山の水をもう抜いていたからである。', '戦争の前に「弾丸列車」のために掘りかけた、二キロの穴も使った。工事の人たちが住んだ函南の集落は、いまも「新幹線」と呼ばれている。本物の新幹線が走るより、前からの名前である。'], ids: ['SRC-139o', 'SRC-139p', 'SRC-139q'] },
  { era: 4, year: 1969, when: '1969年', head: '車は、北へ戻る', line: 'ex-tomei', text: ['東京と愛知を結ぶ[[ex-tomei|東名高速]]で、最後につながったのは、この地図の中だった。大井松田から御殿場までの山あいである。', '[[anc-tokaido|足柄路]]と、昔の[[rl-tokaido|東海道線]]と、東名。千年をへだてた三本が、そろって箱根の北を回っている。'], ids: ['SRC-139r'] },
  { era: 6, year: 2025, when: 'いま', head: '山は、まだ掘られている', all: true, text: ['東名のさらに北では、新東名の最後の区間を掘っている。もろい岩とわき水に苦しみ、2026年の秋には、残り三百メートルほどの所まで来ていた。', '古い道も、なくなってはいない。足柄峠も石畳も歩いて越えられるし、御殿場まわりの線路には、いまも御殿場線が走る。', '越えるか、よけるか、くぐるか。日本じゅうの山と海で、人は同じことを考えてきた。時代を選び、年を動かし、線を押す。ここまでと同じ地図で、どこへでも行ける。'], ids: ['SRC-139s', 'SRC-139m'] },
];

export type TaleId = 'hiza' | 'tokaido' | 'kome' | 'minato' | 'toge' | 'yamanote' | 'umi' | 'hayasa' | 'hakone';
export interface TaleDef { id: TaleId; /** いまは出していない話。「さがす」とAIにも出さない */ off?: true; open: { title: string; lead: string; span: string; down: string; end: string }; box: [number, number, number, number]; modes: readonly TransportMode[]; lines: typeof taleLines; steps: readonly TaleStep[]; /** 線路は、年つきの鉄道網だけで描く。時代ごとのまとまった線は出さない */ net?: boolean; /** 道や駅のボタンを使わず、送るだけで読む話。地図には、話の道だけを出す */ own?: boolean }
export const tales: Record<TaleId, TaleDef> = { hiza, tokaido, kome, minato, toge, yamanote, umi, hayasa, hakone: { id: 'hakone', off: true, open: taleOpen, box: taleBox, modes: taleModes, lines: taleLines, steps: taleSteps } };
