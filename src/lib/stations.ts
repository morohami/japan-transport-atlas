import { staOpen, type Net, type Sta, type StaLine } from './net';
export const kmOf = (a: readonly number[], b: readonly number[]) => Math.hypot((a[0] - b[0]) * Math.cos((a[1] * Math.PI) / 180), a[1] - b[1]) * 111.2;
/** 会社名だけが変わった同じ線は、1行にまとめる */
export function history(s: Sta): StaLine[] { const l = [...s.lines].sort((a, b) => a.y - b.y || b.e - a.e); return l.filter((x, i) => !(x.e < 9999 && l.some((o, j) => j !== i && o.e > x.e && o.y === x.y && (o.line.includes(x.line) || /^\d+号線$/.test(x.line))))); }
/** 同じ線の上で、いちばん近い駅と、その反対側でいちばん近い駅 */
export function neighbors(net: Net, s: Sta, line: string, year: number): { s: Sta; km: number }[] {
  const c = net.stations.filter((o) => o !== s && o.tram === s.tram && staOpen(o, year) && Math.abs(o.x - s.x) < 60 && Math.abs(o.y - s.y) < 60 && o.lines.some((l) => l.line === line && l.y <= year && l.e > year)).map((o) => ({ s: o, km: kmOf(s.at, o.at) })).filter((o) => o.km > 0.2).sort((a, b) => a.km - b.km);
  const a = c[0]; if (!a) return []; const b = c.find((o) => ((o.s.x - s.x) * (a.s.x - s.x) + (o.s.y - s.y) * (a.s.y - s.y)) / (Math.hypot(o.s.x - s.x, o.s.y - s.y) * Math.hypot(a.s.x - s.x, a.s.y - s.y)) < 0.25 && o.km < a.km * 6 + 3); return b ? (a.s.x < b.s.x ? [a, b] : [b, a]) : [a];
}
/** 名前と、だいたいの位置から駅を探す（資料によって同じ駅の点が少しずれるため） */
export const byName = (net: Net, name: string, x: number, y: number): Sta | undefined => net.stations.filter((s) => s.name === name && s.to === 9999 && Math.hypot(s.x - x, s.y - y) < 0.6).sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0];
