import type { LngLat } from '../types/atlas';
import raw from './terrain-cases.json';
/** 地形の画面の、川・山・海峡・橋・港・国境。中身は terrain-cases.json（scripts/data-build/terrain-pack.ts が書く） */
export type DrawKind = 'oldriver' | 'newriver' | 'dike' | 'tunnel_rail' | 'tunnel_shin' | 'tunnel_road' | 'bridge' | 'road' | 'ship' | 'border' | 'land';
export interface Draw { name: string; kind: DrawKind; pts: LngLat[] }
export interface TerrStep { year: string; from: number; what: string; effect: string; src: string[]; routeIds: string[]; draw: Draw[] }
export interface Works { name: string; kind: 'rail' | 'shin' | 'road' | 'expressway'; m: number; year: number; /** 断面図の横の位置（0〜1）と、入口の標高 */ x?: [number, number]; h?: [number, number] }
export interface TerrCase { id: string; name: string; type: 'river' | 'pass' | 'strait' | 'crossing' | 'bridge' | 'port-west' | 'port-open' | 'port-box' | 'port-old' | 'border' | 'town'; /** コラムから開く話 */ tale?: { id: string; title: string; lead: string; span: string; route: string }; headline: string; before: string; figures: [string, string][]; steps: TerrStep[]; src: string[]; box: [number, number, number, number]; pins: { name: string; at: LngLat }[];
  /** 山越え。prof は、ふもとから峠を通って反対のふもとまでの標高(m) */ pass?: { name: string; at: LngLat; elev: number; road: string; foot: [string, string]; km: number; peak: number; prof: number[] }; works?: Works[]; /** 外国とのコンテナ（万TEU） */ teu?: number; /** 一覧の表。go は、行の先頭の名前から飛ぶ場所 */ table?: { cap: string; head: string[]; rows: string[][]; go?: (string | null)[]; src: string[] } }
export const terrainCases = raw as unknown as readonly TerrCase[];
/** コラムの「町をよける」。地形の画面には出さない。話の題と言葉は taleYamanote.ts の open と同じ */
export const towns: readonly TerrCase[] = [
  { id: 'yamanote', name: '山手線', type: 'town', headline: '町をよけた線路が、輪になるまで', before: '', figures: [['輪になった年', '1925年']], src: ['SRC-12d'], box: [139.655, 35.607, 139.822, 35.752], pins: [],
    steps: [{ year: '1925年', from: 1925, what: '', effect: '', src: [], routeIds: ['rl-yamanote'], draw: [] }], tale: { id: 'yamanote', title: '山手線は、なぜ丸いのか', lead: '町をよけた線路が、輪になるまで', span: '江戸〜いま', route: 'rl-yamanote' } },
];
export const terrainById = new Map([...terrainCases, ...towns].map((c) => [c.id, c]));
