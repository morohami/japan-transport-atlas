import { ArrowRight, Map as MapIcon, Pause, Play } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { terrainCases } from '../../data/terrainCases';
import { corridors } from '../../data/corridors';
import { corStories, type CorStory } from '../../data/corStories';
import { modeById } from '../../data/modes';
import { routeById } from '../../data/routes';
import { toXY } from '../../lib/geo';
import { since } from '../../lib/net';
import { telling, useStore } from '../../lib/store';
import type { LngLat, Route } from '../../types/atlas';
import { useView, type MapRoute } from '../map/AtlasMap';
import { Rich, Sources } from '../Rich';
import { Foot, Over, Side, useWayMap } from './wayFrame';
export type C = (typeof corridors)[number]; const ages: [string, (e: number) => boolean, 'ancient' | 'edo' | 'meiji' | 'modern'][] = [['古代', (e) => e === 1, 'ancient'], ['江戸時代', (e) => e === 2, 'edo'], ['明治〜戦前', (e) => e === 3, 'meiji'], ['高度成長〜現代', (e) => e >= 4, 'modern']];
export const linesOf = (c: C) => c.routeIds.map((r) => routeById.get(r)!).filter((r) => r.mode !== 'air');
/** 陸の線があれば、その範囲に合わせる（船の線は長くはみ出すため） */
export const landOf = (rs: Route[]) => { const l = rs.filter((r) => r.mode !== 'sea_route'); return l.length ? l : rs; };
/** 押すと開く話。数字のちがいは、棒の長さの比で見せる */
function Story({ x }: { x: CorStory }) { const max = Math.max(...(x.bars ?? []).map((b) => b[1]));
  return <details className="cor-tale"><summary>{x.title}</summary><p><Rich text={x.text} /></p>{x.bars && <ul className="bars">{x.bars.map(([l, v, t]) => <li key={l}><span>{l}</span><i style={{ width: `${(v / max) * 100}%` }} /><b>{t}</b></li>)}</ul>}</details>; }
