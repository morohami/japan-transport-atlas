/** 物語の路線（routes.ts）が、いつ端から端までつながったかを、年つきの網（net-lines.json）から求める → src/data/route-years.json
 *  実行: node_modules/.bin/tsx scripts/data-build/make-route-years.ts */
import { writeFileSync } from 'node:fs';
import real from '../../src/data/route-geo.json';
import { routes } from '../../src/data/routes';
import { toXY } from '../../src/lib/geo';
import { netData, unpack, type NetKind } from '../../src/lib/net';
const net = await netData(); const kinds: Record<string, NetKind[]> = { conventional: [0, 2], shinkansen: [1], expressway: [4] };
/* 線の点を1単位の升目に入れ、近くの線の一番古い年を引けるようにする */
const grid = new Map<string, { x: number; y: number; yr: number; k: number }[]>();
for (const s of net.segs) { const p = s.fine.slice(1).split('L').map((q) => q.split(',').map(Number)); for (let i = 0; i < p.length; i++) { const [x, y] = p[i]; const n = p[i + 1]; const m = n ? Math.max(1, Math.ceil(Math.hypot(n[0] - x, n[1] - y) / 0.25)) : 1; for (let j = 0; j < m; j++) { const X = n ? x + ((n[0] - x) * j) / m : x, Y = n ? y + ((n[1] - y) * j) / m : y; const c = `${Math.floor(X)},${Math.floor(Y)}`; const a = grid.get(c) ?? []; a.push({ x: X, y: Y, yr: s.y, k: s.kind }); grid.set(c, a); } } }
/* あとの線形改良や、つないだ別の高速の年に引きずられるもの、網に線がないものは、全通の年を直接書く */
const fix: Record<string, number> = { 'rl-hokuriku': 1913, 'rl-uetsu': 1924, 'rl-sanin': 1933, 'rl-kagoshima': 1927, 'rl-chuo': 1911, 'rl-shimbashi': 1872, 'rad-3keihin': 1965, 'rad-tateyama': 2007, 'rad-higashikanto': 1987, 'ex-tohoku': 1987, 'ex-chuo': 1982, 'sea-seikan': 1908, /* 未来。見込みの年で、9999は未定 */ 'sk-linear': 2037, 'sk-linear-2': 9999, 'sk-hokkaido-plan': 2039, 'sk-hokuriku-4': 2053 };
const out: Record<string, number> = {};
for (const r of routes) {
  if (r.eraId < 3) continue; if (fix[r.id]) { out[r.id] = fix[r.id]; continue; } const ks = kinds[r.mode]; const said = r.openedYear && !/計画|全線開通（|令和6年度/.test(r.openedYear) ? +(/(1[89]|20)\d\d/.exec(r.openedYear)?.[0] ?? 0) : 0; const g = (real as unknown as Record<string, number[]>)[r.id];
  if (!ks || !g || r.status) { if (said) out[r.id] = said; continue; }
  const p = unpack(g).map(toXY); const ys: number[] = []; let last = [1e9, 0]; for (const q of p) { if (Math.hypot(q[0] - last[0], q[1] - last[1]) < 1) continue; last = q; let b = 9999; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const t of grid.get(`${Math.floor(q[0]) + i},${Math.floor(q[1]) + j}`) ?? []) if (ks.includes(t.k as NetKind) && Math.hypot(t.x - q[0], t.y - q[1]) < 0.35 && t.yr < b) b = t.yr; if (b < 9999) ys.push(b); }
  ys.sort((a, b) => a - b); const y = ys[Math.floor(ys.length * 0.96)] ?? 0; out[r.id] = said || y; console.log(r.id.padEnd(22), r.name.slice(0, 20), '網', y, said ? '本文 ' + said : '', ys.length < 4 ? '★点が少ない' + ys.length : '');
}
writeFileSync(new URL('../../src/data/route-years.json', import.meta.url), JSON.stringify(out));
