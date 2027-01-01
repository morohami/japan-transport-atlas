export interface Rect { x: number; y: number; w: number; h: number }
/** 点の位置と、札の大きさ */
export interface Spot { x: number; y: number; w: number; h: number }
/** ax, ay は、点から引く線が札に着く所 */
export interface Placed extends Rect { ax: number; ay: number }
const over = (a: Rect, b: Rect, m = 0) => Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x) + m) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y) + m);
const side = (ax: number, ay: number, bx: number, by: number, cx: number, cy: number) => (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
const cross = (a: Placed, p: Spot, b: Placed, q: Spot) => side(p.x, p.y, a.ax, a.ay, q.x, q.y) * side(p.x, p.y, a.ax, a.ay, b.ax, b.ay) < 0 && side(q.x, q.y, b.ax, b.ay, p.x, p.y) * side(q.x, q.y, b.ax, b.ay, a.ax, a.ay) < 0;
const through = (x0: number, y0: number, x1: number, y1: number, r: Rect) => { for (let i = 1; i < 12; i++) { const x = x0 + ((x1 - x0) * i) / 12, y = y0 + ((y1 - y0) * i) / 12; if (x > r.x && x < r.x + r.w && y > r.y && y < r.y + r.h) return true; } return false; };
/** 点のまわりに札を置く。札どうし・点・ふさがった所に重ならず、線が交わらない所を、順に選び直して決める */
export function placeLabels(dots: Spot[], area: Rect, blocks: Rect[]): Placed[] {
  const cand = dots.map((p) => { const l: [Placed, number][] = []; for (const r of [13, 22, 34, 48, 64, 82, 102, 124, 150, 180, 215, 260]) for (let i = 0; i < 24; i++) { const a = (i / 24) * 2 * Math.PI, c = Math.cos(a), s = Math.sin(a), ax = p.x + c * r, ay = p.y + s * r; const x = ax - p.w * (0.5 - 0.5 * Math.max(-1, Math.min(1, c * 1.5))), y = ay - p.h * (0.5 - 0.5 * Math.max(-1, Math.min(1, s * 1.5))); const b = { x, y, w: p.w, h: p.h, ax, ay }; if (x < area.x || y < area.y || x + p.w > area.x + area.w || y + p.h > area.y + area.h) continue; let k = r * 1.1 + (r > 60 ? (r - 60) * 1.5 : 0) + Math.abs(s) * 4; for (const q of blocks) k += over(b, q) * 20; for (const q of dots) if (q.x > x - 9 && q.x < x + p.w + 9 && q.y > y - 9 && q.y < y + p.h + 9) k += 900; l.push([b, k]); } return l; });
  const near = (i: number) => dots.filter((q) => Math.hypot(q.x - dots[i].x, q.y - dots[i].y) < 130).length, base = dots.map((_, i) => i).sort((a, b) => near(b) - near(a)); let at: Placed[] = [], least = Infinity, seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const cost = (i: number, b: Placed, k0: number, now: Placed[], stop: number) => { let k = k0; for (let j = 0; j < dots.length && k < stop; j++) { const o = now[j]; if (j === i || !o) continue; k += over(b, o, 7) * 6; if (cross(b, dots[i], o, dots[j])) k += 500; if (b.x < Math.max(dots[j].x, o.ax) && b.x + b.w > Math.min(dots[j].x, o.ax) && through(dots[j].x, dots[j].y, o.ax, o.ay, b)) k += 500; if (through(dots[i].x, dots[i].y, b.ax, b.ay, o)) k += 500; } return k; };
  /* 置く順を変えて何度か試し、いちばん近くに収まったものを使う */ const end = performance.now() + 70;
  for (let run = 0; run < 14 && (run < 2 || performance.now() < end); run++) { const order = run ? base.map((i) => [i, rnd()]).sort((a, b) => a[1] - b[1]).map((a) => a[0]) : base, now: Placed[] = [], ks: number[] = [];
    for (let t = 0; t < 8; t++) { let moved = false; for (const i of order) { let best = Infinity, pick: Placed | undefined; for (const [b, k0] of cand[i]) { if (k0 >= best) continue; const k = cost(i, b, k0, now, best); if (k < best) { best = k; pick = b; } } ks[i] = best; if (pick && pick !== now[i]) { now[i] = pick; moved = true; } } if (!moved) break; }
    const sum = ks.reduce((a, b) => a + b, 0); if (sum < least) { least = sum; at = now; } }
  return dots.map((p, i) => at[i] ?? { x: p.x + 12, y: p.y, w: p.w, h: p.h, ax: p.x + 12, ay: p.y });
}
