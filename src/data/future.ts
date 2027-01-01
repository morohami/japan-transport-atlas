import type { LngLat } from '../types/atlas';
/** これから延びる線。名前と見込みの時期を、地図の線のそばと「これから延びる線」に出す */
export interface Future { id: string; line: string; from: string; to: string; km: number; /** 見込みの年。未定は9999 */ year: number; when: string; /** 地図のラベルを置く所と、線からの向き */ at: LngLat; dx: number; dy: number; side: 'start' | 'middle' | 'end' }
export const future: readonly Future[] = [
  { id: 'sk-linear', line: 'リニア中央新幹線', from: '品川', to: '名古屋', km: 286, year: 2037, when: '早くて2037年', at: [138.3, 35.53], dx: -10, dy: -36, side: 'start' },
  { id: 'sk-hokkaido-plan', line: '北海道新幹線', from: '新函館北斗', to: '札幌', km: 212, year: 2039, when: '2038年度末ごろ', at: [140.33, 42.3], dx: -22, dy: 8, side: 'end' },
  { id: 'sk-hokuriku-4', line: '北陸新幹線', from: '敦賀', to: '新大阪', km: 139, year: 2053, when: '早くて2053年度', at: [135.69, 35.4], dx: -16, dy: -16, side: 'end' },
  { id: 'sk-linear-2', line: 'リニア中央新幹線', from: '名古屋', to: '大阪', km: 152, year: 9999, when: '時期は未定', at: [136.2, 34.78], dx: 8, dy: 34, side: 'start' },
];
