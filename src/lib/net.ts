import type { LngLat } from '../types/atlas';
import { toXY } from './geo';
import years from '../data/route-years.json';
import offs from '../data/sta-off.json';
/** 年つきの交通網（国土数値情報 N05・N06）。重いので、使うときだけ読む */
export type NetKind = 0 | 1 | 2 | 3 | 4; // 0=国鉄・JR 1=新幹線 2=私鉄・地下鉄 3=路面電車など 4=高速道路
export interface Seg { kind: NetKind; y: number; e: number; cell: string; fine: string; coarse: string; km: number; pts: [number, number][]; line: string; /** 会社や線名が変わっただけの区間は、もとの線の年 */ since: number }
export interface StaLine { line: string; company: string; type: number; y: number; e: number }
export interface Sta { id: number; name: string; x: number; y: number; at: LngLat; tram: boolean; from: number; to: number; lines: StaLine[]; cell: string }
/** その年に、駅があるか。廃線から新しい線ができるまでのあいだは、駅も出さない */
const off = offs as unknown as Record<string, [number, number]>;
export const staOpen = (s: Sta, year: number) => s.from <= year && s.to > year && !(off[s.id] && year >= off[s.id][0] && year <= off[s.id][1]);
export interface Net { segs: Seg[]; cells: Map<string, Seg[]>; stations: Sta[]; staCells: Map<string, Sta[]>; /** 駅が開いた日。「駅の番号:年」→ 月日（(月−1)×31＋日） */ days: Map<string, number>; /** 駅の開業日から分からない区間（高速道路と一部の鉄道）が開いた日。区間 → 月日 */ segDays: Map<Seg, number> }
export const CELL = 40; export const cellOf = (x: number, y: number) => `${Math.floor(x / CELL)},${Math.floor(y / CELL)}`;
/** YEAR1 は鉄道と高速のデータがある最後の年。その先は「未来」で、YEARX まで進める */
export const YEAR0 = 1872, YEAR1 = 2025, YEARX = 2053; export const eraEnd: Record<number, number> = { 3: 1945, 4: 1988, 5: 2019, 6: YEAR1, 7: YEARX }; export const eraOfYear = (y: number) => (y <= 1945 ? 3 : y <= 1988 ? 4 : y <= 2019 ? 5 : y <= YEAR1 ? 6 : 7);
/** 路線の大半が開いた年 */ export const since = years as Record<string, number>;
/** 別の線に置きかわって、もう地図に出さない年か */ export const isPast = (r: { until?: number }, era: number, year: number) => !!r.until && era >= 3 && year >= r.until;
/** その時代・その年に、もう開いている路線か。2025年より先では、工事中の道路なども出す。「未来」の線は、見込みの年から */
export const isOpen = (r: { id: string; eraId: number; until?: number }, era: number, year: number) => r.eraId <= era && !isPast(r, era, year) && (era < 3 || (year >= YEAR1 && r.eraId < 7) || (since[r.id] ?? 0) <= year);
const n3 = (v: number) => v.toFixed(3); type Raw = [number, number, number, number, number[]];
export function unpack(a: readonly number[]): LngLat[] { const o: LngLat[] = []; let x = 0, y = 0; for (let i = 0; i < a.length; i += 2) { x += a[i]; y += a[i + 1]; o.push([x / 1e5, y / 1e5]); } return o; }
/** 折れ線が通る升目。長い区間は、真ん中が画面の外でも描けるように、通る升目すべてに入れる */
export const touch = (p: readonly (readonly [number, number])[], size: number) => { const o = new Set<string>(); for (let i = 0; i < p.length; i++) { const [x, y] = p[i], q = p[i + 1]; const n = q ? Math.max(1, Math.ceil(Math.hypot(q[0] - x, q[1] - y) / (size / 4))) : 1; for (let j = 0; j < n; j++) o.add(`${Math.floor((q ? x + ((q[0] - x) * j) / n : x) / size)},${Math.floor((q ? y + ((q[1] - y) * j) / n : y) / size)}`); } return o; };
const spread = (l: Seg[]) => { const m = new Map<string, Seg[]>(); for (const s of l) for (const c of touch(s.pts, CELL)) { const a = m.get(c); if (a) a.push(s); else m.set(c, [s]); } return m; };
const group = <T extends { cell: string }>(l: T[]) => { const m = new Map<string, T[]>(); for (const s of l) { const a = m.get(s.cell); if (a) a.push(s); else m.set(s.cell, [s]); } return m; };
/** 会社名は、ふだんの呼び名に直す。古い会社名も「いまの会社」にまとまっていることがある */
const co = (c: string) => c.replace('北海道旅客鉄道', 'JR北海道').replace('東日本旅客鉄道', 'JR東日本').replace('東海旅客鉄道', 'JR東海').replace('西日本旅客鉄道', 'JR西日本').replace('四国旅客鉄道', 'JR四国').replace('九州旅客鉄道', 'JR九州').replace('東京地下鉄', '東京メトロ').replace('大阪市高速電気軌道', 'Osaka Metro');
const ln = (l: string) => l.replace(/^\d+号線[(（](.+)[)）]$/, '$1').replace(/^\d+号線(?=.*線)/, '');
const nick: Record<string, string> = { 第一東海自動車道: '東名高速道路', 第二東海自動車道横浜名古屋線: '新東名高速道路', 第二東海自動車道: '新東名高速道路', 中央自動車道西宮線: '中央道・名神', 東北縦貫自動車道弘前線: '東北自動車道', 首都圏中央連絡自動車道: '圏央道', 中国縦貫自動車道: '中国自動車道', 九州縦貫自動車道鹿児島線: '九州自動車道', 常磐新線: 'つくばエクスプレス' }; const road = (l: string) => nick[l] ?? l;
/** 廃止と同じ年に、ほぼ同じ所を通って始まる線は、名前や会社が変わっただけとみなす */
function inherit(segs: Seg[]) { const gone = new Map<number, Seg[]>(); for (const s of segs) if (s.e < 9999) { const a = gone.get(s.e); if (a) a.push(s); else gone.set(s.e, [s]); }
  for (const s of [...segs].sort((a, b) => a.y - b.y)) { const old = [...(gone.get(s.y) ?? []), ...(gone.get(s.y - 1) ?? [])]; if (!old.length) continue; const p = s.pts, i = p.length >> 1, m = p.length > 2 ? p[i] : [(p[0][0] + p[1][0]) / 2, (p[0][1] + p[1][1]) / 2]; for (const o of old) { if (o === s || (o.kind === 1) !== (s.kind === 1) || (o.kind === 4) !== (s.kind === 4)) continue; const q = o.pts; if (Math.abs(q[0][0] - m[0]) > 12 || Math.abs(q[0][1] - m[1]) > 12) continue; let near = false; for (let j = 1; j < q.length && !near; j++) { const [ax, ay] = q[j - 1], dx = q[j][0] - ax, dy = q[j][1] - ay, u = Math.max(0, Math.min(1, ((m[0] - ax) * dx + (m[1] - ay) * dy) / (dx * dx + dy * dy || 1))); if (Math.hypot(ax + u * dx - m[0], ay + u * dy - m[1]) < 0.04) near = true; } if (near) { s.since = Math.min(s.since, o.since); break; } } } }
