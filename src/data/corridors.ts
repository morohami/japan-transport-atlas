import type { CorridorId } from '../types/atlas';
import { corridorRaw } from './generated';
import { routes } from './routes';
import type { SourceId } from './sources';
const idsInOrder: CorridorId[] = ['tokaido', 'nakasendo', 'oshu', 'hokuriku', 'sanyo', 'sanin', 'kyushu', 'hokkaido', 'biwa', 'ise', 'shio', 'setouchi', 'shikoku'];
/** 路線の出典にないもの（道筋の文だけで使う） */
const extra: Partial<Record<CorridorId, SourceId[]>> = { tokaido: ['SRC-13r', 'SRC-65'], nakasendo: ['SRC-42j', 'SRC-42'], biwa: ['SRC-40h'] };
/** 仕様書の道筋表には出典IDの列がないため、その道筋に属する路線の出典を集めて示す */
export const corridors = corridorRaw.map((c, i) => { const id = idsInOrder[i]; const rs = routes.filter((r) => r.corridorId === id); return { ...c, id, routeIds: rs.filter((r) => !r.aside).map((r) => r.id), sourceIds: [...new Set([...rs.flatMap((r) => r.sourceIds), ...(extra[id] ?? [])])].sort() as SourceId[] }; });
export const corridorName = Object.fromEntries(corridors.map((c) => [c.id, c.name])) as Record<string, string>;
