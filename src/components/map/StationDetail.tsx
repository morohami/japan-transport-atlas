import { ArrowRight } from 'lucide-react';
import { useMemo } from 'react';
import { nodes } from '../../data/nodes';
import { posts, roads } from '../../data/posts';
import { netData, type Net, type Sta, type StaLine } from '../../lib/net';
import { history, kmOf, neighbors } from '../../lib/stations';
import { useStore } from '../../lib/store';
import { LineWalk } from './LineWalk';
import { Rich, Sources } from '../Rich';
import type { SourceId } from '../../data/sources';
import { useLazy } from './Overlays';
const far = (k: number) => (k < 1 ? `${Math.round(k * 100) * 10}m` : `${k.toFixed(1)}km`);
/** その線の歴史の中で、この駅がいつ、どこにできたか */
function placeInLine(net: Net, s: Sta, l: StaLine, n: { s: Sta }[]): string {
  const same = (o: StaLine) => o.line === l.line && (o.company === l.company || (/^JR/.test(o.company) && /^JR/.test(l.company))); const ys = net.stations.flatMap((o) => o.lines.filter(same).map((x) => x.y)); const first = Math.min(...ys), gap = l.y - first; const nth = ys.filter((y) => y === first).length;
  if (!gap) return nth > 1 ? `${l.line}が最初に開いた${l.y}年からある。このとき一緒に開いた駅は${nth - 1}。` : `${l.line}でいちばん早く開いた。`;
  const old = n.filter((o) => o.s.from < s.from); return old.length === 2 ? `先に開いていた${old[0].s.name}と${old[1].s.name}のあいだにできた。${l.line}で最初の駅が開いてから${gap}年後。` : old.length === 1 ? `${old[0].s.name}より後、${l.line}で最初の駅が開いてから${gap}年後にできた。` : `${l.line}で最初の駅が開いてから${gap}年後にできた。`;
}
export function StationDetail({ id }: { id: string }) {
  const { s: st } = useStore(); const { data: net } = useLazy(true, netData); const s = net?.stations[+id];
  const m = useMemo(() => { if (!net || !s) return null; const live = net.stations.filter((o) => !o.tram); const older = live.filter((o) => o.from < s.from).length; const same = live.filter((o) => o.from === s.from).length;
 return { older, same, total: live.length }; }, [net, s]);
  if (!net || !s || !m) return <p className="wait-msg">駅のデータを読み込み中…</p>;
  const h = history(s); const closed = s.to < 9999;
  const lead = m.older < 4 ? `日本で最初に開いた${m.same}駅のひとつ。` : m.older < 300 ? `古い方から${m.older + 1}番目（1950年より後にあった${m.total.toLocaleString()}駅のうち）。` : placeInLine(net, s, h[0], neighbors(net, s, h[0].line, Math.max(s.from, Math.min(st.year, h[0].e - 1))));
  return <><LineWalk net={net} s={s} year={Math.max(st.year, s.from)} /><p className="ss-year"><strong>{s.from}</strong>年に開業{closed && <em>{s.to}年ごろまでに廃止</em>}</p>
    <section><p>{s.tram ? `路面電車などの停留場。${placeInLine(net, s, h[0], [])}` : lead}{h.length > 1 && `最後に加わったのは、${h.at(-1)!.y}年の${h.at(-1)!.line}。`}</p></section>
    <Around s={s} /></>;
}
/** 駅に来た路線、江戸時代のこの場所、町の話。電車の駅でも新幹線の駅でも同じ */
export function Around({ s, ids = [] }: { s: Sta; ids?: SourceId[] }) {
  const { s: st, d } = useStore(); const h = history(s); const post = posts.map((p) => ({ p, km: kmOf(s.at, p.at) })).sort((a, b) => a.km - b.km)[0]; const node = nodes.find((n) => n.sta.includes(s.name) && kmOf(s.at, n.coordinates) < 9);
  return <><section><h3>路線が来た順</h3><ol className="yl">{h.map((l, i) => <li key={i} className={`${l.y > st.year ? 'yet' : ''}${l.e < 9999 ? ' end' : ''}`}><button onClick={() => { if (l.y >= 1872) d({ t: 'year', year: l.y }); }} title="この年の地図にする"><b>{l.y}</b><span>{l.line}<small>{l.company}{l.e < 9999 && `・${l.e}年まで`}</small></span></button></li>)}</ol></section>
    {post.km < 4 && <section><h3>江戸時代のこの場所</h3><button className="btn wide" onClick={() => d({ t: 'jumpPost', id: post.p.id })}>{roads[post.p.road].name}の{post.p.name}を見る（ここから{far(post.km)}）<ArrowRight size={14} /></button></section>}
    {node && <section><h3>この町と交通</h3><p className="node-what">{node.what}</p><p><Rich text={node.say} /></p></section>}
    <section><Sources ids={[...ids, 'SRC-39', 'SRC-39e', ...(node?.sourceIds ?? [])]} /></section></>;
}
