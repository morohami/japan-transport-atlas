import { useEffect, useState } from 'react';
import { curveCatmullRom, line } from 'd3-shape';
import { feature, mesh } from 'topojson-client';
import type { LngLat, Route, ScaleId } from '../types/atlas';
import topo from '../data/japan-prefectures.topo.json';
import approx from '../data/route-approx.json';
import waterRaw from '../data/water.json';
/** 地図の内部座標（メルカトル。経度1度＝S単位）。画面の大きさに依存しない */
export const S = 1000 / 24; const W0 = 122, N0 = 46;
const my = (lat: number) => (Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360)) * 180) / Math.PI;
export const toXY = ([lon, lat]: readonly [number, number] | LngLat): [number, number] => [(lon - W0) * S, (my(N0) - my(lat)) * S];
export const fromXY = (x: number, y: number): LngLat => [x / S + W0, (Math.atan(Math.exp(((my(N0) - y / S) * Math.PI) / 180)) * 360) / Math.PI - 90];
const ring = (r: number[][], close = true) => 'M' + r.map((p) => { const [x, y] = toXY(p as LngLat); return x.toFixed(2) + ',' + y.toFixed(2); }).join('L') + (close ? 'Z' : '');
const T = topo as never; const O = (topo as unknown as { objects: { prefectures: never } }).objects.prefectures;
const fc = feature(T, O) as unknown as GeoJSON.FeatureCollection<GeoJSON.Polygon | GeoJSON.MultiPolygon>;
const prefs = (fc.features as unknown as { properties: { n: string }; geometry: GeoJSON.Polygon | GeoJSON.MultiPolygon }[]).map((f) => { const ps = (f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates).map((p) => p[0]), v = ps.flat(); return { n: f.properties.n, ps, b: [Math.min(...v.map((q) => q[0])), Math.min(...v.map((q) => q[1])), Math.max(...v.map((q) => q[0])), Math.max(...v.map((q) => q[1]))] }; });
const inside = (r: number[][], x: number, y: number) => { let o = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (r[i][1] > y !== r[j][1] > y && x < ((r[j][0] - r[i][0]) * (y - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0]) o = !o; return o; };
/** その場所の都道府県。岸のそばで陸からこぼれたら、少しずらして見る */
export const prefAt = ([x, y]: LngLat): string | undefined => { for (const [dx, dy] of [[0, 0], [0.01, 0], [-0.01, 0], [0, 0.01], [0, -0.01], [0.03, 0], [-0.03, 0], [0, 0.03], [0, -0.03]]) { const a = x + dx, c = y + dy, p = prefs.find((f) => a >= f.b[0] && a <= f.b[2] && c >= f.b[1] && c <= f.b[3] && f.ps.some((r) => inside(r, a, c))); if (p) return p.n; } return undefined; };
export const landPath = fc.features.map((f) => (f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates).map((p) => p.map((r) => ring(r)).join('')).join('')).join('');
/** 都道府県ごとの形 */
export const prefPaths = new Map(fc.features.map((f) => [(f.properties as { n: string }).n, (f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates).map((p) => p.map((r) => ring(r)).join('')).join('')]));
const ms = (fn: (a: unknown, b: unknown) => boolean) => (mesh(T, O, fn as never) as unknown as GeoJSON.MultiLineString).coordinates.map((l) => ring(l, false)).join('');
export const borderPath = ms((a, b) => a !== b);
export const coastPath = ms((a, b) => a === b);
const smooth = line<LngLat>().x((d) => toXY(d)[0]).y((d) => toXY(d)[1]).curve(curveCatmullRom.alpha(0.5));
const cache = new Map<string, string>();
const un = (a: readonly number[]): LngLat[] => { const o: LngLat[] = []; let x = 0, y = 0; for (let i = 0; i < a.length; i += 2) { x += a[i]; y += a[i + 1]; o.push([x / 1e5, y / 1e5]); } return o; };
const poly = (p: LngLat[], z = false) => 'M' + p.map((q) => { const [x, y] = toXY(q); return x.toFixed(3) + ',' + y.toFixed(3); }).join('L') + (z ? 'Z' : '');
let realGeo: Record<string, number[]> | null = null;
let realPromise: Promise<Record<string, number[]>> | null = null;
const geoListeners = new Set<() => void>();
/** 江戸〜現代の詳しい線形（route-geo.json）は必要になってから読む */
export function loadRealGeo(): Promise<Record<string, number[]>> {
  if (realGeo) return Promise.resolve(realGeo);
  if (!realPromise) {
    realPromise = import('../data/route-geo.json').then((m) => {
      realGeo = m.default as unknown as Record<string, number[]>;
      cache.clear();
      geoListeners.forEach((fn) => fn());
      return realGeo;
    });
    realPromise.catch(() => { realPromise = null; });
  }
  return realPromise;
}
export function useRealGeo(need = false): boolean {
  const [ready, setReady] = useState(() => !!realGeo);
  useEffect(() => {
    if (realGeo) { if (!ready) setReady(true); return; }
    const on = () => setReady(true);
    geoListeners.add(on);
    if (need) loadRealGeo().catch(() => {});
    return () => { geoListeners.delete(on); };
  }, [need, ready]);
  return ready;
}
/** 経由地を結んだ概略の線。陸の線は海へ出ず、海の線は陸へ乗らないように引いてある（scripts/data-build/avoid.ts） */
const approxGeo = approx as unknown as Record<string, number[]>;
/** 実際の線路・道路・川の形があるか。無いものは経由地を結んだ概略 */
export const isReal = (id: string) => !!realGeo && id in realGeo;
const W = waterRaw as unknown as { rivers: [string, number[][]][]; lakes: [string, number[]][] };
export const riverPaths = W.rivers.map(([name, l]) => ({ name, d: l.map((a) => poly(un(a))).join('') })); export const lakePaths = W.lakes.map(([name, a]) => ({ name, d: poly(un(a), true) }));
export function routePath(r: Pick<Route, 'id' | 'mode' | 'coordinates'>): string {
  let d = cache.get(r.id); if (d) return d;
  if (r.mode === 'air') { const [a, b] = [toXY(r.coordinates[0]), toXY(r.coordinates[1])]; const dx = b[0] - a[0], dy = b[1] - a[1], s = dx < 0 ? 1 : -1; d = `M${a}Q${(a[0] + b[0]) / 2 - s * dy * 0.18},${(a[1] + b[1]) / 2 + s * dx * 0.18} ${b}`; }
  else if (realGeo && r.id in realGeo) d = r.id === 'nr-1885' ? smooth(un(realGeo[r.id])) ?? '' : poly(un(realGeo[r.id]));
  else d = r.id in approxGeo ? poly(un(approxGeo[r.id])) : smooth(r.coordinates) ?? '';
  cache.set(r.id, d); return d;
}
export const linePath = (pts: LngLat[], close = false) => (smooth(pts) ?? '') + (close ? 'Z' : '');
/** 街道の線を、宿場ごとに切れるようにした形。cut は、a から b までの道 */
export function roadShape(id: string) {
  const raw = realGeo?.[id] ?? approxGeo[id]; if (!raw) return null; const l = un(raw); const near = (p: LngLat) => { const c = Math.cos((p[1] * Math.PI) / 180); let k = 0, m = Infinity; l.forEach((q, i) => { const d = ((q[0] - p[0]) * c) ** 2 + (q[1] - p[1]) ** 2; if (d < m) { m = d; k = i; } }); return k; };
  return { near, /** いちばん近い、道の上の点 */ on: (p: LngLat): LngLat => l[near(p)], cut: (a: LngLat, b: LngLat) => { const i = near(a), j = near(b); return poly(i <= j ? l.slice(i, j + 1) : l.slice(j, i + 1).reverse()); } };
}
export type Box = [number, number, number, number]; // 西南東北
export const scaleBoxes: Record<ScaleId, Box> = { national: [129.6, 31.0, 145.6, 45.5], kanto: [138.95, 35.12, 140.65, 36.42], chukyo: [136.25, 34.72, 138.25, 35.55], kansai: [134.75, 34.28, 136.2, 35.12] };
export const boxOf = (cs: LngLat[]): Box => { const xs = cs.map((c) => c[0]), ys = cs.map((c) => c[1]); return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]; };

