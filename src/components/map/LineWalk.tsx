import { ArrowLeft, ArrowRight } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { Net, Sta } from '../../lib/net';
import { kmOf, neighbors } from '../../lib/stations';
import { stopData, type StopList } from '../../lib/stops';
import { useStore } from '../../lib/store';
import { shinStations } from '../../data/posts';
import { useLazy } from './Overlays';
/** 駅を移っても、選んだ線を覚えておく */
let kept = '';
const far = (k: number) => (k < 1 ? `${Math.round(k * 100) * 10}m` : `${k.toFixed(1)}km`);
/** 案内の版の日付だけを取り出す */
const when = (t: string) => { const m = t.match(/20\d\d年\d{1,2}月(?:\d{1,2}日)?(?:改正|版|号)?/); return m ? `（${m[0]}）` : ''; };
interface Way { n: string; prev?: Sta; next?: Sta; list?: StopList; i: number; /** 一覧がこの駅で2つに分かれている線の、もう片方 */ rest?: { list: StopList; i: number; dir: 1 | -1 } }
/** 環状線は、最初と最後が同じ駅になっている。端まで来たら、ひと回りする */
const step = (l: StopList, j: number) => { const n = l.s.length - 1; return l.s[0][0] === l.s[n][0] ? (j + n) % n : j; };
/** この駅を通る線と、その線での前後の駅。駅の並びが分かっている線は一覧から、ほかは地図の並びから出す */
function ways(net: Net, s: Sta, year: number, all: StopList[] | null, shin: boolean): Way[] {
  const isShin = (n: string) => /新幹線/.test(n); const o: Way[] = [];
  if (year >= 2016 && all) for (const l of all) { if (isShin(l.n) !== shin) continue; let i = l.s.findIndex((x) => x[0] === s.id); if (i < 0) i = l.s.findIndex((x) => net.stations[x[0]].name === s.name && kmOf(net.stations[x[0]].at, s.at) < 0.9); if (i < 0) continue; const at = (j: number) => { const q = l.s[step(l, j)]; return q && net.stations[q[0]]; }; const w: Way = { n: l.n, i, list: l, prev: at(i - 1), next: at(i + 1) }; const k = o.findIndex((x) => x.n === l.n); if (k < 0) { o.push(w); continue; } const p = o[k]; const [a, b] = l.t.length > p.list!.t.length || (!p.prev && w.prev && w.next) ? [w, p] : [p, w]; const m = { ...a };
    if (!m.prev !== !m.next) { const dir = m.prev ? 1 : -1; const have = m.prev ?? m.next, q = [b.prev, b.next].find((x) => x && x !== have); if (q) { if (dir === 1) m.next = q; else m.prev = q; m.rest = { list: b.list!, i: b.i, dir: b.next === q ? 1 : -1 }; } } o[k] = m; }
  for (const l of s.lines) if (l.y <= year && l.e > year && isShin(l.line) === shin && !o.some((x) => x.n === l.line)) { const n = neighbors(net, s, l.line, year).filter((q) => q.s.name !== s.name); if (n.length && !o.some((w) => n.every((q) => q.s === w.prev || q.s === w.next))) o.push({ n: l.line, i: -1, prev: n[0]?.s, next: n[1]?.s }); }
  /* 名前だけ違って、前後の駅も中身も同じ線は1つにする */
  return o.filter((w, i) => w.list?.t.length || !o.some((x, k) => (x.list?.t.length || k < i) && x !== w && [w.prev, w.next].every((q) => !q || q === x.prev || q === x.next))); }
