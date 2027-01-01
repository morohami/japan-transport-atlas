import { ChevronLeft, ChevronRight } from 'lucide-react';
import { lazy, Suspense, useEffect, useRef, type ReactNode } from 'react';
import { eras } from '../../data/eras';
import { loadRealGeo } from '../../lib/geo';
import { netData, type Net } from '../../lib/net';
import { useStore } from '../../lib/store';
import type { EraId } from '../../types/atlas';
const YearBar = lazy(() => import('../map/YearBar').then((m) => ({ default: m.YearBar })));
const warmEra = (id: number) => {
  if (id >= 2) loadRealGeo().catch(() => {});
  if (id >= 3) netData().catch(() => {});
};
export function EraSlider({ net, hint, children }: { net: Net | null; /** はじめて見る人に、物語の入口を出す */ hint?: boolean; children?: ReactNode }) {
  const { s, d } = useStore(); const go = (n: number) => { if (n >= 1 && n <= 7) d({ t: 'era', era: n as EraId }); }; const e = eras[s.era - 1];
  const listRef = useRef<HTMLOListElement>(null);
  useEffect(() => { const f = (ev: KeyboardEvent) => { if ((ev.target as HTMLElement).closest('input,textarea,select,[role=slider],.search-dlg')) return; if (ev.key === 'ArrowRight') go(s.era + 1); if (ev.key === 'ArrowLeft') go(s.era - 1); }; addEventListener('keydown', f); return () => removeEventListener('keydown', f); });
  useEffect(() => { const ol = listRef.current, cur = ol?.querySelector<HTMLElement>('[aria-current]'); if (ol && cur && ol.scrollWidth > ol.clientWidth) ol.scrollTo({ left: cur.parentElement!.offsetLeft - ol.offsetLeft - (ol.clientWidth - cur.offsetWidth) / 2, behavior: 'smooth' }); }, [s.era]);
  return <nav className="erabar" aria-label="時代">
    <button className="era-step" onClick={() => go(s.era - 1)} disabled={s.era === 1} aria-label="前の時代"><ChevronLeft size={18} /></button>
    <div className="era-now" aria-live="polite"><b>{e.id}</b><strong>{e.short}</strong><span>{e.periodLabel}</span></div>
    <ol ref={listRef}>{eras.map((x) => <li key={x.id} className={x.id < s.era ? 'past' : x.id === s.era ? 'now' : ''}><button onClick={() => go(x.id)} onPointerEnter={() => warmEra(x.id)} onFocus={() => warmEra(x.id)} aria-current={x.id === s.era ? 'step' : undefined} title={x.name}><i>{x.id}</i><span>{x.short}</span></button></li>)}</ol>
    <button className="era-step era-next" onClick={() => go(s.era + 1)} onPointerEnter={() => warmEra(s.era + 1)} onFocus={() => warmEra(s.era + 1)} disabled={s.era === 7} aria-label="次の時代"><em>次の時代へ</em><ChevronRight size={18} /></button>
    {s.era < 3 ? <p className={`era-sum${hint ? ' ask' : ''}`}><span>{e.summary}</span>{hint && <button className="era-tale" onClick={() => d({ t: 'story', id: 0 })}>物語で旅する<ChevronRight size={14} /></button>}</p> : <Suspense fallback={<p className="era-sum">{e.summary}</p>}><YearBar net={net} /></Suspense>}
    {children}
  </nav>;
}
