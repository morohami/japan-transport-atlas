import './plans.css';
import { X } from 'lucide-react';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { eras } from '../../data/eras';
import { modes } from '../../data/modes';
import { treeTale } from '../../data/treeStory';
import { telling, useStore } from '../../lib/store';
import type { EraId } from '../../types/atlas';
import { badge, face } from './treeFace';
import { all, down, isCiv, opened, order, partners, RoadMap, TreeStory, up, useSize } from './treeKit';

const sixEras = eras.slice(0, 6); type P = { x: number; y: number };
const marks = (id: string) => { const ms = new Set(opened(id).map((r) => r.mode)); return modes.filter((m) => ms.has(m.id)); };
/** 選んだ項目まで、何番目にたどり着くか。Civの「ここまで研究する」の番号にあたる */
const steps = (id: string) => { const u = up(id); return new Map([...order.filter((x) => u.has(x)), id].map((x, i) => [x, i + 1])); };
function useLit(sel: string | null) { return useMemo(() => { if (!sel) return null; return { up: steps(sel), down: down(sel), pair: new Set(partners(sel)) }; }, [sel]); }
type Lit = ReturnType<typeof useLit>; const look = (l: Lit, sel: string | null, id: string) => (!l ? '' : id === sel ? ' on' : l.up.has(id) ? ' was' : l.down.has(id) ? ' then' : l.pair.has(id) ? ' pair' : ' off');
const edges = [...all.values()].flatMap((n) => n.prerequisites.map((a) => ({ a, b: n.id })));
const edgeLook = (l: Lit, sel: string | null, a: string, b: string) => (!l ? '' : l.up.has(a) && l.up.has(b) ? ' was' : (a === sel || l.down.has(a)) && l.down.has(b) ? ' then' : ' off');

