import { journeys } from '../../data/journeys';
import { seen } from '../../lib/seen';
export { seen };
/** 宿場の画面を、決めた宿場から始める */
export const standAt = (road: string, id: string) => { seen.set(road, journeys.find((r) => r.id === road)!.stops.findIndex((s) => s.id === id)); };
