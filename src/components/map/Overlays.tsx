import { memo, useEffect, useMemo, useState } from 'react';
import { nodes } from '../../data/nodes';
import { useSweepYear } from '../../lib/sweep';
import { zoomSteps } from './AtlasMap';
import { landmarks, type LandmarkKind } from '../../data/landmarks';
import { posts, shinStations } from '../../data/posts';
import { type HanData, type RailData } from '../../lib/lazyData';
import { toXY } from '../../lib/geo';
import type { EraId, LngLat } from '../../types/atlas';
type Pick = (id: string) => void;
const T = (at: LngLat) => { const [x, y] = toXY(at); return `translate(${x},${y})`; };
const stop = (f: () => void) => (e: React.SyntheticEvent) => { e.stopPropagation(); f(); };
/** 重いデータは、押されたときだけ読む */
export function useLazy<D>(on: boolean, load: () => Promise<D>): { data: D | null; failed: boolean; again: () => void } {
  const [data, set] = useState<D | null>(null); const [failed, fail] = useState(false); const [n, retry] = useState(0);
  useEffect(() => { if (!on || data) return; let live = true; fail(false); load().then((x) => { if (live) set(x); }, () => { if (live) fail(true); }); return () => { live = false; }; }, [on, data, load, n]);
  return { data, failed, again: () => retry((x) => x + 1) };
}
/** 宿場（江戸）。全国では点、近づくと名前 */
export const PostLayer = memo(function PostLayer({ selected, only, road, onPick }: { selected?: string; /** この街道の宿場だけ */ road?: string; /** 選んだ宿場だけを出す（江戸でない時代） */ only?: boolean; onPick: Pick }) {
  return <g className="posts">{posts.filter((p) => (!only || p.id === selected) && (!road || p.road === road)).map((p) => <g key={p.id} transform={T(p.at)} className={`post${p.id === selected ? ' post-on' : ''}`} data-post={p.id} onClick={stop(() => onPick(p.id))}><g className="unscale"><circle className="post-hit" r={9} /><circle className="post-dot" r={3.4} /><text x={8} y={4}>{p.name}</text></g></g>)}</g>;
});
export const ShinLayer = memo(function ShinLayer({ year: last, selected, onPick }: { year: number; selected?: string; onPick: Pick }) {
  const year = useSweepYear() ?? last; return <g className="posts shins">{shinStations.filter((p) => p.from <= year || p.name === selected).map((p) => <g key={p.name} transform={T(p.at)} className={`post${p.name === selected ? ' post-on' : ''}`} data-shin={p.name} onClick={stop(() => onPick(p.name))}><g className="unscale"><circle className="post-hit" r={9} /><rect className="post-dot" x={-3.2} y={-3.2} width={6.4} height={6.4} /><text x={8} y={4}>{p.name}</text></g></g>)}</g>;
});
const glyph: Record<LandmarkKind, string> = { umaya: '駅', seki: '関', kido: '木', watashi: '渡', hashi: '橋', teisha: '停' };
export const MarkLayer = memo(function MarkLayer({ era, umaya, other, selected, onPick }: { era: EraId; /** 駅家を出すか */ umaya: boolean; /** 関所・橋などを出すか */ other: boolean; selected?: string; onPick: Pick }) {
  return <g className="marks">{landmarks.filter((l) => l.id === selected || (l.eraId === era && (l.kind === 'umaya' ? umaya : other))).map((l) => <g key={l.id} transform={T(l.at)} className={`mk mk-${l.kind}${l.near ? ' mk-near' : ''}${l.id === selected ? ' mk-on' : ''}`} role="button" tabIndex={0} aria-label={l.name} data-mark={l.id} onClick={stop(() => onPick(l.id))} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); stop(() => onPick(l.id))(e); } }}>
    <g className="unscale"><circle className="mk-hit" r={14} /><rect className="mk-box" x={-9} y={-9} width={18} height={18} rx={3} /><text className="mk-g" y={4.4}>{glyph[l.kind]}</text><text className="mk-t" x={13} y={4.5}>{l.name.replace(/（房川.*$/, '')}</text></g></g>)}</g>;
});
export const dark = (h: string) => { const n = parseInt(h.slice(1), 16); return 0.2126 * ((n >> 16) & 255) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255) < 95; };
type Pt = { name: string; x: number; y: number };
const fixed: Pt[] = [...nodes.map((n) => ({ name: n.name, at: n.coordinates })), ...shinStations].map((n) => { const [x, y] = toXY(n.at); return { name: n.name, x, y }; });
/** 重ならずに入る倍率を名前ごとに決める。どの倍率でも入らない名前は、最後の段階で出す */
function levels(pts: readonly Pt[], from: number): (Pt & { lv: number })[] {
  const out: (Pt & { lv: number })[] = []; const put: Pt[] = [...fixed]; let rest = pts.filter((p) => !fixed.some((q) => q.name === p.name && Math.hypot(q.x - p.x, q.y - p.y) < 0.8));
  for (let i = from; i <= zoomSteps.length; i++) { const k = zoomSteps[i - 1]; const next: Pt[] = []; for (const p of rest) { const hit = i < zoomSteps.length && put.some((q) => { const dx = (p.x - q.x) * k, dy = Math.abs(p.y - q.y) * k; return dy < 14 && dx < q.name.length * 11 + 12 && -dx < p.name.length * 11 + 12; }); if (hit) next.push(p); else { put.push(p); out.push({ ...p, lv: i }); } } rest = next; }
  return out;
}
/** 私鉄・地下鉄を実際の線形と案内色で描く */
export const RailLayer = memo(function RailLayer({ data, selected, skip, onPick }: { data: RailData; selected?: string; /** 名前を出さない駅 */ skip?: readonly string[]; onPick: Pick }) {
  const on = data.lines.find((l) => l.id === selected); const names = useMemo(() => (on ? levels(on.pts, 1) : levels(data.stations, 4)), [on, data]);
  const list = [...data.lines].sort((a, b) => Number(a.id === selected) - Number(b.id === selected));
  return <g className={`rail${selected ? ' rail-pick' : ''}`}><path className="rail-jr" d={data.jr} />
    {list.map((l) => <g key={l.id} className={`rl${l.id === selected ? ' rl-on' : ''}${l.color ? '' : ' rl-none'}${dark(l.color ?? '#aaaaaa') ? ' rl-dark' : ''}`} style={{ '--c': l.color ?? '#b9c4c9' } as React.CSSProperties} data-line={l.id}><path className="rl-case" d={l.d} /><path className="rl-line" d={l.d} /><path className="rl-dots" d={l.dots} /><path className="rl-hit" d={l.d} onClick={stop(() => onPick(l.id))}><title>{l.company} {l.name}</title></path></g>)}
    <g className="rail-names" aria-hidden>{names.filter((s) => !skip?.includes(s.name)).map((s, i) => <g key={i} className={`lv lv${s.lv}`} transform={`translate(${s.x},${s.y})`}><g className="unscale"><text x={7} y={4}>{s.name}</text></g></g>)}</g></g>;
});
/** 幕末の領分。色は、隣と見分けるための塗り分け（藩）と、幕領・そのほかの区別だけ */
export const HanLayer = memo(function HanLayer({ data, selected, onPick }: { data: HanData; selected?: string; onPick: Pick }) {
  return <g className="han">{data.list.map((h) => <path key={h.name} d={h.d} className={`han-${h.type}${h.type === 'han' ? ' han-' + h.tint : ''}${h.name === selected ? ' han-on' : ''}`} data-han={h.name} onClick={stop(() => onPick(h.name))}><title>{h.name}</title></path>)}</g>;
});
export const HanLabels = memo(function HanLabels({ data }: { data: HanData }) {
  return <g className="han-t" aria-hidden>{data.list.filter((h) => h.type === 'han' && h.area > 60).map((h) => <g key={h.name} transform={T(h.at)} className={h.area > 2300 ? 'h-n' : h.area > 700 ? 'h-m' : h.area > 250 ? 'h-c' : 'h-near'}><g className="unscale"><text>{h.short}</text></g></g>)}</g>;
});
