import { ArrowRight, RotateCcw, Scissors, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { routeById } from '../../data/routes';
import { modeById } from '../../data/modes';
import { whatIfById, whatIfCases } from '../../data/whatIf';
import { useStore } from '../../lib/store';
import { Rich, Sources } from '../Rich';

export function WhatIfPanel() {
  const { s, d } = useStore();
  const [snap, setSnap] = useState<'half' | 'full'>('half');
  const ref = useRef<HTMLElement>(null);
  const drag = useRef<number | null>(null);
  const active = s.whatIf;
  const c = active ? whatIfById.get(active.id) : undefined;
  useEffect(() => { ref.current?.querySelector('.drawer-body')?.scrollTo(0, 0); }, [active?.id]);
  useEffect(() => {
    const f = (e: KeyboardEvent) => { if (e.key === 'Escape') d({ t: 'whatIf', id: null }); };
    addEventListener('keydown', f);
    return () => removeEventListener('keydown', f);
  }, [d]);
  if (!active || !c) return null;
  const cut = active.cut;
  const close = () => d({ t: 'whatIf', id: null });
  const end = (y: number) => {
    if (drag.current === null) return;
    const dy = y - drag.current;
    drag.current = null;
    if (ref.current) ref.current.style.removeProperty('--drag');
    if (dy > 60) { if (snap === 'full') setSnap('half'); else close(); }
    else if (dy < -40) setSnap('full');
    else if (Math.abs(dy) < 6) setSnap(snap === 'full' ? 'half' : 'full');
  };
  const toggle = () => d({ t: 'whatIf', id: c.id, cut: !cut });
  const removed = c.removeIds.map((id) => routeById.get(id)!).filter(Boolean);
  const fallbacks = c.fallbackIds.map((id) => routeById.get(id)!).filter(Boolean);
  return (
    <aside ref={ref} className={`drawer whatif-drawer snap-${snap}`} aria-label="もしこの道がなかったら">
      <button className="grip" aria-label={snap === 'full' ? '詳細を縮める' : '詳細を広げる'}
        onPointerDown={(e) => { drag.current = e.clientY; e.currentTarget.setPointerCapture(e.pointerId); }}
        onPointerMove={(e) => { if (drag.current !== null) ref.current?.style.setProperty('--drag', Math.max(-300, e.clientY - drag.current) + 'px'); }}
        onPointerUp={(e) => end(e.clientY)}
        onPointerCancel={() => { drag.current = null; }}
        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setSnap(snap === 'full' ? 'half' : 'full'); } }}
      ><i /></button>
      <button className="drawer-x" onClick={close} aria-label="閉じる"><X size={18} /></button>
      <div className="drawer-body">
        <header className="sign sign-blue">
          <p className="sign-k">もしこの道がなかったら</p>
          <h2>{c.name}</h2>
        </header>
        <nav className="wi-tabs" aria-label="比べる道を選ぶ">
          {whatIfCases.map((item) => (
            <button key={item.id} aria-pressed={item.id === c.id} onClick={() => d({ t: 'whatIf', id: item.id })}>
              {item.short}
            </button>
          ))}
        </nav>
        <section className="wi-ctl">
          <button className={`wi-toggle${cut ? ' is-cut' : ''}`} aria-pressed={cut} onClick={toggle}>
            {cut ? <><RotateCcw size={15} />この道を戻す</> : <><Scissors size={15} />この道を抜く</>}
          </button>
          <p className="wi-hint">{cut ? '破線が抜いた道、明るい線が代わりになる道筋。地図の線を押しても切り替えられる。' : '押すとこの道を地図から抜き、代わりに残る道筋を明るく映す。'}</p>
        </section>
        <section className="wi-cmp">
          <div className={`wi-card${!cut ? ' active' : ''}`}>
            <h3>あるとき</h3>
            <dl>{c.withFacts.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
          </div>
          <div className={`wi-card${cut ? ' active' : ''}`}>
            <h3>抜いたとき</h3>
            <dl>{c.withoutFacts.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
          </div>
        </section>
        <section>
          <p className="lead-p"><Rich text={cut ? c.withoutText : c.withText} /></p>
        </section>
        <section className="wi-lines">
          <h3>地図に出ている道</h3>
          <ul>
            {removed.map((r) => (
              <li key={r.id} className={cut ? 'is-cut' : ''}>
                <i style={{ background: modeById[r.mode].ink }} />
                <span>{r.name}</span>
                <small>{cut ? '抜いた道' : 'いまの道'}</small>
              </li>
            ))}
            {fallbacks.map((r) => (
              <li key={r.id} className={cut ? 'is-fb' : ''}>
                <i style={{ background: modeById[r.mode].ink }} />
                <span>{r.name}</span>
                <small>{cut ? '代わりの道' : '昔の道・迂回'}</small>
              </li>
            ))}
            {c.fallbackLine && (
              <li className={cut ? 'is-fb' : ''}>
                <i style={{ background: '#0e6678' }} />
                <span>{c.fallbackLine.name}</span>
                <small>{cut ? '代わりの航路' : '昔の航路'}</small>
              </li>
            )}
          </ul>
        </section>
        {(c.terr || c.speedPair) && (
          <section className="dr-actions">
            {c.terr && <button className="mini-btn wide" onClick={() => d({ t: 'pick', key: 'terr', id: c.terr!, tab: 'terr' })}>地形の画面で詳しく見る<ArrowRight size={14} /></button>}
            {c.speedPair && <button className="mini-btn wide" onClick={() => d({ t: 'pick', key: 'pair', id: c.speedPair!, tab: 'speed' })}>速さの画面で比べる<ArrowRight size={14} /></button>}
          </section>
        )}
        <section><Sources ids={c.sourceIds} text={c.withText + c.withoutText} /></section>
      </div>
    </aside>
  );
}
