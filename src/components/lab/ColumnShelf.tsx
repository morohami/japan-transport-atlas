import { memo, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { phrases, shelf, type Column } from '../../data/columns';
import { toXY, useRealGeo, type Box } from '../../lib/geo';
import { useLoop } from '../../lib/scrub';
import { useStore } from '../../lib/store';
import { legPath, Move } from '../map/Mover';
import { details } from './TerrainCase';
import { draw } from './TerrainPick';
/** 絵の範囲。x,y は左上（地図の単位）、k は1画素の長さ */
interface Frame { x: number; y: number; k: number; w: number; h: number }
/** 範囲が、枠の中の空いた所（上下左右の余白を除いた所）にちょうど入るように決める */
function frame([a, b, c, d]: Box, w: number, h: number, pad: { t: number; r: number; b: number; l: number }): Frame { const [x0, y0] = toXY([a, d]), [x1, y1] = toXY([c, b]), aw = w - pad.l - pad.r, ah = h - pad.t - pad.b, k = Math.max((x1 - x0) / aw, (y1 - y0) / ah); return { k, w, h, x: (x0 + x1) / 2 - (pad.l + aw / 2) * k, y: (y0 + y1) / 2 - (pad.t + ah / 2) * k }; }
const shots = new Map<string, Promise<HTMLImageElement>>(); const shot = (src: string) => { let p = shots.get(src); if (!p) { const m = new Image(); m.src = src; shots.set(src, (p = m.decode().then(() => m))); } return p; };
/** メインの地図と同じ色と陰影の下敷き。細かい絵のある所は、それを重ねる */
const Ground = memo(function Ground({ f, pic }: { f: Frame; pic?: string }) {
  const ref = useRef<HTMLCanvasElement>(null), dpr = Math.min(2, devicePixelRatio || 1);
  useLayoutEffect(() => { let live = true; const c = document.createElement('canvas'); c.width = Math.round(f.w * dpr); c.height = Math.round(f.h * dpr); const g = c.getContext('2d')!, k = f.k / dpr; (async () => {
    await draw(g, { n: f.k < 0.45 ? 'mid' : 'jp', x: f.x, y: f.y, k }); const q = pic && details.get(pic); if (q) { const m = await shot(q.href), [x, y] = toXY([q.box[0], q.box[3]]), [x2, y2] = toXY([q.box[2], q.box[1]]); /* 端をぼかして、まわりの陰影になじませる */ const e = document.createElement('canvas'), W = (e.width = Math.round((x2 - x) / k)), H = (e.height = Math.round((y2 - y) / k)), s = e.getContext('2d')!; s.drawImage(m, 0, 0, W, H); s.globalCompositeOperation = 'destination-in'; for (const v of [s.createLinearGradient(0, 0, W, 0), s.createLinearGradient(0, 0, 0, H)]) { v.addColorStop(0, '#0000'); v.addColorStop(0.14, '#000'); v.addColorStop(0.86, '#000'); v.addColorStop(1, '#0000'); s.fillStyle = v; s.fillRect(0, 0, W, H); } g.globalAlpha = 0.85; g.setLineDash([]); g.drawImage(e, x, y, x2 - x, y2 - y); }
    const o = ref.current; if (live && o) { o.width = c.width; o.height = c.height; o.getContext('2d')!.drawImage(c, 0, 0); o.classList.add('in'); } })().catch(() => {}); return () => { live = false; }; }, [f, pic, dpr]);
  return <canvas ref={ref} aria-hidden />;
});
const view = (f: Frame) => ({ viewBox: `${f.x} ${f.y} ${f.w * f.k} ${f.h * f.k}`, width: f.w, height: f.h, style: { ['--k' as string]: 1 / f.k } });
function useSize<T extends HTMLElement>() { const ref = useRef<T>(null), [z, set] = useState({ w: 0, h: 0 }); useLayoutEffect(() => { const e = ref.current!; const f = () => set((o) => (o.w === e.clientWidth && o.h === e.clientHeight ? o : { w: e.clientWidth, h: e.clientHeight })); f(); const o = new ResizeObserver(f); o.observe(e); return () => o.disconnect(); }, []); return [ref, z] as const; }
/** 1本の札。さわると、その道を模型が走る */
function Card({ c, hot, real, onHot, onOpen }: { c: Column; hot: boolean; real: boolean; onHot: () => void; onOpen: () => void }) {
  const [ref, z] = useSize<HTMLButtonElement>(); const f = useMemo(() => (z.w ? frame(c.box, z.w, z.h, { t: 26, r: 36, b: z.h > 210 ? 92 : 74, l: z.w > 360 ? 84 : 62 }) : null), [c, z]);
  return <button ref={ref} data-n={c.n} className={`shf-c${hot ? ' hot' : ''}${c.id ? '' : ' soon'}`} onPointerEnter={(e) => { if (e.pointerType === 'mouse') onHot(); }} onFocus={onHot} onClick={onOpen} aria-disabled={!c.id}>
    {f && <><Ground f={f} pic={c.pic} /><svg {...view(f)} className="cx" aria-hidden><g key={real ? 'r' : 'a'}>{hot ? <><path className="cx-c" d={c.way.map(legPath).join('')} /><Move legs={c.way} size={z.w > 360 ? 0.95 : 0.8} a={0} b={1} clock={(g) => useLoop(hot, 5200, g)} /></> : <><path className="cx-c" d={c.way.map(legPath).join('')} /><path className="cx-l" d={c.way.map(legPath).join('')} /></>}</g></svg></>}
    <i className={c.tag ? 'tag' : undefined}>{c.tag ?? c.n}</i>{!c.id && <em>これから</em>}<span><small>{c.n === 1 ? 'はじめの1話' : c.place}</small><b>{phrases(c.q).map((q, j, l) => <span key={j}>{q}{j < l.length - 1 ? '、' : ''}</span>)}</b></span></button>;
}
/** どこを通る話か。番号を押しても開く */
const Japan = ({ hot, real, onHot, onOpen }: { hot: number; real: boolean; onHot: (n: number) => void; onOpen: (c: Column) => void }) => {
  const [ref, z] = useSize<HTMLDivElement>(), small = z.w < 420 || z.h < 330; const f = useMemo(() => (z.w ? frame([128.7, 30.9, 146.1, 45.6], z.w, z.h, { t: 6, r: 6, b: 6, l: 6 }) : null), [z]); const at = shelf.find((c) => c.n === hot)!;
  return <div className="shf-j" ref={ref}>{f && <><Ground f={f} /><svg {...view(f)} className="cx"><g key={real ? 'r' : 'a'}>{shelf.map((c) => c.n !== hot && <path key={c.n} className="shf-w" d={c.way.map(legPath).join('')} />)}<path className="cx-c" d={at.way.map(legPath).join('')} /><Move key={hot} legs={at.way} size={small ? 0.5 : 0.62} a={0} b={1} clock={(g) => useLoop(true, 5200, g)} /></g>
    {[...shelf].sort((a, b) => +(a.n === hot) - +(b.n === hot)).map((c) => { const [x, y] = toXY(c.pin), s = c.spot && toXY(c.spot); return <g key={c.n} className={`shf-p${c.n === hot ? ' on' : ''}${c.id ? '' : ' soon'}`} onPointerEnter={() => onHot(c.n)} onClick={() => onOpen(c)}>{s && <line x1={x} y1={y} x2={s[0]} y2={s[1]} />}<g transform={`translate(${x},${y})`}><g className="unscale"><circle r={small ? 11 : 15} /><text y={small ? 4.5 : 6} textAnchor="middle" className={c.tag ? 'tag' : undefined}>{c.tag ?? c.n}</text></g></g></g>; })}</svg></>}</div>;
};
/** コラムを選ぶ画面。左に日本地図、右に7つの問い。札にさわると、札と地図の同じ道を模型が走る。携帯は地図を上に残し、札を送ると地図の道が替わる */
export function ColumnShelf() {
  const { s, d } = useStore(), real = useRealGeo(true); const [hot, set] = useState(() => shelf.find((c) => c.id === s.taleId)?.n ?? 1); const box = useRef<HTMLDivElement>(null); const at = shelf.find((c) => c.n === hot)!; const open = (c: Column) => { if (c.id) d({ t: 'tale', id: c.id, step: 0 }); else set(c.n); };
  useEffect(() => { const e = box.current!; const roll = () => { if (e.clientWidth > 860) return; const t = e.scrollTop / Math.max(1, e.scrollHeight - e.clientHeight), j = e.querySelector('.shf-j')!.getBoundingClientRect().bottom, y = j + 30 + t * (e.getBoundingClientRect().bottom - j - 60), c = [...e.querySelectorAll<HTMLElement>('.shf-c')].filter((q) => q.getBoundingClientRect().top <= y).at(-1); if (c) set(+c.dataset.n!); }; roll(); e.addEventListener('scroll', roll, { passive: true }); return () => e.removeEventListener('scroll', roll); }, []);
  return <div className="shf" ref={box}><div className="shf-l"><header><h2>コラム</h2><p>道をめぐる、七つの問い。前の話の終わりが、次の問いになる。番外は、弥次さん喜多さんの珍道中。</p></header><Japan hot={hot} real={real} onHot={set} onOpen={open} /><p className="shf-f" key={hot}>{at.from ?? (at.id ? '道の話は、歩くことから始まる。' : '')}</p></div>
    <div className="shf-g">{shelf.map((c) => <Card key={c.n} c={c} hot={c.n === hot} real={real} onHot={() => set(c.n)} onOpen={() => open(c)} />)}</div></div>;
}
