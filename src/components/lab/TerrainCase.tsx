import { ArrowRight } from 'lucide-react';
import { useDeferredValue, useMemo, useState, type ComponentProps } from 'react';
import { modeById } from '../../data/modes';
import { routeById } from '../../data/routes';
import { terrainById, terrainCases, type Draw, type TerrCase } from '../../data/terrainCases';
import boxes from '../../data/terrain-relief.json';
import { linePath, toXY } from '../../lib/geo';
import { useStore } from '../../lib/store';
import type { LngLat } from '../../types/atlas';
import { AtlasMap, useView, type MapRoute } from '../map/AtlasMap';
import { Grown } from '../map/Walk';
import { Rich, Sources } from '../Rich';
import { steps } from '../../lib/seen';
const pics = import.meta.glob('../../assets/terr/*.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>; const details = new Map(Object.entries(boxes as unknown as Record<string, [number, number, number, number]>).map(([id, box]) => [id, { href: pics[`../../assets/terr/${id}.webp`], box }]));
const meter = (m: number) => (m >= 1000 ? `${(m / 1000).toFixed(m >= 10000 ? 1 : 2)}km` : `${m}m`);
const mid = (p: readonly LngLat[]): LngLat => { const [a, b] = p.length === 2 ? p : [p[(p.length - 1) >> 1], p[p.length >> 1]]; return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; };
const heart = (p: readonly LngLat[]): LngLat => [p.reduce((s, q) => s + q[0], 0) / p.length, p.reduce((s, q) => s + q[1], 0) / p.length];
const Line = ({ x, on }: { x: Draw; on: boolean }) => { const p = linePath(x.pts) + (x.kind === 'land' ? 'Z' : ''); return <g className={`tw tw-${x.kind}${on ? ' on' : ''}`}>{on ? <><Grown className="tw-c" d={p} /><Grown className="tw-l" d={p} /></> : <><path className="tw-c" d={p} /><path className="tw-l" d={p} /></>}</g>; };
/** 線の名前。いまの段の線から順に、重ならない側へ置く。前の段の名前は、置く場所がなければ出さない */
export function Names({ ds, pins, onPin }: { ds: { q: Draw; on: boolean }[]; pins: { at: LngLat; name: string; /** 印は付けず、名前だけ。場所のまん中で、その物の位置ではないとき */ bare?: boolean }[]; onPin?: (i: number) => (() => void) | undefined }) {
  const v = useDeferredValue(useView()); if (!v.w) return null; const taken: number[][] = pins.map((p) => { const [x, y] = toXY(p.at), a = x * v.k + v.x, b = y * v.k + v.y; return [a - 9, b - 9, a + 9, b + 9]; });
  const hit = (b: number[]) => taken.reduce((n, t) => n + Math.max(0, Math.min(t[2], b[2]) - Math.max(t[0], b[0])) * Math.max(0, Math.min(t[3], b[3]) - Math.max(t[1], b[1])), 0);
  /* 印の名前も、上・右・左・下の順に、重ならない側へ */ const spots = pins.map((p) => { const [x, y] = toXY(p.at), a = x * v.k + v.x, b = y * v.k + v.y, w = p.name.length * 14 + 4; let best = { c: Infinity, dx: 0, dy: 0, b: [0, 0, 0, 0] }; for (const [dx, dy] of [[-w / 2, -14], [13, 5], [-w - 11, 5], [-w / 2, 25]]) { const box = [a + dx, b + dy - 13, a + dx + w, b + dy + 4], c = hit(box) + (box[0] < 4 || box[2] > v.w - 4 || box[1] < 4 || box[3] > v.h - 4 ? 5000 : 0); if (c < best.c) best = { c, dx, dy, b: box }; } const hide = hit(best.b) > w * 17 * 0.1; /* どこに置いても重なる名前は出さない（寄ると出る） */ if (!hide) taken.push(best.b); return { x, y, hide, ...best }; }); const out: { name: string; on: boolean; x: number; y: number; dx: number; dy: number }[] = []; const seen = new Set<string>();
  for (const { q, on } of [...ds].reverse().sort((a, b) => +b.on - +a.on)) { const same = JSON.stringify(q.pts); /* 同じ線に別の段の名前があれば、いまの段の方だけ */ if (seen.has(q.name) || seen.has(same)) continue; seen.add(q.name).add(same); const w = [...q.name].reduce((n, c) => n + (c < '\u0100' ? 8 : 14), 0) + 6, l = q.pts; let best: { c: number; x: number; y: number; dx: number; dy: number; b: number[] } | undefined;
    for (const at of [q.kind === 'land' ? heart(l) : mid(l), l[l.length - 1], l[0]]) { const [x, y] = toXY(at), a = x * v.k + v.x, b = y * v.k + v.y; for (const [dx, dy] of [[12, 5], [-w - 8, 5], [-w / 2, -12], [-w / 2, 24]]) { const box = [a + dx, b + dy - 14, a + dx + w, b + dy + 4]; const c = hit(box) + (box[0] < 4 || box[2] > v.w - 4 || box[1] < 4 || box[3] > v.h - 4 ? 5000 : 0); if (!best || c < best.c) best = { c, x, y, dx, dy, b: box }; } if (best!.c === 0) break; }
    if (!on && best!.c > 0) continue; taken.push(best!.b); out.push({ name: q.name, on, ...best! }); }
  return <>{out.map((o) => <g key={o.name} className={`tw${o.on ? ' on' : ''}`} transform={`translate(${o.x},${o.y})`}><text className="unscale" dx={o.dx} dy={o.dy}>{o.name}</text></g>)}{pins.map((p, i) => { const o = spots[i], f = onPin?.(i); return <g key={p.name} className={`pin${f ? ' go' : ''}`} transform={`translate(${o.x},${o.y})`} onClick={f}><g className="unscale">{!p.bare && <><circle r={13} className="pin-halo" /><circle r={6} /></>}{!o.hide && <text x={o.dx} y={o.dy}>{p.name}</text>}</g></g>; })}</>;
}
/** 峠の断面。道は山の上を越え、トンネルは下をくぐる。年が来ていないトンネルは出さない */
function Section({ c, year }: { c: TerrCase; year: number }) {
  const p = c.pass!; const W = 400, H = 168, L = 6, R = 6, T = 34, B = 26; const top = Math.max(p.elev, ...p.prof) * 1.05, low = Math.min(...p.prof, ...(c.works ?? []).flatMap((w) => w.h ?? [])); const X = (t: number) => L + t * (W - L - R), Y = (m: number) => T + (1 - (m - low) / (top - low)) * (H - T - B);
  const d = p.prof.map((m, i) => `${X(i / (p.prof.length - 1)).toFixed(1)},${Y(m).toFixed(1)}`); const px = X(p.peak); const ws = (c.works ?? []).filter((w) => w.x && w.h).sort((a, b) => a.year - b.year);
  return <figure className="sec"><svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${p.name}の断面。峠の高さは${p.elev}m`}><path className="sec-m" d={`M${L},${H - B + 8}L${d.join('L')}L${W - R},${H - B + 8}Z`} />
    {ws.map((w) => <line key={w.name} className={`sec-t k-${w.kind}${w.year > year ? ' off' : ''}`} x1={X(w.x![0])} y1={Y(w.h![0])} x2={X(w.x![1])} y2={Y(w.h![1])} />)}
    <path className="sec-p" d={`M${px - 5},${Y(p.elev) - 3}l5,-8l5,8z`} /><text className="sec-b" x={Math.max(60, Math.min(W - 60, px))} y={Y(p.elev) - 15} textAnchor="middle">{p.name} {p.elev.toLocaleString()}m</text>
    <text x={L} y={H - 4}>{p.foot[0]}</text><text x={W - R} y={H - 4} textAnchor="end">{p.foot[1]}</text></svg>
    <ul className="sec-k">{ws.map((w) => <li key={w.name} className={w.year > year ? 'off' : ''}><i className={`k-${w.kind}`} /><time>{w.year}年</time>{w.name}<b>{meter(w.m)}</b></li>)}</ul></figure>;
}
/** 同じ種類の場所を、同じものさしで並べる */
function Compare({ c }: { c: TerrCase }) {
  const { d } = useStore(); const l = terrainCases.filter((x) => x.type === c.type && x.works?.length); if (!['pass', 'strait', 'crossing'].includes(c.type) || l.length < 3) return null; const best = (x: TerrCase) => [...x.works!].sort((a, b) => b.m - a.m)[0]; const rows = l.map((x) => ({ x, w: best(x) })).sort((a, b) => b.w.m - a.w.m), max = rows[0].w.m;
  return <section className="cmp"><h3>{c.type === 'pass' ? '峠の高さと、いちばん長いトンネル' : 'いちばん長いトンネルか橋'}</h3><ol>{rows.map(({ x, w }) => <li key={x.id} className={x.id === c.id ? 'on' : ''}><button onClick={() => d({ t: 'pick', key: 'terr', id: x.id })}><b>{x.name}</b>{x.pass && <small>{x.pass.elev.toLocaleString()}m</small>}<span className="bar"><i className={`k-${w.kind}`} style={{ width: `${(w.m / max) * 100}%` }} /></span><em>{meter(w.m)}</em></button></li>)}</ol></section>;
}
/** コンテナの多い港を、同じものさしで並べる */
function Boxes({ c }: { c: TerrCase }) {
  const { d } = useStore(); if (!c.teu) return null; const l = terrainCases.filter((x) => x.teu).sort((a, b) => b.teu! - a.teu!);
  return <section className="cmp teu"><h3>外国とやりとりするコンテナ（2024年、万TEU）</h3><ol>{l.map((x) => <li key={x.id} className={x.id === c.id ? 'on' : ''}><button onClick={() => d({ t: 'pick', key: 'terr', id: x.id })}><b>{x.name}</b><span className="bar"><i className="k-road" style={{ width: `${(x.teu! / l[0].teu!) * 100}%` }} /></span><em>{x.teu}</em></button></li>)}</ol></section>;
}
function Table({ t }: { t: NonNullable<TerrCase['table']> }) {
  const { d } = useStore();
  return <section className="tt"><h3>{t.cap}</h3><table><thead><tr>{t.head.map((h) => <th key={h} scope="col">{h}</th>)}</tr></thead><tbody>{t.rows.map((r, i) => <tr key={i}>{r.map((x, j) => (j ? <td key={j}>{x}</td> : <th key={j} scope="row">{t.go?.[i] ? <button className="lk" onClick={() => d({ t: 'pick', key: 'terr', id: t.go![i]! })}>{x}</button> : x}</th>))}</tr>)}</tbody></table></section>;
}
/** 話の地図。step までの線を描き、いまの場面の線だけを光らせる */
/** 話の地図に渡すもの。named は、場所の名前を地図にも出す（話の画面では、見出しにあるので出さない） */
export function useCaseMap(c: TerrCase | undefined, step: number, named?: boolean): Omit<ComponentProps<typeof AtlasMap>, 'label'> | undefined {
  const { d } = useStore(), id = c?.id ?? ''; const pic = useMemo(() => { if (!c) return undefined; const q = details.get(id); /* 橋・港・国境の絵には、川幅と水面も焼いてある */ return q && { ...q, full: /^(bridge|port|border)/.test(c.type) && c.box[2] - c.box[0] < 1 }; }, [id, c]);
  const rs = useMemo<MapRoute[]>(() => { const seen = new Set<string>(); const out: MapRoute[] = []; c?.steps.slice(0, step + 1).reverse().forEach((x, i) => x.routeIds.forEach((r) => { if (!seen.has(r)) { seen.add(r); out.push({ route: routeById.get(r)!, state: i ? 'ghost' : 'hl' }); } })); return out; }, [c, step]);
  if (!c) return undefined; const ds = c.steps.slice(0, step + 1).flatMap((x, i) => x.draw.map((q) => ({ q, on: i === step })));
  const pins = named && !c.pins.length ? [{ name: c.name.split('（')[0], at: [(c.box[0] + c.box[2]) / 2, (c.box[1] + c.box[3]) / 2] as LngLat, bare: true }] : c.pins;
  return { routes: rs, box: c.box, detail: pic, fitKey: c.id, drawKey: c.id + step, hide: [c.name, ...c.pins.map((p) => p.name)].join('、'), children: <>{ds.map(({ q, on }, i) => <Line key={q.name + i} x={q} on={on} />)}<Names ds={ds} pins={pins} onPin={(i) => { const go = c.table?.go?.[i]; return go ? () => d({ t: 'pick', key: 'terr', id: go }) : undefined; }} /></> };
}
const CaseMap = ({ c, step }: { c: TerrCase; step: number }) => <div className="case-map"><AtlasMap label={`${c.name}の地図`} {...useCaseMap(c, step)!} /></div>;
/** 地形の画面の、場所ひとつ分（地図と説明） */
export function TerrainCase({ id }: { id: string }) {
  const { d } = useStore(); const c = terrainById.get(id)!; const [step, set] = useState(Math.min(steps.get(id) ?? 0, c.steps.length - 1)); const go = (n: number) => { steps.set(id, n); set(n); d({ t: 'did', id: `terr:${id}:${n}` }); }; const last = step === c.steps.length - 1;
  const until = last ? 9999 : c.steps[step + 1].from - 1;
  return <><CaseMap c={c} step={step} />
    <article className="case-card"><p className="case-k">{c.name}</p><h2>{c.headline}</h2><p className="case-lead"><Rich text={c.before} /></p>
      <dl className="figs">{c.figures.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
      {!!c.pass?.prof.length && <Section c={c} year={until} />}
      <ol className="steps">{c.steps.map((x, i) => <li key={i} className={i === step ? 'on' : ''}>{i === step ? <><div className="st-open"><span>{x.year}</span><b><Rich text={x.what} /></b></div><div><p><Rich text={x.effect} /></p>{x.routeIds.length > 0 && <ul className="legend">{x.routeIds.map((r) => { const y = routeById.get(r)!; return <li key={r}><button className="lg" onClick={() => d({ t: 'jump', routeIds: [r], label: y.name })}><i style={{ background: modeById[y.mode].ink }} />{y.name}<ArrowRight size={13} /></button></li>; })}</ul>}{!last && <button className="btn st-next" onClick={() => go(i + 1)}>次の{c.steps[i + 1].year}へ<ArrowRight size={14} /></button>}</div></> : <button onClick={() => go(i)}><span>{x.year}</span><b>{x.what}</b></button>}</li>)}</ol>
      {c.table && <Table t={c.table} />}<Compare c={c} /><Boxes c={c} /><Sources ids={[...c.src, ...c.steps.flatMap((x) => x.src), ...(c.table?.src ?? [])]} text={c.before + c.steps.map((x) => x.what + x.effect).join('')} />
    </article></>;
}
