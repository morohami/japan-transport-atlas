import { ArrowLeft, ArrowRight } from 'lucide-react';
import { netData } from '../../lib/net';
import { byName, kmOf, neighbors } from '../../lib/stations';
import { stopData } from '../../lib/stops';
import { LineWalk } from './LineWalk';
import { kindLabel, landmarkById } from '../../data/landmarks';
import { postById, posts, roads, shinStations } from '../../data/posts';
import { routeById } from '../../data/routes';
import type { SourceId } from '../../data/sources';
import { colorData, hanShapes, lineOpen, railData } from '../../lib/lazyData';
import { useStore } from '../../lib/store';
import { PostPicture } from '../PostArt';
import { Town } from '../Town';
import { postArt, second } from '../../data/postArt';
import { Rich, Sources } from '../Rich';
import { useLazy } from './Overlays';
const Sign = ({ k, h, p, color }: { k: string; h: string; p?: string; color?: string }) => <header className="sign" style={color ? ({ '--sign': color } as React.CSSProperties) : undefined}><p className="sign-k">{k}</p><h2>{h}</h2>{p && <p className="sign-p">{p}</p>}</header>;
export function MarkDetail({ id }: { id: string }) {
  const l = landmarkById.get(id); if (!l) return null;
  return <><Sign k={kindLabel[l.kind]} h={l.name} p={l.road} color="#8a3d12" /><section><dl className="metrics"><div><dt>時期</dt><dd>{l.year}</dd></div><div><dt>{l.kind === 'hashi' && l.road === '隅田川' ? '川' : '道'}</dt><dd>{l.road}</dd></div></dl></section><section><p className="lead-p"><Rich text={l.text} era={l.eraId} /></p><Sources ids={l.sourceIds} /></section></>;
}
export function PostDetail({ id }: { id: string }) {
  const { d } = useStore(); const p = postById.get(id); if (!p) return null; const r = roads[p.road]; const a = p.prev ? postById.get(p.prev) : undefined, b = p.next ? postById.get(p.next) : undefined; const step = (x?: typeof p) => (x && x.dist && p.dist ? Math.abs(x.dist - p.dist) : 0); const other = posts.filter((x) => x.name === p.name && x.id !== p.id && Math.hypot(x.at[0] - p.at[0], x.at[1] - p.at[1]) < 0.05);
  return <><Sign k={`${r.name} ${p.no}番目の宿場`} h={p.name} p={p.dist ? `日本橋から${p.dist}km` : undefined} color="#8a5b00" />
    <section><PostPicture key={p.id} id={p.id} />{second(p.id) && <PostPicture key={second(p.id)} id={second(p.id)!} also />}<p className="lead-p"><Rich text={p.note} /></p></section>
    <section><Town p={p} /></section>
    <section className="step"><button disabled={!a} onClick={() => a && d({ t: 'jumpPost', id: a.id })}><ArrowLeft size={14} /><span>{a ? a.name : '起点はここまで'}{step(a) > 0 && <small>{step(a).toFixed(1)}km</small>}</span></button><button disabled={!b} onClick={() => b && d({ t: 'jumpPost', id: b.id })}><span>{b ? b.name : 'この先はなし'}{step(b) > 0 && <small>{step(b).toFixed(1)}km</small>}</span><ArrowRight size={14} /></button></section>
    {other.length > 0 && <section><p>{other.map((o) => roads[o.road].name).join('・')}の宿場も兼ねる。</p></section>}
    <section><Sources ids={['SRC-38b', 'SRC-38', 'SRC-02', ...(postArt[p.id]?.sourceIds ?? [])]} /></section></>;
}
const openOf: Record<string, string> = { 東海道: '1964年に東京〜新大阪が一度に開業', 山陽: '1972年に岡山まで、1975年に博多まで開業', 東北: '1982年に大宮〜盛岡が開業し、2010年に新青森へ届いた', 上越: '1982年に大宮〜新潟が開業', 北陸: '1997年に長野、2015年に金沢、2024年に敦賀へ延びた', 九州: '2004年に南半分が先に開き、2011年に博多とつながった', 北海道: '2016年に新函館北斗まで開業', 西九州: '2022年に武雄温泉〜長崎が開業' };
export function ShinDetail({ id }: { id: string }) {
  const { s: st, d } = useStore(); const { data: net } = useLazy(true, netData); const s = shinStations.find((x) => x.name === id); if (!s) return null;
  const main = s.lines.split('・')[0]; const first = Math.min(...shinStations.filter((x) => x.lines.includes(main)).map((x) => x.years[x.lines.split('・').indexOf(main)])); const mine = s.years[0]; const late = mine > first;
  const sta = net?.stations.filter((x) => x.name === s.name && kmOf(x.at, s.at) < 1.2).sort((x, y) => x.from - y.from)[0]; const nb = net && sta ? neighbors(net, sta, main + '新幹線', Math.max(st.year, mine)) : []; const old = sta && sta.from < s.from ? sta.from : 0;
  const infill = late && nb.length === 2 && nb.every((n) => (shinStations.find((x) => x.name === n.s.name)?.from ?? 9999) < mine);
  return <>{net && sta ? <LineWalk net={net} s={sta} year={Math.max(st.year, mine)} shin /> : <Sign k="新幹線の駅" h={s.name + '駅'} color="#b52a17" />}
    <section><p className="ss-year in"><strong>{s.from}</strong>年に新幹線の駅になった</p><p>{infill ? `あとから足された駅。${main}新幹線がここを通りはじめてから${mine - Math.min(...nb.map((n) => shinStations.find((x) => x.name === n.s.name)!.from))}年後に開いた。` : `${main}新幹線は、${openOf[main]}。`}{old ? `在来線などの駅としては${old}年からあり、${s.from - old}年後に新幹線が来た。` : sta ? '新幹線のために新しくつくられた駅。' : ''}</p></section>
    {sta && <section><button className="btn wide" onClick={() => d({ t: 'select', sel: { type: 'sta', id: String(sta.id) } })}>この駅に来た全部の路線を見る<ArrowRight size={14} /></button></section>}
    <section><Sources ids={['SRC-39', 'SRC-37', 'SRC-39e']} /></section></>;
}
export function LineDetail({ id }: { id: string }) {
  const { s, d } = useStore(); const { data: col } = useLazy(true, colorData); const c = col?.lines.find((x) => x.line.id === id); const { data } = useLazy(true, railData); const { data: net } = useLazy(true, netData), { data: all } = useLazy(true, stopData); const l = data?.lines.find((x) => x.id === id); if (!l) return null; const pts = net ? l.pts.map((p) => ({ name: p.name, sta: byName(net, p.name, p.x, p.y) })) : []; const ids = new Set(pts.map((p) => p.sta?.id)); const best = all?.map((o) => ({ o, n: o.s.filter((q) => ids.has(q[0])).length })).filter((o) => o.n >= pts.length * 0.9 && o.n > 1).sort((a, b) => b.n / b.o.s.length - a.n / a.o.s.length)[0]; const rank = new Map(best?.o.s.map((q, i) => [q[0], i])); const list = best ? [...pts].sort((a, b) => (rank.get(a.sta?.id ?? -1) ?? 999) - (rank.get(b.sta?.id ?? -1) ?? 999)) : pts; const r = l.routeId ? routeById.get(l.routeId) : undefined;
  return <><header className="sign line-sign" style={{ '--sign': '#22333d' } as React.CSSProperties}><i style={{ background: l.color ?? '#b9c4c9' }} /><p className="sign-k">{l.company}</p><h2>{l.name}</h2></header>
    {c && (s.era < 3 || !lineOpen(c, s.year)) && <p className="not-yet"><span>{s.era < 3 ? '江戸時代までは' : `${s.year}年には`}、まだない。</span><button onClick={() => d({ t: 'year', year: c.from })}>{c.from}年の地図にする</button></p>}
    <section><dl className="metrics">{c && <><div><dt>最初の区間</dt><dd>{c.from}年</dd></div><div><dt>いまの形になった年</dt><dd>{c.done}年</dd></div></>}<div><dt>案内の色</dt><dd className="sw">{l.color ? <><i style={{ background: l.color }} />{l.color}</> : '確認できず'}</dd></div><div><dt>地図の範囲にある駅</dt><dd>{l.stations.length}駅</dd></div></dl><Sources ids={['SRC-37c', 'SRC-37', 'SRC-39']} /></section>
    <section><h3>駅{best ? '' : '（順不同）'}</h3><div className="stlist">{list.map((p) => <button key={p.name} disabled={!p.sta} onClick={() => p.sta && d({ t: 'select', sel: { type: 'sta', id: String(p.sta.id) } })}>{p.name}</button>)}</div></section>
    {r && <section><button className="btn wide" onClick={() => d({ t: 'select', sel: { type: 'route', id: r.id } })}>この路線ができたわけを見る<ArrowRight size={14} /></button></section>}</>;
}
type HanTextMap = Record<string, [string, string, string, string, string]>;
let hanTextPromise: Promise<HanTextMap> | null = null;
const loadHanText = () => (hanTextPromise ??= import('../../data/han-text.json').then((m) => m.default as unknown as HanTextMap));
/** 藩ごとに足した出典 */
const hanMore: Record<string, SourceId[]> = { 遠江浜松藩: ['SRC-38d'], 遠江掛川藩: ['SRC-38e'], 肥前福江藩: ['SRC-38f'], 陸奥会津藩: ['SRC-38g'], 陸奥二本松藩: ['SRC-38h'], 伊勢桑名藩: ['SRC-38i'], 相模小田原藩: ['SRC-38j'], 下野宇都宮藩: ['SRC-38k'], 出羽山形藩: ['SRC-38l'], 信濃松本藩: ['SRC-38m'], 出羽松山藩: ['SRC-38n'], 伊勢久居藩: ['SRC-38o'], 陸奥磐城平藩: ['SRC-38p'], 陸奥白河藩: ['SRC-38q'], 豊前小倉藩: ['SRC-38r'], 石見浜田藩: ['SRC-38s'], 長門清末藩: ['SRC-38t'], 下総古河藩: ['SRC-38u'], 常陸土浦藩: ['SRC-38v'], 大和柳生藩: ['SRC-38w'], 三河西大平藩: ['SRC-38x'], 陸奥黒石藩: ['SRC-38y'], 出羽庄内藩: ['SRC-38z'] };
const kindText: Record<string, string> = { 幕領: '幕府が直接治めた土地。年貢は幕府の収入になり、代官や、近くの大名への預けによって治めた。', 旗本領分: '将軍に仕える旗本の領地。一つひとつが小さいので、まとめて一つの色にしてある。', 相給: '一つの村を、複数の領主が分け合っていた所。関東や畿内に多い。', 不明: '元のデータで領主が分からない所。' };
export function HanDetail({ id }: { id: string }) {
  const { d } = useStore(); const d2 = (p: string) => d({ t: 'jumpPost', id: p }); const { data } = useLazy(true, hanShapes); const { data: HT } = useLazy(true, loadHanText); const h = data?.list.find((x) => x.name === id); if (!h || !data) return null; const t = HT?.[id]; const hans = data.list.filter((x) => x.type === 'han'); const rank = hans.filter((x) => x.area > h.area).length + 1; const post = posts.map((p) => ({ p, km: kmOf(h.at, p.at) })).sort((a, b) => a.km - b.km)[0]; const color = h.type === 'baku' ? '#8a5b00' : h.type === 'han' ? '#0b6b60' : '#4a5f6b';
  if (!HT) return <><Sign k="1868年1月の領分" h={h.name} color={color} /><section><p className="small">読み込み中…</p></section></>;
  if (!t) return <><Sign k="1868年1月の領分" h={h.name} color={color} /><section><p className="lead-p">{kindText[id] ?? (h.type === 'baku' ? '徳川家の一族や、幕府に仕える家の領地。' : '大名・幕府・旗本のほかの領主が治めた所。')}</p><p className="gap">約{h.area.toLocaleString()}km²。</p></section><section><Sources ids={['SRC-37b']} /></section></>;
  return <><Sign k="1868年1月の藩" h={h.name} p={[t[2] === 'なし' ? '' : t[2], t[0]].filter(Boolean).join('・') || undefined} color={color} />
    <section><p className="lead-p"><Rich text={t[3]} /></p></section>
    <section><dl className="metrics">{t[1] && <div><dt>石高</dt><dd>{t[1]}</dd></div>}{t[2] && <div><dt>藩主家</dt><dd>{t[2]}</dd></div>}{t[0] && <div><dt>藩庁</dt><dd>{t[0]}</dd></div>}<div><dt>地図の上の広さ</dt><dd>{rank}番目<small>／{hans.length}藩</small></dd></div></dl></section>
    {t[4] && <section><h3>このあと</h3><p><Rich text={t[4]} />{/[。）]$/.test(t[4]) ? '' : '。'}</p></section>}
    {post.km < 12 && <section><button className="btn wide" onClick={() => d2(post.p.id)}>近くの宿場：{roads[post.p.road].name} {post.p.name}<ArrowRight size={14} /></button></section>}
    <section><Sources ids={['SRC-37b', 'SRC-38c', ...(hanMore[id] ?? [])]} /></section></>;
}
