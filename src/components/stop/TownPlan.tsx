import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { posts, roads, staffOf, type Post } from '../../data/posts';
/** 街道の中で目立つ数だけに、順位を添える */
const rank = (p: Post, k: 'houses' | 'inns') => { const v = p[k], l = posts.filter((x) => x.road === p.road).map((x) => x[k]), n = l.filter((x) => x > v).length + 1, same = l.filter((x) => x === v).length, r = roads[p.road].name; return same > 2 ? '' : n === 1 ? `${r}で最多` : n <= 3 ? `${r}で${n}番目` : v === Math.min(...l) ? `${r}で最少` : ''; };
type Kind = 'home' | 'inn' | 'main';
interface Cell { k: Kind; x: number; w: number }
/** いつも同じ散らばりになる、ごく小さなずれ（0〜1） */
const nudge = (x: number, y: number) => { const v = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453; return v - Math.floor(v); };
/** 屋根1つが1軒。街道の両側に、まん中から外と奥へ広げる。本陣と脇本陣は2軒分の幅で道のまん中、その隣から旅籠 */
function lay(p: Post, cols: number) {
  const main = p.honjin + (p.waki ?? 0), all = p.houses + main; const half = Math.floor(cols / 2); const sides = [0, 1].map((s) => ({ need: s ? Math.floor(all / 2) : Math.ceil(all / 2), main: s ? Math.floor(main / 2) : Math.ceil(main / 2), inns: s ? Math.floor(p.inns / 2) : Math.ceil(p.inns / 2) }));
  return sides.map((s, n) => { const deep = Math.ceil(s.need / (half * 2)) + 12; const spot: [number, number, number][] = []; for (let y = 0; y < deep; y++) for (let x = -half; x < half; x++) spot.push([Math.abs(x + 0.5) + y * 3.4 + nudge(x, y + n * 50) * 3, x, y]);
    const town = spot.sort((q, r) => q[0] - r[0]).slice(0, s.need); const rows: Cell[][] = []; const put = (y: number, c: Cell) => (rows[y] ??= []).push(c);
    for (let i = 0; i < s.main; i++) put(0, { k: 'main', x: -s.main + i * 2, w: 2 });
    let inns = s.inns; for (const [, x, y] of town.filter(([, x, y]) => y || x < -s.main || x >= s.main).sort((q, r) => q[2] - r[2] || Math.abs(q[1] + 0.5) - Math.abs(r[1] + 0.5))) put(y, { k: inns-- > 0 ? 'inn' : 'home', x, w: 1 });
    return Array.from(rows, (r) => r ?? []); });
}
/** 屋根と壁。一つずつ要素にすると数千になるので、列と種類ごとに1本の線にまとめる */
const roof = (x: number, y: number, w: number, u: number) => `M${(x - 0.02 * u).toFixed(1)},${(y + 0.52 * u).toFixed(1)}l${(0.24 * u).toFixed(1)},${(-0.5 * u).toFixed(1)}h${(w * u - 0.5 * u).toFixed(1)}l${(0.24 * u).toFixed(1)},${(0.5 * u).toFixed(1)}z`; const wall = (x: number, y: number, w: number, u: number) => `M${(x + 0.12 * u).toFixed(1)},${(y + 0.5 * u).toFixed(1)}h${(w * u - 0.26 * u).toFixed(1)}v${(0.34 * u).toFixed(1)}h${(-(w * u - 0.26 * u)).toFixed(1)}z`;
const kinds: Kind[] = ['home', 'inn', 'main'];
const Key = ({ k }: { k: Kind }) => <svg viewBox="0 0 20 14" aria-hidden="true"><path className="tp-wall" d={wall(0, 0, k === 'main' ? 1.35 : 1, 14)} /><path className={`tp-${k}`} d={roof(0, 0, k === 'main' ? 1.35 : 1, 14)} /></svg>;
/** 宿場の大きさを、屋根の数で見せる。数字の表も兼ねる */
export function TownPlan({ p }: { p: Post }) {
  const box = useRef<HTMLDivElement>(null); const [w, setW] = useState(0);
  useLayoutEffect(() => { const e = box.current!; const f = () => setW(Math.floor(e.clientWidth)); f(); const o = new ResizeObserver(f); o.observe(e); return () => o.disconnect(); }, []);
  const g = useMemo(() => { if (!w) return null; const u = w < 480 ? 9 : 12, pitch = u * 0.56; const [up, down] = lay(p, Math.floor((w - 8) / u)); const lane = Math.round(u * 1.5), top = Math.round((up.length - 1) * pitch + u + 4);
    /* 奥の列から手前へ重ねる */ const row = (l: Cell[], y: number, key: string, n: number) => ({ key, wall: l.map((c) => wall(w / 2 + c.x * u + (nudge(c.x, n) - 0.5) * 1.6, y, c.w, u)).join(''), roof: kinds.map((k) => l.filter((c) => c.k === k).map((c) => roof(w / 2 + c.x * u + (nudge(c.x, n) - 0.5) * 1.6, y, c.w, u)).join('')) });
    return { back: up.map((l, i) => row(l, top - u * 0.86 - i * pitch, 'a' + i, i)).reverse(), front: down.map((l, i) => row(l, top + lane + i * pitch, 'b' + i, i + 50)), top, lane, h: Math.round(top + lane + (down.length - 1) * pitch + u + 4) }; }, [p, w]);
  const rows = (l: NonNullable<typeof g>['back']) => l.map((r) => <g key={r.key}><path className="tp-wall" d={r.wall} />{r.roof.map((x, i) => x && <path key={i} className={`tp-${kinds[i]}`} d={x} />)}</g>);
  const [men, horse] = staffOf(p).split('・'); const say = `家${p.houses.toLocaleString()}軒、旅籠${p.inns}軒、本陣${p.honjin}軒${p.waki === null ? '' : `、脇本陣${p.waki}軒`}`;
  const num = (k: Kind, t: string, v: number, r = '') => <div><dt><Key k={k} />{t}</dt><dd>{v.toLocaleString()}<small>軒</small>{r && <em>{r}</em>}</dd></div>;
  return <figure className="tp"><h3>1843年ごろの町</h3><div className="tp-box"><div ref={box}>{g && <svg width={w} height={g.h} viewBox={`0 0 ${w} ${g.h}`} role="img" aria-label={`${p.name}。${say}`}><rect className="tp-road" x="0" y={g.top} width={w} height={g.lane} />{rows(g.back)}{rows(g.front)}</svg>}</div></div>
    <dl>{num('home', '家', p.houses, rank(p, 'houses'))}{num('inn', '旅籠（宿屋）', p.inns, rank(p, 'inns'))}<div><dt><Key k="main" />本陣・脇本陣</dt><dd>{p.honjin + (p.waki ?? 0)}<small>軒</small></dd></div><div><dt>荷を運ぶ人と馬</dt><dd>{men.replace('人', '')}<small>人</small>{horse.replace('疋', '')}<small>疋</small></dd></div></dl>
    <figcaption>屋根1つが1軒。家の並び方は、実際の町割りとは違う。</figcaption></figure>;
}
