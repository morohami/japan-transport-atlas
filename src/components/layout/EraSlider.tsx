import { ChevronLeft, ChevronRight, Play } from 'lucide-react';
import { useEffect, useRef, type ReactNode } from 'react';
import { eras } from '../../data/eras';
import { loadRealGeo } from '../../lib/geo';
import { eraOfYear, netData, type Net } from '../../lib/net';
import { nroadData } from '../../lib/nroads';
import { useStore } from '../../lib/store';
import { filmPending, useSweepState } from '../../lib/sweep';
import type { EraId } from '../../types/atlas';
import { YearBar } from '../map/YearBar';
const warmEra = (id: number) => {
  if (id >= 2) loadRealGeo().catch(() => {});
  if (id >= 3) netData().catch(() => {});
};
const warmFilm = () => {
  loadRealGeo().catch(() => {});
  netData().catch(() => {});
  nroadData().catch(() => {});
};
export function EraSlider({ net, hint, children }: { net: Net | null; /** はじめて見る人に、物語の入口を出す */ hint?: boolean; children?: ReactNode }) {
  const { s, d } = useStore(); const sw = useSweepState(); const pending = filmPending(s.sweep, sw); const seeEra = sw.year !== null ? eraOfYear(sw.year) : pending ? 3 : s.era; const go = (n: number) => { if (n >= 1 && n <= 7) d({ t: 'era', era: n as EraId }); }; const e = eras[seeEra - 1];
  const listRef = useRef<HTMLOListElement>(null);
  useEffect(() => { const f = (ev: KeyboardEvent) => { if ((ev.target as HTMLElement).closest('input,textarea,select')) return; if (ev.key === 'ArrowRight') go(s.era + 1); if (ev.key === 'ArrowLeft') go(s.era - 1); }; addEventListener('keydown', f); return () => removeEventListener('keydown', f); });
  useEffect(() => { const ol = listRef.current, cur = ol?.querySelector<HTMLElement>('[aria-current]'); if (ol && cur && ol.scrollWidth > ol.clientWidth) ol.scrollTo({ left: cur.parentElement!.offsetLeft - ol.offsetLeft - (ol.clientWidth - cur.offsetWidth) / 2, behavior: s.tale === 0 ? 'auto' : 'smooth' }); }, [seeEra]); // eslint-disable-line
  return <nav className="erabar" aria-label="時代">
    <button className="era-step" onClick={() => go(s.era - 1)} disabled={s.era === 1} aria-label="前の時代"><ChevronLeft size={18} /></button>
    <div className="era-now" aria-live="polite"><b>{e.id}</b><strong>{e.short}</strong><span>{e.periodLabel}</span></div>
    <ol ref={listRef}>{eras.map((x) => <li key={x.id} className={x.id < seeEra ? 'past' : x.id === seeEra ? 'now' : ''}><button onClick={() => go(x.id)} onPointerEnter={() => warmEra(x.id)} onFocus={() => warmEra(x.id)} aria-current={x.id === seeEra ? 'step' : undefined} title={x.name}><i>{x.id}</i><span>{x.short}</span></button></li>)}</ol>
    <button className="era-step era-next" onClick={() => go(s.era + 1)} onPointerEnter={() => warmEra(s.era + 1)} onFocus={() => warmEra(s.era + 1)} disabled={s.era === 7} aria-label="次の時代"><em>次の時代へ</em><ChevronRight size={18} /></button>
    {s.era < 3 ? <p className={`era-sum${s.story || s.tale !== null ? '' : ' ask'}`}><span>{e.summary}</span>{!s.story && s.tale === null && <>{hint && <button className="era-tale" onClick={() => d({ t: 'tale', step: 0, id: 'tokaido' })}>物語で旅する<ChevronRight size={14} /></button>}<button className="era-film" onPointerEnter={warmFilm} onFocus={warmFilm} onClick={() => d({ t: 'film' })}><Play size={12} fill="currentColor" />タイムラプス</button></>}</p> : <YearBar net={net} />}
    {children}
  </nav>;
}