export const hm = (m: number) => `${Math.floor(m / 60)}時間${m % 60 ? `${m % 60}分` : ''}`;
/** 拡大したときに使う細かい海岸線（約20mまで）。地方ごとのファイルに分け、画面に入る地方だけを読む */
type Bit = { d: string; box: number[] }; export interface FineLand { land: Bit[]; coast: Bit[]; border: Bit[] }
/** 分け方。scripts/data-build/split-coast.mjs と同じ並び（都道府県の番号） */
const coastParts = [[1, 1], [2, 7], [8, 14], [15, 23], [24, 30], [31, 35], [36, 39], [40, 42], [43, 46], [47, 47]];
const partBoxes = coastParts.map(([a, b]) => fc.features.slice(a - 1, b).flatMap((f) => (f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates).map((p) => { const q = p[0].map((c) => toXY(c as unknown as LngLat)), xs = q.map((c) => c[0]), ys = q.map((c) => c[1]); return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]; })));
/** 画面（地図の座標の四角）に入る地方の番号 */
export const partsIn = (a: number, b: number, c: number, d: number) => partBoxes.flatMap((l, i) => (l.some((q) => q[0] < c && q[2] > a && q[1] < d && q[3] > b) ? [i] : []));
const files = () => import.meta.glob('../data/coast/*.json') as Record<string, () => Promise<{ default: unknown }>>; const got = new Map<number, Promise<FineLand>>();
export const fineLand = (n: number): Promise<FineLand> => { let p = got.get(n); if (!p) { p = files()[`../data/coast/${n}.json`]().then((m) => {
  const t = m.default as { arcs: number[][][]; border: number[]; transform: { scale: number[]; translate: number[] }; objects: { p: never } }; const pack = (rs: number[][][], z: boolean): Bit => { let a = 9e9, b = 9e9, c = -9e9, e = -9e9; const d = rs.map((r) => 'M' + r.map((p) => { const [x, y] = toXY(p as unknown as LngLat); if (x < a) a = x; if (x > c) c = x; if (y < b) b = y; if (y > e) e = y; return x.toFixed(3) + ',' + y.toFixed(3); }).join('L') + (z ? 'Z' : '')).join(''); return { d, box: [a, b, c, e] }; };
  const f = feature(t as never, t.objects.p) as unknown as GeoJSON.FeatureCollection<GeoJSON.Polygon | GeoJSON.MultiPolygon>; const { scale: [sx, sy], translate: [ox, oy] } = t.transform, line = t.arcs.map((l) => { let x = 0, y = 0; return pack([l.map(([dx, dy]) => { x += dx; y += dy; return [x * sx + ox, y * sy + oy]; })], false); }), inner = new Set(t.border);
  return { land: f.features.flatMap((x) => (x.geometry.type === 'Polygon' ? [x.geometry.coordinates] : x.geometry.coordinates).map((q) => pack(q, true))), coast: line.filter((_, i) => !inner.has(i)), border: line.filter((_, i) => inner.has(i)) };
}); got.set(n, p); p.catch(() => got.delete(n)); } return p; };
