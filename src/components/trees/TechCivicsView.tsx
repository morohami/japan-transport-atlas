import './tree.css';
import { useEffect, useMemo, useRef, useState } from 'react';
import { eras } from '../../data/eras';
import { treeTale } from '../../data/treeStory';
import { actOf, telling, useStore } from '../../lib/store';
import type { EraId } from '../../types/atlas';
import { useMobile } from '../map/StrategyMap';
import { face } from './treeFace';
import { all, down, isCiv, order, partners, RoadMap, TreeStory, up, useSize } from './treeKit';

const sixEras = eras.slice(0, 6); type P = { x: number; y: number };
/** 選んだ項目まで、何番目にたどり着くか */
const steps = (id: string) => { const u = up(id); return new Map([...order.filter((x) => u.has(x)), id].map((x, i) => [x, i + 1])); };
function useLit(sel: string | null) { return useMemo(() => (sel ? { up: steps(sel), down: down(sel), pair: new Set(partners(sel)) } : null), [sel]); }
type Lit = ReturnType<typeof useLit>; const look = (l: Lit, sel: string | null, id: string) => (!l ? '' : id === sel ? ' on' : l.up.has(id) ? ' was' : l.down.has(id) ? ' then' : l.pair.has(id) ? ' pair' : ' off');
const edges = [...all.values()].flatMap((n) => n.prerequisites.map((a) => ({ a, b: n.id })));
const edgeLook = (l: Lit, sel: string | null, a: string, b: string) => (!l ? '' : l.up.has(a) && l.up.has(b) ? ' was' : (a === sel || l.down.has(a)) && l.down.has(b) ? ' then' : ' off');
/** 全国の地図では点になってしまうもの。その場所へ寄せて描く */
const nearMap = new Set(['tech_river_eng', 'tech_shield_deep', 'civ_deep_act']);
/** 路線図の駅の場所。時代と、上からの段。線が関係のない駅を通らないように並べてある */
const spot: Record<string, readonly [era: number, row: number]> = { tech_ekisei: [1, 0], tech_rail_narrow: [3, 0], tech_shinkansen: [4, 0], tech_subsea_bridge: [5, 0], tech_river_eng: [2, 1], tech_expressway: [4, 1], tech_shield_deep: [5, 1], tech_kitamae: [2, 2], tech_container_jet: [6, 2], civ_deep_act: [5, 3], civ_ritsuryo: [1, 4], civ_bakufu: [2, 4], civ_meiji_road: [3, 4], civ_nexco: [5, 4], civ_strategic_port: [6, 4], civ_rail_law: [3, 5], civ_shinkansen_law: [4, 5], civ_jnr_reform: [4, 6] };

export function TechCivicsView() { const { s } = useStore(); return useMobile() ? <TreePhone sel={s.treeSel} /> : <TreeMetro sel={s.treeSel} />; }

