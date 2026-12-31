/** 年つきの鉄道網（net-lines.json）の区間が、いまの路線（rail-metro.json）のどれに当たるか → src/data/line-segs.json
 *  [いまの線の98.5%がそろった年, 色をつけはじめる年, 区間番号の差…]。線の形の近さで決め、同じ所を2本が通るときは線名で決める。JR と、いまの路線と違う所を通っていた線は入れない
 *  実行: node_modules/.bin/tsx scripts/data-build/make-line-segs.ts */
import { writeFileSync } from 'node:fs';
import metro from '../../src/data/rail-metro.json';
import { toXY } from '../../src/lib/geo';
import { netData } from '../../src/lib/net';
type P = [number, number]; const net = await netData(); const lines = (metro as unknown as { lines: { c: string; n: string; l: P[][] }[] }).lines;
const C = 1, grid = new Map<string, { a: P; b: P; l: number }[]>();
lines.forEach((l, i) => { for (const part of l.l) { const p = part.map((q) => toXY(q) as P); for (let j = 1; j < p.length; j++) { const a = p[j - 1], b = p[j], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.5)); const seen = new Set<string>(); for (let k = 0; k <= n; k++) { const x = a[0] + ((b[0] - a[0]) * k) / n, y = a[1] + ((b[1] - a[1]) * k) / n; const c = `${Math.floor(x / C)},${Math.floor(y / C)}`; if (seen.has(c)) continue; seen.add(c); (grid.get(c) ?? grid.set(c, []).get(c)!).push({ a, b, l: i }); } } } });
const near = (x: number, y: number) => { const m = new Map<number, number>(); for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const s of grid.get(`${Math.floor(x / C) + i},${Math.floor(y / C) + j}`) ?? []) { const dx = s.b[0] - s.a[0], dy = s.b[1] - s.a[1], u = Math.max(0, Math.min(1, ((x - s.a[0]) * dx + (y - s.a[1]) * dy) / (dx * dx + dy * dy || 1))); const d = Math.hypot(s.a[0] + u * dx - x, s.a[1] + u * dy - y); if (d < (m.get(s.l) ?? 9)) m.set(s.l, d); } return m; };
const key = (s: string) => s.replace(/（.*$/, '').replace(/^\d+号線/, '').replace(/(本線|線)$/, ''); /** いまの路線の、昔の名前。会社の中の「本線」もここ */ const old = /^(荻窪線|荻窪線分岐線|目蒲線|大井町線|田園都市線|本線|北総線|北総・公団線|京都線|十三線|東大阪線|西大阪線|名城線)$/; const out: number[][] = lines.map(() => []); const LIM = 0.09;
net.segs.forEach((s, i) => {
  if (s.kind !== 2 && s.kind !== 3 && s.kind !== 0) return; const pts: P[] = []; for (let j = 1; j < s.pts.length; j++) { const a = s.pts[j - 1], b = s.pts[j], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.15)); for (let k = j > 1 ? 1 : 0; k <= n; k++) pts.push([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]); }
  const sum = new Map<number, { hit: number; d: number }>(); for (const q of pts) for (const [l, d] of near(...q)) if (d < LIM) { const v = sum.get(l) ?? { hit: 0, d: 0 }; v.hit++; v.d += d; sum.set(l, v); }
  const c = [...sum].filter(([, v]) => v.hit >= pts.length * 0.85).map(([l, v]) => ({ l, d: v.d / v.hit, same: !!key(s.line) && (key(lines[l].n) === key(s.line) || lines[l].n.includes(key(s.line)) || s.line.includes(key(lines[l].n))) })).sort((a, b) => Number(b.same) - Number(a.same) || a.d - b.d); if (!c.length) return;
  /* 国鉄・JR の線は、名前まで合うものだけ（私鉄を買い取って国鉄にした線・その逆） */ if (s.kind === 0 && !c[0].same && c[0].d > 0.025) return; if (s.kind === 0 && s.e === 9999) return; 
  /* 路面電車は、のちの地下鉄の真上を走っていたことが多い。名前が合う線と、下に書いた昔の線名だけにする */ const L = lines[c[0].l], city = /^(東京地下鉄|東京都|.+市.*)$/.test(L.c); if (city && (s.kind === 3 || (L.n === '丸ノ内線' && s.y < 1954))) return; if (!c[0].same && !old.test(s.line) && !(city && /^\d+号線$/.test(s.line))) return; if (s.line === '東横線' && city) return; out[c[0].l].push(i);
});
const save: number[][] = [];
/* 検査：いまの長さとの比、最初の年、いまの区間がそろった年 */
lines.forEach((l, i) => { const segs = out[i].map((k) => net.segs[k]); const len = (y: number) => segs.filter((s) => s.y <= y && s.e > y).reduce((a, s) => a + s.km, 0); let km = 0; for (const p of l.l) for (let j = 1; j < p.length; j++) km += Math.hypot((p[j][0] - p[j - 1][0]) * 0.82, p[j][1] - p[j - 1][1]) * 111.2; const now = len(2025); let first = 0, done = 0; for (let y = 1872; y <= 2025; y++) { const v = len(y); if (!first && v > 0) first = y; if (!done && v >= now * 0.985 && now) done = y; } const from = l.n === '成田空港線' ? 2010 : first; /* 2010年までは北総線だけの線路だった */ save.push([done, from, ...out[i].map((v, j, a) => v - (a[j - 1] ?? 0))]); const r = now / km; console.log(`${l.c} ${l.n}`.padEnd(28), km.toFixed(1), now.toFixed(1), first, done, r < 0.93 || r > 1.12 ? '★' : ''); });
writeFileSync(new URL('../../src/data/line-segs.json', import.meta.url), JSON.stringify(save));
