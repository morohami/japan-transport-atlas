/** 質問と意味の近い場面を引く。表は scripts/data-build/make-scenes.ts が作る */
import { sceneByKey, scenes, type Scene } from '../../src/lib/scenes';
import bin from './scenes.bin';
import says from './says.bin';
import list from './scenes.list.json';
export const EMBED = '@cf/baai/bge-m3', DIM = 1024; const ROW = DIM / 8, HEAD = DIM * 4;
const all = new Int8Array(bin), bits = new Uint8Array(says), mean = new Float32Array(says.slice(0, HEAD)); let at = HEAD;
const rows = (list as [key: string, hash: string, says: number][]).map(([key, , k], i) => { const v = all.subarray(i * DIM, (i + 1) * DIM), from = at; at += k * ROW; let n = 0; for (const x of v) n += x * x; return { s: sceneByKey.get(key), v, n: Math.sqrt(n), from, to: at }; }).filter((r): r is { s: Scene; v: Int8Array<ArrayBuffer>; n: number; from: number; to: number } => !!r.s);
/** これより遠ければ、教材と関係のない質問とみて、AIに聞かない */ export const FAR = 0.4;
export interface Near { s: Scene; /** 場面の全体との近さ */ c: number; /** いちばん近い一文との近さも合わせた点。並べるのに使う */ m: number }
/** AIが「なし」と言っても、近い場面があれば、答えは付けずに見せる。1つだけ抜けて近ければ1つ、ほかは2つ */ export const sure = (g: readonly Near[]): 0 | 1 | 2 => (g[0].c >= 0.5 && g[0].c - (g[1]?.c ?? 0) >= 0.05 ? 1 : g[0].c >= 0.54 ? 2 : 0);
/** 上から n 個。同じ話からは2つまで */ const pick = (l: readonly Near[], n: number) => { const used = new Map<string, number>(), out: Near[] = []; for (const x of l) { const k = used.get(x.s.src) ?? 0; if (k > 1) continue; used.set(x.s.src, k + 1); out.push(x); if (out.length >= n) break; } return out; };
/** list＝AIに渡す8つ。picks は、画面の検索で少し合った話で、それぞれいちばん近い1場面を必ず入れる。top＝場面の全体だけで測った、近い2つ */
export function close(q: number[], picks: readonly string[]): { list: Near[]; top: Near[] } {
  const m = Math.hypot(...q), u = q.map((x, i) => x / m - mean[i]);
  /* 文の表は正負だけなので、8つずつの組の足し算を先に済ませておく */ const sum = new Float32Array(ROW * 256); for (let i = 0; i < ROW; i++) { for (let d = 0; d < 8; d++) sum[i * 256] -= u[i * 8 + d]; for (let b = 1; b < 256; b++) { const low = b & -b; sum[i * 256 + b] = sum[i * 256 + (b ^ low)] + 2 * u[i * 8 + 31 - Math.clz32(low)]; } }
  const l = rows.map(({ s, v, n, from, to }): Near => { let d = 0, best = -1; for (let i = 0; i < DIM; i++) d += v[i] * q[i]; for (let r = from; r < to; r += ROW) { let e = 0; for (let i = 0; i < ROW; i++) e += sum[i * 256 + bits[r + i]]; if (e > best) best = e; } const c = d / (n * m); /* 正負だけの点を、ふつうの近さの目盛りに直す */ return { s, c, m: (c + 0.362 + 0.893 * (best / 32)) / 2 }; });
  const top = pick([...l].sort((a, b) => b.c - a.c), 2), by = l.sort((a, b) => b.m - a.m), list = pick(by, 8);
  for (const p of picks.slice(0, 3)) { const x = by.find((y) => y.s.src === p); if (x && !list.includes(x)) list.push(x); } return { list, top };
}
export const known = (src: string) => scenes.some((s) => s.src === src);
