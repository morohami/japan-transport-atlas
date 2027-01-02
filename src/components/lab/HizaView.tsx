import { ArrowLeft, ArrowRight, Footprints } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { parts, scenes as raw, sourcesOf, type Scene } from '../../data/hiza';
import { journeys } from '../../data/journeys';
import { postArt } from '../../data/postArt';
import { roadShape, toXY, type Box } from '../../lib/geo';
import { telling, useStore } from '../../lib/store';
import type { LngLat } from '../../types/atlas';
import { PostPicture } from '../PostArt';
import { Sources } from '../Rich';
import { Talk } from '../Talk';
import { Walk } from '../map/Walk';
import { StopDots } from './StopDots';
import { carry, seen, standAt } from './roads';
import { useWind } from '../../lib/wind';
import { Foot, Side, useWayMap } from '../dictionary/wayFrame';
const tk = roadShape('edo-tokaido')!, ise = roadShape('edo-ise')!, yodo = roadShape('edo-yodo')!;
/** 街道と川の場面は、点を線の上に置く */
const scenes: Scene[] = raw.map((x) => { const w = x.part === 'tokaido' ? tk : x.part === 'ise' && x.id !== 'daidai' && x.id !== 'ujibashi' ? ise : ['枚方', '淀川の堤', '伏見'].includes(x.spot) ? yodo : null; return w ? { ...x, at: w.on(x.at) } : x; }); const last = scenes.length - 1;
const num = (id: string) => scenes.findIndex((x) => x.id === id); const at = (id: string) => scenes[num(id)].at;
/** 地図の点。同じ所の場面は、一つの点にまとめる */
const dots = scenes.reduce<{ spot: string; at: LngLat; from: number; to: number }[]>((l, x, i) => { const p = l.find((q) => q.spot === x.spot); if (p) p.to = i; else l.push({ spot: x.spot, at: x.at, from: i, to: i }); return l; }, []);
/** 歩いた線。東海道と伊勢街道と淀川は道の形、京と大坂の町の中は場面どうしを結ぶ。伊勢から伏見までは、本に道中の話がないので引かない */
const walked = (() => {
  const pl = (l: LngLat[]) => 'M' + l.map((p) => toXY(p).map((v) => v.toFixed(3)).join()).join('L');
  const oi = num('manju'), fu = num('fushimi'), kt = num('kitano'), sc = num('setchin'); const edo = journeys[0].stops[0].at;
  return (i: number) => { const x = scenes[i].at; let d = tk.cut(edo, i < oi ? x : at('manju')); if (i > oi) d += ise.cut(at('manju'), scenes[Math.min(i, num('ujibashi'))].at); if (i > num('ujibashi')) d += yodo.cut(at('fushimi'), i === num('kurawanka') ? at('kurawanka') : at('norikae')); if (i > fu) d += pl(scenes.slice(fu, Math.min(i, kt) + 1).map((s) => s.at)); if (i >= sc) d += yodo.cut(at('fushimi'), [135.51, 34.69]) + pl([[135.51486, 34.69113], ...scenes.slice(sc, i + 1).map((s) => s.at)]); return d; };
})();
/** 場面ごとの、東海道でいえばどの宿場か。街道を離れた伊勢参りのあいだは、離れた宿場のまま。淀川から先は京 */
const stops = journeys[0].stops, stand = scenes.reduce<number[]>((l, x) => { l.push(x.stop ? stops.findIndex((q) => q.id === x.stop) : x.part === 'kyo' || x.part === 'osaka' ? stops.length - 1 : (l.at(-1) ?? 0)); return l; }, []);
/** その宿場に、いちばん近い場面 */
const sceneAt = (n: number) => { const gap = Math.min(...stand.map((v) => Math.abs(v - n))), q = stops[n].at, far = (i: number) => Math.hypot(scenes[i].at[0] - q[0], scenes[i].at[1] - q[1]); return stand.flatMap((v, i) => (Math.abs(v - n) === gap ? [i] : [])).reduce((a, b) => (far(b) < far(a) ? b : a)); };
/** 宿場から来たら、近い場面から。宿場を動いていなければ、前に見ていた場面のまま */
const start = () => { const was = Math.min(seen.get('hiza') ?? 0, last), n = seen.get('tokaido'); return carry.on && n !== undefined && stand[was] !== n ? sceneAt(n) : was; };
/** 「選んだ所を拡大」で寄る範囲 */
const wide = 0.15; const boxAt = ([x, y]: LngLat): Box => [x - wide * 1.2, y - wide, x + wide * 1.2, y + wide];
export function HizaView() {
  const { s: st, d } = useStore(); const [i, set] = useState(start); const card = useRef<HTMLElement>(null), strip = useRef<HTMLDivElement>(null);
  const s: Scene = scenes[i], a = scenes[i - 1], b = scenes[i + 1]; const { wind, go: roll } = useWind(card, 'hiza', i, (n) => { seen.set('hiza', n); set(n); }, { lead: 0 }); const go = (x: number) => roll(Math.max(0, Math.min(last, x)));
  /* 宿場へ替えたとき、この場面の宿場が開くようにしておく */ useEffect(() => { carry.on = false; seen.set('hiza', i); const n = seen.get('tokaido'); if (n === undefined || sceneAt(n) !== i) seen.set('tokaido', stand[i]); }, [i]);
  useWayMap({ label: `弥次さん喜多さんの旅の地図。いまは${s.place}`, spot: boxAt(s.at) }, [i]);
  /* 横の話が呼んだ場面を開く */ const told = telling(st); useEffect(() => { const n = told ? num(st.taleAt) : -1; if (n >= 0) go(n); }, [told, st.taleAt]); // eslint-disable-line
  const all = useMemo(() => walked(last), []), gone = useMemo(() => walked(i), [i]); 
  useEffect(() => { const f = (e: KeyboardEvent) => { if ((e.target as HTMLElement).closest('input,select,dialog')) return; if (e.key === 'ArrowRight') go(i + 1); if (e.key === 'ArrowLeft') go(i - 1); }; addEventListener('keydown', f); return () => removeEventListener('keydown', f); });
  useEffect(() => { const e = strip.current; if (e && e.scrollWidth > e.clientWidth) e.scrollTo({ left: ((i + 0.5) / scenes.length) * e.scrollWidth - e.clientWidth / 2, behavior: 'smooth' }); }, [i]);
  return <><path className="jn-road" d={all} /><Walk className="jn-road walked" d={gone} /><StopDots list={dots.map((q) => ({ key: q.spot, at: q.at, name: q.spot, on: q.spot === s.spot, past: q.from < i, go: () => go(q.from) }))} />
    <Side><div className="way-j hz"><article className="jn-card" ref={card} onScroll={wind} tabIndex={-1}><ol className="wy-s">{scenes.map((x, j) => { const art = x.stop && postArt[x.stop] ? x.stop : null; return <li key={x.id} data-wd className={j === i ? 'on' : undefined}>
      {scenes[j - 1]?.part !== x.part && <p className="hz-lead">{parts.find((p) => p.id === x.part)!.lead}</p>}
      <p className="hz-k">{x.place}</p><h3>{x.title}</h3>
      {art && <PostPicture id={art} brief />}
      <p className="hz-b">{x.text}</p>
      <Talk lines={x.talk} />
      {x.poem && <div className="hz-poem"><p>ここで一首</p><strong>{x.yaku}</strong><blockquote lang="ja">{x.poem[0]}<wbr />　{x.poem[1]}</blockquote></div>}
      {x.note && <p className="hz-n">{x.note}</p>}
      <div className="jn-foot"><Sources ids={[...sourcesOf(x), ...(art ? postArt[art].sourceIds : [])]} />{x.stop && <button className="mini-btn" onClick={() => { standAt('tokaido', x.stop!); d({ t: 'pick', key: 'trip', id: 'tokaido' }); }}><Footprints size={14} />{journeys[0].stops.find((q) => q.id === x.stop)!.name}を見る</button>}</div></li>; })}</ol><div className="wd-pad" aria-hidden="true" /></article>
    </div></Side>
    <Foot><div className="wf wf-hz"><button className="wf-back" disabled={!a} onClick={() => go(i - 1)} aria-label={a ? `前の場面。${a.title}` : '最初の場面'}><ArrowLeft size={20} /></button><button className="wf-go" onClick={() => (b ? go(i + 1) : d({ t: 'pick', key: 'trip', id: 'nakasendo' }))} aria-label={b ? `次の場面。${b.title}` : '中山道を歩く'}><span>{b ? <><small>{b.part !== s.part ? parts.find((p) => p.id === b.part)!.name + 'へ' : b.spot}</small>{b.title}</> : <><small>木曽路は</small>中山道を歩く</>}</span><ArrowRight size={20} /></button>
      <div className="jn-strip" ref={strip}><div className="jn-track hz-track">{scenes.map((x, j) => <button key={x.id} tabIndex={-1} style={{ left: ((j + 0.5) / scenes.length) * 100 + '%' }} className={j === i ? 'on' : j < i ? 'past' : ''} onClick={() => go(j)} aria-label={x.title} title={`${x.spot}　${x.title}`} />)}{parts.map((p) => { const f = scenes.findIndex((x) => x.part === p.id), n = scenes.filter((x) => x.part === p.id).length; return <button key={p.id} tabIndex={-1} className={`hz-p${p.id === s.part ? ' on' : ''}`} style={{ left: (f / scenes.length) * 100 + '%', width: (n / scenes.length) * 100 + '%' }} onClick={() => go(f)}>{p.name}</button>; })}</div></div></div></Foot></>;
}
