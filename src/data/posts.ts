import type { LngLat } from '../types/atlas';
import raw from './shukuba.json';
import text from './post-text.json';
import shin from './shinkansen-stations.json';
/** 五街道の宿場。位置は Wikipedia の座標、無いものは国土地理院の住所検索で引いた町名の代表点（approx） */
export interface Post { id: string; name: string; at: LngLat; approx: boolean; no: number; road: RoadId; total: number; prev?: string; next?: string; /** 天保14年ごろの家数・本陣・脇本陣・旅籠（宿村大概帳） */ houses: number; honjin: number; waki: number | null; inns: number; /** 日本橋からの道のり(km)。0は記録なし */ dist: number; note: string }
export type RoadId = 'tokaido' | 'nakasendo' | 'nikko' | 'oshu' | 'koshu';
export const roads: Record<RoadId, { name: string; staff: string; note: string }> = {
  tokaido: { name: '東海道', staff: '100人・100疋', note: '品川〜大津の53宿と、大坂へ延びる伏見・淀・枚方・守口の4宿。' },
  nakasendo: { name: '中山道', staff: '50人・50疋', note: '板橋〜守山の67宿。草津と大津は東海道と共用。' },
  nikko: { name: '日光道中', staff: '25人・25疋', note: '千住〜鉢石の21宿。宇都宮までの17宿は奥州道中と共用。' },
  oshu: { name: '奥州道中', staff: '25人・25疋', note: '宇都宮の先、白沢〜白河の10宿。' },
  koshu: { name: '甲州道中', staff: '25人・25疋', note: '内藤新宿〜上諏訪の45宿。次の下諏訪で中山道に合流する。' },
};
const info = text as unknown as Record<RoadId, [number, number, number | null, number, number, string][]>;
export const posts: readonly Post[] = (raw as unknown as { id: RoadId; list: [string, number, number, number][] }[]).flatMap((r) => r.list.map(([name, x, y, a], i) => ({ id: `${r.id}-${i + 1}`, name, at: [x, y] as LngLat, approx: !!a, no: i + 1, road: r.id, total: r.list.length, houses: info[r.id][i][0], honjin: info[r.id][i][1], waki: info[r.id][i][2], inns: info[r.id][i][3], dist: info[r.id][i][4], note: info[r.id][i][5], prev: i ? `${r.id}-${i}` : undefined, next: i < r.list.length - 1 ? `${r.id}-${i + 2}` : undefined })));
export const postById = new Map(posts.map((p) => [p.id, p]));
/** 中山道の贄川〜馬籠（木曽11宿）は20人・20疋 */
export const staffOf = (p: Post) => (p.road === 'nakasendo' && p.no >= 33 && p.no <= 43 ? '20人・20疋' : roads[p.road].staff);
export const shinStations = (shin as unknown as [string, number, number, string, number[]][]).map(([name, x, y, lines, years]) => ({ name, at: [x, y] as LngLat, lines, years, from: Math.min(...years) }));
