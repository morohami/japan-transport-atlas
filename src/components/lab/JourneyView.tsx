import { Map as MapIcon, Pause, Play } from 'lucide-react';
import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { journeys, type Road } from '../../data/journeys';
import { boxOf, linePath, roadShape, type Box } from '../../lib/geo';
import type { LngLat } from '../../types/atlas';
import { telling, useStore } from '../../lib/store';
import { AtlasMap, type MapRoute } from '../map/AtlasMap';
import { StopCard } from '../stop/StopCard';
import { Walk } from '../map/Walk';
import { seen } from './roads';
import { StopDots } from './StopDots';
const HizaView = lazy(() => import('./HizaView').then((m) => ({ default: m.HizaView })));
const far = (a: LngLat, b: LngLat) => Math.hypot((a[0] - b[0]) * Math.cos((a[1] * Math.PI) / 180), a[1] - b[1]) * 111.2;
/** 帯の上の位置（0〜1）。道のりの記録がない所は、前後のあいだに直線の距離で割りふる */
const spots = (r: Road) => { const l = r.stops; const c = [0]; for (let i = 1; i < l.length; i++) c.push(c[i - 1] + far(l[i - 1].at, l[i].at)); const k = l.map((s, i) => [i, s.km] as const).filter((x) => x[1] !== undefined) as [number, number][]; if (!k.length || k[0][0]) k.unshift([0, 0]); const v = l.map((_, i) => { const b = k.findIndex((x) => x[0] >= i); if (b < 0) { const q = k.at(-1)!; return q[1] + c[i] - c[q[0]]; } if (k[b][0] === i) return k[b][1]; const p = k[b - 1], q = k[b]; return p[1] + ((c[i] - c[p[0]]) / (c[q[0]] - c[p[0]] || 1)) * (q[1] - p[1]); }); const s = v[0], e = v.at(-1)!; return v.map((x) => (x - s) / (e - s)); };
const bare = (s: string) => s.replace(/（.*/, '').replace(/宿$/, '');
const none: MapRoute[] = [];
/** 江戸から、宿場を1つずつ進む */
export function JourneyView() { return useStore().s.pick.trip === 'hiza' ? <Suspense fallback={<p className="view-wait" role="status"><i />読み込み中…</p>}><HizaView /></Suspense> : <RoadView />; }
function RoadView() {
  const { s: st, d } = useStore(); const r = journeys.find((x) => x.id === st.pick.trip) ?? journeys[0]; const [n, set] = useState(seen.get(r.id) ?? 0); const setN = (x: number) => { seen.set(r.id, x); set(x); d({ t: 'did', id: 'sta:' + r.stops[x].id }); }; const [play, setPlay] = useState(false); const i = Math.min(n, r.stops.length - 1); const s = r.stops[i]; const strip = useRef<HTMLDivElement>(null), card = useRef<HTMLElement>(null);
  const at = useMemo(() => spots(r), [r]);
  const shape = useMemo(() => roadShape('edo-' + r.id), [r]); /* 中山道の線は草津まで。その先は東海道の線を借りる */ const j = r.id === 'nakasendo' ? r.stops.findIndex((q) => q.name.startsWith('草津')) : -1; const path = (n: number) => (!shape ? linePath(r.stops.slice(0, n + 1).map((q) => q.at)) : j > 0 && n > j ? shape.cut(r.stops[0].at, r.stops[j].at) + roadShape('edo-tokaido')!.cut(r.stops[j].at, r.stops[n].at) : shape.cut(r.stops[0].at, r.stops[n].at)); const road = useMemo(() => path(r.stops.length - 1), [r]), gone = useMemo(() => (i ? path(i) : ''), [r, i]); // eslint-disable-line
  const go = (x: number) => { setPlay(false); setN(Math.max(0, Math.min(r.stops.length - 1, x))); };
  useEffect(() => { set(seen.get(r.id) ?? 0); setPlay(false); }, [r.id]);
  /* 横の話で宿場を押したら、その宿へ */ const told = telling(st); useEffect(() => { const x = told ? r.stops.findIndex((q) => q.id === st.taleAt) : -1; if (x >= 0) go(x); }, [told, st.taleAt, r.id]); // eslint-disable-line
  useEffect(() => { if (!play) return; if (i >= r.stops.length - 1) { setPlay(false); return; } const t = setTimeout(() => setN(i + 1), 2600); return () => clearTimeout(t); }, [play, i, r]);
  useEffect(() => { const f = (e: KeyboardEvent) => { if ((e.target as HTMLElement).closest('input,select,dialog')) return; if (e.key === 'ArrowRight') go(i + 1); if (e.key === 'ArrowLeft') go(i - 1); }; addEventListener('keydown', f); return () => removeEventListener('keydown', f); });
  /* 進んだら、上から読む */ useEffect(() => { card.current?.scrollTo(0, 0); }, [i, r]);
  useEffect(() => { const e = strip.current; if (e && e.scrollWidth > e.clientWidth) e.scrollTo({ left: at[i] * e.scrollWidth - e.clientWidth / 2, behavior: 'smooth' }); }, [i, at]);
  /* 倍率は道ごとに一つ。宿場のあいだの、ふつうの距離（中央値）の2つ分が入る広さ */
  const wide = useMemo(() => { const l = r.stops.slice(1).map((q, j) => far(q.at, r.stops[j].at)).filter((x) => x > 1).sort((x, y) => x - y); return (l[l.length >> 1] / 111.2) * 2.2; }, [r]); const box: Box = [s.at[0] - wide * 1.2, s.at[1] - wide, s.at[0] + wide * 1.2, s.at[1] + wide];
  /* 地図は道の全体を出したまま動かさない。寄るのは「選んだ所を拡大」を押したときだけ */ const whole = useMemo(() => boxOf(r.stops.map((q) => q.at)), [r]);
  const special = r.stops.map((q, j) => ({ q, j })).filter(({ q }) => q.mark);
  return <div className="jn"><h2 className="sr-only">{r.name}</h2>
    <article className="jn-card" aria-live="polite" ref={card}><div className="jn-text"><StopCard r={r} i={i} go={go} h="h3" onOpen={() => setPlay(false)} foot={(s.post || s.mark) && <button className="mini-btn" onClick={() => d(s.post ? { t: 'jumpPost', id: s.post.id } : { t: 'jumpMark', id: s.id })}><MapIcon size={14} />地図の画面で見る</button>} /></div></article>
    <div className="jn-map"><AtlasMap label={`${r.name}の地図。いまは${s.name}`} routes={none} box={whole} hiRelief inset={{ top: 44, left: 34, right: 56, bottom: 20 }} spot={box} fitKey={r.id} drawKey={r.id}><path className="jn-road" d={road} /><Walk key={r.id} className="jn-road walked" d={gone} /><StopDots list={r.stops.map((q, j) => ({ key: q.id + j, at: q.at, name: bare(q.name), on: j === i, past: j < i, mark: !!q.mark, go: () => go(j) }))} /></AtlasMap></div>
    <footer className="jn-line"><button className="du-play" onClick={() => { if (!play && i >= r.stops.length - 1) setN(0); setPlay(!play); }} aria-label={play ? '止める' : '歩く'}>{play ? <Pause size={20} /> : <Play size={20} />}</button>
      <div className="jn-strip" ref={strip}><div className="jn-track"><i className="jn-done" style={{ width: at[i] * 100 + '%' }} />{r.stops.map((q, j) => <button key={q.id + j} tabIndex={-1} style={{ left: at[j] * 100 + '%' }} className={`${q.mark ? 'mk-t' : ''}${j === i ? ' on' : j < i ? ' past' : ''}`} onClick={() => go(j)} aria-label={q.name} title={q.name} />)}
        <span className="jn-end">{bare(r.stops[0].name)}</span>{special.filter(({ j }) => at[j] > 0.07 && at[j] < 0.95).map(({ q, j }) => <span key={q.id} style={{ left: at[j] * 100 + '%' }}>{bare(q.name).replace('関所', '関')}</span>)}<span className="jn-end e">{bare(r.stops.at(-1)!.name)}</span></div></div>
      <p className="jn-key"><i />宿場<i className="k2" />関所・渡し・木戸・橋{r.total && <span>全長 {r.total}</span>}</p></footer></div>;
}
