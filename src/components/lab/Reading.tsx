import { ArrowLeft, ArrowRight } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { scenes, type Pic, type Scene } from '../../data/read';
import { terrainById, towns } from '../../data/terrainCases';
import { sheetNo, sheets, type Era, type Sheet } from '../../data/zukan';
import { steps } from '../../lib/seen';
import type { TaleId } from '../../data/tale';
import { useStore } from '../../lib/store';
import { Sources } from '../Rich';
import { CaseMap, reliefOf } from './TerrainCase';
const pics = import.meta.glob('../../assets/read/*.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>; export const pic = (n: string) => pics[`../../assets/read/${n}.webp`];
const still = () => matchMedia('(prefers-reduced-motion:reduce)').matches; /** 地図のほうで見ていた所 */ const flat = new Set<string>();
/** 問い。行は、読点の所で折る */
export const Ask = ({ q }: { q: string }) => <>{q.split(/(?<=[、。])/).map((x) => <span key={x} className="ask">{x}</span>)}</>;
/** ひとつの時代の道。その年が来たとき、左から引かれる */
function Road({ l, id, k, at, fwd, end }: { l: Scene['lines'][number]; id: string; k: number; at: number; fwd: boolean; end: number }) {
  const ref = useRef<SVGRectElement>(null); const now = k === at;
  useEffect(() => { const r = ref.current; if (!r) return; const full = () => r.setAttribute('width', String(l.w)); if (!now || !fwd || still()) { full(); return; } let f = 0; const t0 = performance.now(); r.setAttribute('width', '0'); const go = (t: number) => { const q = Math.max(0, Math.min(1, (t - t0) / 1100)); r.setAttribute('width', String(l.w * (1 - (1 - q) ** 3))); if (q < 1) f = requestAnimationFrame(go); }; f = requestAnimationFrame(go); return () => { cancelAnimationFrame(f); full(); }; }, [now, fwd, l.w]);
  return <g className={`rd-l${now || at === end ? ' now' : k < at ? ' past' : ''}`}><clipPath id={id}><rect ref={ref} x={l.x} y={0} width={l.w} height={4000} /></clipPath><g clipPath={`url(#${id})`}>{l.p.map(([c, d], i) => <g key={i}>{c !== 'faint' && <path className={`${c} under`} d={d} />}<path className={c} d={d} /></g>)}</g></g>;
}
function Picture({ c, p, kind, at, fwd, go }: { c: Sheet; p: Pic; kind: 'wide' | 'tall'; at: number; fwd: boolean; go: (i: number) => void }) {
  const s = p[kind], end = c.eras.length + 1, shots = p.shots ? [...new Set(p.shots)] : [''];
  return <div className={`rd-pic ${kind}${at === end ? ' fin' : ''}`} style={{ aspectRatio: `${s.w}/${s.h}` }}>{shots.map((x) => <img key={x} className={x && x !== p.shots![at] ? 'off' : ''} src={pic(`${c.id}-${kind}${x && '-' + x}`)} width={s.w} height={s.h} alt={x ? '' : p.alt} loading="lazy" />)}<svg viewBox={`0 0 ${s.w} ${s.h}`} aria-hidden="true">{s.lines.map((l, i) => <Road key={i} l={l} id={`rd-${kind}-${i}`} k={i + 1} at={at} fwd={fwd} end={end} />)}</svg>
    {at > 0 && at < end && s.places?.map(([x, y, n]) => <i key={n} className="rd-p" style={{ left: `${x}%`, top: `${y}%` }}>{n}</i>)}{s.flags.map(([x, y, dir], i) => <button key={i} className={`rd-f ${dir}${i + 1 === at ? ' now' : i + 1 < at ? ' past' : ''}`} style={{ left: `${x}%`, top: `${y}%` }} tabIndex={-1} onClick={() => go(i + 1)}><span>{c.eras[i].name}</span></button>)}</div>;
}
/** コラムの1枚。送ると年が進み、絵と話が替わる。地図と３Ｄは、同じ年のまま入れかわる。終わりから、次の問いか、読んでいた年の地図へ行ける */
export function Reading({ id, from }: { id: string; /** 開いたときの年の番号。0 は表紙 */ from: number }) {
  const { d } = useStore(); /* 最後の問いは、地図の上で読む話 */ const town = () => d({ t: 'tale', id: towns[0].id as TaleId, step: 0 }); const n = sheetNo.get(id)!, c = sheets[n], next = sheets[n + 1], end = c.eras.length + 1, p = scenes.get(id), terr = c.terr ? terrainById.get(c.terr) : undefined; const box = useRef<HTMLDivElement>(null), run = useRef<HTMLDivElement>(null); const [{ at, fwd }, set] = useState({ at: from, fwd: true }); const [deep, setDeep] = useState(!!p && !flat.has(id)); /* 隠れた地図は外し、出すときに描き直す */ const [live, setLive] = useState(!deep); useEffect(() => { if (!deep) { setLive(true); return; } const t = setTimeout(() => setLive(false), 950); return () => clearTimeout(t); }, [deep]); const [room, setRoom] = useState<{ right?: number; bottom?: number; top?: number } | null>(null);
  const unit = () => (run.current!.offsetHeight - box.current!.clientHeight) / end; const go = (i: number) => box.current!.scrollTo({ top: i * unit(), behavior: still() ? 'auto' : 'smooth' });
  /* 横の話が年を進めたら、そこへ送る */ const was = useRef(from); useEffect(() => { if (was.current !== from) { was.current = from; go(from); } }, [from]); // eslint-disable-line
  const on = () => { const i = Math.max(0, Math.min(end, Math.round(box.current!.scrollTop / unit()))); set((v) => (v.at === i ? v : { at: i, fwd: i > v.at })); };
  useEffect(() => { const b = box.current!; b.focus({ preventScroll: true }); if (from) b.scrollTop = from * unit(); /* 文字の下に、地図の見せたい所が入らないようにする */ const fit = () => { const w = b.clientWidth, h = b.clientHeight; setRoom(w > h ? { right: w * 0.46 } : { bottom: h * 0.5, top: 50 }); }; fit(); const o = new ResizeObserver(fit); o.observe(b); return () => o.disconnect(); }, []); // eslint-disable-line
  const last = terr ? terr.steps.length - 1 : 0, stepAt = (i: number) => (!terr || !i ? 0 : i === end ? last : Math.max(0, terr.steps.findLastIndex((x) => x.from <= c.eras[i - 1].year)));
  /* 地形の地図も、読んでいた年まで進めておく */ useEffect(() => { if (at && terr) steps.set(terr.id, stepAt(at)); }, [at]); // eslint-disable-line
  const turn = () => { if (deep) flat.add(id); else flat.delete(id); setDeep(!deep); }; const open = (x: Sheet) => d({ t: 'read', id: x.id }); const toMap = () => d({ t: 'pick', key: 'terr', id: terr!.id, tab: 'terr' });
  const body = (t: string[], look?: Era['look']) => t.map((x, i) => <p key={i} className={look?.[i] && `rd-${look[i]}`}>{x}</p>); const cls = (i: number, x = '') => `rd-t${x}${i === at ? ' on' : ''}`;
  return <div className="rd" ref={box} onScroll={on} tabIndex={0} role="region" aria-label={`${c.name}。${c.q}`}>
    <div className="rd-run" ref={run} style={{ height: `calc(100cqh + ${end} * 80cqh)` }}><div className={`rd-stage${deep ? ' deep' : ''}${p ? ' both' : ''}`}>
      {terr && room && (live || !deep) && <div className="rd-map" aria-hidden={deep}><CaseMap c={terr} step={at ? stepAt(at) : -1} inset={room} plain /></div>}
      {p && <div className={`rd-three${p.shade ? ' shade' : ''}`} aria-hidden={!deep}><Picture c={c} p={p} kind="wide" at={at} fwd={fwd} go={go} /><Picture c={c} p={p} kind="tall" at={at} fwd={fwd} go={go} /></div>}
      <article className={cls(0, ' rd-top')}><h2 style={{ '--n': c.name.length } as React.CSSProperties}>{c.name}</h2><div className="rd-b"><p className="rd-lead"><Ask q={c.q} /></p><p>{c.intro}</p></div></article>
      {c.eras.map((e, i) => <article key={e.year} className={cls(i + 1)}><header><h3>{e.name}</h3><span>{e.kanji}</span></header><div className="rd-b">{body(e.text, e.look)}</div></article>)}
      <article className={cls(end, ' rd-end')}><div className="rd-b"><p>{c.q}</p><p className="rd-lead"><Ask q={c.a} /></p>{c.end && <p>{c.end}</p>}</div>
        <div className="rd-go">{next ? <button className="rd-next" onClick={() => open(next)}><small>{n + 2}　{next.name}</small><b><Ask q={next.q} /></b><ArrowRight size={20} /></button> : <button className="rd-next" onClick={town}><small>{n + 2}　{towns[0].name}</small><b>{towns[0].tale!.title}</b><ArrowRight size={20} /></button>}{terr && <button className="rd-out" onClick={toMap}>地図へ戻る</button>}</div></article>
      <nav className="rd-n" aria-label="問いを送る"><button disabled={!n} aria-label="前の問い" onClick={() => open(sheets[n - 1])}><ArrowLeft size={18} /></button><span>{n + 1}<small>／{sheets.length + towns.length}</small></span><button aria-label="次の問い" onClick={() => (next ? open(next) : town())}><ArrowRight size={18} /></button></nav>
      {p && terr && <button className="swap rd-swap" onClick={turn}><img src={deep ? reliefOf(terr.id) : pic(`${id}-in`)} alt="" /><span>{deep ? '地図' : '３Ｄ'}</span></button>}
      <p className={`rd-hint${at ? ' off' : ''}`}>下へ送ると、年が進む</p>
      <nav className="rd-y" aria-label="年">{c.eras.map((e, i) => <button key={e.year} className={i + 1 === at ? 'now' : i + 1 < at ? 'past' : ''} aria-current={i + 1 === at ? 'step' : undefined} aria-label={`${e.label ?? e.year + '年'} ${e.name}`} onClick={() => go(i + 1)}>{e.label ?? e.year}</button>)}</nav></div></div>
    <footer className="rd-foot">{p && <p>{p.note}</p>}<Sources ids={[...new Set([...(c.src ?? []), ...(c.src ? [] : [...(terr?.src ?? []), ...(terr?.steps.flatMap((x) => x.src) ?? [])])])]} /></footer></div>;
}