/** PC。左に日本地図、右に18駅の路線図と、選んだ駅の話。何も選んでいなければ、いちばん古い駅から */
function TreeMetro({ sel: pick }: { sel: string | null }) {
  const { s, d } = useStore(), told = telling(s); const root = useRef<HTMLDivElement>(null), net = useRef<HTMLDivElement>(null); const { h } = useSize(root), { w } = useSize(net); const sel = pick ?? order[0], lit = useLit(sel)!, era = all.get(sel)!.tier as EraId;
  /* 低い画面では、段のあいだをつめて話の場所をあける */ const gap = told || h >= 800 ? 50 : h >= 700 ? 45 : 42, row = (n: number) => 24 + n * gap + (n > 2 ? 12 : 0), CW = Math.max(w - 50, 800) / 6, W = 26 + CW * 6, H = row(6) + 74;
  const at = (id: string): P => ({ x: 26 + (spot[id][0] - 1) * CW, y: row(spot[id][1]) });
  const line = (a: P, b: P) => { if (a.x === b.x) return `M${a.x},${a.y}V${b.y}`; const k = Math.abs(b.y - a.y); return k ? `M${a.x},${a.y}H${b.x - k - 22}L${b.x - 22},${b.y}H${b.x}` : `M${a.x},${a.y}H${b.x}`; };
  /* 横にはみ出す幅では、選んだ駅を真ん中へ */ useEffect(() => { const e = net.current!; if (e.scrollWidth > e.clientWidth) e.scrollTo({ left: at(sel).x - e.clientWidth / 2 + 40 }); }, [sel, w]); // eslint-disable-line react-hooks/exhaustive-deps
  /* 明るい線を、あとから上に描く */ const rank = ['', ' off', ' then', ' was'], ways = edges.map((e) => ({ ...e, k: edgeLook(lit, sel, e.a, e.b) })).sort((a, b) => rank.indexOf(a.k) - rank.indexOf(b.k));
  const i = order.indexOf(sel), go = (k: number) => d({ t: 'tree', id: order[k] }); const me = at(sel), pair = [...lit.pair].map((id) => ({ id, p: at(id) })), mid = row(2) + gap / 2 + 16;
  return <div className="treeview tq" ref={root}><div className={told ? 'tm told' : 'tm'}>
    <div className="tm-map"><RoadMap era={era} id={sel} near={nearMap.has(sel)} /></div>
    <div className="tree-wrap tm-net" ref={net} style={{ height: H }}><div className="tm-board" style={{ width: W, height: H }}>
      {sixEras.map((e) => <span key={e.id} className={e.id === era ? 'tm-era on' : 'tm-era'} style={{ left: (e.id - 1) * CW, width: CW }}>{e.short}</span>)}
      <h2 className="tm-kind t" style={{ top: row(2) + 18 }}>技術</h2><h2 className="tm-kind c" style={{ top: row(5) + 26 }}>制度</h2>
      <svg width={W} height={H - 38} aria-hidden>{ways.map(({ a, b, k }) => <path key={a + b} d={line(at(a), at(b))} className={`${isCiv(a) ? 'c' : 't'}${k}`} />)}{pair.map(({ id, p }) => <path key={id} className="pair" d={`M${me.x},${me.y}L${p.x},${p.y}`} />)}
        {pair[0] && <text className="tm-help" x={me.x + ((pair[0].p.x - me.x) * (mid - me.y)) / (pair[0].p.y - me.y) + 9} y={mid + 4}>支え合う</text>}</svg>
      {[...all.keys()].map((id) => { const p = at(id), n = lit.up.get(id); return <button key={id} data-tree={id} aria-pressed={sel === id} className={`tnode tm-n ${isCiv(id) ? 'civ' : 'tech'}${look(lit, sel, id)}`} style={{ left: p.x, top: p.y }} onClick={() => d({ t: 'tree', id })}><i>{n && lit.up.size > 1 ? n : ''}</i><strong>{face[id][1]}</strong></button>; })}</div></div>
    {!told && <div className="tm-story" key={sel}><TreeStory id={sel} /><nav className="tm-step" aria-label="時代の順に読む"><button disabled={!i} onClick={() => go(i - 1)}>前へ</button><button disabled={i === order.length - 1} onClick={() => go(i + 1)}>次へ</button></nav></div>}
  </div></div>;
}

/** 携帯。上に地図、下に時代ごとの札。押すと、その場に話が開く */
function TreePhone({ sel }: { sel: string | null }) {
  const { s, d } = useStore(), told = telling(s); const list = useRef<HTMLDivElement>(null); const lit = useLit(sel); const [era, setEra] = useState<EraId>(1); const at = sel ? (all.get(sel)!.tier as EraId) : era;
  /* 物語で押す札があれば、そこを見せる */ const aim = actOf(s.story), to = sel ?? (aim?.k === 'tree' ? aim.id : null);
  useEffect(() => { if (to) { const e = list.current!, b = e.querySelector<HTMLElement>(`[data-tree=${to}]`)!; e.scrollTo({ top: e.scrollTop + b.getBoundingClientRect().top - e.getBoundingClientRect().top - 10, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); } }, [to]);
  const onScroll = () => { if (sel) return; const e = list.current!; let k: EraId = 1; e.querySelectorAll<HTMLElement>('[data-era]').forEach((x) => { if (x.offsetTop - 60 <= e.scrollTop) k = Number(x.dataset.era) as EraId; }); setEra(k); };
  return <div className="treeview tp"><div className="tp-map"><RoadMap era={at} id={sel} near={!!sel && nearMap.has(sel)} /><p>{sixEras[at - 1].short}<small>{sixEras[at - 1].periodLabel}</small></p></div>
    <div className="tree-wrap tp-list" ref={list} onScroll={onScroll}>{sixEras.map((e) => <section key={e.id} data-era={e.id}><h2>{e.short}</h2>{order.filter((id) => all.get(id)!.tier === e.id).map((id) => { const [Icon, name] = face[id], t = treeTale[id]; return <div key={id} className="tp-i"><button data-tree={id} aria-expanded={sel === id} className={`tnode tp-n ${isCiv(id) ? 'civ' : 'tech'}${look(lit, sel, id)}`} onClick={() => d({ t: 'tree', id: sel === id ? null : id })}><span className="tp-p"><Icon size={22} strokeWidth={1.8} /></span><strong>{name}</strong><small>{isCiv(id) ? '制度' : '技術'}</small><p><b>{t.spark[0]}</b>{t.spark[1]}</p></button>{sel === id && !told && <TreeStory id={id} />}</div>; })}</section>)}</div></div>;
}
