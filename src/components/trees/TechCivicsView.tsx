import { select } from 'd3-selection';
import 'd3-transition';
import { zoom, zoomIdentity, type ZoomBehavior } from 'd3-zoom';
import { Anchor, Building2, Cable, Car, Castle, Container, Drill, Footprints, Gavel, Landmark, Layers, Map as MapIcon, Milestone, Pickaxe, Plane, Sailboat, Scale, ScrollText, Ship, Signpost, Split, TrainFront, TrainTrack, Waves, X } from 'lucide-react';
import { useEffect, useMemo, useRef } from 'react';
import { actorLabel, civicById, civicsTree } from '../../data/civicsTree';
import { eras } from '../../data/eras';
import { modeById, modes } from '../../data/modes';
import { routeById } from '../../data/routes';
import { treeSay } from '../../data/treeSay';
import { techById, techTree } from '../../data/techTree';
import { useStore } from '../../lib/store';
import type { CivicNode, EraId, TechNode, TransportMode } from '../../types/atlas';
import { Rich, Sources } from '../Rich';
import { useMobile } from '../map/StrategyMap';
const CW = 284, NW = 248, NH = 112, RH = 122, TOP = 84, GAP = 54, LEFT = 14; type P = { x: number; y: number }; type I = typeof Anchor;
/** 段。線が関係のないカードの下を通らないように並べてある */
const row: Record<string, number> = { tech_ekisei: 0, tech_rail_narrow: 0, tech_shinkansen: 0, tech_subsea_bridge: 0, tech_river_eng: 1, tech_expressway: 1, tech_shield_deep: 1, tech_kitamae: 2, tech_container_jet: 2, civ_ritsuryo: 0, civ_bakufu: 0, civ_meiji_road: 0, civ_nexco: 0, civ_strategic_port: 0, civ_rail_law: 1, civ_shinkansen_law: 1, civ_deep_act: 1, civ_jnr_reform: 2 };
const CIV = TOP + RH * 3 + GAP; const pos = new Map<string, P>([...techTree, ...civicsTree].map((n) => [n.id, { x: LEFT + (n.tier - 1) * CW, y: ('actorType' in n ? CIV : TOP) + row[n.id] * RH }])); const W = LEFT * 2 + CW * 6 - (CW - NW), H = CIV + RH * 3 - 6;
/** カードの絵と短い名前。正式な名前は、押すと出る */
const face: Record<string, [I, string]> = { tech_ekisei: [Milestone, '官道と駅家'], tech_river_eng: [Waves, '川の付け替えと築堤'], tech_kitamae: [Sailboat, '弁才船と買い積み'], tech_rail_narrow: [TrainTrack, '鉄道と長いトンネル'], tech_shinkansen: [TrainFront, '新幹線の技術'], tech_expressway: [Car, '高速道路の設計'], tech_subsea_bridge: [Cable, '海底トンネルと大きな吊橋'], tech_shield_deep: [Drill, '都市の地下を掘る'], tech_container_jet: [Container, '大水深の港とジェット機'], civ_ritsuryo: [ScrollText, '律令制の駅制'], civ_bakufu: [Castle, '幕府の宿駅と関所'], civ_meiji_road: [Signpost, '国道の制定'], civ_rail_law: [Landmark, '鉄道国有法と私鉄'], civ_shinkansen_law: [Scale, '全国新幹線鉄道整備法'], civ_jnr_reform: [Split, '国鉄の分割民営化'], civ_deep_act: [Layers, '大深度地下使用法'], civ_nexco: [Building2, '道路公団の民営化'], civ_strategic_port: [Anchor, '国際コンテナ戦略港湾'] };
/** 開く交通手段の小さな印。色は地図の線と同じ */
const badge: Record<TransportMode, I> = { ancient_road: Footprints, edo_road: Footprints, river_boat: Waves, sea_route: Ship, national_road: Signpost, conventional: TrainTrack, shinkansen: TrainFront, expressway: Car, air: Plane };
const opens = new Map([...techTree, ...civicsTree].map((n) => [n.id, modes.filter((m) => n.unlockedRouteIds.some((r) => routeById.get(r)!.mode === m.id))]));
const all = new Map<string, TechNode | CivicNode>([...techById, ...civicById]);
const up = (id: string, s = new Set<string>()): Set<string> => { all.get(id)!.prerequisites.forEach((p) => { if (!s.has(p)) { s.add(p); up(p, s); } }); return s; };
const kids = (id: string) => [...all.values()].filter((n) => n.prerequisites.includes(id)).map((n) => n.id);
const down = (id: string, s = new Set<string>()): Set<string> => { kids(id).forEach((k) => { if (!s.has(k)) { s.add(k); down(k, s); } }); return s; };
export function TechCivicsView() {
  const { s, d } = useStore(); const mobile = useMobile(); const sel = s.treeSel; const selRef = useRef(sel); selRef.current = sel; const wrap = useRef<HTMLDivElement>(null), board = useRef<HTMLDivElement>(null), zb = useRef<ZoomBehavior<HTMLDivElement, unknown>>(null);
  const rel = useMemo(() => { if (!sel) return null; const u = up(sel), w = down(sel); const n = all.get(sel)!; const cross = 'linkedTechIds' in n ? n.linkedTechIds : civicsTree.filter((c) => c.linkedTechIds.includes(sel)).map((c) => c.id); return { u, w, cross: new Set(cross) }; }, [sel]);
  const fit = (ms = 0) => { const el = wrap.current!; const w = el.clientWidth, h = el.clientHeight; if (!w || !zb.current) return; const cur = selRef.current; const k = mobile ? 0.78 : Math.max(cur ? 0.84 : 0, Math.min(w / W, h / H, 1.25) * 0.985); const p = cur ? pos.get(cur)! : null; const clamp = (v: number, len: number, size: number) => (len * k <= size ? (size - len * k) / 2 : Math.min(4, Math.max(size - len * k - 4, v))); const t = zoomIdentity.translate(clamp(p ? w / 2 - (p.x + NW / 2) * k : 4, W, w), clamp(p ? h / 2 - (p.y + NH / 2) * k : 4, H, h)).scale(k); const q = select(el); if (ms) q.transition().duration(ms).call(zb.current.transform, t); else q.call(zb.current.transform, t); };
  useEffect(() => { const el = wrap.current!; const z = zoom<HTMLDivElement, unknown>().scaleExtent([0.4, 2.2]).clickDistance(5).on('zoom', (e) => { board.current!.style.transform = `translate(${e.transform.x}px,${e.transform.y}px) scale(${e.transform.k})`; }); zb.current = z; select(el).call(z).on('dblclick.zoom', null); fit(); const ro = new ResizeObserver(() => fit()); ro.observe(el); return () => { ro.disconnect(); select(el).interrupt().on('.zoom', null); }; }, [mobile]); // eslint-disable-line
  useEffect(() => { if (sel) fit(300); }, [sel]); // eslint-disable-line
  const by = (f: number) => { if (wrap.current && zb.current) select(wrap.current).transition().duration(200).call(zb.current.scaleBy, f); };
  const cls = (id: string) => (!rel ? '' : id === sel ? ' on' : rel.u.has(id) ? ' up' : rel.w.has(id) ? ' down' : rel.cross.has(id) ? ' cross' : ' off');
  const edges = [...all.values()].flatMap((n) => n.prerequisites.map((p) => ({ a: p, b: n.id })));
  /** 右の端から左の端へ、直角に曲がってつなぐ。同じ時代のものどうしは、上から下へ */
  const curve = (a: P, b: P) => { if (a.x === b.x) return `M${a.x + 30},${a.y + NH}V${b.y}`; const x1 = a.x + NW, y1 = a.y + NH / 2, x2 = b.x, y2 = b.y + NH / 2; return y1 === y2 ? `M${x1},${y1}H${x2}` : `M${x1},${y1}H${x2 - 18}V${y2}H${x2}`; };
  return <div className={`treeview${sel ? ' has-sel' : ''}`}>
    <div className="tree-wrap" ref={wrap} onClick={(e) => { if (!(e.target as HTMLElement).closest('button')) d({ t: 'tree', id: null }); }}>
      <div className="tree-board" ref={board} style={{ width: W, height: H }}>
        {eras.map((e) => <div key={e.id} className="tier" style={{ left: LEFT + (e.id - 1) * CW - 10, width: NW + 20, height: H }}><b>{e.id}</b>{e.short}</div>)}
        <h2 className="tree-h t" style={{ top: TOP - 44 }}><Pickaxe size={17} />技術<small>地形をどう越えたか</small></h2><h2 className="tree-h c" style={{ top: CIV - 44 }}><Gavel size={17} />制度<small>誰が、どの決まりとお金で実現したか</small></h2>
        <svg width={W} height={H} aria-hidden>{edges.map(({ a, b }) => { const lit = rel && ((b === sel || rel.u.has(b)) && rel.u.has(a) ? 'up' : (a === sel || rel.w.has(a)) && rel.w.has(b) ? 'down' : ''); return <path key={a + b} d={curve(pos.get(a)!, pos.get(b)!)} className={`edge ${a.startsWith('civ') ? 'c' : 't'} ${lit || (rel ? 'off' : '')}`} />; })}
          {rel && sel && [...rel.cross].map((c) => { const [a, b] = [pos.get(sel)!, pos.get(c)!]; const [t, u] = a.y < b.y ? [a, b] : [b, a]; return <path key={c} className="edge cross" d={`M${t.x + NW - 40},${t.y + NH}C${t.x + NW - 40},${t.y + NH + 60} ${u.x + NW - 40},${u.y - 60} ${u.x + NW - 40},${u.y}`} />; })}</svg>
        {[...techTree, ...civicsTree].map((n) => { const p = pos.get(n.id)!; const civ = 'actorType' in n; const [Icon, name] = face[n.id]; return <button key={n.id} data-tree={n.id} className={`tnode ${civ ? 'civ' : 'tech'}${cls(n.id)}`} style={{ left: p.x, top: p.y, width: NW, height: NH }} aria-pressed={sel === n.id} onClick={() => d({ t: 'tree', id: sel === n.id ? null : n.id })}><i className="tn-i"><Icon size={18} /></i><strong>{name}</strong><p>{treeSay[n.id]}</p><small>{civ ? n.year.replace(/（.*?）/g, '') : n.verifiedExamples[0].match(/\d{4}(〜\d{4})?年|7世紀/)?.[0] ?? eras[n.tier - 1].periodLabel}</small><span className="tn-o">{opens.get(n.id)!.map((m) => { const B = badge[m.id]; return <i key={m.id} title={m.label} style={{ background: m.color }}><B size={13} /></i>; })}</span></button>; })}
      </div>
      <div className="zoomer" role="group" aria-label="拡大・縮小"><button onClick={() => by(1.3)} aria-label="拡大">＋</button><button onClick={() => by(1 / 1.3)} aria-label="縮小">−</button><button onClick={() => fit(300)} aria-label="全体を表示">⟲</button></div>
      {!sel && <ul className="tree-key" aria-label="開く交通手段の印"><li>開くもの</li>{modes.filter((m) => m.id !== 'ancient_road').map((m) => { const B = badge[m.id]; return <li key={m.id}><i style={{ background: m.color }}><B size={12} /></i>{m.short === '街道' ? '官道・街道' : m.short}</li>; })}</ul>}
    </div>
    {sel && <TreeDetail id={sel} />}
  </div>;
}
function TreeDetail({ id }: { id: string }) {
  const { d } = useStore(); const n = all.get(id)!; const civ = 'actorType' in n; const rs = n.unlockedRouteIds.map((r) => routeById.get(r)!); const link = (ids: string[]) => <div className="pills">{ids.map((x) => <button key={x} onClick={() => d({ t: 'tree', id: x })}>{all.get(x)!.name}</button>)}</div>;
  const text = civ ? [n.name, n.year, n.whatItEnabled].join(' ') : [n.overcameTerrain, ...n.verifiedExamples].join(' '); const next = kids(id); const cross = civ ? n.linkedTechIds : civicsTree.filter((c) => c.linkedTechIds.includes(id)).map((c) => c.id);
  const show = () => { const same = rs.filter((r) => r.eraId === n.tier && !r.status); const use = same.length ? same : rs; d({ t: 'jump', routeIds: use.map((r) => r.id), label: n.name, era: Math.max(...use.map((r) => r.eraId)) as EraId }); };
  return <aside className="tree-detail" aria-label="選んだ項目の詳細"><button className="drawer-x dark" onClick={() => d({ t: 'tree', id: null })} aria-label="詳細を閉じる"><X size={18} /></button>
    <p className="td-k">{eras[n.tier - 1].short}・{civ ? actorLabel[n.actorType] : '技術'}</p><h2>{n.name}</h2>
    {rs.length > 0 ? <button className="btn wide" data-jump onClick={show}><MapIcon size={16} />地図でこの路線を見る</button> : <><button className="btn wide" data-jump onClick={() => { d({ t: 'clearHighlight' }); d({ t: 'era', era: n.tier as EraId }); d({ t: 'tab', tab: 'map' }); }}><MapIcon size={16} />この時代の地図を見る</button></>}
    {civ ? <><h3>何を可能にしたか</h3><p><Rich text={n.whatItEnabled} era={n.tier} /></p></> : <><h3>突破した地形と制約</h3><p><Rich text={n.overcameTerrain} era={n.tier} /></p><h3>代表例</h3><p><Rich text={n.verifiedExamples[0]} era={n.tier} /></p></>}
    <Sources ids={n.sourceIds} text={text} />
    <h3>前提</h3>{n.prerequisites.length ? link(n.prerequisites) : <p className="td-none">なし</p>}
    {next.length > 0 && <><h3>この先で開くもの</h3>{link(next)}</>}{cross.length > 0 && <><h3>{civ ? '支えた技術' : '支えた制度'}</h3>{link(cross)}</>}
    {rs.length > 0 && <><h3>開いた路線（{rs.length}）</h3><ul className="rlist">{rs.map((r) => <li key={r.id}><button onClick={() => d({ t: 'jump', routeIds: [r.id], label: r.name })}><i style={{ background: modeById[r.mode].ink }} />{r.name}<small>{eras[r.eraId - 1].short}</small></button></li>)}</ul></>}
  </aside>;
}
