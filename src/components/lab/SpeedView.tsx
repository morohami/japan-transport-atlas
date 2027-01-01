import { ArrowRight, Pause, Play } from 'lucide-react';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import national from '../../assets/relief-national.webp';
import relief from '../../data/relief.json';
import { posts } from '../../data/posts';
import { routeById } from '../../data/routes';
import { speeds, type Speed } from '../../data/speeds';
import type { SourceId } from '../../data/sources';
import { coastPath, lakePaths, landPath, routePath, toXY } from '../../lib/geo';
import { actOf, useStore } from '../../lib/store';
import { Rich, Sources } from '../Rich';
const say = (h0: number, h = Math.round(h0 * 60) / 60): string => (h >= 47.5 ? `${(h / 24).toFixed(h < 240 ? 1 : 0).replace(/\.0$/, '')}日` : h >= 10 ? `${Math.round(h)}時間` : h >= 1 ? `${Math.floor(h + 1e-6)}時間${Math.round(h * 60) % 60 ? (Math.round(h * 60) % 60) + '分' : ''}` : `${Math.round(h * 60)}分`);
/** リニアは、所要時間が名古屋まで40分、大阪まで67分。距離は286kmと438km */ const NGO = { t: 40 / 67, km: 286 / 438 };
/** 時間の割合から、道のりの割合を出す */ const along = (s: Speed, f: number) => (s.id !== 'linear' ? f : f < NGO.t ? (f / NGO.t) * NGO.km : NGO.km + ((f - NGO.t) / (1 - NGO.t)) * (1 - NGO.km));
/** それぞれが実際に通る線。to は線の終点より手前で着くとき */
const way: Record<string, { r: string[]; to?: number }> = { walk: { r: ['edo-tokaido'] }, tsugi: { r: ['edo-tokaido'] }, machi: { r: ['edo-tokaido', 'edo-kyokaido'] }, taru: { r: ['edo-higaki'] }, shinshu: { r: ['edo-higaki'] }, rail1889: { r: ['rl-tokaido'] }, rail1912: { r: ['rl-tokaido'] }, truck1959: { r: ['nr-1'] }, truck1986: { r: ['ex-tomei', 'ex-meishin'] }, src: { r: ['rl-tokaido'], to: 556 / 589 }, shin1964: { r: ['sk-tokaido'] }, shin2020: { r: ['sk-tokaido'] }, linear: { r: ['sk-linear', 'sk-linear-2'] } };
export const speedName: Record<string, string> = { walk: '歩く旅人', tsugi: '継飛脚', machi: '町飛脚の急ぎ便', taru: '樽廻船', shinshu: '新酒番船', rail1889: '1889年の列車', rail1912: '1912年の特急', truck1959: '1959年のトラック', truck1986: '1986年のトラック', src: '貨物電車', shin1964: '1964年の新幹線', shin2020: '2020年の新幹線', linear: 'リニア' };
const byId = Object.fromEntries(speeds.map((s) => [s.id, s])) as Record<string, Speed>; const order = [...speeds].sort((a, b) => b.max - a.max || b.min - a.min);
/** よくできた組み合わせ。押すと2つが入れ替わる */
export const pairs: { ab: [string, string]; t: string; p: string; ids: SourceId[] }[] = [
  { ab: ['walk', 'shin2020'], t: '江戸時代の旅人と、いまの新幹線', p: '新幹線が新大阪に着く2時間21分後、歩く旅人は、まだ江戸を出てまもない。1964年に開業したころの新幹線なら、同じ時間ではまだ名古屋の手前。', ids: ['SRC-06', 'SRC-36'] },
  { ab: ['shin2020', 'linear'], t: 'いまの新幹線と、リニア', p: 'リニアは品川から名古屋まで40分、大阪まで67分の見込み。いまの新幹線の半分ほどの時間になる。大阪まで通じる時期は、まだ決まっていない。', ids: ['SRC-07k', 'SRC-07o', 'SRC-06'] },
  { ab: ['walk', 'tsugi'], t: '同じ道を、人の足だけで', p: 'どちらも人の足。ただし継飛脚は、宿場ごとに、疲れていない人へ荷を渡していく。差をつけたのは足の速さより、交代のしくみだった。', ids: ['SRC-36', 'SRC-36b'] },
  { ab: ['taru', 'machi'], t: '重い荷は船、急ぎは人', p: '町飛脚に3日で大坂まで届けさせると4両2分。酒樽を積んだ船は、ふだんなら10日以上かかる。年に一度、新酒を運ぶ競走のときだけ、3日を切る船が出た。', ids: ['SRC-36c', 'SRC-36d'] },
  { ab: ['tsugi', 'rail1889'], t: '幕府の飛脚と、切符を買った客', p: '1889年に東海道線がつながると、新橋から神戸まで約20時間。幕府の書状より速い移動が、切符を買う人のものになった。', ids: ['SRC-36e', 'SRC-36b'] },
];
/** 着いたかどうか。丸めの分だけ余裕を見る */
const prog = (h: number, max: number) => (h >= max * 0.998 ? 1 : h / max);
const tokaido = posts.filter((p) => p.road === 'tokaido' && p.no <= 53); const END = 495.5; const cities: [number, string][] = [[0, '東京'], [7, '品川'], [29, '横浜'], [84, '小田原'], [180, '静岡'], [257, '浜松'], [366, '名古屋'], [446, '米原'], [514, '京都'], [556, '大阪'], [589, '神戸']];
/** 進んだ割合から、いまいる場所を言葉にする */
function where(s: Speed, f: number): string {
  if (f >= 1) return `${s.to}に着いた`;
  if (s.id === 'walk' || s.id === 'tsugi' || s.id === 'machi') { const km = f * (s.id === 'machi' ? 550 : END); const passed = tokaido.filter((p) => p.dist <= km); const last = passed.at(-1); const at = last ? (km - last.dist < 2.5 ? last.name : `${last.name}の先`) : `日本橋から${Math.max(1, Math.round(km))}km`; return s.id === 'tsugi' && passed.length ? `${at}・${passed.length}回交代` : at; }
  if (s.id === 'linear') return f < NGO.t ? '名古屋へ向かう' : '名古屋の先';
  if (s.back) return f < 0.28 ? '紀伊半島をまわる' : f < 0.6 ? '熊野灘から遠州灘へ' : f < 0.85 ? '伊豆の沖' : '江戸湾の入口';
  const km = f * (s.id.startsWith('shin') ? 556 : 589); return `${cities.filter((c) => c[0] <= km).at(-1)![1]}の先`;
}
/** 何倍かかるか。細かい数字は出典より詳しくなるので丸める */
const times = (r: number) => (r >= 100 ? String(Math.round(r / 10) * 10) : r >= 10 ? String(Math.round(r)) : r.toFixed(1).replace(/\.0$/, ''));
const BOX = [...toXY([134.75, 36.25]), ...toXY([140.35, 33.35])]; const rp = (() => { const m = relief.national; const [x, y] = toXY([m.west, m.north]), [x2, y2] = toXY([m.east, m.south]); return { x, y, width: x2 - x, height: y2 - y }; })();
/** 上の段は江戸の15日、下の段は明治からあとの24時間。1本の目盛りに並べると、新幹線は2pxにしかならない */
const DAYS = 15, onFoot = (s: Speed) => s.year === '江戸時代';
export function SpeedView() {
  const { s: st, d } = useStore(); const pick = st.pick.pair.split('|') as [string, string]; const same = byId[pick[0]].max === byId[pick[1]].max;
  const [slow, fast] = byId[pick[0]].max >= byId[pick[1]].max ? [byId[pick[0]], byId[pick[1]]] : [byId[pick[1]], byId[pick[0]]];
  /* 前半は速い方が着くまで、後半は遅い方が着くまで。どちらも同じ割合で時間が進む */
  const mid = same ? 1000 : 500; const [v, set] = useState(mid); const [play, setPlay] = useState(false); const goal = useRef(mid);
  const h = v <= mid ? (v / mid) * fast.max : fast.max + ((v - mid) / (1000 - mid)) * (slow.max - fast.max);
  const wrap = useRef<HTMLDivElement>(null), paths = useRef<Record<string, SVGPathElement | null>>({}); const [size, setSize] = useState({ w: 0, h: 0 }); const [len, setLen] = useState<Record<string, number>>({});
  useLayoutEffect(() => { setLen(Object.fromEntries(Object.entries(paths.current).map(([k, p]) => [k, p?.getTotalLength() ?? 0]))); const ro = new ResizeObserver(([e]) => setSize({ w: e.contentRect.width, h: e.contentRect.height })); ro.observe(wrap.current!); return () => ro.disconnect(); }, []);
  useEffect(() => { if (!play) return; let raf = 0, last = performance.now(); const f = (t: number) => { const dt = Math.max(0, t - last); last = t; set((x) => { const n = Math.min(goal.current, x + dt * 0.18); if (n >= goal.current) setPlay(false); return n; }); raf = requestAnimationFrame(f); }; raf = requestAnimationFrame(f); return () => cancelAnimationFrame(raf); }, [play]);
  const run = (from: number, to: number) => { goal.current = to; if (matchMedia('(prefers-reduced-motion: reduce)').matches || document.hidden) { set(to); return; } set(from); setPlay(true); };
  useEffect(() => { /* 物語では、読む人が▶を押すまで走らせない */ if (actOf(st.story)?.k === 'did') { goal.current = mid; set(0); } else run(0, mid); }, [st.pick.pair]); // eslint-disable-line
  useEffect(() => { if (v >= 1000) d({ t: 'did', id: 'speed' }); }, [v >= 1000]); // eslint-disable-line
  const go = (a: string, b: string) => d({ t: 'pick', key: 'pair', id: `${a}|${b}` });
  /** 選んでいない行を押すと、先に選んだ方と入れ替わる */
  const swap = (id: string) => (pick.includes(id) ? go(pick.find((x) => x !== id)!, id) : go(pick[1], id));
  const k = size.w ? Math.min(size.w / (BOX[2] - BOX[0]), size.h / (BOX[3] - BOX[1])) : 1; const tx = (size.w - k * (BOX[0] + BOX[2])) / 2, ty = (size.h - k * (BOX[1] + BOX[3])) / 2;
  const line = useMemo(() => Object.fromEntries(speeds.map((s) => [s.id, way[s.id].r.map((r, i) => routePath(routeById.get(r)!).replace(/^M/, i ? 'L' : 'M')).join('')])), []);
  const live = [slow, fast]; const col = (s: Speed) => (s === slow ? 'a' : 'b');
  const seats = live.filter((s) => len[s.id]).map((s) => { const f = prog(h, s.max); const p = paths.current[s.id]!.getPointAtLength(len[s.id] * along(s, f) * (way[s.id].to ?? 1)); const w = where(s, f); const x = p.x * k + tx, y = p.y * k + ty; const tw = Math.max(speedName[s.id].length * 15.5, w.length * 14) + 20; const l = Math.max(6, Math.min(size.w - tw - 6, x > size.w * 0.62 ? x + 16 - tw : x - 16)); return { s, f, p, w, tw, y, dy: s === slow ? 52 : -52, dx: l - x }; });
  const ratio = slow.max / fast.max, sc = pairs.find((q) => q.ab.every((x) => pick.includes(x)));
  /** 目盛りの数字。線は1日（1時間）ごと。数字は、24時間のほうだけ3つおき */
  const scale = (n: number, unit: string) => <div className="du-head" aria-hidden><p>{Array.from({ length: n }, (_, i) => i + 1).map((x) => <i key={x} className={n > 15 && x % 3 ? 'fine' : ''} style={{ left: `${(x / n) * 100}%` }}>{x}{x === n && <small>{unit}</small>}</i>)}</p></div>;
  /** 1行分の棒。max は、段の右端の時間 */
  const row = (s: Speed, max: number) => { const on = live.includes(s), pc = (h: number) => `${Math.min(100, (h / max) * 100)}%`; return <li key={s.id}><button aria-pressed={on} className={on ? 'on ' + col(s) : ''} onClick={() => swap(s.id)}><span className="du-n"><b>{speedName[s.id]}</b><small>{s.cargo}を運ぶ{s.kind === '最も速い例' && <em>・最も速い例</em>}{s.id === 'linear' && '・見込み'}</small></span><span className="du-bar"><i className={s.open ? 'open' : s.kind === '見込み' ? 'plan' : ''} style={{ width: s.open ? '100%' : pc(s.max), ...(s.open ? { '--at': pc(s.max) } : {}) } as React.CSSProperties} />{s.min < s.max && <u style={{ left: pc(s.min), width: pc(s.max - s.min) }} />}</span><span className="du-t">{s.text.replace('最速で', '').replace('かからず', '未満')}</span></button></li>; };
  return <div className="duel">
    <section className="du-list" aria-label="比べる2つを選ぶ"><h2>江戸・東京から上方まで、<br />どれだけかかる？</h2><div className="du-fig">
        <h3>江戸時代<small>1目盛りは1日</small></h3>{scale(DAYS, '日')}<ul className="du-up">{order.filter(onFoot).map((s) => row(s, DAYS * 24))}</ul>
        <h3>明治から未来<small>1目盛りは1時間。どれも1日かからない</small></h3>{scale(24, '時間')}<ul className="du-low">{order.filter((s) => !onFoot(s)).map((s) => row(s, 24))}</ul></div>
      <details className="race-table"><summary>数字を表で見る</summary><div className="tablewrap"><table><thead><tr><th>手段</th><th>運ぶもの</th><th>区間</th><th>時間</th><th>どんな値か</th></tr></thead><tbody>{speeds.map((s) => <tr key={s.id}><td>{s.name}<br /><small>{s.year}</small></td><td>{s.cargo}</td><td>{s.from}→{s.to}</td><td>{s.text}</td><td>{s.kind}<br /><small>{s.note}</small></td></tr>)}</tbody></table></div><Sources ids={speeds.flatMap((s) => s.sourceIds)} notes={false} /></details></section>
    <section className="du-stage">
      <header><p className="du-say"><span className="du-a">{speedName[slow.id]}</span>{same || fast.open ? <>と<span className="du-b">{speedName[fast.id]}</span>は、<br />{same ? '同じくらいの時間で着く' : 'どちらも10日より長くかかる'}</> : <>は、<span className="du-b">{speedName[fast.id]}</span>の<br /><strong>{slow.open ? '' : '約'}{times(ratio)}</strong>倍{slow.open ? '以上' : ''}の時間がかかる</>}</p></header>
      <div className="race-map" ref={wrap}><svg role="img" aria-label={`出発から${say(h)}。${live.map((s) => `${speedName[s.id]}は${where(s, prog(h, s.max))}`).join('、')}`}><g transform={`translate(${tx},${ty}) scale(${k})`} style={{ '--k': k } as React.CSSProperties}>
        <path className="land" d={landPath} /><image className="race-relief" href={national} {...rp} preserveAspectRatio="none" /><path className="coast" d={coastPath} />{lakePaths.slice(0, 1).map((l) => <path key={l.name} className="race-lake" d={l.d} />)}
        {speeds.map((s) => <path key={s.id} ref={(e) => { paths.current[s.id] = e; }} d={line[s.id]} className="race-probe" />)}
        {live.map((s) => <path key={s.id} className="race-way" d={line[s.id]} />)}
        {live.some((s) => s.id === 'tsugi') && tokaido.map((p) => { const [x, y] = toXY(p.at); return <g key={p.id} transform={`translate(${x},${y})`}><circle className={`race-post${p.dist <= prog(h, byId.tsugi.max) * END ? ' on' : ''}`} r={2.6 / k} /></g>; })}
        {seats.map(({ s, f }) => <g key={s.id} className={`racer racer-${col(s)}`}><path className="race-trail" d={line[s.id]} strokeDasharray={`${len[s.id] * along(s, f) * (way[s.id].to ?? 1)} ${len[s.id]}`} /></g>)}
        {seats.map(({ s, f, p, w, tw, dy, dx }) => <g key={s.id} className={`racer racer-${col(s)}${f >= 1 ? ' in' : ''}`}><g transform={`translate(${p.x},${p.y})`}><g className="unscale"><path className="race-lead" d={`M0,0V${dy}`} /><g transform={`translate(${dx},${dy - 21})`}><rect width={tw} height={42} rx={5} /><text x={10} y={18} className="race-n">{speedName[s.id]}</text><text x={10} y={34} className="race-w">{w}</text></g><circle r={8} /></g></g></g>)}
      </g></svg></div>
      <div className="du-ctl"><button className="du-play" onClick={() => { if (play) { setPlay(false); return; } if (v >= 1000) run(0, mid); else if (v >= mid) run(v, 1000); else run(v, mid); }} aria-label={play ? '止める' : '走らせる'}>{play ? <Pause size={20} /> : <Play size={20} />}</button><p className="du-clock"><strong>{say(h)}</strong><span>{play ? '走っている' : v >= 1000 ? 'もう一度、最初から' : v >= mid ? <>つづき<ArrowRight size={13} />{speedName[slow.id]}が着くまで</> : '出発から'}</span></p>
        <div className="du-track"><input type="range" min={0} max={1000} value={Math.round(v)} aria-label="出発からの時間" aria-valuetext={say(h)} onChange={(e) => { setPlay(false); set(+e.target.value); }} /><p aria-hidden><span>出発</span>{!same && <span className="du-b" style={{ left: '50%' }}>{say(fast.max)}</span>}<span className="du-a">{same ? '着く' : slow.open ? `${say(slow.max)}〜` : say(slow.max)}</span></p></div></div>
      <div className="du-note">{sc ? <><p><Rich text={sc.p} /></p><Sources ids={sc.ids} /></> : <><p><Rich text={live.map((s) => `${speedName[s.id]}：${s.note}`).join(' ')} /></p><Sources ids={[...new Set(live.flatMap((s) => s.sourceIds))]} /></>}
        <p className="du-pairs">{pairs.filter((q) => q !== sc).map((q) => <button key={q.t} onClick={() => go(...q.ab)}>{q.t}</button>)}</p></div>
    </section>
  </div>;
}
