import { ArrowRight, ChevronLeft, ChevronRight, MapPin, MapPinned } from 'lucide-react';
import { memo, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import chukyo from '../../assets/relief-chukyo-kansai.webp';
import kanto from '../../assets/relief-kanto.webp';
import national from '../../assets/relief-national.webp';
import relief from '../../data/relief.json';
import { routeById } from '../../data/routes';
import { nowName, prefLabel, prefsOf, spotAt } from '../../data/terrain-pref';
import { terrainById, type DrawKind, type TerrCase } from '../../data/terrainCases';
import frames from '../../data/terrain-thumb.json';
import { sheetNo, three } from '../../data/zukan';
import { borderPath, coastPath, lakePaths, landPath, linePath, prefPaths, riverPaths, routePath, toXY } from '../../lib/geo';
import { steps } from '../../lib/seen';
import { telling, useStore } from '../../lib/store';
import { calm } from '../../lib/sweep';
import { fitBox } from '../map/AtlasMap';
import { placeLabels, type Rect, type Spot } from './placeLabels';
import { CaseMap, Door, isFull, PlaceCard, reliefOf, stepOf } from './TerrainCase';
import { terrainTops, topOf, type Item } from './terrainTops';
type Frame = [number, number, number, number]; const F = frames as unknown as Record<string, Frame>;
/** 全国の長さの線から、枠のまわりだけを取り出す。曲線の入った短い線はそのまま使う */
function cut(d: string, [x, y, w, h]: Frame) {
  if (/[CQ]/.test(d)) return d; const X0 = x - w * 0.1, X1 = x + w * 1.1, Y0 = y - h * 0.1, Y1 = y + h * 1.1, near = (w / 400) ** 2; let out = '';
  for (const part of d.split('M')) { if (!part) continue; const shut = part.endsWith('Z'), ps = part.replace('Z', '').split('L').map((p) => p.split(',').map(Number)); if (shut) { if (ps.some(([a, b]) => a > X0 && a < X1 && b > Y0 && b < Y1)) out += 'M' + part; continue; }
    let on = false, last = ps[0]; for (let i = 1; i < ps.length; i++) { const p = ps[i - 1], q = ps[i]; const hit = Math.max(p[0], q[0]) > X0 && Math.min(p[0], q[0]) < X1 && Math.max(p[1], q[1]) > Y0 && Math.min(p[1], q[1]) < Y1; if (!hit) { on = false; continue; } if (!on) { out += `M${p}`; last = p; on = true; } if (i === ps.length - 1 || (q[0] - last[0]) ** 2 + (q[1] - last[1]) ** 2 > near) { out += `L${q}`; last = q; } } }
  return out;
}
interface Bit { d: string; cls: string }
interface Shape { water: string; lakes: string; old: Bit[]; now: Bit[]; year: string; run: string }
const made = new Map<string, Shape>();
const kindOf = (k: DrawKind) => (k === 'land' ? 'land' : k.startsWith('tunnel') ? 'dot' : k === 'ship' ? 'dash' : k === 'border' ? 'edge' : 'line');
/** 道の形。線のある、いちばん新しい段の線と、それより前の線に分ける */
function shapeOf(c: TerrCase): Shape {
  const got = made.get(c.id); if (got) return got; const f = F[c.id], seen = new Set<string>(); let now: Bit[] = [], year = ''; const old: Bit[] = [];
  for (const st of [...c.steps].reverse()) { const l: Bit[] = []; for (const r of st.routeIds) { if (seen.has(r)) continue; seen.add(r); const x = routeById.get(r)!; const d = cut(routePath(x), f); if (d) l.push({ d, cls: x.mode === 'sea_route' ? 'dash' : 'line' }); }
    for (const q of st.draw) { const k = q.kind + q.pts[0] + q.pts.at(-1); if (seen.has(k)) continue; seen.add(k); l.push({ d: linePath(q.pts) + (q.kind === 'land' ? 'Z' : ''), cls: kindOf(q.kind) }); }
    if (!l.length) continue; if (!now.length) { now = l; year = st.year; } else old.push(...l); }
  const run = now.filter((l) => l.cls !== 'land').flatMap((l) => l.d.split('M').filter(Boolean)).sort((a, b) => b.length - a.length)[0];
  const v = { water: riverPaths.map((r) => cut(r.d, f)).join(''), lakes: lakePaths.map((r) => cut(r.d, f)).join(''), old, now, year, run: run ? 'M' + run : '' }; made.set(c.id, v); return v;
}
/** 道の形だけの絵。big は下の帯で、赤い点が新しい線の上を走る */
export const Course = memo(function Course({ id, big, still }: { id: string; big?: boolean; still?: boolean }) {
  const f = F[id], v = shapeOf(terrainById.get(id)!);
  return <span className={`gp-c${big ? ' big' : ''}`}><svg viewBox={f.join(' ')} preserveAspectRatio="xMidYMid meet" aria-hidden="true">{big && <><path className="k" d={v.lakes} /><path className="w" d={v.water} /></>}{v.old.map((l, i) => <path key={'o' + i} className={`o ${l.cls}`} d={l.d} />)}{big && v.now.map((l, i) => l.cls !== 'land' && <path key={'s' + i} className="sh" d={l.d} />)}{v.now.map((l, i) => <path key={'n' + i} className={`n ${l.cls}`} d={l.d} />)}
    {big && !still && v.run && !matchMedia('(prefers-reduced-motion:reduce)').matches && <circle className="car" r={f[2] * 0.021}><animateMotion path={v.run} dur="4.5s" repeatCount="indefinite" /></circle>}</svg></span>;
});
/** 峠の上り下り */
const Hill = ({ c }: { c: TerrCase }) => { const p = c.pass!, n = p.prof.length - 1, hi = Math.max(...p.prof, p.elev), lo = Math.min(...p.prof); const d = p.prof.map((m, i) => `${((i / n) * 300).toFixed(1)},${(58 - ((m - lo) / (hi - lo || 1)) * 54).toFixed(1)}`).join('L'); return <div className="gp-hill"><svg viewBox="0 0 300 60" preserveAspectRatio="none" role="img" aria-label={`${p.foot[0]}から${p.foot[1]}までの高低`}><path className="a" d={`M0,60L${d}L300,60Z`} /><path className="b" d={`M${d}`} /></svg><p><span>{p.foot[0]}</span><span>{p.foot[1]}</span></p></div>; };
/** 大きな分け方の丸。目盛りの数が、場所の数 */
const Dial = ({ n }: { n: number }) => <svg viewBox="0 0 76 76" aria-hidden="true"><circle className="rg" cx="38" cy="38" r="32" />{Array.from({ length: n }, (_, i) => { const a = (i / n) * 2 * Math.PI - Math.PI / 2, c = Math.cos(a), s = Math.sin(a); return <path key={i} className="tk" d={`M${38 + c * 30},${38 + s * 30}L${38 + c * 34},${38 + s * 34}`} />; })}</svg>;
export const spot = (id: string): [number, number] => { const c = terrainById.get(id)!; return toXY(spotAt[id] ?? c.pass?.at ?? (c.type === 'border' || c.type.startsWith('port') ? c.pins[0]?.at : undefined) ?? [(c.box[0] + c.box[2]) / 2, (c.box[1] + c.box[3]) / 2]); };
/** 日本地図の下敷き。全国と、寄り用。メインの地図と同じ陰影の絵・海岸線・色を、1枚の canvas に並べる。線を描き直さないので、寄っても軽い */
export const sheets = ([['jp', 2400, 128.3, 30.9, 149, 45.8], ['mid', 2600, 134.2, 33.6, 141.4, 37.4]] as const).map(([n, w, west, south, east, north]) => { const [x, y] = toXY([west, north]), [X, Y] = toXY([east, south]), k = (X - x) / w; return { n, w, h: Math.round((Y - y) / k), x, y, k }; });
const nameOf = (x: Item) => x.name.split('（')[0];
const pictures = ([[national, relief.national], [kanto, relief.kanto], [chukyo, relief['chukyo-kansai']]] as const).map(([src, q]) => { const m = new Image(); m.src = src; const [x, y] = toXY([q.west, q.north]), [X, Y] = toXY([q.east, q.south]); return { ok: m.decode().then(() => m), x, y, w: X - x, h: Y - y }; });
/** 色と太さは、index.css の .land .relief .coast .border .water と同じ */
export async function draw(g: CanvasRenderingContext2D, q: { n: string; x: number; y: number; k: number }) {
  const ms = await Promise.all(pictures.map((p) => p.ok)), close = q.n === 'mid', u = q.k * (close ? 1.5 : 1.1); g.setTransform(1 / q.k, 0, 0, 1 / q.k, -q.x / q.k, -q.y / q.k); g.lineJoin = g.lineCap = 'round';
  const line = (d: string, color: string, alpha: number, w: number, dash: number[] = []) => { g.globalAlpha = alpha; g.strokeStyle = color; g.lineWidth = w * u; g.setLineDash(dash.map((v) => v * u)); g.stroke(new Path2D(d)); };
  g.fillStyle = '#2b4a4c'; g.fill(new Path2D(landPath)); g.globalAlpha = 0.5; const [all, ...hi] = pictures;
  /* 細かい陰影がある所は、全国の粗い陰影をくり抜く */ g.save(); const cut = (p: (typeof hi)[number]) => { const c = new Path2D(); c.rect(all.x, all.y, all.w, all.h); c.rect(p.x, p.y, p.w, p.h); g.clip(c, 'evenodd'); }; if (close) hi.forEach(cut); g.drawImage(ms[0], all.x, all.y, all.w, all.h); g.restore(); if (close) { g.drawImage(ms[2], hi[1].x, hi[1].y, hi[1].w, hi[1].h); g.save(); cut(hi[1]); g.drawImage(ms[1], hi[0].x, hi[0].y, hi[0].w, hi[0].h); g.restore(); }
  line(coastPath, '#8fc3d6', 0.75, 0.9); line(borderPath, '#dfeaf0', 0.3, 0.7, [3, 2.5]); for (const r of riverPaths) line(r.d, '#4f9fc4', 0.75, 0.8); g.setLineDash([]); for (const l of lakePaths) { g.globalAlpha = 1; g.fillStyle = '#1b4a68'; g.fill(new Path2D(l.d)); line(l.d, '#8fc3d6', 0.75, 0.8); }
}
export const Sheet = memo(function Sheet({ q, style }: { q: (typeof sheets)[number]; style: React.CSSProperties }) { const ref = useRef<HTMLCanvasElement>(null); useLayoutEffect(() => { const g = ref.current!.getContext('2d')!; draw(g, q).catch(() => {}); }, [q]); return <canvas ref={ref} className={`gp-w ${q.n}`} width={q.w} height={q.h} style={style} aria-hidden="true" />; });
/** 点がぜんぶ入るように地図を寄せる */
function fit(pts: [number, number][], a: Rect) { const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), k = Math.min(a.w / Math.max(x1 - x0, 1), a.h / Math.max(y1 - y0, 1), 11); return { k, x: a.x + a.w / 2 - ((x0 + x1) / 2) * k, y: a.y + a.h / 2 - ((y0 + y1) / 2) * k }; }
/** 地図の位置と倍率 */ type M = { k: number; x: number; y: number };
/** 日本地図から場所へ寄る動き。p は、寄る先のまん中（地図の単位） */
interface Flight { from: M; to: M; p: [number, number]; t0: number; ms: number }
const along = (f: Flight, u: number): M => { const e = (1 - Math.cos(Math.PI * Math.max(0, Math.min(1, u)))) / 2, k = f.from.k * (f.to.k / f.from.k) ** e, s = (i: 0 | 1, a: number, b: number) => (f.p[i] * f.from.k + a) * (1 - e) + (f.p[i] * f.to.k + b) * e - f.p[i] * k; return { k, x: s(0, f.from.x, f.to.x), y: s(1, f.from.y, f.to.y) }; };
const clock = () => Number(document.timeline.currentTime ?? 0);
/** 動きを、細かい駒に割る。日本地図と細かい地図に同じ駒を渡すので、ずれない */
const play = (e: Element, f: Flight, at: (m: M) => Keyframe) => { const n = Math.ceil(f.ms / 30), a = e.animate(Array.from({ length: n + 1 }, (_, i) => at(along(f, i / n))), { duration: f.ms, fill: 'both' }); a.startTime = f.t0; return a; };
const inPlace = (q: (typeof sheets)[number], m: M) => ({ transform: `translate(${m.x + q.x * m.k}px,${m.y + q.y * m.k}px) scale(${q.k * m.k})`, opacity: q.n === 'mid' && m.k < 2.6 ? 0.004 : 1 });
/** 細かい地図を、b の位置で描いたまま m に合わせる。十分に寄るまでは見せない */
const over = (b: M) => (m: M) => { const f = m.k / b.k; return { transform: `translate(${m.x - b.x * f}px,${m.y - b.y * f}px) scale(${f})`, opacity: Math.max(0, Math.min(1, (f - 0.3) / 0.45)) }; };
/** 場所を選ぶ画面。日本地図の上に札を立て、さわると光って、下の帯に道の形と中身が出る。押すと、地図がそのままその場所まで寄り、右に縦の年表が出る。年表を送ると、地図の年も進む。携帯は、地図の下に札を並べる */
export function TerrainPick() {
  const { s, d } = useStore(); const pick = terrainById.has(s.pick.terr) ? s.pick.terr : terrainTops[0][1][0][1][0].id; const here = s.terrList ? null : pick; const [seen, look] = useState(pick); const id = here ?? seen; if (here && seen !== here) look(here);
  const c = terrainById.get(id)!, top = topOf(id), g = top[1].find((x) => x[1].some((y) => y.id === id))!, v = shapeOf(c);
  const map = useRef<HTMLDivElement>(null), rail = useRef<HTMLDivElement>(null), list = useRef<HTMLDivElement>(null), hold = useRef(0); const [size, setSize] = useState({ w: 0, h: 0, rw: 0, rh: 0 });
  useLayoutEffect(() => { const e = map.current!, r = rail.current!; const f = () => setSize({ w: e.clientWidth, h: e.clientHeight, rw: r.offsetLeft + r.offsetWidth, rh: r.offsetTop + r.offsetHeight }); f(); const o = new ResizeObserver(f); o.observe(e); o.observe(r); return () => o.disconnect(); }, []);
  /* 横で話を読んでいるときは、年も場所も話の側で選ぶ。右の年表は出さない */ const told = telling(s); const phone = size.w > 0 && (told ? innerWidth : size.w) <= 860; const open = (x: string) => d({ t: 'pick', key: 'terr', id: x }); const first = (x: (typeof g)) => { home.current = ''; look(x[1][0].id); list.current?.scrollTo(0, 0); };
  /* 寄り用の絵は、点と札が出てから用意する */ const [late, setLate] = useState(false); useEffect(() => { const t = setTimeout(() => setLate(true), 1100); return () => clearTimeout(t); }, []);
  /* 戻ってきたときの組。札は、地図が引き終わってから出す */ const home = useRef('');
  const on = useMemo(() => g[1].filter((x) => x.id !== 'k-all'), [g]);
  const view = useMemo(() => { if (!size.w) return null; const { w, h, rw, rh } = size, pts = on.map((x) => spot(x.id));
    if (phone) { const m = fit(pts, { x: 40, y: 30, w: w - 80, h: h - 60 }); return { m, dots: pts.map((p) => ({ x: p[0] * m.k + m.x, y: p[1] * m.k + m.y })), at: null, thin: false }; }
    const low = h > 648 ? 172 : 132, H = h - low, small = w <= 1180, lh = small ? 38 : 43, /* 混んでいるときは、札の小さい絵をやめる */ thin = on.length > 12, ic = thin ? 0 : small ? 36 : 46, f1 = small ? 13.5 : 15, f2 = small ? 11 : 11.5; const ws = on.map((x) => Math.ceil(ic + 22 + Math.max(nameOf(x).length * f1 + (nowName[x.id] ? 5 + nowName[x.id].length * 12 : 0), prefLabel(x.id).length * f2)));
    /* 左上のつまみに点が掛からなければ、地図を広く使う */ const up = h > 648 ? 72 : 46; let m = fit(pts, { x: 110, y: up, w: w - 260, h: H - up - 46 }); const hide = (q: typeof m) => pts.some((p) => p[0] * q.k + q.x < rw + 24 && p[1] * q.k + q.y < rh + 24); if (hide(m)) m = fit(pts, { x: rw + 90, y: up, w: w - rw - 220, h: H - up - 46 });
    const dots: Spot[] = pts.map((p, i) => ({ x: p[0] * m.k + m.x, y: p[1] * m.k + m.y, w: ws[i], h: lh })); return { m, dots, thin, at: placeLabels(dots, { x: 10, y: 10, w: w - 20, h: H - 20 }, [{ x: 0, y: 0, w: rw + 10, h: rh + 10 }]) }; }, [size, on, phone]);
  /* 場所ひとつ分 */ const [st, setSt] = useState({ id: '', n: 0 }); const box = useRef<HTMLElement>(null); const last = useRef(pick); if (here) last.current = here; const lc = terrainById.get(last.current)!, step = told ? Math.min(+s.taleAt || 0, lc.steps.length - 1) : st.id === lc.id ? st.n : stepOf(lc);
  const turn = (n: number) => { steps.set(lc.id, n); setSt({ id: lc.id, n }); d({ t: 'did', id: `terr:${lc.id}:${n}` }); };
  /* 年表の送りと、年の対応。板の上から3割あまりの高さに来た段が、いまの年。次の年までは、少なくとも110px送る。話が短くて板に収まるときは、下に余白を足して、必ず送れるようにする。携帯は、地図の下の縁から数える */
  const gauge = () => { const q = box.current!, e = phone ? q.parentElement! : q, r = e.getBoundingClientRect(), y0 = phone ? map.current!.getBoundingClientRect().bottom : r.top, h = r.bottom - y0, now = e.scrollTop, from: number[] = [0], pad = q.querySelector<HTMLElement>('.pl-pad')!; const at = [...q.querySelectorAll('.pl-t>li')].map((l) => l.getBoundingClientRect().top - y0 + now);
    at.forEach((y, i) => { if (i) from.push(Math.max(from[i - 1] + 110, y < h * 0.7 ? y / 2 : y - h * 0.35)); }); const need = at.length > 1 ? Math.max(0, Math.ceil(from[from.length - 1] + 40 + e.clientHeight - (e.scrollHeight - pad.offsetHeight))) : 0; if (Math.abs(need - pad.offsetHeight) > 1) pad.style.height = need + 'px';
    return { e, n: from.findLastIndex((y) => y <= now + 1), to: (i: number) => (i ? Math.max(from[i] + 2, Math.min(at[i] - h * 0.14, (from[i + 1] ?? Infinity) - 4)) : 0) }; };
  const wind = () => { if (told || !here || performance.now() < hold.current) return; const { n } = gauge(); if (n !== step) turn(n); };
  const go = (n: number) => { const q = gauge(); hold.current = performance.now() + 900; q.e.scrollTo({ top: q.to(n), behavior: calm() ? 'auto' : 'smooth' }); if (n !== step) turn(n); };
  /* 開いたときは、前に見ていた年の所から。画面の大きさが変わったときと、「←」で送りが戻ったあとも、年に合わせ直す */ const put = useRef(''); const set = (force: boolean) => { const q = gauge(); if (force || q.n !== step) { hold.current = performance.now() + 200; q.e.scrollTop = q.to(step); } }; const fresh = useRef(set); fresh.current = set;
  useLayoutEffect(() => { if (!here) { put.current = ''; return; } if (!size.w) return; const first = put.current !== here; put.current = here; fresh.current(first); if (!first) return; hold.current = performance.now() + 420; const t = setTimeout(() => fresh.current(false), 380); return () => clearTimeout(t); }, [here, phone, size.w, size.h]);
  /* PC では、地図の上でホイールを回しても年表が進む。拡大は、ボタンかピンチで */ useEffect(() => { const e = map.current!.parentElement!; if (!here) return; const f = (v: WheelEvent) => { if (v.ctrlKey || phone) return; hold.current = 0; const q = box.current; if (!q || q.contains(v.target as Node)) return; v.preventDefault(); v.stopPropagation(); q.scrollTop += v.deltaY * (v.deltaMode === 1 ? 30 : v.deltaMode === 2 ? 400 : 1); }; const free = () => { hold.current = 0; }; e.addEventListener('wheel', f, { capture: true, passive: false }); e.addEventListener('touchmove', free, { passive: true }); return () => { e.removeEventListener('wheel', f, { capture: true }); e.removeEventListener('touchmove', free); }; }, [here, phone]);
  /* 隣の場所。最後の次は、最初へ回る。一覧は場所ではないので、輪に入れない */ const ring = on, no = ring.findIndex((x) => x.id === id), side = ring.length > 1 ? [ring[(no < 0 ? 0 : no) - 1] ?? ring[ring.length - 1], ring[(no + 1) % ring.length]] : null; const wide = size.w > 1080, navW = 190 + (side ? (nameOf(side[0]).length + nameOf(side[1]).length) * 15 + 84 : 0) + (wide ? Math.max(g[0].length * 15, g[3].length * 13) + 30 : 0);
  const { w: W, h: Ht } = size, slim = W <= 1180, low = Ht > 648 ? 172 : 132, inset = useMemo(() => { if (phone) { const m = fitBox(lc.box, W, Ht, { top: 34 }, isFull(lc)); /* 下の角のボタンに点が隠れる所だけ、あげる */ return lc.pins.some((p) => { const [x, y] = toXY(p.at), a = x * m.k + m.x, b = y * m.k + m.y; return b > Ht - 66 && (a < 70 || a > W - 130); }) ? { top: 34, bottom: 52 } : { top: 34 }; } const i = { top: 20, right: told ? 30 : (slim ? 336 : 414) + 14, bottom: low + 4 }, m = fitBox(lc.box, W, Ht, i, isFull(lc)); /* 左上の枠に点か線が隠れる所だけ、枠の分さげる */ const shut = [...lc.pins.map((p) => p.at), ...lc.steps.flatMap((x) => x.draw.flatMap((q) => q.pts))].some((p) => { const [x, y] = toXY(p); return x * m.k + m.x < navW + 20 && y * m.k + m.y < 96; }); return shut ? { ...i, top: 78 } : i; }, [phone, slim, low, lc, W, Ht, navW, told]); const target = !W ? null : here ? fitBox(c.box, W, Ht, inset, isFull(c)) : view!.m;
  /* 板・ボタンの下に、地図の字を置かない */ const off = useMemo(() => (phone ? [[0, 0, W, 48], [0, Ht - 56, 56, Ht], [W - (three.has(lc.id) ? 86 : 124), Ht - (three.has(lc.id) ? 86 : 54), W, Ht]] : [[0, 0, navW, 96], [0, Ht - low - 124, 130, Ht - low]]), [phone, W, Ht, low, lc, navW]);
  const was = useRef<{ m: M; w: number; h: number; here: string | null } | null>(null), fl = useRef<Flight | null>(null), anims = useRef<Animation[]>([]), deep = useRef<HTMLDivElement>(null), runs = useRef(0); const [live, setLive] = useState(0), [rest, setRest] = useState(false);
  useLayoutEffect(() => {
    if (!target) return; const old = was.current; was.current = { m: target, w: W, h: Ht, here }; const t0 = clock(), cur = fl.current && t0 < fl.current.t0 + fl.current.ms ? along(fl.current, (t0 - fl.current.t0) / fl.current.ms) : null;
    if (old?.here && here) { if (old.here !== here) { anims.current.forEach((a) => a.cancel()); fl.current = null; setLive((n) => n || ++runs.current); setRest(true); } return; } /* 場所から場所へは、細かい地図が自分で動く */
    anims.current.forEach((a) => a.cancel()); anims.current = []; fl.current = null;
    if (!old || old.w !== W || old.h !== Ht || calm() || document.hidden) { setLive(here ? ++runs.current : 0); setRest(!!here); return; }
    let base = old.m; const e = deep.current; if (old.here && e) { const q = e.querySelector('svg>g')?.getAttribute('transform')?.match(/-?[\d.]+(?:e-?\d+)?/g)?.map(Number); if (q?.length === 3) base = { x: q[0], y: q[1], k: q[2] }; }
    const from = cur ?? base; if (from.k === target.k && from.x === target.x && from.y === target.y) return; const near = target.k > from.k ? target : from, far = !!here || !!old.here; const f: Flight = { from, to: target, p: [(W / 2 - near.x) / near.k, (Ht / 2 - near.y) / near.k], t0, ms: far ? Math.max(850, Math.min(1300, 560 + 125 * Math.abs(Math.log2(target.k / from.k)))) : 700 }; fl.current = f; setRest(false);
    for (const q of sheets) { const i = map.current!.querySelector(`.gp-w.${q.n}`); if (i) anims.current.push(play(i, f, (m) => inPlace(q, m))); }
    const end = window.setTimeout(() => { anims.current.forEach((a) => a.cancel()); anims.current = []; fl.current = null; if (here) setRest(true); else setLive(0); }, f.ms + 40); let a = 0;
    if (here) { setLive(0); a = requestAnimationFrame(() => { a = requestAnimationFrame(() => setLive(++runs.current)); }); } else if (e && old.here) anims.current.push(play(e, f, over(base)));
    return () => { clearTimeout(end); cancelAnimationFrame(a); };
  }, [target?.k, target?.x, target?.y, here]); // eslint-disable-line
  /* 細かい地図は、動きの途中から加わる */ useLayoutEffect(() => { const f = fl.current, e = deep.current; if (!live || !f || !here || !e) return; anims.current.push(f.t0 + f.ms - clock() > 160 ? play(e, f, over(f.to)) : e.animate({ opacity: [0, 1] }, 240)); }, [live]); // eslint-disable-line
  /* キーボードで開いたときも、続けて読める所へ移る */ const came = useRef(here); useEffect(() => { if (came.current === here) return; const before = came.current; came.current = here; if (here) { if (!s.story) box.current?.focus({ preventScroll: true }); } else if (before) { const t = setTimeout(() => map.current?.parentElement?.querySelector<HTMLElement>(`[data-id="${before}"]`)?.focus({ preventScroll: true }), 60); return () => clearTimeout(t); } }, [here]); // eslint-disable-line
  /* さわった場所の絵を、押される前に読んでおく */ useEffect(() => { const src = reliefOf(id); if (!src) return; const t = setTimeout(() => { const m = new Image(); m.src = src; m.decode().catch(() => {}); }, 120); return () => clearTimeout(t); }, [id]);
  if (here) home.current = g[0];
  /* 携帯：札を送ると、地図の点と県が替わる */ const roll = () => { const e = list.current; if (!e || performance.now() < hold.current) return; const t = e.scrollTop / Math.max(1, e.scrollHeight - e.clientHeight), y = e.getBoundingClientRect().top + 6 + t * (e.clientHeight - 12); const b = [...e.querySelectorAll<HTMLElement>('button')].filter((q) => q.getBoundingClientRect().top <= y).at(-1); if (b) look(b.dataset.id!); };
  const tap = (x: string) => { if (!phone) return open(x); hold.current = performance.now() + 700; look(x); list.current?.querySelector(`[data-id="${x}"]`)?.scrollIntoView({ block: 'center', behavior: 'smooth' }); };
  useEffect(() => { if (phone && !here) { hold.current = performance.now() + 400; list.current?.querySelector('.on')?.scrollIntoView({ block: 'nearest' }); } }, [phone, here]);
  const label = (x: Item) => <span className="tx"><small>{prefLabel(x.id) || '五街道'}</small><b>{nameOf(x)}{nowName[x.id] && <i>{nowName[x.id]}</i>}</b></span>;
  return <div className={`gp${here ? ' pl' : ''}`} onScroll={phone ? wind : undefined}><div className="gp-map" ref={map}>{view && target && <>{sheets.map((q) => (q.n === 'jp' || late || target.k >= 2.6) && <Sheet key={q.n} q={q} style={{ ...inPlace(q, target), visibility: here && rest && live ? 'hidden' : undefined }} />)}
    {live > 0 && <div ref={deep} key={live} className={`pl-map${rest && here ? ' still' : ''}`}><CaseMap c={lc} step={step} inset={inset} off={off} /></div>}{here ? <><nav className="pl-n" aria-label="場所を替える"><button className="to-list" onClick={() => d({ t: 'terrList' })}><MapPinned size={17} />日本地図</button>{side && <button className="nb" aria-label={`前の場所　${side[0].name}`} onClick={() => open(side[0].id)}><ChevronLeft size={20} />{nameOf(side[0])}</button>}<p><b>{g[0]}</b>{side && <small>{g[3]}</small>}</p>{side && <button className="nb" aria-label={`次の場所　${side[1].name}`} onClick={() => open(side[1].id)}>{nameOf(side[1])}<ChevronRight size={20} /></button>}</nav><Door c={c} step={step} /></> : <><svg className="gp-pfs" key={g[0] + size.w} aria-hidden="true"><g transform={`translate(${view.m.x},${view.m.y}) scale(${view.m.k})`}>{prefsOf(id).map((p) => <path key={p} d={prefPaths.get(p)} />)}</g></svg>
    <div className={`gp-pins${late ? home.current === g[0] ? ' again' : '' : ' now'}`} key={g[0]}><svg>{view.at?.map((q, i) => <line key={on[i].id} className={on[i].id === id ? 'on' : undefined} x1={view.dots[i].x} y1={view.dots[i].y} x2={q.ax} y2={q.ay} />)}{on.map((x, i) => <g key={x.id} className={`gp-d${x.id === id ? ' on' : ''}`} transform={`translate(${view.dots[i].x},${view.dots[i].y})`} onMouseEnter={() => look(x.id)} onClick={() => tap(x.id)}><circle className="h" r="13" /><circle className="g" r="9" /><circle className="c" r="3.6" /></g>)}</svg>
      {view.at?.map((q, i) => { const x = on[i]; return <button key={x.id} data-id={x.id} className={`gp-b${x.id === id ? ' on' : ''}`} style={{ left: q.x, top: q.y, width: q.w, height: q.h }} onMouseEnter={() => look(x.id)} onFocus={() => look(x.id)} onClick={() => open(x.id)}>{!view.thin && <span className="ic"><Course id={x.id} /></span>}{label(x)}</button>; })}</div></>}</>}</div>
    <div className="gp-r" ref={rail} inert={!!here}><nav className="gp-ds" aria-label="地形の種類">{terrainTops.map((t) => { const n = t[1].reduce((m, x) => m + x[1].length, 0); return <button key={t[0]} aria-current={t === top ? 'true' : undefined} onClick={() => first(t[1][0])}><Dial n={n} /><b>{t[0]}</b><small>{n}</small></button>; })}</nav>
      <nav className="gp-gs" aria-label={top[0]}>{top[1].map((x) => <button key={x[0]} aria-current={x === g ? 'true' : undefined} onClick={() => first(x)}>{x[0]}<small>{x[1].length}</small></button>)}{!phone && g[1].some((x) => x.id === 'k-all') && <button onMouseEnter={() => look('k-all')} onFocus={() => look('k-all')} onClick={() => open('k-all')}>国境の一覧<ArrowRight size={16} /></button>}</nav><p className="gp-rule">{g[2]}</p></div>
    {phone && !here ? <div className="gp-l" ref={list} onScroll={roll}>{g[1].map((x) => <button key={x.id} data-id={x.id} className={x.id === id ? 'on' : undefined} onClick={() => open(x.id)}><span className="ic"><Course id={x.id} /></span>{label(x)}<ArrowRight size={18} /></button>)}<p>{g[2]}</p></div>
      : <section className={`gp-p${here ? '' : c.pass?.prof.length ? ' hill' : ''}`} aria-label="選んでいる場所"><div className="co"><Course key={id} id={id} big still={!!here} /></div><div><p className="gp-pf"><MapPin size={16} />{prefsOf(id).join('・') || '五街道の19か所'}{!here && sheetNo.has(id) && <em>{three.has(id) ? '３Ｄ' : '読みもの'}</em>}</p><h3><span className={here ? 'case-k' : undefined}>{c.name}</span>{nowName[id] && <small>いまの{nowName[id]}</small>}</h3><p className="hl">{c.headline}</p>{!here && v.year && <p className="gp-lg"><i />{v.year}{v.old.length > 0 && <><i className="o" />それより前</>}</p>}</div>
        <dl>{c.figures.map(([k, x]) => <div key={k}><dt>{k}</dt><dd>{x.replace(/（.*$/, '')}{/（.*$/.test(x) && <small>{x.slice(x.indexOf('（'))}</small>}</dd></div>)}</dl>{!here && c.pass?.prof.length ? <Hill c={c} /> : null}</section>}
    {here && <article className="case-card pl-card" ref={box} onScroll={phone ? undefined : wind} tabIndex={-1} aria-label={c.name}><PlaceCard key={c.id} c={c} step={step} go={go} /><div className="pl-pad" aria-hidden="true" /></article>}</div>;
}
