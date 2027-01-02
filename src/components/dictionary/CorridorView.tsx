import { ArrowRight, Map as MapIcon, Pause, Play } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { terrainCases } from '../../data/terrainCases';
import { corridors } from '../../data/corridors';
import { corStories, type CorStory } from '../../data/corStories';
import { modeById } from '../../data/modes';
import { routeById } from '../../data/routes';
import { toXY } from '../../lib/geo';
import { since } from '../../lib/net';
import { useWind } from '../../lib/wind';
import { telling, useStore } from '../../lib/store';
import type { LngLat, Route } from '../../types/atlas';
import { useView, type MapRoute } from '../map/AtlasMap';
import { Rich, Sources } from '../Rich';
import { tales as defs, type TaleId } from '../../data/tale';
import { RoadProfile } from './RoadProfile';
import { Foot, Over, Side, useWayMap } from './wayFrame';
export type C = (typeof corridors)[number]; const ages: [string, (e: number) => boolean, 'ancient' | 'edo' | 'meiji' | 'modern'][] = [['古代', (e) => e === 1, 'ancient'], ['江戸時代', (e) => e === 2, 'edo'], ['明治〜戦前', (e) => e === 3, 'meiji'], ['高度成長〜現代', (e) => e >= 4, 'modern']];
export const linesOf = (c: C) => c.routeIds.map((r) => routeById.get(r)!).filter((r) => r.mode !== 'air');
/** 陸の線があれば、その範囲に合わせる（船の線は長くはみ出すため） */
export const landOf = (rs: Route[]) => { const l = rs.filter((r) => r.mode !== 'sea_route'); return l.length ? l : rs; };
/** その道の所に置く、短い逸話。数字のちがいは、棒の長さの比で見せる */
function Story({ x }: { x: CorStory }) { const max = Math.max(...(x.bars ?? []).map((b) => b[1]));
  return <div className="wy-s1"><h4>{x.title}</h4><p><Rich text={x.text} /></p>{x.bars && <ul className="bars">{x.bars.map(([l, v, t]) => <li key={l}><span>{l}</span><i style={{ width: `${(v / max) * 100}%` }} /><b>{t}</b></li>)}</ul>}</div>; }
