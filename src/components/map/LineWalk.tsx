import { ArrowLeft, ArrowRight } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { Net, Sta } from '../../lib/net';
import { kmOf } from '../../lib/stations';
import { stopData, type StopList } from '../../lib/stops';
import { useStore } from '../../lib/store';
import { step, ways } from '../../lib/walk';
import { shinStations } from '../../data/posts';
import { StationSign, type Side } from '../stop/StationSign';
import { useLazy } from './Overlays';
/** 駅を移っても、選んだ線を覚えておく */
let kept = '';
const far = (k: number) => (k < 1 ? `${Math.round(k * 100) * 10}m` : `${k.toFixed(1)}km`);
/** 案内の版の日付だけを取り出す */
const when = (t: string) => { const m = t.match(/20\d\d年\d{1,2}月(?:\d{1,2}日)?(?:改正|版|号)?/); return m ? `（${m[0]}）` : ''; };
export function LineWalk({ net, s, year, shin = false }: { net: Net; s: Sta; year: number; shin?: boolean }) {
  const { d } = useStore(); const { data: all } = useLazy(true, stopData); const ws = ways(net, s, year, all, shin); const [pick, setPick] = useState(kept); const w = ws.find((x) => x.n === pick) ?? ws[0]; useEffect(() => { if (w) kept = w.n; });
  const go = (o: Sta) => { const r = Math.min(0.9, Math.max(0.028, (kmOf(s.at, o.at) / 111) * 1.5)); const id = shin ? shinStations.find((x) => x.name === o.name)?.name : undefined; d({ t: 'zoomTo', sel: id ? { type: 'shin', id } : { type: 'sta', id: String(o.id) }, box: [o.at[0] - r, o.at[1] - r * 0.8, o.at[0] + r, o.at[1] + r * 0.8] }); };
  /* 新幹線と在来線は別の画面なので、線の名前を押したら移る */ const bullet = shinStations.find((x) => x.name === s.name && kmOf(x.at, s.at) < 1.2 && x.from <= year); const more = shin || bullet ? ways(net, s, year, all, !shin) : []; const swap = (n: string) => { kept = n; d({ t: 'select', sel: shin ? { type: 'sta', id: String(s.id) } : { type: 'shin', id: s.name } }); };
  const st = (o: Sta | undefined): Side | undefined => o && { name: o.name, far: far(kmOf(s.at, o.at)), go: () => go(o) };
  const l = w?.list; const mark = l ? l.s[w.i][1] : ''; const run = (l: StopList, i: number, t: number, dir: 1 | -1) => { for (let j = step(l, i + dir); l.s[j] && j !== i; j = step(l, j + dir)) { const c = l.s[j][1][t]; if (c === '1' || (c === '2' && !shin)) return net.stations[l.s[j][0]]; if (c === '-') return undefined; } return undefined; };
  const hop = (t: number, dir: 1 | -1) => { if (!l) return undefined; const r = w.rest; if (r && !(dir === 1 ? l.s[w.i + 1] : l.s[w.i - 1])) { const k = r.list.t.indexOf(l.t[t]); return k < 0 ? undefined : run(r.list, r.i, k, r.dir); } return run(l, w.i, t, dir); };
  const kinds = shin && !!l && l.t[0] !== 'すべての列車'; const count = (t: number) => { const q = l?.day?.[w.i]?.[t]; if (!q) return ''; const p = [q[0] && `下り${q[0]}本`, q[1] && `上り${q[1]}本`].filter(Boolean).join('、'); return p ? `1日に${p}` : '日を限って走る列車だけ'; };
  const rows = l ? l.t.map((t, k) => ({ t, c: mark[k], q: count(k), a: hop(k, -1), b: hop(k, 1) })).filter((r) => r.c && r.c !== '-') : []; const stop = rows.filter((r) => r.c !== '0'), pass = rows.filter((r) => r.c === '0');
  return <><StationSign kind={shin ? 'shin' : 'sta'} name={s.name} at={w?.n} unit="駅" prev={st(w?.prev)} next={st(w?.next)} />
    {ws.length + more.length > 1 && <div className="walk-l" role="group" aria-label="線を選ぶ">{ws.map((x) => <button key={x.n} aria-pressed={x === w} onClick={() => setPick(x.n)}>{x.n}</button>)}{more.map((x) => <button key={x.n} aria-pressed={false} onClick={() => swap(x.n)}>{x.n}</button>)}</div>}
    {rows.length > 0 && <section className="stops"><h3>停まる列車</h3>{stop.map((r) => <div key={r.t}><b>{shin && !kinds ? (r.c === '1' ? 'すべての列車が停まる' : '停まらない列車もある') : r.t}{!shin && r.c === '2' && <small>停まらない列車もある</small>}{kinds && <small>{r.c === '1' ? '全部停まる' : '一部が停まる'}{r.q && `。${r.q}`}</small>}</b><span>{r.a && <button onClick={() => go(r.a!)}><ArrowLeft size={13} />{r.a.name}</button>}{r.b && <button onClick={() => go(r.b!)}>{r.b.name}<ArrowRight size={13} /></button>}</span></div>)}{!stop.length && <p>一覧にある種別は、どれも停まらない。</p>}{pass.length > 0 && <p className="pass"><b>通過</b>{pass.map((r) => r.t).join('、')}</p>}<p className="small">{kinds && '本数は平日。'}{l?.src ? <>停車駅：<a href={l.src[2]} target="_blank" rel="noreferrer">{l.src[0]}の案内</a>{when(l.src[3])}{l.un?.length ? `（${l.un.join('、')}は Wikipedia）` : ''}</> : '停車駅：Wikipedia（2026年12月）'}</p></section>}</>;
}
