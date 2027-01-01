import { ArrowRight, Map as MapIcon, Pause, Play } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { terrainCases } from '../../data/terrainCases';
import { corridors } from '../../data/corridors';
import { corStories, type CorStory } from '../../data/corStories';
import { modeById } from '../../data/modes';
import { routeById } from '../../data/routes';
import { boxOf, landPath, routePath, toXY } from '../../lib/geo';
import { since } from '../../lib/net';
import { useStore } from '../../lib/store';
import type { Route } from '../../types/atlas';
import { AtlasMap, Pin, type MapRoute } from '../map/AtlasMap';
import { Rich, SourceBadge } from '../Rich';
type C = (typeof corridors)[number]; const ages: [string, (e: number) => boolean, 'ancient' | 'edo' | 'meiji' | 'modern'][] = [['古代', (e) => e === 1, 'ancient'], ['江戸', (e) => e === 2, 'edo'], ['明治〜戦前', (e) => e === 3, 'meiji'], ['高度成長〜現代', (e) => e >= 4, 'modern']];
const linesOf = (c: C) => c.routeIds.map((r) => routeById.get(r)!).filter((r) => r.mode !== 'air');
/** 陸の線があれば、その範囲に合わせる（船の線は長くはみ出すため） */
const landOf = (rs: Route[]) => { const l = rs.filter((r) => r.mode !== 'sea_route'); return l.length ? l : rs; };
const TW = 96, TH = 60;
const thumbs = (corridors as readonly C[]).map((c) => { const l = landOf(linesOf(c)); const b = boxOf(l.flatMap((r) => [...r.coordinates])); const [x0, y0] = toXY([b[0], b[3]]), [x1, y1] = toXY([b[2], b[1]]); const k = Math.min((TW - 16) / (x1 - x0), (TH - 16) / (y1 - y0)); const w = TW / k, h = TH / k; return { id: c.id, name: c.name.replace(/（.*/, ''), vb: `${(x0 + x1 - w) / 2} ${(y0 + y1 - h) / 2} ${w} ${h}`, d: l.map(routePath) }; });
/** 押すと開く話。数字のちがいは、棒の長さの比で見せる */
function Story({ x }: { x: CorStory }) { const max = Math.max(...(x.bars ?? []).map((b) => b[1]));
  return <details className="story"><summary>{x.title}</summary><p><Rich text={x.text} /></p>{x.bars && <ul className="bars">{x.bars.map(([l, v, t]) => <li key={l}><span>{l}</span><i style={{ width: `${(v / max) * 100}%` }} /><b>{t}</b></li>)}</ul>}<p className="src-row">{x.sourceIds.map((id) => <SourceBadge key={id} id={id} />)}</p></details>; }