/** その道の話を、じっくり読めるコラム。道筋には、入口だけを置く */
const column: Record<string, TaleId> = { 'edo-tokaido': 'hiza', 'rl-shimbashi': 'minato', 'rl-tanna': 'hakone', 'sk-tokaido': 'hayasa', 'rl-shinetsu': 'toge', 'rl-kanmon': 'umi', 'rl-seikan-tunnel': 'umi', 'edo-nishimawari': 'kome' };
/** 越えた難所。名前は点の上。隣の名前に当たるときは下、それでも当たれば点だけにする */
function Hards({ list, go }: { list: readonly { name: string; at: LngLat; id: string }[]; go: (id: string) => void }) {
  const v = useView(), put: number[][] = [];
  return <>{list.map((p) => { const [x, y] = toXY(p.at), a = x * v.k + v.x, b = y * v.k + v.y, w = p.name.length * 7.5; const dy = [-16, 26].find((q) => !put.some((o) => o[0] < a + w && o[2] > a - w && o[1] < b + q + 3 && o[3] > b + q - 14)); put.push([a - 9, b - 9, a + 9, b + 9]); if (dy) put.push([a - w, b + dy - 14, a + w, b + dy + 3]); return <g key={p.name} className="cor-pin" onClick={() => go(p.id)}><g transform={`translate(${x},${y})`} className="pin"><g className="unscale"><circle r={13} className="pin-halo" /><circle r={6} />{dy ? <text y={dy} textAnchor="middle">{p.name}</text> : <title>{p.name}</title>}</g></g></g>; })}</>;
}
/** 年表の1段。道が1本ふえる。線が地図にない時代は、文だけ */
interface Step { age: number; r?: Route; kids: Route[]; /** ここまでに過ぎた年 */ y: number }
const yearOf = (r: Route) => since[r.id] ?? (Number(r.openedYear?.match(/\d{4}/)?.[0]) || undefined);
const stepsOf = (by: Route[][]): Step[] => by.flatMap((l, age): Step[] => {
  if (!l.length) return [{ age, kids: [], y: 0 }]; const ids = new Set(l.map((r) => r.id)), kid = (r: Route) => !!r.branch && ids.has(r.branch); let last = 0; /* 年の記録がない道は、並びの前の道につづける */
  return l.filter((r) => !kid(r)).map((r) => ({ r, y: (last = yearOf(r) ?? last) })).sort((a, b) => a.y - b.y).map(({ r, y }) => ({ age, r, y: age < 2 ? 0 : y, kids: l.filter((x) => kid(x) && x.branch === r.id) }));
});
/** 開いた年。分からない道は、出さない */
const when = (r: Route) => r.openedYear?.match(/^\d{4}(〜\d{4})?年(代)?/)?.[0] ?? r.openedYear?.split(/[（ ]/)[0];
/** 道筋ごとの、見ていた段 */
const kept = new Map<string, number>();
/** 1枚の地図の上で、道を古い順に1本ずつ重ねていく。年表を送ると、地図の線もふえる */
export function CorridorView() {
  const { s, d } = useStore(); const list: readonly C[] = corridors; const c = list.find((x) => x.id === s.pick.cor) ?? list[0]; const rs = useMemo(() => linesOf(c), [c]); const box = useRef<HTMLElement>(null), strip = useRef<HTMLDivElement>(null);
  const by = useMemo(() => ages.map(([, ok]) => rs.filter((r) => ok(r.eraId))), [rs]), steps = useMemo(() => stepsOf(by), [by]); const [st, setSt] = useState({ id: '', n: 0 }); const [play, setPlay] = useState(false);
  /* 横の話が呼んだときは、その時代まで */ const told = telling(s); const age = told ? Math.min(+s.taleAt || 0, ages.length - 1) : -1; const i = told ? steps.findLastIndex((x) => x.age <= age) : Math.min(st.id === c.id ? st.n : kept.get(c.id) ?? 0, steps.length - 1), now = steps[i];
  const turn = (n: number) => { kept.set(c.id, n); setSt({ id: c.id, n }); }; const { wind, go } = useWind(box, c.id, i, turn, { off: told }); const pass = useRef(go); pass.current = go;
  useEffect(() => { setPlay(false); }, [c.id, told]);
  useEffect(() => { if (!play) return; if (i >= steps.length - 1) { setPlay(false); return; } const t = setTimeout(() => pass.current(i + 1), 2200); return () => clearTimeout(t); }, [play, i, steps]);
  useEffect(() => { const e = strip.current; if (e && e.scrollWidth > e.clientWidth) e.scrollTo({ left: ((i + 0.5) / steps.length) * e.scrollWidth - e.clientWidth / 2, behavior: 'smooth' }); }, [i, steps]);
  const routes = useMemo<MapRoute[]>(() => { const on = (x: Step) => (told ? x.age === age : x === now); return steps.slice(0, i + 1).flatMap((x) => [x.r, ...x.kids].flatMap((route) => (route ? [{ route, state: on(x) ? ('hl' as const) : ('ghost' as const) }] : []))); }, [steps, i, told, age]); // eslint-disable-line
  const hard = useMemo(() => { const own = new Set(landOf(rs).filter((r) => r.mode !== 'river_boat').map((r) => r.id)); return terrainCases.filter((b) => ['river', 'pass', 'strait', 'crossing'].includes(b.type) && b.steps.some((x) => x.routeIds.some((r) => own.has(r)))); }, [rs]); const pins = hard.flatMap((b) => (b.pass ? [{ name: b.pass.name, at: b.pass.at }] : b.pins.slice(0, 1)).map((p) => ({ ...p, id: b.id })));
  const tales = corStories.filter((x) => x.cor === c.id);
  const jump = (r: Route) => d({ t: 'jump', routeIds: [r.id], label: r.name }); const call = (n: number) => { setPlay(false); go(n); };
  useWayMap({ label: `${ages[now.age][0]}の${c.name}の地図`, routes, drawKey: c.id + i, hide: pins.map((p) => p.name).join('、'), onRoute: (id) => jump(routeById.get(id)!) }, [routes]);
  return <><Hards list={pins} go={(id) => d({ t: 'pick', key: 'terr', id, tab: 'terr' })} />
    {!now.r && <Over><p className="cor-none">{ages[now.age][0]}の線は、地図にない</p></Over>}
    <Side><article className="case-card" ref={box} onScroll={wind} tabIndex={-1}><p className="case-lead"><Rich text={c.terrain} /></p>
      <div data-wd-all>{ages.map(([l, , key], k) => <section key={l} className="wy-g"><h3 className={k === now.age ? 'on' : undefined}>{l}</h3><ol className="steps pl-t wy-t">{steps.map((x, j) => { const r = x.r, t = r && when(r); if (x.age !== k) return null;
        return <li key={j} data-wd className={j === i ? 'on' : j < i ? 'past' : undefined}>
          {r ? <div className="wy-r"><button aria-current={j === i ? 'step' : undefined} onClick={() => call(j)}>{t && <time>{t}</time>}<b><i style={{ background: modeById[r.mode].color }} />{r.name}</b></button><button className="wy-m" title="地図の画面で見る" aria-label={`${r.name}を、地図の画面で見る`} onClick={() => jump(r)}><MapIcon size={17} /></button></div> : null}
          <p><Rich text={r ? r.problemSolved + r.historicalSignificance : c[key]} /></p>
          {x.kids.length > 0 && <p className="wy-k">{x.kids.map((q) => <button key={q.id} className="mini-btn" onClick={() => jump(q)}>{q.name.replace(/^.*（|）$/g, '')}</button>)}</p>}
          {r && tales.filter((q) => q.at === r.id && !q.told).map((q) => <Story key={q.title} x={q} />)}
          {r && column[r.id] && <button className="wy-c" onClick={() => d({ t: 'tale', id: column[r.id], step: 0 })}><small>コラム</small>{defs[column[r.id]].open.title}<ArrowRight size={16} /></button>}</li>; })}</ol></section>)}</div>
      <div className="wy-end">{hard.length > 0 && <section className="cor-hard"><h3>この道で越えた地形</h3><p>{hard.map((b) => <button key={b.id} className="mini-btn" onClick={() => d({ t: 'pick', key: 'terr', id: b.id, tab: 'terr' })}>{b.name}</button>)}</p></section>}
        <section className="cor-hard"><button className="mini-btn" onClick={() => d({ t: 'jump', routeIds: c.routeIds, label: `${c.name}（古代→現代）` })}><MapIcon size={14} />全部の線を地図の画面で見る</button></section>
        <Sources ids={[...c.sourceIds, ...rs.flatMap((r) => r.sourceIds), ...tales.filter((x) => !x.told).flatMap((x) => x.sourceIds), 'SRC-39h']} /></div><div className="wd-pad" aria-hidden="true" /></article></Side>
    <Foot><RoadProfile cor={c.id} year={now.y} fresh={steps[i - 1]?.y ?? 0} /><div className="wf cor-act"><button className="btn wf-go" aria-label={play ? '止める' : '古い順に重ねる'} onClick={() => { if (!play) { if (i >= steps.length - 1) go(0); d({ t: 'did', id: 'cor' }); } setPlay(!play); }}>{play ? <Pause size={20} /> : <Play size={20} />}<span>{play ? '止める' : '古い順に重ねる'}</span></button>
      <div className="jn-strip" ref={strip}><div className="jn-track ag-track">{steps.map((x, j) => <button key={j} tabIndex={-1} style={{ left: ((j + 0.5) / steps.length) * 100 + '%' }} className={j === i ? 'on' : j < i ? 'past' : ''} onClick={() => call(j)} aria-label={x.r?.name ?? ages[x.age][0]} title={x.r?.name} />)}{ages.map(([l], k) => { const f = steps.findIndex((x) => x.age === k), n = steps.filter((x) => x.age === k).length; return <button key={l} tabIndex={-1} className={`ag-p${k === now.age ? ' on' : ''}`} style={{ left: (f / steps.length) * 100 + '%', width: (n / steps.length) * 100 + '%' }} onClick={() => call(f)}>{l}</button>; })}</div></div></div></Foot></>;
}
