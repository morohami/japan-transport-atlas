import { ArrowRight, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { corridorName } from '../../data/corridors';
import { eras } from '../../data/eras';
import { modeById } from '../../data/modes';
import { nodeById } from '../../data/nodes';
import { routeById, routes } from '../../data/routes';
import { whatIfForRoute } from '../../data/whatIf';
import { civicById } from '../../data/civicsTree';
import { techById } from '../../data/techTree';
import { eraEnd, isOpen, isPast, netData, since, YEAR1, YEARX } from '../../lib/net';
import { history, kmOf } from '../../lib/stations';
import { useLazy } from './Overlays';
import { useStore } from '../../lib/store';
import { landmarkById } from '../../data/landmarks';
import { shinStations } from '../../data/posts';
import type { EraId } from '../../types/atlas';
import { StationDetail } from './StationDetail';
import { NRoadDetail } from './NRoadDetail';
import { HanDetail, LineDetail, MarkDetail, PostDetail, ShinDetail } from './OverlayDetails';
import { Rich, Sources } from '../Rich';
export function Drawer() {
  const { s, d } = useStore(); const [snap, setSnap] = useState<'half' | 'full'>('half'); const ref = useRef<HTMLElement>(null); const drag = useRef<number | null>(null); const id = s.sel?.id;
  useEffect(() => { ref.current?.querySelector('.drawer-body')?.scrollTo(0, 0); }, [id]);
  useEffect(() => { const f = (e: KeyboardEvent) => { if (e.key === 'Escape') d({ t: 'select', sel: null }); }; addEventListener('keydown', f); return () => removeEventListener('keydown', f); }, [d]);
  if (!s.sel) return null; const close = () => d({ t: 'select', sel: null });
  const end = (y: number) => { if (drag.current === null) return; const dy = y - drag.current; drag.current = null; if (ref.current) ref.current.style.removeProperty('--drag'); if (dy > 60) { if (snap === 'full') setSnap('half'); else close(); } else if (dy < -40) setSnap('full'); else if (Math.abs(dy) < 6) setSnap(snap === 'full' ? 'half' : 'full'); };
  return <aside ref={ref} className={`drawer snap-${snap}`} aria-label="詳細">
    <button className="grip" aria-label={snap === 'full' ? '詳細を縮める' : '詳細を広げる'} onPointerDown={(e) => { drag.current = e.clientY; e.currentTarget.setPointerCapture(e.pointerId); }} onPointerMove={(e) => { if (drag.current !== null) ref.current?.style.setProperty('--drag', Math.max(-300, e.clientY - drag.current) + 'px'); }} onPointerUp={(e) => end(e.clientY)} onPointerCancel={() => { drag.current = null; }} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setSnap(snap === 'full' ? 'half' : 'full'); } }}><i /></button>
    <button className="drawer-x" onClick={close} aria-label="詳細を閉じる"><X size={18} /></button>
    <div className="drawer-body"><Detail type={s.sel.type} id={s.sel.id} /></div>
  </aside>;
}
const details = { node: NodeDetail, route: RouteDetail, mark: MarkDetail, post: PostDetail, shin: ShinDetail, line: LineDetail, han: HanDetail, sta: StationDetail, nr: NRoadDetail };
function Detail({ type, id }: { type: keyof typeof details; id: string }) { const C = details[type]; return <><Away type={type} id={id} /><C id={id} /></>; }
/** 時代や年を動かして、選んだものが今の地図の時代と合わなくなったときの一言と、戻るボタン */
function Away({ type, id }: { type: keyof typeof details; id: string }) {
  const { s, d } = useStore(); const back = (text: string, era: EraId, year?: number) => <p className="not-yet away"><span>{text}</span><button onClick={() => d(year ? { t: 'year', year } : { t: 'era', era })}>{year ? `${year}年` : eras[era - 1].short}の地図にする</button></p>; const now = eras[s.era - 1].short;
  if (type === 'mark') { const l = landmarkById.get(id); return l && l.eraId !== s.era ? back(`${eras[l.eraId - 1].short}のもの。いまの地図は${now}。`, l.eraId) : null; }
  if ((type === 'post' || type === 'han') && s.era !== 2) return back(`江戸のもの。いまの地図は${now}。`, 2);
  if (type === 'sta' && s.era < 3) return back(`${now}には、鉄道の駅はまだない。`, 3);
  if (type === 'shin') { const p = shinStations.find((x) => x.name === id); return p && (s.era < 3 || p.from > s.year) ? back(`${s.era < 3 ? now : s.year + '年'}には、新幹線はまだ来ていない。`, 4, p.from) : null; }
  return null;
}
/** 町の点。駅のデータにある線（いまも通るもの）と、道・港・空港の出来事を、年の順に1本にする */
function NodeDetail({ id }: { id: string }) {
  const { s, d } = useStore(); const n = nodeById.get(id)!; const { data: net } = useLazy(n.sta.length > 0, netData);
  const stas = useMemo(() => (net ? n.sta.flatMap((name) => net.stations.filter((x) => x.name === name && !x.tram && x.to === 9999 && (kmOf(x.at, n.coordinates) < 9 || (name === '新潟' && x.from === 1904)))) : []), [net, n]);
  const rows = useMemo(() => { const seen = new Set<string>(); const l: { y: number; t: string; sub?: string; sta?: string }[] = n.ev.map(([y, t]) => ({ y, t }));
    for (const x of stas) for (const h of history(x)) { const k = h.line + h.company; if (h.e < 9999 || seen.has(k)) continue; seen.add(k); const as = n.as?.[h.line]; if (as === null) continue; l.push({ y: as?.[0] ?? h.y, t: as?.[1] ?? h.line, sub: h.company, sta: n.sta.length > 1 ? x.name : undefined }); }
    return l.sort((a, b) => a.y - b.y); }, [n, stas]); const main = stas[0] && stas.filter((x) => x.name === stas[0].name).sort((a, b) => b.lines.length - a.lines.length)[0]; const now = s.era < 3 ? (s.era === 1 ? 1000 : 1867) : s.year;
  return <>
    <header className="sign sign-blue"><p className="sign-k">{n.place}</p><h2>{n.name.split('・').map((p, i) => <span key={i}>{i > 0 && '・'}{p}<wbr /></span>)}</h2></header>
    <section><p className="node-what">{n.what}</p><p className="lead-p"><Rich text={n.say} era={n.from === 1 && s.era === 1 ? 1 : undefined} /></p></section>
    {n.num.length > 0 && <section><dl className="metrics">{n.num.map(([l, v, w]) => <div key={l}><dt>{l}</dt><dd>{v}</dd>{w && <dd className="m-p">{w}</dd>}</div>)}</dl></section>}
    {rows.length > 0 && <section><h3>何が、いつ来たか</h3><ol className="yl">{rows.map((r) => <li key={r.y + r.t + r.sub} className={`${r.y > now ? 'yet' : ''}${r.sub ? '' : ' ev'}`}><button onClick={() => d(r.y >= 1872 ? { t: 'year', year: r.y } : { t: 'era', era: 2 })}><b>{r.y}</b><span>{r.t}{r.sub && <small>{r.sta && `${r.sta}駅・`}{r.sub}</small>}</span></button></li>)}</ol></section>}
    {(main || n.terr || n.id === 'nihonbashi' || n.id === 'kyoto' || n.id === 'osaka') && <section className="dr-actions">
      {main && <button className="btn wide" onClick={() => d({ t: 'select', sel: { type: 'sta', id: String(main.id) } })}>{main.name}駅の、となりの駅と停まる列車<ArrowRight size={14} /></button>}
      {n.terr && <button className="btn wide" onClick={() => d({ t: 'go', go: { k: 'terr', id: n.terr! } })}>地形の画面で見る<ArrowRight size={14} /></button>}
      {n.id === 'nihonbashi' && <button className="mini-btn wide" onClick={() => d({ t: 'pick', key: 'trip', id: 'tokaido', tab: 'sta' })}>東海道の宿場を歩く<ArrowRight size={14} /></button>}
      {(n.id === 'kyoto' || n.id === 'osaka') && <button className="mini-btn wide" onClick={() => d({ t: 'pick', key: 'pair', id: 'walk|shin2020', tab: 'speed' })}>江戸〜上方の速さを比べる<ArrowRight size={14} /></button>}
    </section>}
    <section><Sources ids={n.sta.length ? [...n.sourceIds, 'SRC-39', 'SRC-39f'] : n.sourceIds} text={n.what + n.say} /></section>
  </>;
}
const roadTrip: Record<string, string> = { 'edo-tokaido': 'tokaido', 'edo-nakasendo': 'nakasendo', 'edo-nikko': 'nikko', 'edo-oshu': 'oshu', 'edo-koshu': 'koshu' };
const routeSpeed: Record<string, [string, string]> = { 'edo-tokaido': ['walk|shin2020', '歩きと新幹線の速さを比べる'], 'edo-higaki': ['taru|machi', '樽廻船と飛脚の速さを比べる'], 'rl-tokaido': ['tsugi|rail1889', '飛脚と1889年の列車を比べる'], 'sk-tokaido': ['walk|shin2020', '江戸の歩きと新幹線を比べる'], 'sk-linear': ['shin2020|linear', 'いまの新幹線とリニアを比べる'], 'sk-linear-2': ['shin2020|linear', 'いまの新幹線とリニアを比べる'] };
function RouteDetail({ id }: { id: string }) {
  const { s, d } = useStore(); const r = routeById.get(id)!; const m = modeById[r.mode]; const same = r.corridorId === 'metro' ? [] : routes.filter((x) => x.corridorId === r.corridorId && !x.status && !x.metro && (!x.aside || x.id === id) && (!x.branch || x.id === id)).sort((a, b) => a.eraId - b.eraId); const kin = routes.filter((x) => (x.branch ?? x.id) === (r.branch ?? r.id)); const text = [r.name, r.openedYear, r.problemSolved, r.historicalSignificance].join(' ');
  const trip = roadTrip[r.id], sp = routeSpeed[r.id], wi = whatIfForRoute(r.id);
  return <>
    <header className="sign" style={{ '--sign': m.ink } as React.CSSProperties}><p className="sign-k">{m.label}・{eras[r.eraId - 1].short}</p><h2>{r.name}</h2>{r.corridorId !== 'metro' && corridorName[r.corridorId] !== r.name && <p className="sign-p">{corridorName[r.corridorId]}</p>}</header>
    {isPast(r, s.era, s.year) ? <p className="not-yet"><span>{s.year}年の地図には、もう出ない線。</span><button onClick={() => d({ t: 'era', era: r.eraId })}>{eras[r.eraId - 1].short}の地図にする</button></p> : !isOpen(r, s.era, s.year) && (since[r.id] ?? 0) <= YEARX && <p className="not-yet"><span>{s.era < 3 ? eras[s.era - 1].short : s.year + '年'}には、まだない。</span><button onClick={() => { const y = since[r.id] ?? 0; d(r.eraId === 7 || y > (eraEnd[r.eraId] ?? 9999) ? { t: 'year', year: r.eraId === 7 ? y : Math.min(y, YEAR1) } : { t: 'era', era: r.eraId }); }}>{r.eraId === 7 ? `${since[r.id]}年` : (since[r.id] ?? 0) > (eraEnd[r.eraId] ?? 9999) ? `${Math.min(since[r.id], YEAR1)}年` : eras[r.eraId - 1].short}の地図にする</button></p>}
    {(r.openedYear || r.lengthKm) && <section><dl className="metrics">{r.openedYear && <div><dt>{r.mode === 'air' ? '旅客数' : r.eraId === 7 ? '開業の見込み' : '開通・整備'}</dt><dd>{r.openedYear.replace('令和6年度 ', '')}</dd>{r.mode === 'air' && <dd className="m-p">令和6年度</dd>}</div>}{r.lengthKm && <div><dt>延長</dt><dd>約{r.lengthKm}km</dd></div>}</dl></section>}
    <section><p className="lead-p"><Rich text={r.problemSolved} era={r.eraId} /></p><p className="gap"><Rich text={r.historicalSignificance} era={r.eraId} /></p><Sources ids={r.sourceIds} text={text} /></section>
    {(trip || sp || wi || r.corridorId !== 'metro') && <section className="dr-actions">
      {wi && <button className="btn wide" onClick={() => d({ t: 'whatIf', id: wi.id })}>もしこの道がなかったら？<ArrowRight size={14} /></button>}
      {trip && <button className="btn wide" onClick={() => d({ t: 'pick', key: 'trip', id: trip, tab: 'sta' })}>宿場を1つずつ歩く<ArrowRight size={14} /></button>}
      {sp && <button className="mini-btn wide" onClick={() => d({ t: 'pick', key: 'pair', id: sp[0], tab: 'speed' })}>{sp[1]}<ArrowRight size={14} /></button>}
      {r.corridorId !== 'metro' && <button className="mini-btn wide" onClick={() => d({ t: 'pick', key: 'cor', id: r.corridorId, tab: 'cor' })}>道筋の画面で見る<ArrowRight size={14} /></button>}
    </section>}
    {(r.requiredTechIds.length > 0 || r.requiredCivicIds.length > 0) && <section><h3>この路線を開いた技術と制度</h3><div className="links">{[...r.requiredTechIds.map((x) => techById.get(x)!), ...r.requiredCivicIds.map((x) => civicById.get(x)!)].map((t) => <button key={t.id} onClick={() => d({ t: 'go', go: { k: 'tree', id: t.id } })}>{t.name}<ArrowRight size={13} /></button>)}</div></section>}
    {kin.length > 1 && <section><h3>{kin[0].name}の道</h3><ol className="lineage">{kin.map((x, i) => <li key={x.id} className={x.id === id ? 'now' : ''}><button onClick={() => d({ t: 'jump', routeIds: [x.id], label: x.name })}><i style={{ background: modeById[x.mode].ink }} />{i ? x.name.replace(/^.*（|）$/g, '') : '門司から薩摩へ'}</button></li>)}</ol><button className="btn" onClick={() => d({ t: 'jump', routeIds: kin.map((x) => x.id), label: kin[0].name })} disabled={s.highlight.length > 1 && kin.every((x) => s.highlight.includes(x.id))}>{kin[0].name}を全部、地図で見る</button></section>}
    {same.length > 1 && <section><h3>同じ道筋の移り変わり</h3><ol className="lineage">{same.map((x) => <li key={x.id} className={x.id === id ? 'now' : ''}><button onClick={() => d({ t: 'jump', routeIds: [x.id], label: x.name })}><i style={{ background: modeById[x.mode].ink }} /><small>{eras[x.eraId - 1].short}</small>{x.name}</button></li>)}</ol><button className="btn" onClick={() => d({ t: 'jump', routeIds: same.map((x) => x.id), label: `${corridorName[r.corridorId]}（古代→現代）` })} disabled={s.highlight.length > 1 && same.every((x) => s.highlight.includes(x.id))}>この道筋だけを地図で重ねる</button></section>}
  </>;
}
