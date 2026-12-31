import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useEffect, type ReactNode } from 'react';
import { eras } from '../../data/eras';
import { useStore } from '../../lib/store';
import type { EraId } from '../../types/atlas';
import type { Net } from '../../lib/net';
import { YearBar } from '../map/YearBar';
export function EraSlider({ net, children }: { net: Net | null; children?: ReactNode }) {
  const { s, d } = useStore(); const go = (n: number) => { if (n >= 1 && n <= 6) d({ t: 'era', era: n as EraId }); }; const e = eras[s.era - 1];
  useEffect(() => { const f = (ev: KeyboardEvent) => { if ((ev.target as HTMLElement).closest('input,textarea,select')) return; if (ev.key === 'ArrowRight') go(s.era + 1); if (ev.key === 'ArrowLeft') go(s.era - 1); }; addEventListener('keydown', f); return () => removeEventListener('keydown', f); });
  return <nav className="erabar" aria-label="時代">
    <button className="era-step" onClick={() => go(s.era - 1)} disabled={s.era === 1} aria-label="前の時代"><ChevronLeft size={18} /></button>
    <div className="era-now" aria-live="polite"><b>{e.id}</b><strong>{e.short}</strong><span>{e.periodLabel}</span></div>
    <ol>{eras.map((x) => <li key={x.id} className={x.id < s.era ? 'past' : x.id === s.era ? 'now' : ''}><button onClick={() => go(x.id)} aria-current={x.id === s.era ? 'step' : undefined} title={x.name}><i>{x.id}</i><span>{x.short}</span></button></li>)}</ol>
    <button className="era-step era-next" onClick={() => go(s.era + 1)} disabled={s.era === 6} aria-label="次の時代"><em>次の時代へ</em><ChevronRight size={18} /></button>
    {s.era < 3 ? <p className="era-sum">{e.summary}</p> : <YearBar net={net} />}
    {children}
  </nav>;
}
