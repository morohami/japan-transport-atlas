import type { CorridorId } from '../types/atlas';
import type { State, Tab } from './store';
/** 道筋の中で開く、その道の宿場と読み物。[id, 札の名前] */
const trips: Partial<Record<CorridorId, readonly (readonly [string, string])[]>> = {
  tokaido: [['tokaido', '宿場'], ['hiza', '膝栗毛']],
  nakasendo: [['nakasendo', '中山道の宿場'], ['koshu', '甲州道中の宿場']],
  oshu: [['nikko', '日光道中の宿場'], ['oshu', '奥州道中の宿場']],
};
export const tripsOf = (cor: string) => trips[cor as CorridorId] ?? [];
/** 速さの記録があるのは、東海道だけ */
export const hasSpeed = (cor: string) => cor === 'tokaido';
/** 宿場と速さは、道筋の中の画面 */
export const inWay = (t: Tab) => t === 'cor' || t === 'sta' || t === 'speed';
/** 上のタブで光らせる所 */
export const topOf = (t: Tab): Tab => (inWay(t) ? 'cor' : t);
const ofTrip = (trip: string) => Object.entries(trips).find(([, l]) => l.some(([id]) => id === trip))?.[0] ?? 'tokaido';
/** いま見ている道筋。宿場と速さの画面では、その中身から決まる */
export const wayOf = (s: State) => (s.tab === 'sta' ? ofTrip(s.pick.trip) : s.tab === 'speed' ? 'tokaido' : s.pick.cor);
