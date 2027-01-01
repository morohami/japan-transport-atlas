import { lazy, Suspense, useEffect, useRef } from 'react';
import { corridors } from '../../data/corridors';
import { boxOf, landPath, routePath, toXY } from '../../lib/geo';
import { useStore } from '../../lib/store';
import { hasSpeed, tripsOf, wayOf } from '../../lib/ways';
import { CorridorView, landOf, linesOf, type C } from './CorridorView';
const JourneyView = lazy(() => import('../lab/JourneyView').then((m) => ({ default: m.JourneyView })));
const SpeedView = lazy(() => import('../lab/SpeedView').then((m) => ({ default: m.SpeedView })));
const TW = 96, TH = 60;
const thumbs = (corridors as readonly C[]).map((c) => { const l = landOf(linesOf(c)); const b = boxOf(l.flatMap((r) => [...r.coordinates])); const [x0, y0] = toXY([b[0], b[3]]), [x1, y1] = toXY([b[2], b[1]]); const k = Math.min((TW - 16) / (x1 - x0), (TH - 16) / (y1 - y0)); const w = TW / k, h = TH / k; return { id: c.id, name: c.name.replace(/（.*/, ''), vb: `${(x0 + x1 - w) / 2} ${(y0 + y1 - h) / 2} ${w} ${h}`, d: l.map(routePath) }; });
/** 道筋。上で道を選び、その道の移り変わり、宿場、速さを見る */
export function WayView() {
  const { s, d } = useStore(); const on = wayOf(s), trips = tripsOf(on), strip = useRef<HTMLUListElement>(null), row = useRef<HTMLDivElement>(null);
  useEffect(() => { const e = strip.current, b = e?.querySelector<HTMLElement>('[aria-pressed=true]'); if (e && b && e.scrollWidth > e.clientWidth) e.scrollTo({ left: b.offsetLeft - (e.clientWidth - b.offsetWidth) / 2, behavior: 'smooth' }); }, [on, s.tab]);
  useEffect(() => { const e = row.current, b = e?.querySelector<HTMLElement>('[aria-current]'); if (e && b && e.scrollWidth > e.clientWidth) e.scrollTo({ left: b.offsetLeft - (e.clientWidth - b.offsetWidth) / 2, behavior: 'smooth' }); }, [on, s.tab, s.pick.trip]);
  /* 宿場を見ているときに道を替えたら、その道の宿場へ。宿場のない道なら、移り変わりへ */
  const choose = (id: string) => { const t = tripsOf(id)[0]; if (s.tab === 'sta' && t) d({ t: 'pick', key: 'trip', id: t[0] }); else if (s.tab === 'speed' && hasSpeed(id)) return; else d({ t: 'pick', key: 'cor', id, tab: 'cor' }); };
  return <div className={`way at-${s.tab}`}><svg width={0} height={0} aria-hidden className="cor-defs"><defs><path id="cor-land" d={landPath} /></defs></svg>
    <ul className="cor-strip" ref={strip} aria-label="道筋を選ぶ">{thumbs.map((t) => <li key={t.id}><button aria-pressed={t.id === on} onClick={() => choose(t.id)}><svg viewBox={t.vb} aria-hidden><use href="#cor-land" />{t.d.map((p, j) => <path key={j} d={p} />)}</svg><b>{t.name}</b></button></li>)}</ul>
    {trips.length > 0 && <div className="way-n" ref={row} role="group" aria-label="この道の見方">
      <button data-tab="cor" aria-current={s.tab === 'cor' ? 'page' : undefined} onClick={() => d({ t: 'pick', key: 'cor', id: on, tab: 'cor' })}>移り変わり</button>
      {trips.map(([id, l]) => <button key={id} data-tab="sta" aria-current={s.tab === 'sta' && s.pick.trip === id ? 'page' : undefined} onClick={() => d({ t: 'pick', key: 'trip', id, tab: 'sta' })}>{l}</button>)}
      {hasSpeed(on) && <button data-tab="speed" aria-current={s.tab === 'speed' ? 'page' : undefined} onClick={() => d({ t: 'tab', tab: 'speed' })}>速さ</button>}</div>}
    <div className="way-b"><Suspense fallback={<p className="view-wait" role="status"><i />読み込み中…</p>}>{s.tab === 'sta' ? <JourneyView /> : s.tab === 'speed' ? <SpeedView /> : <CorridorView />}</Suspense></div></div>;
}
