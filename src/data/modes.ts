import type { TransportMode } from '../types/atlas';
export interface ModeDef { id: TransportMode; label: string; short: string; color: string; ink: string; width: number }
/** color は濃い地図盤の上、ink は明るい紙面の上で使う。 線はどれも、実際の位置から動かさずに描く */
export const modes: readonly ModeDef[] = [
  { id: 'ancient_road', label: '古代の道', short: '官道', color: '#d9b382', ink: '#7a5426', width: 3 },
  { id: 'edo_road', label: '街道', short: '街道', color: '#ffc43d', ink: '#8a5b00', width: 3 },
  { id: 'river_boat', label: '河川舟運', short: '舟運', color: '#5fe0d0', ink: '#0b6b60', width: 3.4 },
  { id: 'sea_route', label: '海運・港湾', short: '海運', color: '#6db3ff', ink: '#1d5a9e', width: 2.6 },
  { id: 'national_road', label: '国道', short: '国道', color: '#f4f7ff', ink: '#3b4a63', width: 1.7 },
  { id: 'conventional', label: '在来線・私鉄', short: '鉄道', color: '#ff9ec4', ink: '#a3295f', width: 2.4 },
  { id: 'shinkansen', label: '新幹線', short: '新幹線', color: '#ff6a55', ink: '#b52a17', width: 3.4 },
  { id: 'expressway', label: '高速道路', short: '高速', color: '#52dd86', ink: '#0d7038', width: 3 },
  { id: 'air', label: '航空', short: '航空', color: '#cfa8ff', ink: '#6a3aab', width: 2 },
];
export const modeById = Object.fromEntries(modes.map((m) => [m.id, m])) as Record<TransportMode, ModeDef>;
