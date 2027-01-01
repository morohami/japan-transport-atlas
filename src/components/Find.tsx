import { Search, X } from 'lucide-react';
import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { find, stockUp, type Came, type Stock, type Way } from '../lib/find';
import { useStore } from '../lib/store';
const pics = import.meta.glob('../assets/terr/*.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>; const pic = (id: string) => pics[`../assets/terr/${id}.webp`];
const km = (v: number) => (v < 1.5 ? 'すぐそば' : `約${v < 10 ? Math.round(v) : Math.round(v / 5) * 5}km先`);
/** さがす。町や駅の名前を入れると、その町に近い話と、道や駅が来た年が出る */
export function Find({ onClose }: { onClose: () => void }) {
  const { d } = useStore(); const [q, setQ] = useState(''), [ime, setIme] = useState(false), [st, setSt] = useState<Stock | null>(null), [bad, setBad] = useState(false); const box = useRef<HTMLDivElement>(null), input = useRef<HTMLInputElement>(null);
  useEffect(() => { input.current?.focus(); let on = true; stockUp().then((x) => on && setSt(x)).catch(() => on && setBad(true)); return () => { on = false; }; }, []);
  useEffect(() => { const f = (e: PointerEvent) => { const t = e.target as Element; if (!box.current?.contains(t) && !t.closest('.top-find')) onClose(); }; addEventListener('pointerdown', f); return () => removeEventListener('pointerdown', f); }, [onClose]);
  const text = useDeferredValue(q), r = useMemo(() => find(text, st), [text, st]); const none = !!r && !r.tales.length && !r.towns.length && !r.ways.length;
  const go = (f: () => void) => () => { f(); onClose(); };
  const came = (c: Came) => go(() => (c.k === 'post' ? d({ t: 'jumpPost', id: c.id }) : d({ t: 'jumpSta', id: c.id, at: c.at, year: c.year, shin: c.shin })));
  const way = (w: Way) => go(() => (w.k === 'route' ? d({ t: 'jump', routeIds: [w.id], label: w.name }) : w.k === 'mark' ? d({ t: 'jumpMark', id: w.id }) : d({ t: 'jumpNr', id: w.id, y: w.y, box: w.box })));
  /* 上下の矢印で、結果のあいだを動く */
  const keys = (e: React.KeyboardEvent) => { if (e.nativeEvent.isComposing) return; if (e.key === 'Escape') { e.stopPropagation(); onClose(); return; } const bs = [...(box.current?.querySelectorAll<HTMLElement>('.fd-r button') ?? [])], i = bs.indexOf(document.activeElement as HTMLElement); if (e.key === 'ArrowDown') { e.preventDefault(); bs[Math.min(bs.length - 1, i + 1)]?.focus(); } else if (e.key === 'ArrowUp') { e.preventDefault(); if (i > 0) bs[i - 1].focus(); else input.current?.focus(); } else if (e.key === 'Enter' && document.activeElement === input.current) { e.preventDefault(); bs[0]?.click(); } };
  return <div className="fd" role="dialog" aria-label="さがす" ref={box} onKeyDown={keys}>
    <div className="fd-i"><Search size={18} aria-hidden /><input ref={input} type="text" enterKeyHint="search" autoComplete="off" value={q} placeholder="自分の町や駅の名前" aria-label="町、駅、峠、川、道の名前" onChange={(e) => setQ(e.target.value)} onCompositionStart={() => setIme(true)} onCompositionEnd={() => setIme(false)} /><button onClick={onClose} aria-label="閉じる"><X size={18} /></button></div>
    <div className="fd-r" aria-live="polite">{!r ? <p className="fd-eg">{['三島', '長浜', '親不知', '国道17号'].map((x) => <button key={x} onClick={() => { setQ(x); input.current?.focus(); }}>{x}</button>)}</p> : none ? (!ime && <p className="fd-no">{st || bad ? '見つからない。漢字で、町か駅の名前だけを入れてみてください。' : '読み込み中…'}</p>) : <>
      {!!r.tales.length && <ol className="fd-t">{r.tales.map((t) => <li key={t.id}><button onClick={go(() => d({ t: 'pick', key: 'terr', id: t.id, tab: 'terr' }))}><img src={pic(t.id)} alt="" /><span><small>{t.name}{t.km !== undefined && <i>{km(t.km)}</i>}</small><b>{t.headline}</b></span></button></li>)}</ol>}
      {!!r.towns.length && <ul className="fd-p">{r.towns.map((t) => <li key={t.key}><b>{t.name}<small>{t.where}</small></b><span>{t.came.map((c) => <button key={c.label} onClick={came(c)}>{c.label}</button>)}</span></li>)}</ul>}
      {!!r.ways.length && <ul className="fd-w">{r.ways.map((w) => <li key={w.key}><button onClick={way(w)}><b>{w.name}</b><small>{w.sub}</small></button></li>)}</ul>}</>}</div></div>;
}
