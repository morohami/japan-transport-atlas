import { staOpen, type Net, type Sta } from './net';
import { kmOf, neighbors } from './stations';
import type { StopList } from './stops';
export interface Way { n: string; prev?: Sta; next?: Sta; list?: StopList; i: number; /** 一覧がこの駅で2つに分かれている線の、もう片方 */ rest?: { list: StopList; i: number; dir: 1 | -1 } }
/** 環状線は、最初と最後が同じ駅になっている。端まで来たら、ひと回りする */
export const step = (l: StopList, j: number) => { const n = l.s.length - 1; return l.s[0][0] === l.s[n][0] ? (j + n) % n : j; };
/** この駅を通る線と、その線での前後の駅。駅の並びが分かっている線は一覧から、ほかは地図の並びから出す */
export function ways(net: Net, s: Sta, year: number, all: StopList[] | null, shin: boolean): Way[] {
  const isShin = (n: string) => /新幹線/.test(n); const o: Way[] = [];
  if (year >= 2016 && all) for (const l of all) { if (isShin(l.n) !== shin) continue; let i = l.s.findIndex((x) => x[0] === s.id); if (i < 0) i = l.s.findIndex((x) => net.stations[x[0]].name === s.name && kmOf(net.stations[x[0]].at, s.at) < 0.9); if (i < 0) continue; const at = (j: number) => { const q = l.s[step(l, j)]; return q && net.stations[q[0]]; }; const w: Way = { n: l.n, i, list: l, prev: at(i - 1), next: at(i + 1) }; const k = o.findIndex((x) => x.n === l.n); if (k < 0) { o.push(w); continue; } const p = o[k]; const [a, b] = l.t.length > p.list!.t.length || (!p.prev && w.prev && w.next) ? [w, p] : [p, w]; const m = { ...a };
    if (!m.prev !== !m.next) { const dir = m.prev ? 1 : -1; const have = m.prev ?? m.next, q = [b.prev, b.next].find((x) => x && x !== have); if (q) { if (dir === 1) m.next = q; else m.prev = q; m.rest = { list: b.list!, i: b.i, dir: b.next === q ? 1 : -1 }; } } o[k] = m; }
  /* 2015年以前は、線の上の近さで隣を選ぶ。環状線などで遠い駅が出たときだけ、いまの駅の並びをたどって、その年に開いていた駅に直す */
  const past = (n: string) => { const l = (all ?? []).filter((x) => x.n === n && x.s.some((q) => q[0] === s.id)); if (l.length !== 1) return null; const i = l[0].s.findIndex((q) => q[0] === s.id); const open = (q: Sta) => (year >= 1950 && !shin ? staOpen(q, year) : q.lines.some((k) => k.line === n && k.y <= year && k.e > year)); const to = (dir: 1 | -1) => { for (let j = step(l[0], i + dir), c = 0; l[0].s[j] && j !== i && c < l[0].s.length; j = step(l[0], j + dir), c++) { const q = net.stations[l[0].s[j][0]]; if (open(q)) return q; } return undefined; }; const a = to(-1), b = to(1); return a && b ? [a, b].map((q) => ({ s: q, km: kmOf(s.at, q.at) })) : null; };
  for (const l of s.lines) if (l.y <= year && l.e > year && isShin(l.line) === shin && !o.some((x) => x.n === l.line)) { let n = neighbors(net, s, l.line, year).filter((q) => q.s.name !== s.name); const p = n.length ? past(l.line) : null; if (p && Math.max(...n.map((q) => q.km)) > 1.8 * Math.max(...p.map((q) => q.km)) && !o.some((w) => p.every((q) => q.s === w.prev || q.s === w.next))) n = p; if (n.length && !o.some((w) => n.every((q) => q.s === w.prev || q.s === w.next))) o.push({ n: l.line, i: -1, prev: n[0]?.s, next: n[1]?.s }); }
  /* 名前だけ違って、前後の駅も中身も同じ線は1つにする */
  return o.filter((w, i) => w.list?.t.length || !o.some((x, k) => (x.list?.t.length || k < i) && x !== w && [w.prev, w.next].every((q) => !q || q === x.prev || q === x.next))); }
