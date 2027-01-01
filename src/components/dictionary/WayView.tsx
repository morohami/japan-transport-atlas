import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { corridors } from '../../data/corridors';
import { boxOf, landPath, routePath, toXY, type Box } from '../../lib/geo';
import { useStore } from '../../lib/store';
import { hasSpeed, lookOf, looksOf, roadsOf, wayOf, type WayLook } from '../../lib/ways';
import { carry } from '../lab/roads';
import { AtlasMap, type MapRoute } from '../map/AtlasMap';
import { CorridorView, landOf, linesOf, type C } from './CorridorView';
import './way.css';
import { FrameCtx, type WayMap } from './wayFrame';
const JourneyView = lazy(() => import('../lab/JourneyView').then((m) => ({ default: m.JourneyView })));
const SpeedView = lazy(() => import('../lab/SpeedView').then((m) => ({ default: m.SpeedView })));
const TW = 96, TH = 60, none: MapRoute[] = [], inset = { top: 30, left: 30, right: 52, bottom: 48 };
/** 道ごとの地図の範囲。東海道は、膝栗毛の伊勢と大坂、新幹線の終点まで入れて、4つの見方で同じにする */
const land = Object.fromEntries((corridors as readonly C[]).map((c) => [c.id, c.id === 'tokaido' ? [135.18, 34.46, 140.27, 36.19] : boxOf(landOf(linesOf(c)).flatMap((r) => [...r.coordinates]))])) as Record<string, Box>;
const thumbs = (corridors as readonly C[]).map((c) => { const l = landOf(linesOf(c)); const b = boxOf(l.flatMap((r) => [...r.coordinates])); const [x0, y0] = toXY([b[0], b[3]]), [x1, y1] = toXY([b[2], b[1]]); const k = Math.min((TW - 16) / (x1 - x0), (TH - 16) / (y1 - y0)); const w = TW / k, h = TH / k; const [name, also] = c.name.split(/[（）]/); return { id: c.id, name, also, vb: `${(x0 + x1 - w) / 2} ${(y0 + y1 - h) / 2} ${w} ${h}`, d: l.map(routePath) }; });
/** 道筋。上で道を選び、1枚の地図の上で、その道の移り変わり、宿場、膝栗毛、速さを見くらべる */
export function WayView() {
  const { s, d } = useStore(); const on = wayOf(s), look = lookOf(s), looks = looksOf(on), roads = roadsOf(on), strip = useRef<HTMLUListElement>(null); const t = thumbs.find((x) => x.id === on) ?? thumbs[0];
  const [side, setSide] = useState<HTMLElement | null>(null), [foot, setFoot] = useState<HTMLElement | null>(null), [over, setOver] = useState<HTMLElement | null>(null), [m, map] = useState<WayMap>({});
  const frame = useMemo(() => (side && foot && over ? { side, foot, over, map } : null), [side, foot, over]);
  useEffect(() => { const e = strip.current, b = e?.querySelector<HTMLElement>('[aria-pressed=true]'); if (e && b && e.scrollWidth > e.clientWidth) e.scrollTo({ left: b.offsetLeft - (e.clientWidth - b.offsetWidth) / 2, behavior: 'smooth' }); }, [on]);
  /* 道を替えても、見方はそのまま。その見方がない道なら、移り変わりへ */
  const choose = (id: string) => { const r = roadsOf(id)[0]; if (id === on) return; if (s.tab === 'sta' && r) d({ t: 'pick', key: 'trip', id: r[0] }); else if (s.tab === 'speed' && hasSpeed(id)) return; else d({ t: 'pick', key: 'cor', id, tab: 'cor' }); };
  const see = (k: WayLook) => { if (k === look) return; if (k === 'cor') d({ t: 'pick', key: 'cor', id: on, tab: 'cor' }); else if (k === 'speed') d({ t: 'tab', tab: 'speed' }); else { carry.on = k === 'hiza' && look === 'sta'; d({ t: 'pick', key: 'trip', id: k === 'hiza' ? 'hiza' : (roads.find(([id]) => id === s.pick.trip) ?? roads[0])[0], tab: 'sta' }); } };
  const box = m.reach ?? land[t.id];
  return <div className={`way at-${s.tab}`}><svg width={0} height={0} aria-hidden className="cor-defs"><defs><path id="cor-land" d={landPath} /></defs></svg>
    <ul className="cor-strip" ref={strip} aria-label="道筋を選ぶ">{thumbs.map((t) => <li key={t.id}><button aria-pressed={t.id === on} onClick={() => choose(t.id)}><svg viewBox={t.vb} aria-hidden><use href="#cor-land" />{t.d.map((p, j) => <path key={j} d={p} />)}</svg><b>{t.name}</b></button></li>)}</ul>
    <div className="way-b">
      <div className="way-m"><AtlasMap label={m.label ?? `${t.name}の地図`} routes={m.routes ?? none} hide={m.hide} onRoute={m.onRoute} drawKey={m.drawKey} spot={m.spot} box={box} fitKey={box.join()} hiRelief inset={inset}>
        {frame && <FrameCtx.Provider value={frame}><Suspense fallback={null}>{s.tab === 'sta' ? <JourneyView /> : s.tab === 'speed' ? <SpeedView /> : <CorridorView />}</Suspense></FrameCtx.Provider>}</AtlasMap><div ref={setOver} /></div>
      <header className="way-h"><h2>{t.name}{t.also && <small>{t.also}</small>}</h2>
        {looks.length > 1 && <div className="way-l" role="group" aria-label="この道の見方">{looks.map(([k, l]) => <button key={k} data-look={k} aria-current={k === look ? 'page' : undefined} onClick={() => see(k)}>{l}</button>)}</div>}
        {look === 'sta' && roads.length > 1 && <div className="way-r" role="group" aria-label="歩く街道">{roads.map(([id, l]) => <button key={id} aria-pressed={s.pick.trip === id} onClick={() => d({ t: 'pick', key: 'trip', id })}>{l}</button>)}</div>}</header>
      <div className="way-c" ref={setSide} /><footer className="way-f" ref={setFoot} /></div></div>;
}
