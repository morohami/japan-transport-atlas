import { ChevronLeft, ChevronRight, Play } from 'lucide-react';
import { useEffect, useRef, type ReactNode } from 'react';
import { eras } from '../../data/eras';
import { loadRealGeo } from '../../lib/geo';
import { eraOfYear, netData, YEAR0, type Net } from '../../lib/net';
import { nroadData } from '../../lib/nroads';
import { useStore } from '../../lib/store';
import { filmPending, pendingYear, useSweepState } from '../../lib/sweep';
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
export function EraSlider({ net, children }: { net: Net | null; children?: ReactNode }) {
  const { s, d } = useStore(); const sw = useSweepState(); const pending = filmPending(s.sweep, sw); const seeEra = sw.year !== null ? eraOfYear(sw.year) : pending ? eraOfYear(pendingYear(s.sweep, YEAR0)) : s.era; const go = (n: number) => { if (n >= 1 && n <= 7) d({ t: 'era', era: n as EraId }); }; const e = eras[seeEra - 1];
  const listRef = useRef<HTMLOListElement>(null);
  useEffect(() => { const f = (ev: KeyboardEvent) => { if ((ev.target as HTMLElement).closest('input,textarea,select,[role=slider],.search-dlg')) return; if (ev.key === 'ArrowRight') go(s.era + 1); if (ev.key === 'ArrowLeft') go(s.era - 1); }; addEventListener('keydown', f); return () => removeEventListener('keydown', f); });
  useEffect(() => { const ol = listRef.current, cur = ol?.querySelector<HTMLElement>('[aria-current]'); if (ol && cur && ol.scrollWidth > ol.clientWidth) ol.scrollTo({ left: cur.parentElement!.offsetLeft - ol.offsetLeft - (ol.clientWidth - cur.offsetWidth) / 2, behavior: 'smooth' }); }, [seeEra]);
  return <nav className="erabar" aria-label="時代">
    <button className="era-step" onClick={() => go(s.era - 1)} disabled={s.era === 1} aria-label="前の時代"><ChevronLeft size={18} /></button>
    <div className="era-now" aria-live="polite"><b>{e.id}</b><strong>{e.short}</strong><span>{e.periodLabel}</span></div>
    <ol ref={listRef}>{eras.map((x) => <li key={x.id} className={x.id < seeEra ? 'past' : x.id === seeEra ? 'now' : ''}><button onClick={() => go(x.id)} onPointerEnter={() => warmEra(x.id)} onFocus={() => warmEra(x.id)} aria-current={x.id === seeEra ? 'step' : undefined} title={x.name}><i>{x.id}</i><span>{x.short}</span></button></li>)}</ol>
    <button className="era-step era-next" onClick={() => go(s.era + 1)} onPointerEnter={() => warmEra(s.era + 1)} onFocus={() => warmEra(s.era + 1)} disabled={s.era === 7} aria-label="次の時代"><em>次の時代へ</em><ChevronRight size={18} /></button>
    {s.era < 3 ? <div className="era-sum"><span>{e.summary}</span>{!s.story && <button className="era-play" onPointerEnter={warmFilm} onFocus={warmFilm} onClick={() => d({ t: 'film' })} aria-label="1872年から2053年まで再生" title="1872年から2053年まで一気に再生"><i aria-hidden><Play size={11} fill="currentColor" /></i><span>1872→2053</span></button>}</div> : <YearBar net={net} />}
    {children}
  </nav>;
}