/* ── 案1：横へ進む盤 ── */
const row: Record<string, number> = { tech_ekisei: 0, tech_rail_narrow: 0, tech_shinkansen: 0, tech_subsea_bridge: 0, tech_river_eng: 1, tech_expressway: 1, tech_shield_deep: 1, tech_kitamae: 2, tech_container_jet: 2, civ_ritsuryo: 0, civ_bakufu: 0, civ_meiji_road: 0, civ_nexco: 0, civ_strategic_port: 0, civ_rail_law: 1, civ_shinkansen_law: 1, civ_deep_act: 1, civ_jnr_reform: 2 };
const CARD = 332, CH = 64, PITCH = 74, COL = 426, WIDE = 1090, PADL = 40;
export function TreeWide({ sel }: { sel: string | null }) {
  const { s, d } = useStore(), told = telling(s); const wrap = useRef<HTMLDivElement>(null); const { w, h } = useSize(wrap); const lit = useLit(sel); const tier = sel ? all.get(sel)!.tier : 0;
  const wide = Math.max(Math.min(WIDE, w - 110), 760); const width = (e: number) => (e === tier && !told ? wide : COL), left = (e: number) => PADL + sixEras.slice(0, e - 1).reduce((a, x) => a + width(x.id), 0); const W = left(7) + 20, H = Math.max(h, 848);
  const top = 20, mid = top + PITCH * 3, civ = H - 46 - PITCH * 3 + 10, at = (id: string): P => ({ x: left(all.get(id)!.tier), y: (isCiv(id) ? civ : top) + row[id] * PITCH });
  const [scroll, setScroll] = useState(0);
  useLayoutEffect(() => { if (sel && w) { const e = wrap.current!, x = left(tier) - (told ? Math.max((w - CARD) / 2, 46) : 46); e.scrollTo({ left: x, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); } }, [sel, w > 0]); // eslint-disable-line react-hooks/exhaustive-deps
  const line = (a: P, b: P) => { const x1 = a.x + CARD, y1 = a.y + CH / 2, x2 = b.x, y2 = b.y + CH / 2; if (a.x === b.x) return `M${a.x + 30},${a.y + CH}V${b.y}`; const t = x2 - 34, r = y2 > y1 ? 10 : -10; return y1 === y2 ? `M${x1},${y1}H${x2}` : `M${x1},${y1}H${t - 10}Q${t},${y1} ${t},${y1 + r}V${y2 - r}Q${t},${y2} ${t + 10},${y2}H${x2}`; };
  return <div className="treeview tw">
    <div className="tree-wrap tw-wrap" ref={wrap} onScroll={(e) => setScroll(e.currentTarget.scrollLeft)}>
      <div className="tw-board" style={{ width: W, height: H }}>
        <svg className="tw-lines" width={W} height={H} aria-hidden>{edges.map(({ a, b }) => <path key={a + b} d={line(at(a), at(b))} className={`${isCiv(a) ? 'c' : 't'}${edgeLook(lit, sel, a, b)}`} />)}</svg>
        {sixEras.map((e) => <section key={e.id} className={`tw-era${e.id === tier && !told ? ' open' : ''}`} style={{ left: left(e.id), width: width(e.id) - 30, top: mid, height: civ - mid - 10 }}>
          <RoadMap era={e.id} id={e.id === tier ? sel : null} near={e.id === tier && !!sel && nearMap.has(sel)} />
          {e.id === tier && sel && !told ? <><TreeStory key={sel} id={sel} /><button className="tw-x" aria-label="話を閉じる" onClick={() => d({ t: 'tree', id: null })}><X size={18} /></button></> : <h2><b>{e.short}</b><small>{e.periodLabel}</small></h2>}</section>)}
        {[...all.keys()].map((id) => { const p = at(id), [Icon, name] = face[id], t = treeTale[id], n = lit?.up.get(id); return <button key={id} data-tree={id} aria-pressed={sel === id} className={`tnode tw-n ${isCiv(id) ? 'civ' : 'tech'}${look(lit, sel, id)}`} style={{ left: p.x, top: p.y, width: CARD, height: CH }} onClick={() => d({ t: 'tree', id: sel === id ? null : id })}>
          <span className="tw-i"><Icon size={25} strokeWidth={1.7} />{n && lit!.up.size > 1 && <em>{n}</em>}</span><strong>{name}</strong><span className="tn-o">{marks(id).map((m) => { const B = badge[m.id]; return <i key={m.id} title={m.label} style={{ background: m.color }}><B size={12} /></i>; })}</span><p>{t && <><b>{t.spark[0]}</b>{t.spark[1]}</>}</p></button>; })}
      </div>
    </div>
    <h2 className="tw-lane t">技術</h2><h2 className="tw-lane c">制度</h2>
    <nav className="tw-time" aria-label="時代へ送る">{sixEras.map((e) => { const a = left(e.id), here = scroll + w / 2 >= a && scroll + w / 2 < a + width(e.id); return <button key={e.id} aria-current={here ? 'true' : undefined} style={{ flexGrow: 1 }} onClick={() => wrap.current!.scrollTo({ left: a - 46, behavior: 'smooth' })}>{e.short}</button>; })}</nav>
  </div>;
}
/** 全国の地図では点になってしまうもの。その場所へ寄せて描く */
const nearMap = new Set(['tech_river_eng', 'tech_shield_deep', 'civ_deep_act']);

/* ── 案2：路線図 ── */
const spot: Record<string, readonly [number, number]> = { tech_ekisei: [1, 0], tech_rail_narrow: [3, 0], tech_shinkansen: [4, 0], tech_subsea_bridge: [5, 0], tech_river_eng: [2, 1], tech_expressway: [4, 1], tech_shield_deep: [5, 1], tech_kitamae: [2, 2], tech_container_jet: [6, 2], civ_deep_act: [5, 3], civ_ritsuryo: [1, 4], civ_bakufu: [2, 4], civ_meiji_road: [3, 4], civ_nexco: [5, 4], civ_strategic_port: [6, 4], civ_rail_law: [3, 5], civ_shinkansen_law: [4, 5], civ_jnr_reform: [4, 6] };
const ROW = [24, 74, 124, 186, 236, 286, 336];
export function TreeMetro({ sel: pick }: { sel: string | null }) {
  const { s, d } = useStore(); const box = useRef<HTMLDivElement>(null); const { w } = useSize(box); const sel = pick ?? order[0]; const lit = useLit(sel); const CW = Math.max(w - 50, 820) / 6, at = (id: string): P => ({ x: 26 + (spot[id][0] - 1) * CW, y: ROW[spot[id][1]] });
  const line = (a: P, b: P) => { if (a.x === b.x) return `M${a.x},${a.y}V${b.y}`; const k = Math.abs(b.y - a.y); return k ? `M${a.x},${a.y}H${b.x - k - 22}L${b.x - 22},${b.y}H${b.x}` : `M${a.x},${a.y}H${b.x}`; };
  const i = order.indexOf(sel), go = (k: number) => d({ t: 'tree', id: order[k] }); const era = all.get(sel)!.tier as EraId;
  return <div className={`treeview tm${telling(s) ? ' told' : ''}`}><div className="tm-map"><RoadMap era={era} id={sel} near={nearMap.has(sel)} /></div>
    <div className="tm-side"><div className="tree-wrap tm-net" ref={box}><div className="tm-board" style={{ width: 26 + CW * 6 }}>
      {sixEras.map((e) => <span key={e.id} className={e.id === era ? 'tm-era on' : 'tm-era'} style={{ left: (e.id - 1) * CW, width: CW }}>{e.short}</span>)}
      <svg width={26 + CW * 6} height={356} aria-hidden>{edges.map(({ a, b }) => <path key={a + b} d={line(at(a), at(b))} className={`${isCiv(a) ? 'c' : 't'}${edgeLook(lit, sel, a, b)}`} />)}{[...lit!.pair].map((p) => { const a = at(sel), b = at(p); return <path key={p} className="pair" d={`M${a.x},${a.y}L${b.x},${b.y}`} />; })}</svg>
      {[...all.keys()].map((id) => { const p = at(id), n = lit!.up.get(id); return <button key={id} data-tree={id} aria-pressed={sel === id} className={`tnode tm-n ${isCiv(id) ? 'civ' : 'tech'}${look(lit, sel, id)}`} style={{ left: p.x, top: p.y, maxWidth: CW }} onClick={() => d({ t: 'tree', id })}><i>{n && lit!.up.size > 1 ? n : ''}</i><strong>{face[id][1]}</strong></button>; })}</div></div>
      <div className="tm-story"><TreeStory key={sel} id={sel} /><nav className="tm-step"><button disabled={!i} onClick={() => go(i - 1)}>前へ</button><button disabled={i === order.length - 1} onClick={() => go(i + 1)}>次へ</button></nav></div></div>
  </div>;
}

/* ── 携帯：縦の路線 ── */
export function TreePhone({ sel }: { sel: string | null }) {
  const { s, d } = useStore(), told = telling(s); const list = useRef<HTMLDivElement>(null); const lit = useLit(sel); const [era, setEra] = useState<EraId>(1); const at = sel ? (all.get(sel)!.tier as EraId) : era;
  useEffect(() => { if (sel) { const e = list.current!, b = e.querySelector<HTMLElement>(`[data-tree=${sel}]`)!; e.scrollTo({ top: e.scrollTop + b.getBoundingClientRect().top - e.getBoundingClientRect().top - 10, behavior: 'smooth' }); } }, [sel]);
  const onScroll = () => { if (sel) return; const e = list.current!; let k: EraId = 1; e.querySelectorAll<HTMLElement>('[data-era]').forEach((x) => { if (x.offsetTop - 60 <= e.scrollTop) k = Number(x.dataset.era) as EraId; }); setEra(k); };
  return <div className="treeview tp"><div className="tp-map"><RoadMap era={at} id={sel} near={!!sel && nearMap.has(sel)} /><p>{sixEras[at - 1].short}<small>{sixEras[at - 1].periodLabel}</small></p></div>
    <div className="tree-wrap tp-list" ref={list} onScroll={onScroll}>{sixEras.map((e) => <section key={e.id} data-era={e.id}><h2>{e.short}</h2>{order.filter((id) => all.get(id)!.tier === e.id).map((id) => { const [Icon, name] = face[id], t = treeTale[id]; return <div key={id} className="tp-i"><button data-tree={id} aria-expanded={sel === id} className={`tnode tp-n ${isCiv(id) ? 'civ' : 'tech'}${look(lit, sel, id)}`} onClick={() => d({ t: 'tree', id: sel === id ? null : id })}><span className="tw-i"><Icon size={22} strokeWidth={1.8} /></span><strong>{name}</strong><p>{t && <><b>{t.spark[0]}</b>{t.spark[1]}</>}</p></button>{sel === id && !told && <TreeStory id={id} />}</div>; })}</section>)}</div></div>;
}
