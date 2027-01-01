import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { ArrowRight, Map as MapIcon } from 'lucide-react';
import { civicById, civicsTree } from '../../data/civicsTree';
import { modeById } from '../../data/modes';
import { places } from '../../data/places';
import { routeById, routes } from '../../data/routes';
import { techById, techTree } from '../../data/techTree';
import { treeTale } from '../../data/treeStory';
import { boxOf, coastPath, landPath, routePath, scaleBoxes, toXY, useRealGeo, type Box } from '../../lib/geo';
import { useStore } from '../../lib/store';
import type { CivicNode, EraId, LngLat, Route, TechNode } from '../../types/atlas';
import { Rich, Sources } from '../Rich';
import { face } from './treeFace';

export type TreeNode = TechNode | CivicNode;
export const all = new Map<string, TreeNode>([...techById, ...civicById]);
export const isCiv = (id: string) => id.startsWith('civ');
export const kids = (id: string) => [...all.values()].filter((n) => n.prerequisites.includes(id)).map((n) => n.id);
export const up = (id: string, s = new Set<string>()): Set<string> => { all.get(id)!.prerequisites.forEach((p) => { if (!s.has(p)) { s.add(p); up(p, s); } }); return s; };
export const down = (id: string, s = new Set<string>()): Set<string> => { kids(id).forEach((k) => { if (!s.has(k)) { s.add(k); down(k, s); } }); return s; };
export const partners = (id: string): string[] => { const n = all.get(id)!; return 'linkedTechIds' in n ? n.linkedTechIds : civicsTree.filter((c) => c.linkedTechIds.includes(id)).map((c) => c.id); };
export const order = [...techTree, ...civicsTree].map((n, i) => ({ id: n.id, k: n.tier * 100 + i })).sort((a, b) => a.k - b.k).map((x) => x.id);
/** この項目が開いた道。同じ時代のものがあれば、それだけ */
export const opened = (id: string): Route[] => { const n = all.get(id)!; const rs = n.unlockedRouteIds.map((r) => routeById.get(r)!).filter((r) => !r.status); const same = rs.filter((r) => r.eraId === n.tier); return same.length ? same : rs; };

