import './tree.css';
import { useEffect, useMemo, useRef } from 'react';
import { eras } from '../../data/eras';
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

/** 携帯の路線図。時代ごとの段と、左右に分けた線。技術は左、制度は右で、線どうしは交わらない */
const stop: Record<string, readonly [lane: number, row: number]> = { tech_ekisei: [0, 0], tech_river_eng: [2, 0], tech_kitamae: [2, 1], tech_rail_narrow: [0, 0], tech_shinkansen: [0, 0], tech_expressway: [1, 1], tech_subsea_bridge: [0, 0], tech_shield_deep: [1, 1], tech_container_jet: [2, 0], civ_ritsuryo: [0, 0], civ_bakufu: [0, 0], civ_meiji_road: [0, 0], civ_rail_law: [1, 1], civ_shinkansen_law: [1, 0], civ_jnr_reform: [2, 1], civ_deep_act: [1, 0], civ_nexco: [0, 1], civ_strategic_port: [0, 0] };
const deep = [1, 2, 2, 2, 2, 1], HEAD = 26, STEP = 47, LANE = 17; const bandTop = (era: number) => 40 + deep.slice(0, era - 1).reduce((a, n) => a + HEAD + n * STEP, 0), NET = bandTop(7) + 10;

/** 携帯。はじめは18駅の路線図。駅を押すと、その駅の話だけになる。左上の「←」で路線図へ戻る */
function TreePhone({ sel }: { sel: string | null }) { const { s } = useStore(); return sel && !telling(s) ? <PhoneStory key={sel} sel={sel} /> : <PhoneNet sel={sel} />; }
function PhoneNet({ sel }: { sel: string | null }) {
  const { s, d } = useStore(); const box = useRef<HTMLDivElement>(null), { w } = useSize(box), lit = useLit(sel), half = Math.round(w * 0.525);
  const at = (id: string): P => ({ x: (isCiv(id) ? half : 0) + 22 + stop[id][0] * LANE, y: bandTop(all.get(id)!.tier) + HEAD + stop[id][1] * STEP + 15 });
  const line = (a: P, b: P) => { const k = Math.abs(b.x - a.x); return k ? `M${a.x},${a.y}V${b.y - k - 12}L${b.x},${b.y - 12}V${b.y}` : `M${a.x},${a.y}V${b.y}`; };
  const rank = ['', ' off', ' then', ' was'], ways = edges.map((e) => ({ ...e, k: edgeLook(lit, sel, e.a, e.b) })).sort((a, b) => rank.indexOf(a.k) - rank.indexOf(b.k));
  /* 話で選ばれた駅や、物語で押す駅を見せる */ const aim = actOf(s.story), to = sel ?? (aim?.k === 'tree' ? aim.id : null);
  useEffect(() => { if (to && w) box.current!.scrollTo({ top: at(to).y - 130, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); }, [to, w > 0]); // eslint-disable-line react-hooks/exhaustive-deps
  return <div className="treeview tp"><div className="tp-back"><RoadMap era={sel ? (all.get(sel)!.tier as EraId) : 1} id={sel} bare /></div>
    <div className="tree-wrap tp-net" ref={box}><div className="tp-board" style={{ height: NET }}>
      <h2 className="tp-kind t" style={{ left: 14 }}>技術</h2><h2 className="tp-kind c" style={{ left: half + 14 }}>制度</h2>
      {sixEras.map((e) => <p key={e.id} className="tp-era" style={{ top: bandTop(e.id), height: HEAD + deep[e.id - 1] * STEP }}><b>{e.short}</b></p>)}
      {w > 0 && <><svg width={w} height={NET} aria-hidden>{ways.map(({ a, b, k }) => <path key={a + b} d={line(at(a), at(b))} className={`${isCiv(a) ? 'c' : 't'}${k}`} />)}</svg>
        {order.map((id) => { const p = at(id), edge = isCiv(id) || id === 'tech_ekisei' ? p.x + 16 : 22 + LANE * 2 + 16; return <button key={id} data-tree={id} aria-pressed={sel === id} className={`tnode tp-s ${isCiv(id) ? 'civ' : 'tech'}${look(lit, sel, id)}`} style={{ left: p.x - 15, top: p.y - 22, width: (isCiv(id) ? w - 4 : half) - p.x + 15, paddingLeft: edge - p.x + 15 }} onClick={() => d({ t: 'tree', id })}><i /><strong>{face[id][1].replace(/(?=鉄道整備法|戦略港湾|地下使用法|替えと築堤|と大きな|とジェット)/, '\u200b')}</strong></button>; })}</>}
    </div></div></div>;
}
function PhoneStory({ sel }: { sel: string }) {
  const { d } = useStore(); const i = order.indexOf(sel), era = sixEras[all.get(sel)!.tier - 1]; const go = (k: number) => d({ t: 'tree', id: order[k] });
  const step = (k: number, t: string) => order[k] ? <button className={isCiv(order[k]) ? 'civ' : 'tech'} onClick={() => go(k)}><small>{t}</small>{face[order[k]][1]}</button> : <span />;
  return <div className="treeview tp"><div className={`tp-read ${isCiv(sel) ? 'civ' : 'tech'}`}><div className="tp-map"><RoadMap era={era.id as EraId} id={sel} near={nearMap.has(sel)} /><p>{era.short}</p></div><TreeStory id={sel} /><nav className="tp-step" aria-label="時代の順に読む">{step(i - 1, '前へ')}{step(i + 1, '次へ')}</nav></div></div>;
}