/** 越えた難所。名前は点の上。隣の名前に当たるときは下、それでも当たれば点だけにする */
function Hards({ list, go }: { list: readonly { name: string; at: LngLat; id: string }[]; go: (id: string) => void }) {
  const v = useView(), put: number[][] = [];
  return <>{list.map((p) => { const [x, y] = toXY(p.at), a = x * v.k + v.x, b = y * v.k + v.y, w = p.name.length * 7.5; const dy = [-16, 26].find((q) => !put.some((o) => o[0] < a + w && o[2] > a - w && o[1] < b + q + 3 && o[3] > b + q - 14)); put.push([a - 9, b - 9, a + 9, b + 9]); if (dy) put.push([a - w, b + dy - 14, a + w, b + dy + 3]); return <g key={p.name} className="cor-pin" onClick={() => go(p.id)}><g transform={`translate(${x},${y})`} className="pin"><g className="unscale"><circle r={13} className="pin-halo" /><circle r={6} />{dy ? <text y={dy} textAnchor="middle">{p.name}</text> : <title>{p.name}</title>}</g></g></g>; })}</>;
}
/** 帯に書く時代の名前。狭い画面では、u の中を省く */
const short = (l: string) => (l === '明治〜戦前' ? <>明治<u>〜戦前</u></> : l === '高度成長〜現代' ? <><u>高度成長〜</u>現代</> : l);
/** 選んだ時代は、道筋を替えても残す */
let kept: number | null = null;
/** 1枚の地図の上で、時代を重ねていく */
export function CorridorView() {
  const { s, d } = useStore(); const list: readonly C[] = corridors; const c = list.find((x) => x.id === s.pick.cor) ?? list[0]; const rs = useMemo(() => linesOf(c), [c]);
  const by = useMemo(() => ages.map(([, ok]) => rs.filter((r) => ok(r.eraId))), [rs]); const [want, setWant] = useState(kept); const first = Math.max(0, by.findIndex((l) => l.length)); const i = want ?? first; const [play, setPlay] = useState(false); const set = (n: number) => { kept = n; setWant(n); };
  useEffect(() => { setPlay(false); }, [c.id]);
  /* 横の話が呼んだ時代を重ねる */ const told = telling(s); useEffect(() => { if (told) { setPlay(false); set(+s.taleAt); } }, [told, s.taleAt]);
  useEffect(() => { if (!play) return; const n = by.findIndex((l, j) => j > i && l.length); if (n < 0) { setPlay(false); return; } const t = setTimeout(() => set(n), 2200); return () => clearTimeout(t); }, [play, i, by]);
  const routes = useMemo<MapRoute[]>(() => [...by.slice(0, i).flat().map((route) => ({ route, state: 'ghost' as const })), ...[...by[i]].sort((a, b) => (since[a.id] ?? 0) - (since[b.id] ?? 0)).map((route, n) => ({ route, state: 'hl' as const, /* 開いた順に */ wait: n * Math.min(300, 1800 / by[i].length) }))], [by, i]);
  const hard = useMemo(() => { const own = new Set(landOf(rs).filter((r) => r.mode !== 'river_boat').map((r) => r.id)); return terrainCases.filter((b) => ['river', 'pass', 'strait', 'crossing'].includes(b.type) && b.steps.some((x) => x.routeIds.some((r) => own.has(r)))); }, [rs]); const pins = hard.flatMap((b) => (b.pass ? [{ name: b.pass.name, at: b.pass.at }] : b.pins.slice(0, 1)).map((p) => ({ ...p, id: b.id })));
  const tales = corStories.filter((x) => x.cor === c.id);
  const jump = (r: Route) => d({ t: 'jump', routeIds: [r.id], label: r.name });
  useWayMap({ label: `${ages[i][0]}の${c.name}の地図`, routes, drawKey: c.id + i, hide: pins.map((p) => p.name).join('、'), onRoute: (id) => jump(routeById.get(id)!) }, [routes]);
  return <><Hards list={pins} go={(id) => d({ t: 'pick', key: 'terr', id, tab: 'terr' })} />
    {!by[i].length && <Over><p className="cor-none">{ages[i][0]}の線は、地図にない</p></Over>}
    <Side><article className="case-card"><p className="case-lead"><Rich text={c.terrain} /></p>
      <div className="cor-act"><button className="mini-btn" onClick={() => d({ t: 'jump', routeIds: c.routeIds, label: `${c.name}（古代→現代）` })}><MapIcon size={14} />地図の画面で見る</button></div>
      <ol className="steps">{ages.map(([l, , key], j) => <li key={key} className={j === i ? 'on' : ''}>{j === i ? <div className="st-open"><span>{l}</span><b><Rich text={c[key]} era={j === 0 ? 1 : undefined} /></b></div> : <button onClick={() => { setPlay(false); set(j); }}><span>{l}</span><b>{c[key]}</b></button>}
        {j === i && by[j].length > 0 && <div><ul className="legend">{by[j].filter((r) => !r.branch).map((r) => <li key={r.id}><button className="lg" onClick={() => jump(r)}><i style={{ background: modeById[r.mode].ink }} />{r.name}{r.openedYear && <small>{r.openedYear.replace(/（.*/, '')}</small>}<ArrowRight size={13} /></button></li>)}</ul>{by[j].some((r) => r.branch) && <p className="cor-br">{by[j].map((r) => r.branch && <button key={r.id} className="mini-btn" onClick={() => jump(r)}>{r.name.replace(/^.*（|）$/g, '')}</button>)}</p>}</div>}</li>)}</ol>
      {tales.length > 0 && <section className="cor-tales"><h3>この道の話</h3>{tales.map((x) => <Story key={x.title} x={x} />)}</section>}
      {hard.length > 0 && <section className="cor-hard"><h3>この道で越えた地形</h3><p>{hard.map((b) => <button key={b.id} className="mini-btn" onClick={() => d({ t: 'pick', key: 'terr', id: b.id, tab: 'terr' })}>{b.name}</button>)}</p></section>}
      <Sources ids={[...c.sourceIds, ...tales.flatMap((x) => x.sourceIds)]} /></article></Side>
    <Foot><div className="wf cor-act"><button className="btn wf-go" aria-label={play ? '止める' : '古い順に重ねる'} onClick={() => { if (!play) { set(first); d({ t: 'did', id: 'cor' }); } setPlay(!play); }}>{play ? <Pause size={20} /> : <Play size={20} />}<span>{play ? '止める' : '古い順に重ねる'}</span></button>
      <ol className="wf-ages" style={{ '--at': i / (ages.length - 1) } as React.CSSProperties}>{ages.map(([l, , key], j) => <li key={key}><button aria-pressed={j === i} className={`${j < i ? 'past' : ''}${by[j].length ? '' : ' none'}`} aria-label={l} onClick={() => { setPlay(false); set(j); }}>{short(l)}</button></li>)}</ol></div></Foot></>;
}