/** 選んだ時代は、道筋を替えても残す */
let kept: number | null = null;
/** 道筋を形で選び、1枚の地図の上で時代を重ねていく */
export function CorridorView() {
  const { s, d } = useStore(); const list: readonly C[] = corridors; const c = list.find((x) => x.id === s.pick.cor) ?? list[0]; const rs = useMemo(() => linesOf(c), [c]);
  const by = useMemo(() => ages.map(([, ok]) => rs.filter((r) => ok(r.eraId))), [rs]); const [want, setWant] = useState(kept); const first = Math.max(0, by.findIndex((l) => l.length)); const i = want ?? first; const [play, setPlay] = useState(false); const set = (n: number) => { kept = n; setWant(n); };
  useEffect(() => { setPlay(false); }, [c.id]);
  useEffect(() => { if (!play) return; const n = by.findIndex((l, j) => j > i && l.length); if (n < 0) { setPlay(false); return; } const t = setTimeout(() => set(n), 2200); return () => clearTimeout(t); }, [play, i, by]);
  const routes = useMemo<MapRoute[]>(() => [...by.slice(0, i).flat().map((route) => ({ route, state: 'ghost' as const })), ...[...by[i]].sort((a, b) => (since[a.id] ?? 0) - (since[b.id] ?? 0)).map((route, n) => ({ route, state: 'hl' as const, /* 開いた順に */ wait: n * Math.min(300, 1800 / by[i].length) }))], [by, i]);
  const hard = useMemo(() => { const own = new Set(landOf(rs).filter((r) => r.mode !== 'river_boat').map((r) => r.id)); return terrainCases.filter((b) => ['river', 'pass', 'strait', 'crossing'].includes(b.type) && b.steps.some((x) => x.routeIds.some((r) => own.has(r)))); }, [rs]); const pins = hard.flatMap((b) => (b.pass ? [{ name: b.pass.name, at: b.pass.at }] : b.pins.slice(0, 1)).map((p) => ({ ...p, id: b.id })));
  const tales = corStories.filter((x) => x.cor === c.id);
  const jump = (r: Route) => d({ t: 'jump', routeIds: [r.id], label: r.name }); const strip = useRef<HTMLUListElement>(null);
  useEffect(() => { const e = strip.current, b = e?.querySelector<HTMLElement>('[aria-pressed=true]'); if (e && b && e.scrollWidth > e.clientWidth) e.scrollTo({ left: b.offsetLeft - (e.clientWidth - b.offsetWidth) / 2, behavior: 'smooth' }); }, [c.id]);
  return <div className="cor"><svg width={0} height={0} aria-hidden className="cor-defs"><defs><path id="cor-land" d={landPath} /></defs></svg>
    <ul className="cor-strip" ref={strip} aria-label="道筋を選ぶ">{thumbs.map((t) => <li key={t.id}><button aria-pressed={t.id === c.id} onClick={() => d({ t: 'pick', key: 'cor', id: t.id })}><svg viewBox={t.vb} aria-hidden><use href="#cor-land" />{t.d.map((p, j) => <path key={j} d={p} />)}</svg><b>{t.name}</b></button></li>)}</ul>
    <div className="cor-map"><AtlasMap label={`${ages[i][0]}の${c.name}の地図`} routes={routes} box={boxOf(landOf(rs).flatMap((r) => [...r.coordinates]))} fitKey={c.id} drawKey={c.id + i} hide={pins.map((p) => p.name).join('、')} onRoute={(id) => jump(routeById.get(id)!)}>{pins.map((p) => <g key={p.name} className="cor-pin" onClick={() => d({ t: 'pick', key: 'terr', id: p.id, tab: 'terr' })}><Pin at={p.at} name={p.name} /></g>)}</AtlasMap>
      {!by[i].length && <p className="cor-none">{ages[i][0]}の線は、地図にない</p>}</div>
    <article className="case-card"><h2>{c.name}</h2><p className="case-lead"><Rich text={c.terrain} /></p>
      <div className="cor-act"><button className="btn" onClick={() => { if (!play) set(first); setPlay(!play); }}>{play ? <Pause size={16} /> : <Play size={16} />}{play ? '止める' : '古い順に重ねる'}</button><button className="mini-btn" onClick={() => d({ t: 'jump', routeIds: c.routeIds, label: `${c.name}（古代→現代）` })}><MapIcon size={14} />地図の画面で見る</button></div>
      <ol className="steps">{ages.map(([l, , key], j) => <li key={key} className={j === i ? 'on' : ''}>{j === i ? <div className="st-open"><span>{l}</span><b><Rich text={c[key]} era={j === 0 ? 1 : undefined} /></b></div> : <button onClick={() => { setPlay(false); set(j); }}><span>{l}</span><b>{c[key]}</b></button>}
        {j === i && by[j].length > 0 && <div><ul className="legend">{by[j].filter((r) => !r.branch).map((r) => <li key={r.id}><button className="lg" onClick={() => jump(r)}><i style={{ background: modeById[r.mode].ink }} />{r.name}{r.openedYear && <small>{r.openedYear.replace(/（.*/, '')}</small>}<ArrowRight size={13} /></button></li>)}</ul>{by[j].some((r) => r.branch) && <p className="cor-br">{by[j].map((r) => r.branch && <button key={r.id} className="mini-btn" onClick={() => jump(r)}>{r.name.replace(/^.*（|）$/g, '')}</button>)}</p>}</div>}</li>)}</ol>
      {tales.length > 0 && <section className="cor-tales"><h3>この道の話</h3>{tales.map((x) => <Story key={x.title} x={x} />)}</section>}
      {hard.length > 0 && <section className="cor-hard"><h3>この道で越えた地形</h3><p>{hard.map((b) => <button key={b.id} className="mini-btn" onClick={() => d({ t: 'pick', key: 'terr', id: b.id, tab: 'terr' })}>{b.name}</button>)}</p></section>}
      <details className="cor-src"><summary>この道筋の出典 {c.sourceIds.length}件</summary><p className="src-row">{c.sourceIds.map((x) => <SourceBadge key={x} id={x} />)}</p></details></article></div>;
}
