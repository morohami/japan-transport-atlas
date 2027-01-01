import { landmarks } from '../data/landmarks';
import { posts, roads, shinStations } from '../data/posts';
import { routes } from '../data/routes';
import { terrainCases, type TerrCase } from '../data/terrainCases';
import type { LngLat } from '../types/atlas';
import type { Box } from './geo';
import { netData, type Net, type Sta } from './net';
import { nroadData, type NRoads } from './nroads';
/** さがす。町や駅の名前からでも、いちばん近い「地形」の話へ着くようにする */
export interface Tale { id: string; name: string; headline: string; /** 入れた町からの距離(km)。名前で見つかった話には付けない */ km?: number }
/** 町に来たもの。押すと、その年の地図が開く */
export type Came = { k: 'post'; id: string; label: string } | { k: 'sta'; id: string; at: LngLat; year: number; label: string; /** 新幹線の駅として開く */ shin?: boolean };
export interface Town { key: string; name: string; at: LngLat; where: string; came: Came[] }
export type Way = { key: string; name: string; sub: string } & ({ k: 'route'; id: string } | { k: 'mark'; id: string } | { k: 'nr'; id: string; y: number; box: Box });
export interface Found { tales: Tale[]; towns: Town[]; ways: Way[] }
export interface Stock { net: Net; nr: NRoads }
let stock: Promise<Stock> | undefined;
export const stockUp = () => (stock ??= Promise.all([netData(), nroadData()]).then(([net, nr]) => ({ net, nr })).catch((e) => { stock = undefined; throw e; }));
const plain = (q: string) => q.normalize('NFKC').replace(/\s+/g, '').toLowerCase(); /** 「三島駅」は「三島」として探す */ const stem = (q: string) => (q.length > 1 ? q.replace(/駅$/, '') : q);
/** 0=ぴったり、1=頭から、2=途中。違えば undefined */
const fit = (name: string, q: string) => { const n = plain(name); return n === q ? 0 : n.startsWith(q) ? 1 : n.includes(q) ? 2 : undefined; };
const far = (a: LngLat, b: LngLat) => Math.hypot((a[0] - b[0]) * 111.3 * Math.cos(((a[1] + b[1]) / 2) * (Math.PI / 180)), (a[1] - b[1]) * 111);
/** 話の舞台。航路と広い土地は、端が遠くへ延びるので外す */
const stage = new Map<TerrCase, LngLat[]>(); const spots = (c: TerrCase) => { let p = stage.get(c); if (!p) stage.set(c, (p = [...c.pins.map((x) => x.at), ...(c.pass ? [c.pass.at] : []), ...c.steps.flatMap((s) => s.draw.filter((x) => x.kind !== 'ship' && x.kind !== 'land').flatMap((x) => x.pts))])); return p; };
const tale = (c: TerrCase, km?: number): Tale => ({ id: c.id, name: c.name, headline: c.headline, km });
const near = (at: LngLat): Tale[] => terrainCases.filter((c) => !c.table).map((c) => tale(c, Math.min(...spots(c).map((p) => far(p, at))))).sort((a, b) => a.km! - b.km!);
const byName = (q: string) => terrainCases.filter((c) => !c.table || q.includes('国境')).flatMap((c) => { const a = fit(c.name, q), b = c.pins.some((p) => fit(p.name, q) !== undefined) || (c.pass && fit(c.pass.name, q) !== undefined) || c.works?.some((w) => fit(w.name, q) !== undefined), h = plain(c.headline).includes(q); const n = a ?? (b ? 3 : h && q.length > 1 ? 4 : undefined); return n === undefined ? [] : [{ c, n }]; }).sort((a, b) => a.n - b.n);
function townsOf(q: string, net: Net | null): { t: Town; n: number }[] {
  const out: { t: Town; n: number; size: number }[] = []; const put = (name: string, at: LngLat, n: number, where: string, size: number, came: Came) => { const o = out.find((x) => x.t.name === name && far(x.t.at, at) < 8); if (o) { o.size += size; if (came.k === 'sta') { const i = o.t.came.findIndex((x) => x.k === 'sta' && x.label.endsWith('駅') === came.label.endsWith('駅')); const b = o.t.came[i]; if (i < 0) o.t.came.push(came); else if (b.k === 'sta' && came.year < b.year) o.t.came[i] = came; } else o.t.came.push(came); } else out.push({ t: { key: name + at, name, at, where, came: [came] }, n, size }); };
  for (const p of posts) { const n = fit(p.name.replace(/宿$/, ''), q); if (n !== undefined) put(p.name.replace(/宿$/, ''), p.at, n, roads[p.road].name, 4, { k: 'post', id: p.id, label: `${roads[p.road].name}の宿場` }); }
  for (const s of net?.stations ?? []) { const n = fit(s.name, q); if (n === undefined || (s.tram && n)) continue; const l = main(s); put(s.name, s.at, n + (s.to < 9999 ? 1.5 : 0), l ? `${l.company} ${l.line}` : '', s.to < 9999 ? 0 : s.lines.length, { k: 'sta', id: String(s.id), at: s.at, year: s.from, label: `${s.from}年 駅` }); }
  for (const s of shinStations) { const n = fit(s.name, q); if (n === undefined) continue; const o = out.find((x) => x.t.name === s.name && far(x.t.at, s.at) < 8); const st = o?.t.came.find((x) => x.k === 'sta'); if (o && st?.k === 'sta' && s.from > st.year) { o.t.came.push({ ...st, id: s.name, shin: true, year: s.from, label: `${s.from}年 新幹線` }); o.size += 3; } }
  return out.sort((a, b) => a.n - b.n || b.size - a.size);
}
const main = (s: Sta) => s.lines.find((l) => l.type !== 1) ?? s.lines[0];
function waysOf(q: string, nr: NRoads | null): Way[] {
  const num = /^(?:国道)?(\d{1,3})号?線?$/.exec(q)?.[1]; const out: { w: Way; n: number }[] = [];
  for (const r of nr?.list ?? []) if (num ? r.n === +num : false) out.push({ n: -1, w: { k: 'nr', id: String(r.n), y: r.y, box: r.box, key: 'n' + r.n, name: `国道${r.n}号`, sub: `${r.from}から${r.to}まで 約${r.km}km` } });
  for (const r of routes) { const n = fit(r.name, q); if (n !== undefined) out.push({ n, w: { k: 'route', id: r.id, key: r.id, name: r.name, sub: /^\d{4}/.exec(r.openedYear ?? '')?.[0].concat('年') ?? '' } }); }
  for (const l of landmarks) { const n = fit(l.name, q); if (n !== undefined) out.push({ n: n + 0.5, w: { k: 'mark', id: l.id, key: l.id, name: l.name, sub: l.road } }); }
  return out.sort((a, b) => a.n - b.n).map((x) => x.w);
}
export function find(text: string, st: Stock | null): Found | null {
  let q = stem(plain(text)); if (!q) return null; let towns = townsOf(q, st?.net ?? null); /* 「三島宿」は「三島」で。「新宿」は、そのままで見つかる */ if (!towns.length && /.宿$/.test(q)) towns = townsOf((q = q.slice(0, -1)), st?.net ?? null); const hit = byName(q), ways = waysOf(q, st?.nr ?? null);
  /* 名前の合う話を先に。足りない分は、いちばん合った町から近い順に足す。近くになければ1つだけ */ const tales = hit.slice(0, 3).map((x) => tale(x.c)); const top = towns[0];
  if (top && top.n <= 1) for (const x of near(top.t.at)) { if (tales.length >= 3 || (tales.length && x.km! > 60)) break; if (!tales.some((y) => y.id === x.id)) tales.push(x); }
  return { tales, towns: towns.slice(0, 5).map((x) => ({ ...x.t, came: x.t.came })), ways: ways.slice(0, 4) };
}
