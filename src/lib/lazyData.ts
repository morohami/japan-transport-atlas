import { feature, neighbors } from 'topojson-client';
import type { LngLat } from '../types/atlas';
import { boxOf, toXY, type Box } from './geo';
import { netData, type Seg } from './net';
const n2 = (v: number) => v.toFixed(3); const pt = (p: readonly number[]) => { const [x, y] = toXY(p as unknown as LngLat); return n2(x) + ',' + n2(y); };
export interface RailLine { id: string; company: string; name: string; color: string | null; routeId?: string; d: string; dots: string; stations: string[]; pts: { name: string; x: number; y: number }[]; box: Box; center: LngLat }
export interface RailData { lines: RailLine[]; jr: string; stations: { name: string; x: number; y: number }[] }
interface RawRail { lines: { c: string; n: string; o: string | null; r?: string; l: number[][][]; s: [string, number, number][] }[]; jr: number[][][] }
const path = (ls: number[][][]) => ls.map((l) => 'M' + l.map(pt).join('L')).join('');
/** 会社名は、ふだんの呼び名に直して出す */
const co: Record<string, string> = { 東京地下鉄: '東京メトロ', 東京都: '都営地下鉄', 大阪市高速電気軌道: 'Osaka Metro', 名古屋市: '名古屋市営地下鉄', 横浜市: '横浜市営地下鉄', 首都圏新都市鉄道: '首都圏新都市鉄道' };
let rail: Promise<RailData> | undefined;
export const railData = () => (rail ??= import('../data/rail-metro.json').then((m) => {
  const raw = m.default as unknown as RawRail; const seen: { name: string; x: number; y: number }[] = [];
  const lines = raw.lines.map((l) => { for (const [name, lon, lat] of l.s) { const [x, y] = toXY([lon, lat]); if (!seen.some((q) => q.name === name && Math.hypot(q.x - x, q.y - y) < 0.35)) seen.push({ name, x, y }); } const mid = l.s[l.s.length >> 1]; return { id: `${l.c}|${l.n}`, company: co[l.c] ?? l.c, name: l.n, color: l.o, routeId: l.r, d: path(l.l), dots: l.s.map((s) => `M${pt([s[1], s[2]])}h0`).join(''), stations: l.s.map((s) => s[0]), pts: l.s.map((s) => { const [x, y] = toXY([s[1], s[2]]); return { name: s[0], x, y }; }), box: boxOf(l.s.map((s) => [s[1], s[2]] as LngLat)), center: [mid[1], mid[2]] as LngLat }; });
  return { lines, jr: path(raw.jr), stations: seen };
}).catch((e) => { rail = undefined; throw e; }));
/** いまの路線の色を、昔の区間にもつける。from は色をつけはじめる年、done はいまの線がそろった年 */
export interface ColorLine { line: RailLine; segs: Seg[]; from: number; done: number }
export interface ColorData { lines: ColorLine[]; /** 色の線に置きかえる区間と、その色をつけはじめる年 */ own: Map<Seg, number> }
let color: Promise<ColorData> | undefined;
export const colorData = () => (color ??= Promise.all([railData(), netData(), import('../data/line-segs.json')]).then(([r, n, m]) => {
  const own = new Map<Seg, number>(); const lines = (m.default as unknown as number[][]).map(([done, from, ...a], i) => { let k = 0; const segs = a.map((v) => n.segs[(k += v)]); segs.forEach((s) => own.set(s, from)); return { line: r.lines[i], segs, from, done }; }); return { lines, own };
}).catch((e) => { color = undefined; throw e; }));
/** その年に、線路が少しでも開いていた路線か */
export const lineOpen = (c: ColorLine, year: number) => year >= c.from && c.segs.some((s) => s.y <= year && s.e > year);
export type HanType = 'han' | 'baku' | 'other';
export interface HanArea { name: string; short: string; type: HanType; tint: number; area: number; at: LngLat; d: string }
export interface HanData { list: HanArea[] }
const baku = new Set(['幕領', '旗本領分', '一橋家領分', '田安家領分', '清水家領分', '高家大沢家']);
const prov = /^(陸奥|出羽|常陸|下野|上野|下総|上総|安房|武蔵|相模|伊豆|駿河|遠江|三河|尾張|美濃|飛騨|信濃|甲斐|越後|佐渡|越中|能登|加賀|越前|若狭|近江|伊勢|志摩|伊賀|山城|大和|河内|和泉|摂津|紀伊|丹波|丹後|但馬|播磨|因幡|伯耆|出雲|石見|隠岐|美作|備前|備中|備後|安芸|周防|長門|淡路|阿波|讃岐|伊予|土佐|筑前|筑後|豊前|豊後|肥前|肥後|日向|大隅|薩摩|壱岐|対馬)(?=.+藩$)/;
let han: Promise<HanData> | undefined;
export const hanShapes = () => (han ??= import('../data/han.topo.json').then((m) => {
  const topo = m.default as never; const obj = (m.default as unknown as { objects: { han: { geometries: { properties: { k: string; a: number; x: number; y: number } }[] } } }).objects.han;
  const fc = feature(topo, obj as never) as unknown as GeoJSON.FeatureCollection<GeoJSON.Polygon | GeoJSON.MultiPolygon, { k: string; a: number; x: number; y: number }>; const nb = neighbors(obj.geometries as never) as number[][];
  const type = fc.features.map((f): HanType => (baku.has(f.properties.k) ? 'baku' : /藩$/.test(f.properties.k) ? 'han' : 'other')); const tint: number[] = [];
  const order = fc.features.map((_, i) => i).sort((a, b) => fc.features[b].properties.a - fc.features[a].properties.a);
  for (const i of order) { const used = new Set(nb[i].filter((j) => type[j] === 'han').map((j) => tint[j])); let c = 0; while (used.has(c) && c < 4) c++; tint[i] = c; }
  const shortOf = (k: string) => k.replace(prov, ''); const cnt = new Map<string, number>(); fc.features.forEach((f) => { const s = shortOf(f.properties.k); cnt.set(s, (cnt.get(s) ?? 0) + 1); });
  return { list: fc.features.map((f, i) => { const { k, a, x, y } = f.properties; const g = f.geometry; const ps = g.type === 'Polygon' ? [g.coordinates] : g.coordinates; return { name: k, short: cnt.get(shortOf(k))! > 1 ? k : shortOf(k), type: type[i], tint: tint[i], area: a, at: [x, y] as LngLat, d: ps.map((p) => p.map((r) => 'M' + r.map(pt).join('L') + 'Z').join('')).join('') }; }) };
}).catch((e) => { han = undefined; throw e; }));