/** 名前や会社が変わった年に、線路が1年だけ消えないようにする。元のデータでは、もとの線が「前の年まで」、次の線が「翌年から」になっている */
function bridge(segs: Seg[]) { const born = new Map<string, Seg[]>(); /* 線路の付け替え。同じ線の新しい線路が、すぐ近くで翌年に始まるもの */ const moved = new Map<string, Seg[]>(); for (const s of segs) { const k = `${s.line}:${s.y}`, a = moved.get(k); if (a) a.push(s); else moved.set(k, [s]); } for (const s of segs) for (const c of touch(s.pts, 4)) { const k = `${s.y}:${c}`, a = born.get(k); if (a) a.push(s); else born.set(k, [s]); }
  for (const o of segs) { if (o.e >= YEAR1) continue; const p = o.pts, i = p.length >> 1, m = p.length > 2 ? p[i] : [(p[0][0] + p[1][0]) / 2, (p[0][1] + p[1][1]) / 2]; const near = (born.get(`${o.e + 1}:${Math.floor(m[0] / 4)},${Math.floor(m[1] / 4)}`) ?? []).some((s) => (o.kind === 1) === (s.kind === 1) && (o.kind === 4) === (s.kind === 4) && s.pts.some((q, j) => { if (!j) return false; const [ax, ay] = s.pts[j - 1], dx = q[0] - ax, dy = q[1] - ay, u = Math.max(0, Math.min(1, ((m[0] - ax) * dx + (m[1] - ay) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(ax + u * dx - m[0], ay + u * dy - m[1]) < 0.04; })); if (near) o.e += 1; else if ((moved.get(`${o.line}:${o.e + 1}`) ?? []).some((s) => [s.pts[0], s.pts[s.pts.length - 1]].some((q) => Math.hypot(q[0] - m[0], q[1] - m[1]) < 3))) o.e += 1; } }
let net: Promise<Net> | undefined;
export const netData = () => (net ??= Promise.all([import('../data/net-lines.json'), import('../data/net-stations.json'), import('../data/net-days.json'), import('../data/seg-days.json'), import('../data/road-dup.json')]).then(([a, b, c, sd, rd]) => {
  const L = a.default as unknown as { names: string[]; rail: Raw[]; roads: Raw[] }, P = b.default as unknown as { names: string[]; stations: [string, number, number, number, number[]][] };
  const segs = [...L.rail, ...L.roads].map(([kind, y, e, nm, c]): Seg => {
    const g = unpack(c).map(toXY); const m = g[g.length >> 1]; let fine = '', coarse = '', km = 0, px = 0, py = 0;
    g.forEach(([x, yy], i) => { const t = `${i ? 'L' : 'M'}${n3(x)},${n3(yy)}`; fine += t; if (i) km += Math.hypot(x - g[i - 1][0], yy - g[i - 1][1]); if (!i || i === g.length - 1 || Math.hypot(x - px, yy - py) > 0.2) { coarse += `${i ? 'L' : 'M'}${x.toFixed(2)},${yy.toFixed(2)}`; px = x; py = yy; } });
    /* メルカトルの伸びを緯度で戻す */ const lat = (unpack(c)[0][1] * Math.PI) / 180; return { kind: kind as NetKind, y, e, cell: cellOf(m[0], m[1]), fine, coarse, pts: g, line: road(ln(L.names[nm] ?? '')), since: y, km: (km / (1000 / 24)) * 111.32 * Math.cos(lat) };
  });
  /* 元のデータで同じ区間が重なっている高速道路は、長さを1回だけ数える。番号の差, 数える割合(%) の組 */ const M = rd.default as unknown as number[]; for (let i = 0, id = L.rail.length; i < M.length; i += 2) { id += M[i]; segs[id].km *= M[i + 1] / 100; }
  inherit(segs); bridge(segs);
  const N = P.names; const stations = P.stations.map(([name, x, y, tr, l], id): Sta => { const at: LngLat = [x / 1e5, y / 1e5], [X, Y] = toXY(at); const lines: StaLine[] = []; for (let i = 0; i < l.length; i += 5) lines.push({ line: road(ln(N[l[i]])), company: co(N[l[i + 1]]), type: l[i + 2], y: l[i + 3], e: l[i + 4] }); return { id, name, x: X, y: Y, at, tram: !!tr, from: Math.min(...lines.map((v) => v.y)), to: Math.max(...lines.map((v) => v.e)), lines, cell: cellOf(X, Y) }; });
  const D = c.default as unknown as number[], days = new Map<string, number>(); for (let i = 0, id = 0; i < D.length; i += 3) { id += D[i]; days.set(`${id}:${D[i + 1]}`, D[i + 2]); }
  /* 区間番号の差, 月日 の組。月だけ分かるものは、日が15.5。1000を足したものは、駅の開業日より優先する */ const E = sd.default as unknown as number[], segDays = new Map<Seg, number>(); for (let i = 0, id = 0; i < E.length; i += 2) { id += E[i]; if (E[i + 1]) segDays.set(segs[id], E[i + 1]); else /* 改称や移管で、開業ではない */ segs[id].since = Math.min(segs[id].since, segs[id].y - 1); }
  return { segDays, segs, cells: spread(segs), stations, staCells: group(stations), days };
}).catch((e) => { net = undefined; throw e; }));
/** その年の長さ(km)と駅の数 */
const memo = new Map<number, { rail: number; shin: number; road: number; sta: number }>();
export function totals(n: Net, year: number) { let r = memo.get(year); if (r) return r; r = { rail: 0, shin: 0, road: 0, sta: 0 }; for (const s of n.segs) if (s.y <= year && s.e > year) { if (s.kind === 1) r.shin += s.km; else if (s.kind === 4) r.road += s.km; else if (s.kind !== 3) r.rail += s.km; } for (const s of n.stations) if (!s.tram && staOpen(s, year)) r.sta++; memo.set(year, r); return r; }
/** 近い駅を探す（地図の単位） */
export function nearest(n: Net, x: number, y: number, r: number, ok: (s: Sta) => boolean): Sta | undefined { let best: Sta | undefined, m = r; const c = Math.ceil(r / CELL) || 1; const cx = Math.floor(x / CELL), cy = Math.floor(y / CELL); for (let i = -c; i <= c; i++) for (let j = -c; j <= c; j++) for (const s of n.staCells.get(`${cx + i},${cy + j}`) ?? []) { const d = Math.hypot(s.x - x, s.y - y); if (d < m && ok(s)) { m = d; best = s; } } return best; }
/** 年のつまみに添える一言。出典IDは spec.md の一覧にあるもの */
export const moments: readonly [number, string][] = [[1872, '新橋〜横浜で日本最初の鉄道が開業'], [1880, '小樽の手宮〜札幌が開通。幌内炭山の石炭を運ぶ'], [1889, '東海道線が全通。東京と京阪神がつながる'], [1891, '上野〜青森が全通'], [1901, '山陽鉄道が神戸〜馬関（下関）を全通'], [1911, '中央線が全通。東京と名古屋が内陸でもつながる'], [1927, '湯浦〜水俣が開き、川内まわりの鹿児島本線が完成'], [1933, '山陰本線が全通。本州を一周する幹線がそろう'], [1942, '関門鉄道トンネルが開通'], [1964, '東海道新幹線が開業'], [1965, '名神高速道路が全線開通'], [1969, '東名高速道路が全線開通'], [1975, '山陽新幹線が博多まで開業'], [1987, '東北自動車道が全線開通'], [1988, '青函トンネルと瀬戸大橋が開通'], [1997, '北陸新幹線が長野まで開業。アクアラインも開通'], [2005, 'つくばエクスプレスが開業'], [2011, '九州新幹線が全線開業'], [2012, '新東名の静岡県区間が開通'], [2015, '北陸新幹線が金沢まで延びる'], [2016, '北海道新幹線が新函館北斗まで開業'], [2024, '北陸新幹線が敦賀まで延びる'], [2026, 'ここから先は見込み'], [2037, '早ければ、リニアが名古屋へ'], [2039, 'このころ、北海道新幹線が札幌へ'], [2053, '早ければ、北陸新幹線が新大阪へ']];

/** 駅とみなす半径(px)。路線の上では狭くして、路線も押せるようにする */
export const reach = (t: EventTarget | null) => ((t as Element | null)?.closest?.('.rt') ? 5 : 11);
