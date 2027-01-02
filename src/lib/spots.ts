import { chainOf } from '../data/columns';
import { tales, type TaleId } from '../data/tale';
/** 続けて読む話の段を、1本に並べる。コラムは、7本が1つの長い文になる */
export interface Spot { id: TaleId; k: number }
const lists = new Map<string, readonly Spot[]>();
export const spotsOf = (id: TaleId): readonly Spot[] => { const c = chainOf(id), key = c.join(); let l = lists.get(key); if (!l) lists.set(key, (l = c.flatMap((x) => tales[x].steps.map((_, k) => ({ id: x, k }))))); return l; };
export const spotNo = (id: TaleId, step: number) => spotsOf(id).findIndex((x) => x.id === id && x.k === step);