export function LineWalk({ net, s, year, shin = false }: { net: Net; s: Sta; year: number; shin?: boolean }) {
  const { d } = useStore(); const { data: all } = useLazy(true, stopData); const ws = ways(net, s, year, all, shin); const [pick, setPick] = useState(kept); const w = ws.find((x) => x.n === pick) ?? ws[0]; useEffect(() => { if (w) kept = w.n; });
  const go = (o: Sta) => { const r = Math.min(0.9, Math.max(0.028, (kmOf(s.at, o.at) / 111) * 1.5)); const id = shin ? shinStations.find((x) => x.name === o.name)?.name : undefined; d({ t: 'zoomTo', sel: id ? { type: 'shin', id } : { type: 'sta', id: String(o.id) }, box: [o.at[0] - r, o.at[1] - r * 0.8, o.at[0] + r, o.at[1] + r * 0.8] }); };
  const st = (o: Sta | undefined, back: boolean) => <button disabled={!o} onClick={() => o && go(o)} aria-label={o ? `${back ? '前' : '次'}の駅、${o.name}へ` : '線の端'}>{back && <ArrowLeft size={17} />}<span>{o ? o.name : ''}{o && <small>{far(kmOf(s.at, o.at))}</small>}</span>{!back && <ArrowRight size={17} />}</button>;
  const l = w?.list; const mark = l ? l.s[w.i][1] : ''; const run = (l: StopList, i: number, t: number, dir: 1 | -1) => { for (let j = step(l, i + dir); l.s[j] && j !== i; j = step(l, j + dir)) { const c = l.s[j][1][t]; if (c === '1' || (c === '2' && !shin)) return net.stations[l.s[j][0]]; if (c === '-') return undefined; } return undefined; };
  const hop = (t: number, dir: 1 | -1) => { if (!l) return undefined; const r = w.rest; if (r && !(dir === 1 ? l.s[w.i + 1] : l.s[w.i - 1])) { const k = r.list.t.indexOf(l.t[t]); return k < 0 ? undefined : run(r.list, r.i, k, r.dir); } return run(l, w.i, t, dir); };
  const kinds = shin && !!l && l.t[0] !== 'すべての列車'; const count = (t: number) => { const q = l?.day?.[w.i]?.[t]; if (!q) return ''; const p = [q[0] && `下り${q[0]}本`, q[1] && `上り${q[1]}本`].filter(Boolean).join('、'); return p ? `1日に${p}` : '日を限って走る列車だけ'; };
  const rows = l ? l.t.map((t, k) => ({ t, c: mark[k], q: count(k), a: hop(k, -1), b: hop(k, 1) })).filter((r) => r.c && r.c !== '-') : []; const stop = rows.filter((r) => r.c !== '0'), pass = rows.filter((r) => r.c === '0');
  return <><div className={`walk${shin ? ' shin' : ''}`}><h2>{s.name}</h2>{w && <p className="walk-n">{w.n}</p>}<div className="walk-b">{st(w?.prev, true)}<i />{st(w?.next, false)}</div></div>
    {ws.length > 1 && <div className="walk-l" role="group" aria-label="線を選ぶ">{ws.map((x) => <button key={x.n} aria-pressed={x === w} onClick={() => setPick(x.n)}>{x.n}</button>)}</div>}
    {rows.length > 0 && <section className="stops"><h3>停まる列車</h3>{stop.map((r) => <div key={r.t}><b>{shin && !kinds ? (r.c === '1' ? 'すべての列車が停まる' : '停まらない列車もある') : r.t}{!shin && r.c === '2' && <small>停まらない列車もある</small>}{kinds && <small>{r.c === '1' ? '全部停まる' : '一部が停まる'}{r.q && `。${r.q}`}</small>}</b><span>{r.a && <button onClick={() => go(r.a!)}><ArrowLeft size={13} />{r.a.name}</button>}{r.b && <button onClick={() => go(r.b!)}>{r.b.name}<ArrowRight size={13} /></button>}</span></div>)}{!stop.length && <p>一覧にある種別は、どれも停まらない。</p>}{pass.length > 0 && <p className="pass"><b>通過</b>{pass.map((r) => r.t).join('、')}</p>}<p className="small">{kinds && '本数は平日。'}{l?.src ? <>停車駅：<a href={l.src[2]} target="_blank" rel="noreferrer">{l.src[0]}の案内</a>{when(l.src[3])}{l.un?.length ? `（${l.un.join('、')}は Wikipedia）` : ''}</> : '停車駅：Wikipedia（2026年12月）'}</p></section>}</>;
}
