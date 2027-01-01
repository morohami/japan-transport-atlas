import type { Leg, TaleDef } from './tale';
import type { LngLat } from '../types/atlas';
const UENO: LngLat = [139.777, 35.714], TAKASAKI: LngLat = [139.013, 36.322], YOKO: LngLat = [138.738, 36.336], KARU: LngLat = [138.635, 36.343], NAOE: LngLat = [138.242, 37.17], SHIM: LngLat = [139.758, 35.666], KOBE: LngLat = [135.178, 34.68], USUI: LngLat = [138.655, 36.37];
const train = (route: string, from: LngLat, to: LngLat, w?: number): Leg => ({ by: 'train', route, from, to, w });
const north = [train('rl-tohoku', UENO, [139.624, 35.906], 0.28), train('rl-takasaki', [139.624, 35.906], TAKASAKI, 0.72)], climb = train('rl-shinetsu', YOKO, KARU), naka: Leg = { by: 'man', route: 'edo-nakasendo', from: [139.7744, 35.6838], to: [135.96, 35.02] };
const off = { on: [], show: ['terrain'] } as const, mid: TaleDef['box'] = [135.0, 34.3, 140.1, 37.3];
/** 4本目。東京から日本海へ延びた線路が、碓氷峠を登るまで。数字は安中市と国の年表、国立公文書館から */
export const toge: TaleDef = {
  id: 'toge', own: true, lines: [], modes: [], box: mid,
  open: { title: '汽車は、山をどう登った？', lead: '歯車をかみ合わせて', span: '明治〜平成', down: '下へ読み進める', end: 'この地図を、自由に歩く' },
  steps: [
    { ...off, era: 3, year: 1872, when: '', box: mid, trip: { names: [['東京', SHIM], ['大阪', [135.5, 34.69], 'b'], ['高崎', TAKASAKI], ['直江津', NAOE]] }, strip: 'peaks', upto: 0, ids: ['SRC-31k'], text: ['港までの線路ができた。次は、東京と大阪を線路で結びたい。', 'けれども、本州のまん中は山ばかりである。坂に弱い汽車を、どこに通せばいいのだろう。'] },
    { ...off, era: 3, year: 1884, when: '1883〜84年', head: 'はじめは、山の道だった', box: mid, trip: { thin: [naka], go: north, names: [['上野', UENO], ['高崎', TAKASAKI], ['大阪', [135.5, 34.69], 'b']] }, strip: 'peaks', upto: 1, ids: ['SRC-143', 'SRC-03b'], text: ['国は、山あいの中山道に線路を通すと決めた。点線が、その中山道である。', '翌年、上野から高崎まで汽車が走った。高崎は、中山道が山へ入る手前の町である。'] },
    { ...off, era: 3, year: 1889, when: '1889年', head: '先に、海ぞいがつながる', box: mid, trip: { thin: [naka], was: north, go: [train('rl-tokaido', SHIM, KOBE)], names: [['新橋', SHIM, 'b'], ['高崎', TAKASAKI], ['神戸', KOBE, 'b']] }, strip: 'peaks', upto: 2, ids: ['SRC-143', 'SRC-03b'], text: ['山の工事は、お金も時間もかかりすぎる。名古屋から東は、海ぞいの東海道へ変えることになった。', 'この年、新橋から神戸までが線路でつながる。歩く人の東海道が、汽車の東海道になった。'] },
    { ...off, era: 3, year: 1892, when: '1892年', head: '残ったのは、十一キロ', box: [137.7, 36.05, 139.3, 37.3], trip: { was: [train('rl-shinetsu', TAKASAKI, YOKO), train('rl-shinetsu', KARU, NAOE)], names: [['高崎', TAKASAKI, 'b'], ['横川', YOKO, 'b'], ['軽井沢', KARU, 't'], ['直江津', NAOE]] }, strip: 'slope', upto: 1, ids: ['SRC-39', 'SRC-42j'], text: ['日本海へ向かう線路も、高崎と直江津の両側から延びていた。', '切れているのは、横川と軽井沢のあいだだけ。碓氷峠の急な坂である。'] },
    { ...off, era: 3, year: 1893, when: '1893年', head: '歯車で、登る', box: [138.54, 36.29, 138.79, 36.43], trip: { go: [climb], names: [['横川', YOKO, 'b'], ['軽井沢', KARU, 'b'], ['碓氷峠', USUI, 't']] }, strip: 'slope', upto: 2, ids: ['SRC-42j', 'SRC-03b'], text: ['ドイツの山の鉄道にならって、機関車の歯車を、線路のまん中の歯にかみ合わせた。1,000m進むごとに66.7m上がる。', '短い峠に、26のトンネルと18の橋を造った。東京から日本海まで、汽車で行けるようになった。'] },
    { ...off, era: 5, year: 1997, when: '1997年', head: '山の下を、抜ける', box: [138.54, 36.29, 138.79, 36.43], trip: { was: [climb], go: [{ by: 'shin', route: 'sk-hokuriku-1', from: [138.765, 36.42], to: [138.6, 36.335] }], names: [['横川', YOKO, 'b'], ['軽井沢', KARU, 'b']] }, strip: 'under', ids: ['SRC-42j', 'SRC-65c', 'SRC-03b'], text: ['歯車の線路は1963年に役目を終え、坂専用の機関車が列車を助けるようになった。', 'そして新幹線が、6kmのトンネルで峠の下を抜ける。同じ年、百年あまり続いた峠の線路はなくなった。'] },
  ],
};
/** 一覧の札で走る道 */ export const togeWay: readonly Leg[] = [climb]; export const climbWide: readonly Leg[] = [...north, train('rl-shinetsu', TAKASAKI, NAOE, 1)];
