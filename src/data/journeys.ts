import type { LngLat } from '../types/atlas';
import { landmarkById, type Landmark } from './landmarks';
import { posts, type Post, type RoadId } from './posts';
import type { SourceId } from './sources';
/** 道の途中で足を止める所。宿場のほか、関所・渡し・橋・大木戸、両端の町 */
export interface Stop { id: string; name: string; at: LngLat; km?: number; post?: Post; mark?: Landmark; act: string; text: string; ids: SourceId[] }
export interface Road { id: RoadId; name: string; from: string; to: string; /** 終わりの所を指す言葉 */ goal: string; total: string; stops: Stop[] }
const TOWN: SourceId[] = ['SRC-38b', 'SRC-38', 'SRC-02'];
const post = (p: Post): Stop => ({ id: p.id, name: p.name, at: p.at, km: p.dist || undefined, post: p, act: '宿場', text: p.note, ids: TOWN });
const act: Record<string, string> = { 'kido-takanawa': '木戸', 'kido-yotsuya': '木戸', 'watashi-miya': '海の渡し', 'watashi-oi': '川越し', 'hashi-senju': '橋' };
const mark = (id: string): Stop => { const l = landmarkById.get(id)!; return { id, name: l.name.replace(/（.*/, ''), at: l.at, mark: l, act: act[id] ?? '関所', text: l.text + (id === 'watashi-miya' ? '地図の海岸線は、いまのもの。' : ''), ids: l.sourceIds }; };
const of = (r: RoadId, max = 99) => posts.filter((p) => p.road === r && p.no <= max).map((p) => post(p));
/** 宿場の列に、関所などを通る順にはさむ。[宿場の名, 前か後か, 目印] */
const weave = (l: Stop[], add: [string, 'before' | 'after', string][]) => { const o = [...l]; for (const [n, w, m] of add) { const i = o.findIndex((s) => s.name === n); if (i < 0) throw new Error('宿場がない: ' + n); o.splice(w === 'after' ? i + 1 : i, 0, mark(m)); } return o; };
const EDO: LngLat = [139.7745, 35.6841], KYO: LngLat = [135.7716, 35.0093];
const start = (name: string, text: string, at = EDO, ids: SourceId[] = ['SRC-02', 'SRC-30']): Stop => ({ id: 'from', name, at, km: 0, act: '出発', text, ids });
const horse = '宿場では、荷物と人を次の人馬に引き継いでいく。いまの「駅」の字が馬へんなのは、古代から、馬を替える場所を駅と呼んできたから。';
const suwa = posts.find((p) => p.road === 'nakasendo' && p.name === '下諏訪宿')!, utsu = posts.find((p) => p.road === 'nikko' && p.no === 17)!;
export const journeys: Road[] = [
  { id: 'tokaido', name: '東海道', from: '江戸', to: '京都', goal: '京都', total: '約495.5km', stops: [start('日本橋', '東海道の出発点。京都まで53の宿場がある。' + horse), ...weave(of('tokaido', 53), [['品川宿', 'before', 'kido-takanawa'], ['箱根宿', 'before', 'seki-hakone'], ['島田宿', 'after', 'watashi-oi'], ['新居宿', 'before', 'seki-arai'], ['宮宿', 'after', 'watashi-miya']]), { id: 'to', name: '京都（三条大橋）', at: KYO, km: 495.5, act: '着いた', text: '東海道の終わり。歩く旅人は、江戸からここまで13〜15日前後かけた。', ids: ['SRC-02', 'SRC-36'] }] },
  { id: 'nakasendo', name: '中山道', from: '江戸', to: '京都', goal: '京都', total: '約526.3km', stops: [start('日本橋', '中山道の出発点。海沿いの東海道に対して、山の中を通って京都へ向かう。'), ...weave(of('nakasendo'), [['坂本宿', 'before', 'seki-usui'], ['福島宿', 'before', 'seki-fukushima']]).map((s) => (s.name === '草津宿' ? { ...s, km: 507.7 } : s)), { id: 'to', name: '京都（三条大橋）', at: KYO, km: 526.3, act: '着いた', text: '草津からは東海道と同じ道を通って、京都に入る。大井川のような川止めを避けられる道でもあった。', ids: ['SRC-02'] }] },
  { id: 'nikko', name: '日光道中', from: '江戸', to: '日光', goal: '日光', total: '', stops: [start('日本橋', '日光道中の出発点。宇都宮までは、奥州道中と同じ道。'), ...weave(of('nikko'), [['千住宿', 'before', 'hashi-senju'], ['中田宿', 'before', 'seki-kurihashi']])] },
  { id: 'oshu', name: '奥州道中', from: '宇都宮', to: '白河', goal: '白河', total: '', stops: [{ ...post(utsu), act: '分かれ道', text: 'ここで日光道中と分かれて、奥州道中は北の白河へ向かう。宇都宮は二荒山神社を中心に、北関東の商いを集めた町。' }, ...of('oshu')] },
  { id: 'koshu', name: '甲州道中', from: '江戸', to: '下諏訪', goal: '下諏訪', total: '', stops: [start('日本橋', '甲州道中の出発点。甲府を通り、下諏訪で中山道に合流する。'), ...weave(of('koshu'), [['内藤新宿', 'before', 'kido-yotsuya'], ['小仏宿', 'before', 'seki-kobotoke']]), { ...post(suwa), km: undefined, act: '着いた', text: '甲州道中の終わり。ここで中山道に合流する。温泉があり、泊まり客が多かった。' }] },
];
