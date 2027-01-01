/** コラム。サイトが公開のたびに書き出す columns.json を読みに行くので、コラムが増えても、ここの公開や表の作り直しはいらない。読んだものは10分のあいだ覚えておく */
import type { Card } from '../../src/lib/columns';
import type { Scene } from '../../src/lib/scenes';
export interface Col { src: string; gist: string; scenes: Scene[]; v?: number[] }
let had: { at: number; raw: string; l: Col[] } | undefined;
export async function readColumns(url: string): Promise<Col[]> {
  if (had && Date.now() - had.at < 6e5) return had.l;
  try { const r = await fetch(url, { signal: AbortSignal.timeout(3000) }); if (!r.ok) throw new Error(String(r.status)); const raw = await r.text(); if (had?.raw === raw) had.at = Date.now();
    else { const old = new Map(had?.l.map((c) => [c.gist, c.v])); had = { at: Date.now(), raw, l: (JSON.parse(raw) as Card[]).map((c) => ({ src: c.src, gist: c.gist, v: old.get(c.gist), scenes: c.scenes.map(([key, year, what, effect]) => ({ key, src: c.src, name: c.name, year, what, effect, lines: [], go: { k: 'tale', id: '', say: '' } })) })) }; }
  } catch (e) { console.error('columns', String(e)); if (had) had.at = Date.now() - 54e4; /* 読めなければ、前のものか、コラムなしで答える */ }
  return had?.l ?? [];
}
/** これより近いコラムだけを、AIに見せる */ const NEAR = 0.5;
/** 問いに近いコラム。いちばん近い話は全部の段を、ほかは題に近い1つを */
export function pickColumns(l: readonly Col[], q: readonly number[], picks: readonly string[]): { list: Scene[]; top: [string, number][] } {
  const len = (v: readonly number[]) => Math.sqrt(v.reduce((a, x) => a + x * x, 0)), n = len(q), by = l.flatMap((c) => (c.v ? [{ c, n: c.v.reduce((a, x, i) => a + x * q[i], 0) / (n * len(c.v)) }] : [])).sort((a, b) => b.n - a.n);
  const on = by.filter((x, i) => x.n >= NEAR && i < 2 || picks.includes(x.c.src) && x.n >= NEAR - 0.1).slice(0, 3); return { list: on.flatMap((x, i) => (i ? x.c.scenes.slice(-1) : x.c.scenes.slice(0, 14))), top: by.slice(0, 3).map((x) => [x.c.src, +x.n.toFixed(3)]) };
}
