/* 線路がない年の駅を調べる。 使い方: npx tsx scripts/data-build/station-gaps.ts → src/data/sta-off.json
   いちばん近い線路が1.5kmより遠い年だけを「隠す年」にする。それより近いものは、線路の付け替えで駅が動いた所なので残す */
import fs from 'node:fs'; import { netData, touch, type Seg } from '../../src/lib/net';
const net = await netData(); const S = 2; const grid = new Map<string, Seg[]>();
for (const s of net.segs) if (s.kind !== 4) for (const c of touch(s.pts, S)) { const a = grid.get(c); if (a) a.push(s); else grid.set(c, [s]); }
const dist = (p: Seg['pts'], x: number, y: number) => { let b = 99; for (let i = 1; i < p.length; i++) { const [ax, ay] = p[i - 1], dx = p[i][0] - ax, dy = p[i][1] - ay, u = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1))); b = Math.min(b, Math.hypot(ax + u * dx - x, ay + u * dy - y)); } return b; };
const o: Record<string, [number, number]> = {}; let left = 0; const names: string[] = [];
for (const s of net.stations) { if (s.tram) continue; const km = Math.cos((s.at[1] * Math.PI) / 180) * 2.672; const near = new Map<Seg, number>(); const cx = Math.floor(s.x / S), cy = Math.floor(s.y / S);
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const g of grid.get(`${cx + i},${cy + j}`) ?? []) if (!near.has(g)) near.set(g, dist(g.pts, s.x, s.y) * km);
  const far: number[] = []; let mid = 0; for (let y = s.from; y < Math.min(s.to, 2026); y++) { let d = 99; for (const [g, v] of near) if (g.y <= y && g.e > y) d = Math.min(d, v); if (d > 1.5) far.push(y); else if (d > 0.6) mid++; }
  if (mid) left++; if (!far.length) continue; if (far.at(-1)! - far[0] + 1 !== far.length) console.log('飛び飛び', s.name, far.join(',')); o[s.id] = [far[0], far.at(-1)!]; names.push(`${s.name}${far[0]}-${far.at(-1)}`); }
fs.writeFileSync('src/data/sta-off.json', JSON.stringify(o)); console.log('隠す駅', names.length, names.join(' '), '\n線路から0.6〜1.5kmの年がある駅', left);
