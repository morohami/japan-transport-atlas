import type { CorridorId } from '../types/atlas';
import type { State, Tab } from './store';
/** 道筋の中で歩ける街道。[id, 名前]。中山道と甲州道中のように、1つの道筋に2本あるものもある */
const roads: Partial<Record<CorridorId, readonly (readonly [string, string])[]>> = {
  tokaido: [['tokaido', '東海道']],
  nakasendo: [['nakasendo', '中山道'], ['koshu', '甲州道中']],
  oshu: [['nikko', '日光道中'], ['oshu', '奥州道中']],
};
export const roadsOf = (cor: string) => roads[cor as CorridorId] ?? [];
/** 1本の道の見方。どの道でも、名前と並びは同じ。ないものは出さない */
export type WayLook = 'cor' | 'sta' | 'hiza' | 'speed';
export const looksOf = (cor: string): readonly (readonly [WayLook, string])[] => [['cor', '移り変わり'], ...(roadsOf(cor).length ? [['sta', '宿場'] as const] : []), ...(cor === 'tokaido' ? [['hiza', '膝栗毛'] as const] : []), ...(hasSpeed(cor) ? [['speed', '速さ'] as const] : [])];
export const lookOf = (s: State): WayLook => (s.tab === 'sta' ? (s.pick.trip === 'hiza' ? 'hiza' : 'sta') : s.tab === 'speed' ? 'speed' : 'cor');
/** 速さの記録があるのは、東海道だけ */
export const hasSpeed = (cor: string) => cor === 'tokaido';
/** 宿場と速さは、道筋の中の画面 */
export const inWay = (t: Tab) => t === 'cor' || t === 'sta' || t === 'speed';
/** 上のタブで光らせる所 */
export const topOf = (t: Tab): Tab => (inWay(t) ? 'cor' : t);
const ofTrip = (trip: string) => Object.entries(roads).find(([, l]) => l.some(([id]) => id === trip))?.[0] ?? 'tokaido';
/** いま見ている道筋。宿場と速さの画面では、その中身から決まる */
export const wayOf = (s: State) => (s.tab === 'sta' ? ofTrip(s.pick.trip) : s.tab === 'speed' ? 'tokaido' : s.pick.cor);
