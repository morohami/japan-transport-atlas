/* 年つきの鉄道網（net-lines.json）から、1本の線の形を取り出して route-geo.json に足す（あとから加えた路線用）
   使い方: npx tsx scripts/data-build/from-net.ts */
import { readFileSync, writeFileSync } from 'node:fs'; import { fromXY } from '../../src/lib/geo'; import { netData } from '../../src/lib/net';
const want: [string, string, string][] = [['rl-kosei', '湖西線', '山科'], ['rl-joetsu', '上越線', '高崎']]; const net = await netData(); const f = new URL('../../src/data/route-geo.json', import.meta.url); const geo = JSON.parse(readFileSync(f, 'utf8'));
for (const [id, line, from] of want) { const st = net.stations.find((s) => s.name === from && s.lines.some((l) => l.line === line))!; let p: number[] = [st.x, st.y]; const left = net.segs.filter((s) => s.line === line && s.e === 9999).map((s) => s.pts as number[][]); const o: number[][] = []; const h = (a: number[], b: number[]) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  while (left.length) { let k = 0, m = 1e9, rev = false; left.forEach((l, i) => { const a = h(l[0], p), b = h(l.at(-1)!, p); if (a < m) { m = a; k = i; rev = false; } if (b < m) { m = b; k = i; rev = true; } }); const l = left.splice(k, 1)[0]; if (m > 1) { console.log('離れている', id, m.toFixed(2)); continue; } o.push(...(rev ? [...l].reverse() : l)); p = o.at(-1)!; }
  const d: number[] = []; let x = 0, y = 0; for (const q of o) { const [a, b] = fromXY(q[0], q[1]).map((v) => Math.round(v * 1e5)); if (d.length && a === x && b === y) continue; d.push(a - x, b - y); x = a; y = b; } geo[id] = d; console.log(id, d.length / 2, '点'); }
writeFileSync(f, JSON.stringify(geo));
