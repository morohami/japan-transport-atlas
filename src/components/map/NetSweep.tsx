import { memo, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { future } from '../../data/future';
import { routeById } from '../../data/routes';
import { toXY } from '../../lib/geo';
import { growth, type GrowSeg } from '../../lib/grow';
import { YEAR1, type Net } from '../../lib/net';
import type { NRoads } from '../../lib/nroads';
import { beginSweep, isSweepPaused, startOf, sweepElapsed, TAIL, type Sweep } from '../../lib/sweep';
import { useView } from './AtlasMap';
type XY = readonly [number, number]; const FINE = 7;
const gap = (a: XY, b: XY) => Math.hypot(a[0] - b[0], a[1] - b[1]); const len = (p: readonly XY[]) => p.reduce((v, q, i) => (i ? v + gap(q, p[i - 1]) : 0), 0);
/** 引いた地図では、細かい折れを省く */
const thin = (p: readonly XY[], fine: boolean) => { if (fine) return p; let last = p[0]; return p.filter((q, i) => { if (!i || i === p.length - 1 || gap(q, last) >= 0.3) { last = q; return true; } return false; }); };
/** 延びる順に並んだ区間を、つながるところで1本にまとめる。1本ずつ、端から延びて見える */
function chains(l: readonly GrowSeg[]) { const out: XY[][] = [], tip = new Map<string, XY[]>(); const k = (q: XY) => `${Math.round(q[0] * 20)},${Math.round(q[1] * 20)}`;
  for (const s of [...l].sort((a, b) => a.t0 - b.t0)) { const p = s.pts as readonly XY[], on = tip.get(k(p[0])); if (on) { tip.delete(k(p[0])); for (let i = 1; i < p.length; i++) on.push(p[i]); tip.set(k(p[p.length - 1]), on); } else { const c = [...p]; out.push(c); tip.set(k(p[p.length - 1]), c); } } return out; }
/** 線の見た目。色・濃さ・太さ（引いた地図、寄った地図）。index.css の .net-* .nr-* と同じ */
const looks = [['#dd9cb7', 0.85, 1.1, 2], ['#f7c3d7', 0.92, 1.25, 2], ['#52dd86', 0.6, 1.3, 2.6], ['#ff6a55', 0.9, 2, 3.2], ['#cfdbe2', 0.42, 0.8, 1.6], ['#eef4f7', 0.62, 1.1, 2.4]] as const; const lookOf: Record<number, number> = { 2: 0, 0: 1, 4: 2, 1: 3 };
interface Vine { p: readonly XY[]; look: number; at: number; end: number; len: number }
/** その時代に開いた鉄道・高速道路・国道を、年の順に延ばす。数が多いので、毎回ぜんぶは描き直さず、延びた分だけを描き足す */
export const NetSweep = memo(function NetSweep({ net, nr, w, end, rail, shin, road }: { net: Net; /** 国道も延ばすとき */ nr: NRoads | null; w: Sweep; /** ふだんの線に入れ替えるところ */ end: boolean; rail: boolean; shin: boolean; road: boolean }) {
  const v = useView(), fine = v.k >= FINE, all = v.k >= 3; const mark = useRef<SVGGElement>(null), cool = useRef<HTMLCanvasElement>(null), hot = useRef<HTMLCanvasElement>(null); const [host, setHost] = useState<Element | null>(null); useLayoutEffect(() => setHost(mark.current!.closest('.atlas')), []);
  const list = useMemo(() => { const o: Vine[] = []; const put = (p: readonly XY[], look: number, y: number, t = 0) => { const l = len(p), at = startOf(w, y) + t; if (l) o.push({ p: thin(p, fine), look, at, end: at + Math.max(260, Math.min(TAIL, l * 22)), len: l }); };
    const top = Math.min(w.to, YEAR1);
    for (let y = w.from + 1; y <= top; y++) { const by = new Map<number, GrowSeg[]>(); for (const s of growth(net, y).segs) { if (s.kind === 3 || (s.kind === 1 ? !shin : s.kind === 4 ? !road : !rail)) continue; const a = by.get(s.kind); if (a) a.push(s); else by.set(s.kind, [s]); } for (const [k, l] of by) for (const c of chains(l)) put(c, lookOf[k], y); }
    if (nr) for (const r of nr.list) if (r.y > w.from && r.y <= top && (r.n <= 58 || all)) for (const p of r.pts) put(p, r.n <= 58 ? 5 : 4, r.y);
    if (w.film && shin && w.to > YEAR1) for (const f of future) if (f.year > w.from && f.year <= w.to) { const r = routeById.get(f.id); if (r) put(r.coordinates.map(toXY), 3, f.year); }
    return o.sort((a, b) => a.at - b.at); }, [net, nr, w, fine, all, rail, shin, road]);
  useLayoutEffect(() => {
    const A = cool.current, B = hot.current, svg = host?.querySelector('svg'); if (!A || !B || !svg || !v.w) return; beginSweep(w.id); const dpr = Math.min(2, devicePixelRatio || 1), a = A.getContext('2d')!, b = B.getContext('2d')!; for (const c of [A, B]) { c.width = v.w * dpr; c.height = v.h * dpr; }
    for (const c of [a, b]) { c.setTransform(dpr * v.k, 0, 0, dpr * v.k, dpr * v.x, dpr * v.y); c.lineJoin = 'round'; } const near = v.k >= FINE;
    const live: { q: Vine; i: number; u: number }[] = []; let next = 0, raf = 0, last = performance.now(), first = true;
    /** いまの先から、f の所まで描き足す */
    const more = (s: (typeof live)[number], f: number, path: Path2D) => { const { p } = s.q; let rest = (f - s.u) * s.q.len; if (rest <= 0) return; let i = s.i, [x, y] = tipOf.get(s) ?? p[0]; path.moveTo(x, y); while (i < p.length) { const d = Math.hypot(p[i][0] - x, p[i][1] - y); if (d > rest && f < 1) { x += ((p[i][0] - x) * rest) / d; y += ((p[i][1] - y) * rest) / d; path.lineTo(x, y); break; } [x, y] = p[i]; path.lineTo(x, y); rest -= d; i++; } s.i = i; s.u = f; tipOf.set(s, [x, y]); };
    const tipOf = new Map<object, [number, number] | XY>();
    const tick = () => {
      const m = svg.style.transform; if (A.style.transform !== m) A.style.transform = B.style.transform = m;
      const paused = isSweepPaused();
      if (paused && !first) { last = performance.now(); raf = requestAnimationFrame(tick); return; }
      const t = sweepElapsed(); while (next < list.length && list[next].at <= t) live.push({ q: list[next++], i: 1, u: 0 }); const paths = looks.map(() => new Path2D()), any = looks.map(() => false);
      for (let i = live.length - 1; i >= 0; i--) { const s = live[i], f = Math.min(1, (t - s.q.at) / (s.q.end - s.q.at)); more(s, f, paths[s.q.look]); any[s.q.look] = true; if (f >= 1) { tipOf.delete(s); live[i] = live[live.length - 1]; live.pop(); } }
      /* 描いたばかりの所は明るく、少しずつ路線の色に落ちつく */ const now = performance.now(), fade = 1 - Math.exp(-(now - last) / 260); last = now; if (!paused) { b.save(); b.setTransform(1, 0, 0, 1, 0, 0); b.globalCompositeOperation = 'destination-out'; b.globalAlpha = fade; b.fillRect(0, 0, B.width, B.height); b.restore(); }
      looks.forEach(([c, o, w1, w2], i) => { if (!any[i]) return; const wide = (near ? w2 : w1) / v.k; a.strokeStyle = c; a.globalAlpha = o; a.lineWidth = wide; a.stroke(paths[i]); if (first) return; b.strokeStyle = '#ffc43d'; b.lineWidth = wide + 1.5 / v.k; b.stroke(paths[i]); });
      first = false; if (paused || next < list.length || live.length || t < w.ms + TAIL * 2) raf = requestAnimationFrame(tick); else b.clearRect(-1e4, -1e4, 3e4, 3e4);
    };
    tick(); return () => cancelAnimationFrame(raf);
  }, [host, list, v, w]);
  return <><g ref={mark} />{host && createPortal(<div className={`sweep${end ? ' out' : ''}`} aria-hidden><canvas ref={cool} /><canvas ref={hot} /></div>, host)}</>;
});
/** 1年ずつ進めるとき、その年に番号がついた国道を、起点から延ばす */
export const NRoadGrow = memo(function NRoadGrow({ data, year }: { data: NRoads; year: number }) {
  const k = useView().k, fine = k >= FINE, all = k >= 3; const bits = useMemo(() => [58, 999].map((top, i) => { const p = data.list.filter((r) => r.y === year && (i ? r.n > 58 && all : r.n <= top)).flatMap((r) => r.pts); return { c: i ? 'nr-b' : 'nr-a', d: p.map((q) => 'M' + thin(q, fine).map(([x, y]) => `${x.toFixed(fine ? 3 : 2)},${y.toFixed(fine ? 3 : 2)}`).join('L')).join(''), l: Math.max(0, ...p.map(len)) + 0.1 }; }).filter((b) => b.d), [data, year, fine, all]);
  return <g className="nr">{bits.map((b) => <path key={b.c} className={`${b.c} sw`} d={b.d} style={{ '--l': b.l, '--dt': TAIL + 'ms' } as React.CSSProperties} />)}</g>;
});
