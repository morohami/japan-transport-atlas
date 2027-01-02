import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { corridors } from '../../data/corridors';
import { boxOf, landPath, routePath, toXY, type Box } from '../../lib/geo';
import { telling, useStore } from '../../lib/store';
import { hasSpeed, lookOf, looksOf, roadsOf, wayOf, type WayLook } from '../../lib/ways';
import { carry } from '../lab/roads';
import { AtlasMap, type MapRoute } from '../map/AtlasMap';
import { CorridorView, landOf, linesOf, type C } from './CorridorView';
import './way.css';
import { FrameCtx, type WayMap } from './wayFrame';
const JourneyView = lazy(() => import('../lab/JourneyView').then((m) => ({ default: m.JourneyView })));
const SpeedView = lazy(() => import('../lab/SpeedView').then((m) => ({ default: m.SpeedView })));
const TW = 96, TH = 60, none: MapRoute[] = [], flat = { top: 30, left: 30, right: 52, bottom: 48 };
/** 地図の右に浮かぶ板の幅。携帯では、地図の下に置くので0 */
const sideW = () => (innerWidth <= 900 ? 0 : Math.round(Math.max(372, Math.min(470, innerWidth * 0.315))));
/** 道ごとの地図の範囲。東海道は、膝栗毛の伊勢と大坂、新幹線の終点まで入れて、4つの見方で同じにする */
const land = Object.fromEntries((corridors as readonly C[]).map((c) => [c.id, c.id === 'tokaido' ? [135.18, 34.46, 140.27, 36.19] : boxOf(landOf(linesOf(c)).flatMap((r) => [...r.coordinates]))])) as Record<string, Box>;
const thumbs = (corridors as readonly C[]).map((c) => { const l = landOf(linesOf(c)); const b = boxOf(l.flatMap((r) => [...r.coordinates])); const [x0, y0] = toXY([b[0], b[3]]), [x1, y1] = toXY([b[2], b[1]]); const k = Math.min((TW - 16) / (x1 - x0), (TH - 16) / (y1 - y0)); const w = TW / k, h = TH / k; const [name, also] = c.name.split(/[（）]/); return { id: c.id, name, also, vb: `${(x0 + x1 - w) / 2} ${(y0 + y1 - h) / 2} ${w} ${h}`, d: l.map(routePath) }; });
/** 道筋。上で道を選び、1枚の地図の上で、その道の移り変わり、宿場、膝栗毛、速さを見くらべる */
export function WayView() {
  const { s, d } = useStore(); const on = wayOf(s), look = lookOf(s), looks = looksOf(on), roads = roadsOf(on), strip = useRef<HTMLUListElement>(null), row = useRef<HTMLDivElement>(null); const t = thumbs.find((x) => x.id === on) ?? thumbs[0];
  const [side, setSide] = useState<HTMLElement | null>(null), [foot, setFoot] = useState<HTMLElement | null>(null), [over, setOver] = useState<HTMLElement | null>(null), [m, map] = useState<WayMap>({});
  const frame = useMemo(() => (side && foot && over ? { side, foot, over, map } : null), [side, foot, over]);
  useEffect(() => { const e = strip.current, b = e?.querySelector<HTMLElement>('[aria-pressed=true]'); if (e && b && e.scrollWidth > e.clientWidth) e.scrollTo({ left: b.offsetLeft - (e.clientWidth - b.offsetWidth) / 2, behavior: 'smooth' }); }, [on]);
  useEffect(() => { const e = row.current, b = e?.querySelector<HTMLElement>('[aria-current]'); if (e && b && e.scrollWidth > e.clientWidth) e.scrollTo({ left: b.offsetLeft - (e.clientWidth - b.offsetWidth) / 2, behavior: 'smooth' }); }, [on, look, s.pick.trip]);
  /* 道を替えても、見方はそのまま。その見方がない道なら、移り変わりへ */
  const choose = (id: string) => { const r = roadsOf(id)[0]; if (id === on) return; if (s.tab === 'sta' && r) d({ t: 'pick', key: 'trip', id: r[0] }); else if (s.tab === 'speed' && hasSpeed(id)) return; else d({ t: 'pick', key: 'cor', id, tab: 'cor' }); };
  const see = (k: WayLook, id = '') => { if (k === look && (!id || id === s.pick.trip)) return; if (k === 'cor') d({ t: 'pick', key: 'cor', id: on, tab: 'cor' }); else if (k === 'speed') d({ t: 'tab', tab: 'speed' }); else { carry.on = k === 'hiza' && look === 'sta'; d({ t: 'pick', key: 'trip', id: k === 'hiza' ? 'hiza' : (id || (roads.find(([x]) => x === s.pick.trip) ?? roads[0])[0]), tab: 'sta' }); } };
  const box = m.reach ?? land[t.id]; const [pw, setPw] = useState(sideW); useEffect(() => { const f = () => setPw(sideW()); addEventListener('resize', f); return () => removeEventListener('resize', f); }, []); const told = telling(s), inset = useMemo(() => (told || !pw ? flat : { top: 44, left: 40, right: pw + 76, bottom: 34 }), [told, pw]);
  return <div className={`way at-${s.tab}`} style={{ '--side': pw + 'px' } as React.CSSProperties}><svg width={0} height={0} aria-hidden className="cor-defs"><defs><path id="cor-land" d={landPath} /></defs></svg>
    <ul className="cor-strip" ref={strip} aria-label="道筋を選ぶ">{thumbs.map((t) => <li key={t.id}><button aria-pressed={t.id === on} onClick={() => choose(t.id)}><svg viewBox={t.vb} aria-hidden><use href="#cor-land" />{t.d.map((p, j) => <path key={j} d={p} />)}</svg><b>{t.name}</b></button></li>)}</ul>
    {looks.length > 1 && <div className="way-n" ref={row} role="group" aria-label="この道の見方">{looks.flatMap(([k, l]): (readonly [WayLook, string, string])[] => (k === 'sta' && roads.length > 1 ? roads.map(([id, r]) => [k, r + 'の宿場', id] as const) : [[k, l, ''] as const])).map(([k, l, id]) => <button key={k + id} data-look={k} aria-current={k === look && (!id || id === s.pick.trip) ? 'page' : undefined} onClick={() => see(k, id)}>{l}</button>)}</div>}
    <div className="way-b">
      <div className="way-m"><AtlasMap label={m.label ?? `${t.name}の地図`} routes={m.routes ?? none} hide={m.hide} onRoute={m.onRoute} drawKey={m.drawKey} spot={m.spot} box={box} fitKey={box.join() + inset.right} hiRelief inset={inset}>
        {frame && <FrameCtx.Provider value={frame}><Suspense fallback={null}>{s.tab === 'sta' ? <JourneyView /> : s.tab === 'speed' ? <SpeedView /> : <CorridorView />}</Suspense></FrameCtx.Provider>}</AtlasMap><div ref={setOver} /></div>
      <div className="way-c" ref={setSide} /><footer className="way-f" ref={setFoot} /></div></div>;
}
