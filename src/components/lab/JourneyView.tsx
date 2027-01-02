import { Map as MapIcon, Pause, Play } from 'lucide-react';
import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { journeys, type Road, type Stop } from '../../data/journeys';
import { boxOf, linePath, roadShape, type Box } from '../../lib/geo';
import { roadsOf, wayOf } from '../../lib/ways';
import type { LngLat } from '../../types/atlas';
import { telling, useStore } from '../../lib/store';
import { StopCard } from '../stop/StopCard';
import { Walk } from '../map/Walk';
import { seen } from './roads';
import { StopDots } from './StopDots';
import { useWind } from '../../lib/wind';
import { Foot, Side, useWayMap } from '../dictionary/wayFrame';
const HizaView = lazy(() => import('./HizaView').then((m) => ({ default: m.HizaView })));
const far = (a: LngLat, b: LngLat) => Math.hypot((a[0] - b[0]) * Math.cos((a[1] * Math.PI) / 180), a[1] - b[1]) * 111.2;
/** 帯の上の位置（0〜1）。道のりの記録がない所は、前後のあいだに直線の距離で割りふる */
const spots = (r: Road) => { const l = r.stops; const c = [0]; for (let i = 1; i < l.length; i++) c.push(c[i - 1] + far(l[i - 1].at, l[i].at)); const k = l.map((s, i) => [i, s.km] as const).filter((x) => x[1] !== undefined) as [number, number][]; if (!k.length || k[0][0]) k.unshift([0, 0]); const v = l.map((_, i) => { const b = k.findIndex((x) => x[0] >= i); if (b < 0) { const q = k.at(-1)!; return q[1] + c[i] - c[q[0]]; } if (k[b][0] === i) return k[b][1]; const p = k[b - 1], q = k[b]; return p[1] + ((c[i] - c[p[0]]) / (c[q[0]] - c[p[0]] || 1)) * (q[1] - p[1]); }); const s = v[0], e = v.at(-1)!; return v.map((x) => (x - s) / (e - s)); };
const bare = (s: string) => s.replace(/（.*/, '').replace(/宿$/, '');
/** 帯に書く関所や渡しの名前。幅600pxほどの帯で重ならない分だけ */
const named = (l: { q: Stop; j: number }[], at: number[]) => { let end = 0.11; return l.filter(({ q, j }) => { const w = (bare(q.name).length * 13) / 600; if (at[j] - w / 2 < end || at[j] + w / 2 > 0.76) return false; end = at[j] + w / 2 + 0.012; return true; }); };
/** 江戸から、宿場を1つずつ進む */
export function JourneyView() { return useStore().s.pick.trip === 'hiza' ? <Suspense fallback={null}><HizaView /></Suspense> : <RoadView />; }
function RoadView() {
  const { s: st, d } = useStore(); const r = journeys.find((x) => x.id === st.pick.trip) ?? journeys[0]; const [n, set] = useState(seen.get(r.id) ?? 0); const setN = (x: number) => { seen.set(r.id, x); set(x); d({ t: 'did', id: 'sta:' + r.stops[x].id }); }; const [play, setPlay] = useState(false); const i = Math.min(n, r.stops.length - 1); const s = r.stops[i]; const strip = useRef<HTMLDivElement>(null), card = useRef<HTMLElement>(null);
  const at = useMemo(() => spots(r), [r]);
  const shape = useMemo(() => roadShape('edo-' + r.id), [r]); /* 中山道の線は草津まで。その先は東海道の線を借りる */ const j = r.id === 'nakasendo' ? r.stops.findIndex((q) => q.name.startsWith('草津')) : -1; const path = (n: number) => (!shape ? linePath(r.stops.slice(0, n + 1).map((q) => q.at)) : j > 0 && n > j ? shape.cut(r.stops[0].at, r.stops[j].at) + roadShape('edo-tokaido')!.cut(r.stops[j].at, r.stops[n].at) : shape.cut(r.stops[0].at, r.stops[n].at)); const road = useMemo(() => path(r.stops.length - 1), [r]), gone = useMemo(() => (i ? path(i) : ''), [r, i]); // eslint-disable-line
  const { wind, go: roll } = useWind(card, r.id, i, setN, { lead: 0 }); const go = (x: number) => roll(Math.max(0, Math.min(r.stops.length - 1, x))), call = (x: number) => { setPlay(false); go(x); }; const pass = useRef(go); pass.current = go;
  useEffect(() => { set(seen.get(r.id) ?? 0); setPlay(false); }, [r.id]);
  /* 横の話で宿場を押したら、その宿へ */ const told = telling(st); useEffect(() => { const x = told ? r.stops.findIndex((q) => q.id === st.taleAt) : -1; if (x >= 0) call(x); }, [told, st.taleAt, r.id]); // eslint-disable-line
  useEffect(() => { if (!play) return; if (i >= r.stops.length - 1) { setPlay(false); return; } const t = setTimeout(() => pass.current(i + 1), 2600); return () => clearTimeout(t); }, [play, i, r]);
  useEffect(() => { const f = (e: KeyboardEvent) => { if ((e.target as HTMLElement).closest('input,select,dialog')) return; if (e.key === 'ArrowRight') call(i + 1); if (e.key === 'ArrowLeft') call(i - 1); }; addEventListener('keydown', f); return () => removeEventListener('keydown', f); });
  useEffect(() => { const e = strip.current; if (e && e.scrollWidth > e.clientWidth) e.scrollTo({ left: at[i] * e.scrollWidth - e.clientWidth / 2, behavior: 'smooth' }); }, [i, at]);
  /* 倍率は道ごとに一つ。宿場のあいだの、ふつうの距離（中央値）の2つ分が入る広さ */
  const wide = useMemo(() => { const l = r.stops.slice(1).map((q, j) => far(q.at, r.stops[j].at)).filter((x) => x > 1).sort((x, y) => x - y); return (l[l.length >> 1] / 111.2) * 2.2; }, [r]); const box: Box = [s.at[0] - wide * 1.2, s.at[1] - wide, s.at[0] + wide * 1.2, s.at[1] + wide];
  /* 地図は道の全体を出したまま動かさない。2本ある道筋では、どちらを歩いても同じ範囲。寄るのは「選んだ所を拡大」を押したときだけ */ const way = wayOf(st); const whole = useMemo(() => boxOf(roadsOf(way).flatMap(([id]) => journeys.find((x) => x.id === id)!.stops.map((q) => q.at))), [way]);
  useWayMap({ label: `${r.name}の地図。いまは${s.name}`, spot: box, ...(way === 'tokaido' ? {} : { reach: whole }) }, [r, i, whole]);
  const special = r.stops.map((q, j) => ({ q, j })).filter(({ q }) => q.mark);
  return <><path className="jn-road" d={road} /><Walk key={r.id} className="jn-road walked" d={gone} /><StopDots list={r.stops.map((q, j) => ({ key: q.id + j, at: q.at, name: bare(q.name), on: j === i, past: j < i, mark: !!q.mark, go: () => call(j) }))} />
    <Side><div className="way-j"><article className="jn-card" ref={card} onScroll={wind} tabIndex={-1}><ol className="wy-s">{r.stops.map((q, j) => <li key={q.id + j} data-wd className={j === i ? 'on' : undefined}><StopCard r={r} i={j} go={call} h="h3" onOpen={() => setPlay(false)} foot={(q.post || q.mark) && <button className="mini-btn" onClick={() => d(q.post ? { t: 'jumpPost', id: q.post.id } : { t: 'jumpMark', id: q.id })}><MapIcon size={14} />地図の画面で見る</button>} /></li>)}</ol><div className="wd-pad" aria-hidden="true" /></article>
    </div></Side>
    <Foot><div className="wf"><button className="wf-go" onClick={() => { if (!play && i >= r.stops.length - 1) go(0); setPlay(!play); }} aria-label={play ? '止める' : '歩く'}>{play ? <Pause size={20} /> : <Play size={20} />}<span>{play ? '止まる' : '歩く'}</span></button>
      <div className="jn-strip" ref={strip}><div className="jn-track"><i className="jn-done" style={{ width: at[i] * 100 + '%' }} />{r.stops.map((q, j) => <button key={q.id + j} tabIndex={-1} style={{ left: at[j] * 100 + '%' }} className={`${q.mark ? 'mk-t' : ''}${j === i ? ' on' : j < i ? ' past' : ''}`} onClick={() => call(j)} aria-label={q.name} title={q.name} />)}
        <span className="jn-end">{bare(r.stops[0].name)}</span>{named(special, at).map(({ q, j }) => <span key={q.id} style={{ left: at[j] * 100 + '%' }}>{bare(q.name).replace('関所', '関')}</span>)}<span className="jn-end e">{bare(r.stops.at(-1)!.name)}{r.total && <small>{r.total}</small>}</span></div></div></div></Foot></>;
}
