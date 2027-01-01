/** 質問と意味の近い場面を引く。表は scripts/data-build/make-scenes.ts が作る */
import { sceneByKey, scenes, type Scene } from '../../src/lib/scenes';
import bin from './scenes.bin';
import list from './scenes.list.json';
export const EMBED = '@cf/baai/bge-m3', DIM = 1024;
const all = new Int8Array(bin), rows = (list as [key: string, hash: string][]).map(([key], i) => { const v = all.subarray(i * DIM, (i + 1) * DIM); let n = 0; for (const x of v) n += x * x; return { s: sceneByKey.get(key), v, n: Math.sqrt(n) }; }).filter((r): r is { s: Scene; v: Int8Array<ArrayBuffer>; n: number } => !!r.s);
/** これより遠ければ、教材と関係のない質問とみて、AIに聞かない */ export const FAR = 0.4;
/** AIが「なし」と言っても、近い場面があれば、答えは付けずに見せる。1つだけ抜けて近ければ1つ、ほかは2つ */ export const sure = (g: { c: number }[]): 0 | 1 | 2 => (g[0].c >= 0.5 && g[0].c - (g[1]?.c ?? 0) >= 0.05 ? 1 : g[0].c >= 0.54 ? 2 : 0);
/** 近い順に12。同じ話からは2つまで。picks は、画面の検索で少し合った話で、それぞれいちばん近い2場面を必ず入れる */
export function close(q: number[], picks: readonly string[]): { s: Scene; c: number }[] {
  const m = Math.hypot(...q), l = rows.map(({ s, v, n }) => { let d = 0; for (let i = 0; i < DIM; i++) d += v[i] * q[i]; return { s, c: d / (n * m) }; }).sort((a, b) => b.c - a.c), used = new Map<string, number>(), out: { s: Scene; c: number }[] = [];
  for (const x of l) { const k = used.get(x.s.src) ?? 0; if (k > 1) continue; used.set(x.s.src, k + 1); out.push(x); if (out.length > 11) break; }
  for (const p of picks.slice(0, 3)) out.push(...l.filter((x) => x.s.src === p).slice(0, 2).filter((x) => !out.includes(x))); return out;
}
export const known = (src: string) => scenes.some((s) => s.src === src);
