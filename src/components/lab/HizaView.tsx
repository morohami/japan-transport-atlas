import { ArrowLeft, ArrowRight, Footprints } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { parts, scenes as raw, sourcesOf, type Scene } from '../../data/hiza';
import { journeys } from '../../data/journeys';
import { postArt } from '../../data/postArt';
import { roadShape, toXY, type Box } from '../../lib/geo';
import { useStore } from '../../lib/store';
import type { LngLat } from '../../types/atlas';
import { AtlasMap, type MapRoute } from '../map/AtlasMap';
import { PostPicture } from '../PostArt';
import { Sources } from '../Rich';
import { Roads, seen, standAt } from './roads';
const none: MapRoute[] = []; const tk = roadShape('edo-tokaido')!, ise = roadShape('edo-ise')!, yodo = roadShape('edo-yodo')!;
/** 街道と川の場面は、点を線の上に置く */
const scenes: Scene[] = raw.map((x) => { const w = x.part === 'tokaido' ? tk : x.part === 'ise' && x.id !== 'daidai' && x.id !== 'ujibashi' ? ise : ['枚方', '淀川の堤', '伏見'].includes(x.spot) ? yodo : null; return w ? { ...x, at: w.on(x.at) } : x; }); const last = scenes.length - 1;
const far = (a: LngLat, b: LngLat) => Math.hypot((a[0] - b[0]) * Math.cos((a[1] * Math.PI) / 180), a[1] - b[1]) * 111.2;
const num = (id: string) => scenes.findIndex((x) => x.id === id); const at = (id: string) => scenes[num(id)].at;
/** 地図の点。同じ所の場面は、一つの点にまとめる */
const dots = scenes.reduce<{ spot: string; at: LngLat; from: number; to: number }[]>((l, x, i) => { const p = l.find((q) => q.spot === x.spot); if (p) p.to = i; else l.push({ spot: x.spot, at: x.at, from: i, to: i }); return l; }, []);
/** 歩いた線。東海道と伊勢街道と淀川は道の形、京と大坂の町の中は場面どうしを結ぶ。伊勢から伏見までは、本に道中の話がないので引かない */
const walked = (() => {
  const pl = (l: LngLat[]) => 'M' + l.map((p) => toXY(p).map((v) => v.toFixed(3)).join()).join('L');
  const oi = num('manju'), fu = num('fushimi'), kt = num('kitano'), sc = num('setchin'); const edo = journeys[0].stops[0].at;
  return (i: number) => { const x = scenes[i].at; let d = tk.cut(edo, i < oi ? x : at('manju')); if (i > oi) d += ise.cut(at('manju'), scenes[Math.min(i, num('ujibashi'))].at); if (i > num('ujibashi')) d += yodo.cut(at('fushimi'), i === num('kurawanka') ? at('kurawanka') : at('norikae')); if (i > fu) d += pl(scenes.slice(fu, Math.min(i, kt) + 1).map((s) => s.at)); if (i >= sc) d += yodo.cut(at('fushimi'), [135.51, 34.69]) + pl([[135.51486, 34.69113], ...scenes.slice(sc, i + 1).map((s) => s.at)]); return d; };
})();
/** 名前を出す点。いまの所を先に、近すぎる所は出さない */
const named = (s: Scene) => { const l = [...dots].sort((p, q) => far(p.at, s.at) - far(q.at, s.at)); const o: typeof dots = []; for (const p of l) if (o.every((q) => far(p.at, q.at) > 4.2)) o.push(p); return new Set(o.map((p) => p.spot)); };
/** 倍率は、どの場面でも同じ */
const wide = 0.15; const boxAt = ([x, y]: LngLat): Box => [x - wide * 1.2, y - wide, x + wide * 1.2, y + wide];
export function HizaView() {
  const { d } = useStore(); const [i, set] = useState(Math.min(seen.get('hiza') ?? 0, last)); const card = useRef<HTMLElement>(null), strip = useRef<HTMLDivElement>(null);
  const s: Scene = scenes[i], a = scenes[i - 1], b = scenes[i + 1], part = parts.find((p) => p.id === s.part)!, first = a?.part !== s.part; const go = (x: number) => { const n = Math.max(0, Math.min(last, x)); seen.set('hiza', n); set(n); };
  const names = useMemo(() => named(s), [s]); const all = useMemo(() => walked(last), []), gone = useMemo(() => walked(i), [i]); const art = s.stop && postArt[s.stop] ? s.stop : null;
  useEffect(() => { const f = (e: KeyboardEvent) => { if ((e.target as HTMLElement).closest('input,select,dialog')) return; if (e.key === 'ArrowRight') go(i + 1); if (e.key === 'ArrowLeft') go(i - 1); }; addEventListener('keydown', f); return () => removeEventListener('keydown', f); });
  useEffect(() => { card.current?.scrollTo(0, 0); const e = strip.current; if (e && e.scrollWidth > e.clientWidth) e.scrollTo({ left: ((i + 0.5) / scenes.length) * e.scrollWidth - e.clientWidth / 2, behavior: 'smooth' }); }, [i]);
  return <div className="jn hz"><header className="jn-h"><h2 className="sr-only">東海道中膝栗毛</h2><Roads /></header>
    <article className="jn-card" aria-live="polite" ref={card}>
      {first && <p className="hz-lead">{part.lead}</p>}
      <p className="hz-k">{s.place}</p><h3>{s.title}</h3>
      <div className={`hz-b${s.poem ? '' : ' solo'}`}><div><p>{s.text}</p>{s.note && <p className="hz-n">{s.note}</p>}</div>{s.poem && <blockquote lang="ja"><p>{s.poem[0]}</p><p>{s.poem[1]}</p></blockquote>}</div>
      {s.gloss && <p className="hz-g">{s.gloss}</p>}
      {art && <PostPicture key={art} id={art} brief />}
      <div className="jn-foot"><Sources ids={[...sourcesOf(s), ...(art ? postArt[art].sourceIds : [])]} />{s.stop && <button className="mini-btn" onClick={() => { standAt('tokaido', s.stop!); d({ t: 'pick', key: 'trip', id: 'tokaido' }); }}><Footprints size={14} />{journeys[0].stops.find((q) => q.id === s.stop)!.name}を見る</button>}</div></article>
    <div className="jn-map"><AtlasMap label={`${s.place}の地図`} routes={none} box={boxAt(s.at)} fitKey="hiza" follow={{ at: s.at, key: s.spot + i, margin: 0.24 }} drawKey="hiza"><path className="jn-road" d={all} /><path className="jn-road walked" d={gone} />{dots.map((q) => { const on = q.spot === s.spot, [x, y] = toXY(q.at);return <g key={q.spot} transform={`translate(${x},${y})`} className={`jn-dot${on ? ' on' : q.from < i ? ' past' : ''}`} onClick={() => !on && go(q.from)}><g className="unscale"><circle r={on ? 9 : 6} />{names.has(q.spot) && <text x={0} y={on ? -17 : 24} textAnchor="middle">{q.spot}</text>}</g></g>; })}</AtlasMap></div>
    <footer className="jn-line hz-line"><button className="hz-go" disabled={!a} onClick={() => go(i - 1)} aria-label={a ? `前の場面。${a.title}` : '最初の場面'}><ArrowLeft size={20} /></button><button className="hz-go nx" onClick={() => (b ? go(i + 1) : d({ t: 'pick', key: 'trip', id: 'nakasendo' }))} aria-label={b ? `次の場面。${b.title}` : '中山道を歩く'}><span>{b ? <><small>{b.part !== s.part ? parts.find((p) => p.id === b.part)!.name + 'へ' : b.spot}</small>{b.title}</> : <><small>木曽路は</small>中山道を歩く</>}</span><ArrowRight size={20} /></button>
      <div className="jn-strip" ref={strip}><div className="jn-track hz-track">{scenes.map((x, j) => <button key={x.id} tabIndex={-1} style={{ left: ((j + 0.5) / scenes.length) * 100 + '%' }} className={j === i ? 'on' : j < i ? 'past' : ''} onClick={() => go(j)} aria-label={x.title} title={`${x.spot}　${x.title}`} />)}{parts.map((p) => { const f = scenes.findIndex((x) => x.part === p.id), n = scenes.filter((x) => x.part === p.id).length; return <button key={p.id} tabIndex={-1} className={`hz-p${p.id === s.part ? ' on' : ''}`} style={{ left: (f / scenes.length) * 100 + '%', width: (n / scenes.length) * 100 + '%' }} onClick={() => go(f)}>{p.name}</button>; })}</div></div></footer></div>;
}
