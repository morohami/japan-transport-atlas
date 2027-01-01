import { journeys } from '../../data/journeys';
import { seen } from '../../lib/seen';
export { seen };
/** 宿場の画面を、決めた宿場から始める */
export const standAt = (road: string, id: string) => { seen.set(road, journeys.find((r) => r.id === road)!.stops.findIndex((s) => s.id === id)); };
/** 膝栗毛を、決めた場面から始める */
export const openScene = (i: number) => { seen.set('hiza', i); };
/** 宿場から膝栗毛へ替えたとき、いまの宿場に近い場面から始める印 */
export const carry = { on: false };