const pad = ([a, b, c, d]: Box, min: number): Box => { const w = Math.max((c - a) * 1.24, min), h = Math.max((d - b) * 1.24, min * 0.8), x = (a + c) / 2, y = (b + d) / 2; return [x - w / 2, y - h / 2, x + w / 2, y + h / 2]; };
/** 小さな日本地図。時代だけなら、それまでの道を淡く、その時代の道を明るく。項目を選ぶと、その項目が開いた道だけを、端から引く */
export function RoadMap({ era, id, near = false, bare = false }: { era: EraId; id?: string | null; near?: boolean; /** 背景に敷く。地名も、ほかの道も出さない */ bare?: boolean }) {
  useRealGeo(true); const clip = useId(), svg = useRef<SVGSVGElement>(null), { w, h } = useSize(svg);
  const mine = useMemo(() => (id ? opened(id) : []), [id]);
  const box = useMemo<Box>(() => (near && mine.length ? pad(boxOf(mine.flatMap((r) => r.coordinates)), 1.1) : scaleBoxes.national), [near, mine]);
  const [x0, y1] = toXY([box[0], box[1]] as LngLat), [x1, y0] = toXY([box[2], box[3]] as LngLat);
  const past = routes.filter((r) => !r.status && !r.metro && r.eraId < era), now = routes.filter((r) => !r.status && !r.metro && r.eraId === era);
  const pins = (!bare && id && treeTale[id]?.pins) || [];
  return <svg ref={svg} className="tk-map" viewBox={`${x0} ${y0} ${x1 - x0} ${y1 - y0}`} preserveAspectRatio="xMidYMid meet" aria-hidden>
    <defs><clipPath id={clip}><rect x={x0 - 400} y={y0 - 400} width={x1 - x0 + 800} height={y1 - y0 + 800} /></clipPath></defs>
    <g clipPath={`url(#${clip})`}><path d={landPath} className="tk-land" /><path d={coastPath} className="tk-coast" />
      {!bare && <g className={id ? 'tk-old tk-dim' : 'tk-old'}>{past.map((r) => <path key={r.id} d={routePath(r)} />)}{id && now.map((r) => <path key={r.id} d={routePath(r)} />)}</g>}
      {!id && !bare && now.map((r) => <path key={r.id} className="tk-now" d={routePath(r)} stroke={modeById[r.mode].color} />)}
      <g key={id ?? 'none'}>{mine.map((r, i) => <path key={r.id} className="tk-new" pathLength={1} d={routePath(r)} stroke={modeById[r.mode].color} style={{ animationDelay: `${Math.min(i * 60, 700)}ms` }} />)}</g></g>
    {pins.map((p) => { const [x, y] = toXY(places[p]), u = h ? Math.max((x1 - x0) / w, (y1 - y0) / h) : 0; const left = pins.some((o) => { const [a, b] = toXY(places[o]); return a > x && (a - x) / u < 80 && Math.abs(b - y) / u < 20; }); return <g key={p} transform={`translate(${x} ${y}) scale(${u})`}><circle r={4} className="tk-dot" /><text x={left ? -5 : 5} y={20} textAnchor={left ? 'end' : 'start'} className="tk-pin">{p}</text></g>; })}
  </svg>;
}
/** くらべる棒 */
const Versus = ({ vs }: { vs: NonNullable<(typeof treeTale)[string]['vs']> }) => { const max = Math.max(...vs.map((v) => v[1])); return <dl className="tk-vs">{vs.map(([name, n, shown], i) => <div key={name} className={i === vs.length - 1 ? 'hot' : ''}><dt>{name}</dt><dd><i style={{ width: `max(3px,calc((100% - var(--f)) * ${n / max}))` }} /><b>{shown}</b></dd></div>)}</dl>; };
/** 選んだ項目の話 */
export function TreeStory({ id }: { id: string }) {
  const { d } = useStore(); const n = all.get(id)!, t = treeTale[id]; const rs = n.unlockedRouteIds.map((r) => routeById.get(r)!);
  const show = () => (rs.length ? d({ t: 'jump', routeIds: opened(id).map((r) => r.id), label: n.name, era: n.tier }) : (d({ t: 'clearHighlight' }), d({ t: 'era', era: n.tier }), d({ t: 'tab', tab: 'map' })));
  const nx = t ? Object.keys(t.next ?? {}) : kids(id);
  return <article className={`tk-story ${isCiv(id) ? 'civ' : 'tech'}`} aria-label="選んだ項目の話">
    <header><p>{face[id][1]}{t && <small>{t.spark[0]} {t.spark[1]}</small>}</p><h2>{t?.q ?? n.name}</h2></header>
    {t && <div className="tk-fig"><p className="tk-big"><b className={t.big[0].length > 4 ? 'sm' : ''}>{t.big[0]}</b><i>{t.big[1]}</i><span>{t.big[2]}</span></p>{t.vs && <Versus vs={t.vs} />}</div>}
    {t && <div className="tk-beats"><section><h3>困りごと</h3><p><Rich text={t.trouble} era={n.tier} /></p></section><section><h3>解き方</h3><p><Rich text={t.how} era={n.tier} /></p></section><section><h3>残ったこと</h3><p><Rich text={t.left} era={n.tier} /></p></section></div>}
    <footer>{nx.map((k) => <button key={k} className={`tk-next ${isCiv(k) ? 'civ' : 'tech'}`} onClick={() => d({ t: 'tree', id: k })}>{t?.next?.[k] && <small>{t.next[k]}</small>}<b>{face[k][1]}<ArrowRight size={16} /></b></button>)}<button className="tk-go" data-jump onClick={show}><MapIcon size={15} />地図で見る</button><Sources ids={t?.ids ?? n.sourceIds} /></footer>
  </article>;
}
/** 盤の幅と高さ */
export function useSize<T extends Element>(ref: React.RefObject<T | null>) { const [z, set] = useState({ w: 0, h: 0 }); useEffect(() => { const e = ref.current!; const o = new ResizeObserver(() => set({ w: e.clientWidth, h: e.clientHeight })); o.observe(e); return () => o.disconnect(); }, [ref]); return z; }
