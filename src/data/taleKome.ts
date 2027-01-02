import type { Leg, TaleDef } from './tale';
import type { LngLat } from '../types/atlas';
const SAKATA: LngLat = [139.84, 38.91], YONEZAWA: LngLat = [140.11, 37.92], NIIGATA: LngLat = [139.0, 38.0], TSURUGA: LngLat = [136.08, 35.65], SHIOTSU: LngLat = [136.17, 35.52], OTSU: LngLat = [135.87, 35.01], OSAKA: LngLat = [135.42, 34.65], SHIMO: LngLat = [130.94, 33.96], SUGA: LngLat = [136.9, 34.49], EDO: LngLat = [139.77, 35.68], URAGA: LngLat = [139.72, 35.24];
const river: Leg = { by: 'boat', route: 'edo-mogami', from: YONEZAWA, to: SAKATA };
const over: Leg[] = [{ by: 'horse', route: 'edo-shiotsu', from: TSURUGA, to: SHIOTSU, w: 0.5 }, { by: 'boat', route: 'edo-biwa', from: SHIOTSU, to: OTSU, w: 0.28 }];
const land = (from: LngLat): Leg[] => [{ by: 'ship', route: 'edo-kitamae', from, to: TSURUGA, w: 0.22 }, ...over];
const sea = (from: LngLat, to: LngLat): Leg => ({ by: 'ship', route: 'edo-nishimawari', from, to });
/** 西廻り航路の全体。一覧の札でも使う */ export const komeWay: readonly Leg[] = [river, sea(SAKATA, EDO)]; /** 敦賀を通る、昔からの道 */ export const oldWay = land(SAKATA);
const E = { era: 2, when: '江戸時代', on: [], show: ['terrain'] } as const;
export const kome: TaleDef = {
  id: 'kome', own: true, lines: [], modes: [], box: [129.9, 32.8, 141.7, 39.7],
  open: { title: '江戸の米は、どこから来た？', lead: '近い山より、遠い海', span: '江戸時代', down: '下へ読み進める', end: 'この地図を、自由に歩く' },
  steps: [
    { ...E, when: '', box: [133.6, 34.0, 142.2, 39.9], trip: { names: [['江戸', EDO], ['酒田', SAKATA]] }, strip: 'rule', ids: ['SRC-106d'], text: ['1657年、江戸の町は大火事で焼けた。そのあと、人の集まる江戸では米が足りなくなる。', '幕府は、遠い東北にある自分の領地から米を運ぶことにした。山の多いこの国で、重い米をどうやって運んだのだろう。'] },
    { ...E, when: '1672年', head: '米が、川を下る', box: [138.5, 37.65, 141.5, 39.25], trip: { go: [river], names: [['酒田', SAKATA], ['米沢', YONEZAWA]] }, strip: 'rule', ids: ['SRC-99', 'SRC-106d'], text: ['出羽の国の米をまかされたのは、商人の河村瑞賢（かわむら ずいけん）だった。', '米は川舟で最上川を下り、酒田の港に集まる。港には、7万俵あまりを置ける米置き場が造られた。'] },
    { ...E, head: '昔からの道は、山を越える', box: [135.3, 34.96, 136.8, 35.86], trip: { go: land([136.0, 36.1]), names: [['敦賀', TSURUGA], ['塩津', SHIOTSU], ['大津', OTSU]] }, strip: 'pass', ids: ['SRC-40c'], text: ['それまで東北の米は、敦賀で船から降ろしていた。', '馬の背で山を越え、琵琶湖でまた船に積み、大津でまた降ろす。'] },
    { ...E, when: '1667年', head: '山の道は、米が減る', box: [129.8, 32.9, 141.4, 39.0], trip: { two: [land(NIIGATA), [{ ...sea(NIIGATA, OSAKA), dock: true }]], names: [['越後', NIIGATA], ['敦賀', TSURUGA], ['大津', OTSU], ['下関', SHIMO], ['大坂', OSAKA]], tags: [['山の道', [138.75, 36.2], 'a'], ['海の道', [132.9, 35.95], 'b']] }, strip: 'hundred', ids: ['SRC-40h'], text: ['越後から米100石を運ぶと、何石残るか。そのころの計算がある。運賃も、米の量で数えてある。', '近い山の道のほうが、たくさん減った。'] },
    { ...E, when: '1672年', head: '遠くても、海を行く', box: [129.9, 33.0, 141.2, 39.5], trip: { go: [sea(SAKATA, SHIMO)], was: [river], thin: land(SAKATA), names: [['酒田', SAKATA], ['下関', SHIMO], ['敦賀', TSURUGA]] }, strip: 'rule', ids: ['SRC-106d', 'SRC-40h'], text: ['瑞賢は、船に積んだまま西へ回る道を選んだ。', '使われ始めていた道だが、岩の多い下関は危ない。そこで、先を行く案内の船を下関に置いた。'] },
    { ...E, when: '1672年', head: '夜の海に、火をともす', box: [130.0, 32.9, 141.4, 36.5], trip: { go: [sea(SHIMO, EDO)], was: [river, sea(SAKATA, SHIMO)], names: [['下関', SHIMO], ['大坂', [135.51, 34.69]], ['菅島', SUGA], ['江戸', EDO]], fire: [SUGA, 0.68] }, strip: 'rule', ids: ['SRC-106d'], text: ['志摩の菅島（すがしま）では毎晩火をたかせ、沖の船に場所を知らせた。', '5月2日に酒田を出た船は、7月、無事に江戸へ着く。海の道は、地図で測るとおよそ2,200kmになる。'] },
    { ...E, head: '山の道は、細くなった', box: [132.2, 33.9, 139.4, 37.5], trip: { thick: true, was: [river, sea(SAKATA, SHIMO), sea(SHIMO, EDO)], names: [['敦賀', TSURUGA], ['大津', OTSU], ['大坂', [135.51, 34.69]]] }, strip: 'rice', ids: ['SRC-40h', 'SRC-40c'], text: ['海の道が安全になると、東北の藩も米を西の海へ回すようになる。', '敦賀に着く米は瑞賢の前から減り始めていたが、このあと大きく落ちこみ、150年のあいだに、およそ20分の1になった。'] },
    { ...E, when: '1721年', head: '船は、江戸の入口で止まる', box: [138.6, 34.85, 141.0, 35.95], trip: { was: [sea(SHIMO, EDO)], names: [['江戸', EDO], ['浦賀', URAGA]], fire: [URAGA, 0] }, strip: 'rule', ids: ['SRC-108'], text: ['江戸へ入る船は、番所でかならず調べを受ける。その番所が、この年、江戸湾の口の浦賀に移された。', 'およそ130年のち、この浦賀の沖に、煙を吐く船が現れる。'] },
  ],
};
/** 敦賀に着いた米（万俵）。福井県史 通史編3。年は、から・まで */
export const rice: readonly (readonly [from: number, to: number, label: string, text: string, a: number, b: number])[] = [[1664, 1665, '1664年', '75万俵あまり', 75, 75], [1665, 1666, '1665年', '66万俵あまり', 66, 66], [1666, 1667, '1666年', '55万俵あまり', 55, 55], [1667, 1668, '1667年', '44万俵あまり', 44, 44], [1673, 1688, '1673〜1688年', '30万俵台', 33, 33], [1688, 1711, '1688〜1711年', '20万〜10万俵台', 25, 15], [1744, 1748, '1744年ごろから', '10万俵より少ない', 9, 9], [1804, 1818, '1804〜1818年', '3万俵台', 3.5, 3.5]];
/** 越後の米100石を運ぶときに減る分（石）。福井県史 通史編3、寛文7年の計算 */
export const hundred = [{ name: '山の道', to: '敦賀を通って大津まで', fare: 17.58, lost: 4.8 }, { name: '海の道', to: '船のまま大坂まで', fare: 19, lost: 0 }] as const;
/** 敦賀から塩津まで、塩津街道の高さ（m）。18.2kmを121に分けた。国土地理院の標高タイルから */
export const passHeights = [4,4,4,4,5,5,5,5,6,6,6,8,10,10,12,12,15,17,18,19,20,23,22,21,30,101,132,54,51,49,51,46,39,42,46,48,47,53,58,53,66,122,124,89,94,94,92,84,81,83,89,90,108,117,142,159,225,177,190,224,276,306,349,365,351,345,336,328,315,295,286,285,268,271,230,238,236,214,225,205,200,174,184,173,161,157,159,149,145,146,148,146,166,154,193,159,144,157,162,136,117,111,108,106,106,105,102,100,99,96,94,93,91,90,88,86,85,86,86,86,87];
