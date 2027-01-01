import { corridorName } from '../data/corridors';
import { eras } from '../data/eras';
import { kindLabel, landmarkById, landmarks } from '../data/landmarks';
import { modeById } from '../data/modes';
import { nodes } from '../data/nodes';
import { posts, shinStations } from '../data/posts';
import { routes } from '../data/routes';
import type { Box } from './geo';
import { hanShapes, type HanData } from './lazyData';
import { netData, type Net } from './net';
import { nroadData, type NRoads } from './nroads';
import type { LngLat } from '../types/atlas';

export type SearchTarget =
  | { k: 'route'; id: string; label: string }
  | { k: 'node'; id: string }
  | { k: 'post'; id: string }
  | { k: 'shin'; id: string; at: LngLat; from: number }
  | { k: 'mark'; id: string }
  | { k: 'terr'; id: string }
  | { k: 'nr'; id: string; y: number; box: Box }
  | { k: 'sta'; id: string; at: LngLat; from: number; to: number }
  | { k: 'han'; id: string; at: LngLat }
  | { k: 'gsi'; at: LngLat; name: string };

export interface SearchHit {
  key: string;
  badge: string;
  title: string;
  sub: string;
  score: number;
  target: SearchTarget;
}

export interface LazyIndex {
  terr: { id: string; name: string; headline: string; pass?: string }[];
  nr: NRoads | null;
  net: Net | null;
  han: HanData | null;
}

const roadLabel: Record<string, string> = {
  tokaido: '東海道',
  nakasendo: '中山道',
  nikko: '日光街道',
  oshu: '奥州街道',
  koshu: '甲州街道',
  hokkokku: '北国街道',
  mikuni: '三国街道',
  saigoku: '西国街道',
  nagasaki: '長崎街道',
  sanin: '山陰道',
};

const norm = (s: string) => s.normalize('NFKC').trim().toLowerCase();

function matchScore(tokens: string[], title: string, extra: string, boost = 0): number {
  const t = norm(title);
  const e = norm(extra);
  const hay = e ? `${t} ${e}` : t;
  for (const tok of tokens) if (!hay.includes(tok)) return 0;
  const full = tokens.join('');
  let s = 10 + boost;
  if (t === full) s += 120;
  else if (t.startsWith(full)) s += 70;
  else if (t.includes(full)) s += 40;
  else if (tokens.every((tok) => t.includes(tok))) s += 28;
  return s;
}

let lazyPromise: Promise<LazyIndex> | null = null;
export function loadLazyIndex(): Promise<LazyIndex> {
  if (lazyPromise) return lazyPromise;
  lazyPromise = Promise.allSettled([
    import('../data/terrainCases'),
    nroadData(),
    netData(),
    hanShapes(),
  ]).then(([terrRes, nrRes, netRes, hanRes]) => ({
    terr: terrRes.status === 'fulfilled'
      ? terrRes.value.terrainCases.map((c) => ({
          id: c.id,
          name: c.name,
          headline: c.headline,
          pass: c.pass?.name,
        }))
      : [],
    nr: nrRes.status === 'fulfilled' ? nrRes.value : null,
    net: netRes.status === 'fulfilled' ? netRes.value : null,
    han: hanRes.status === 'fulfilled' ? hanRes.value : null,
  }));
  return lazyPromise;
}

export function searchLocal(raw: string, extra: LazyIndex | null, limit = 36): SearchHit[] {
  const q = norm(raw);
  if (!q) return [];
  const tokens = q.split(/\s+/).filter(Boolean);
  if (!tokens.length) return [];
  const out: SearchHit[] = [];

  for (const r of routes) {
    const m = modeById[r.mode];
    const cor = r.corridorId !== 'metro' ? corridorName[r.corridorId] ?? '' : '';
    const sub = `${m.label}・${eras[r.eraId - 1].short}${r.openedYear ? `・${r.openedYear}` : ''}`;
    const score = matchScore(tokens, r.name, `${m.label} ${cor} ${r.openedYear ?? ''}`, 18);
    if (score) out.push({ key: `r:${r.id}`, badge: '路線', title: r.name, sub, score, target: { k: 'route', id: r.id, label: r.name } });
  }

  for (const n of nodes) {
    const score = matchScore(tokens, n.name, `${n.place} ${n.what}`, 16);
    if (score) out.push({ key: `n:${n.id}`, badge: '拠点', title: n.name, sub: `${n.place}・${n.what}`, score, target: { k: 'node', id: n.id } });
  }

  for (const p of posts) {
    const rl = roadLabel[p.road] ?? p.road;
    const score = matchScore(tokens, p.name, `${rl} 宿場`, 10);
    if (score) out.push({ key: `p:${p.id}`, badge: '宿場', title: p.name, sub: `${rl}の宿場`, score, target: { k: 'post', id: p.id } });
  }

  for (const sh of shinStations) {
    const score = matchScore(tokens, sh.name, `${sh.name}駅 新幹線`, 11);
    if (score) out.push({ key: `sh:${sh.name}`, badge: '新幹線駅', title: `${sh.name}駅`, sub: `新幹線（${sh.from}年〜）`, score, target: { k: 'shin', id: sh.name, at: sh.at, from: sh.from } });
  }

  for (const l of landmarks) {
    const badge = l.kind === 'umaya' ? '駅家' : l.kind === 'seki' ? '関所' : l.kind === 'hashi' ? '橋' : kindLabel[l.kind];
    const score = matchScore(tokens, l.name, `${l.road} ${l.year} ${badge} ${l.text.slice(0, 40)}`, 12);
    if (score) out.push({ key: `m:${l.id}`, badge, title: l.name, sub: `${l.road}・${l.year}`, score, target: { k: 'mark', id: l.id } });
  }

  if (extra) {
    for (const c of extra.terr) {
      const score = matchScore(tokens, c.name, `${c.headline} ${c.pass ?? ''} 地形 峠`, 14);
      if (score) out.push({ key: `t:${c.id}`, badge: '地形', title: c.name, sub: c.headline, score, target: { k: 'terr', id: c.id } });
    }

    if (extra.nr) {
      const numMatch = q.match(/^(?:国道|r)?(\d{1,3})号?$/);
      for (const r of extra.nr.list) {
        const title = `国道${r.n}号`;
        let score = 0;
        if (numMatch && Number(numMatch[1]) === r.n) score = 150;
        else score = matchScore(tokens, title, `${r.n} ${r.from} ${r.to} ${r.via.join(' ')} ${r.before}`, 8);
        if (score) out.push({ key: `nr:${r.n}`, badge: '国道', title, sub: `${r.from} → ${r.to}（約${r.km}km）`, score, target: { k: 'nr', id: String(r.n), y: r.y, box: r.box } });
      }
    }

    if (extra.han) {
      const hanToks = tokens.map((t) => (t.length > 1 && t.endsWith('藩') ? t.slice(0, -1) : t));
      for (const h of extra.han.list) {
        if (h.type !== 'han') continue;
        const provAlias = h.short !== h.name ? `${h.name.slice(0, h.name.length - h.short.length)}藩` : '';
        const score = matchScore(hanToks, h.short, `${h.name} ${provAlias} 藩 江戸`, 6);
        if (score) out.push({ key: `h:${h.name}`, badge: '藩', title: h.name, sub: '幕末の藩（1868年）', score, target: { k: 'han', id: h.name, at: h.at } });
      }
    }

    if (extra.net) {
      const seenSta = new Set<string>();
      const staHits: SearchHit[] = [];
      const cleanToks = tokens.map((t) => (t.length > 1 && t.endsWith('駅') ? t.slice(0, -1) : t));
      for (const st of extra.net.stations) {
        const linesText = st.lines.slice(0, 3).map((l) => `${l.line} ${l.company}`).join(' ');
        const score = matchScore(cleanToks, st.name, `${st.name}駅 ${linesText}`, (st.to === 9999 ? 5 : -2) + (st.tram ? -3 : 0) + Math.min(8, st.lines.length));
        if (!score) continue;
        const dedup = `${st.name}|${st.lines[0]?.company ?? ''}`;
        if (seenSta.has(dedup)) continue;
        seenSta.add(dedup);
        const line = st.lines[0];
        const sub = line ? `${line.company}・${line.line}${st.to < 9999 ? `（〜${st.to}年）` : ''}` : `${st.from}年〜`;
        staHits.push({ key: `s:${st.id}`, badge: '駅', title: `${st.name}駅`, sub, score, target: { k: 'sta', id: String(st.id), at: st.at, from: st.from, to: st.to } });
      }
      staHits.sort((a, b) => b.score - a.score);
      out.push(...staHits.slice(0, 14));
    }
  }

  out.sort((a, b) => b.score - a.score || a.title.localeCompare(b.title, 'ja'));
  return out.slice(0, limit);
}

const GSI_TTL = 5 * 60 * 1000;
const gsiCache = new Map<string, { at: number; items: SearchHit[] }>();

export interface GsiResult {
  status: 'ok' | 'empty' | 'error';
  items: SearchHit[];
  message?: string;
}

export async function searchGsiAddress(raw: string, signal?: AbortSignal): Promise<GsiResult> {
  const q = raw.trim();
  if (q.length < 2) return { status: 'empty', items: [] };
  const key = norm(q);
  const cached = gsiCache.get(key);
  if (cached && Date.now() - cached.at < GSI_TTL) {
    return { status: cached.items.length ? 'ok' : 'empty', items: cached.items };
  }

  const ctrl = new AbortController();
  const onOuterAbort = () => ctrl.abort();
  signal?.addEventListener('abort', onOuterAbort, { once: true });
  const timer = window.setTimeout(() => ctrl.abort(), 8000);

  try {
    const res = await fetch(`https://msearch.gsi.go.jp/address-search/AddressSearch?q=${encodeURIComponent(q)}`, { signal: ctrl.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data: unknown = await res.json();
    const items: SearchHit[] = [];
    if (Array.isArray(data)) {
      const seen = new Set<string>();
      for (let i = 0; i < data.length && items.length < 10; i++) {
        const f = data[i] as { geometry?: { coordinates?: unknown }; properties?: { title?: unknown } };
        const coords = f?.geometry?.coordinates;
        const title = typeof f?.properties?.title === 'string' ? f.properties.title.trim() : '';
        if (!title || !Array.isArray(coords) || coords.length < 2) continue;
        const lon = Number(coords[0]), lat = Number(coords[1]);
        if (!Number.isFinite(lon) || !Number.isFinite(lat)) continue;
        const dk = `${title}|${lon.toFixed(3)}|${lat.toFixed(3)}`;
        if (seen.has(dk)) continue;
        seen.add(dk);
        items.push({
          key: `gsi:${i}:${dk}`,
          badge: '地名',
          title,
          sub: '国土地理院 地名・住所検索',
          score: 1,
          target: { k: 'gsi', at: [lon, lat], name: title },
        });
      }
    }
    gsiCache.set(key, { at: Date.now(), items });
    return { status: items.length ? 'ok' : 'empty', items };
  } catch (err) {
    if (signal?.aborted) throw err;
    const isTimeout = err instanceof DOMException && err.name === 'AbortError';
    return {
      status: 'error',
      items: [],
      message: isTimeout
        ? '国土地理院の検索が時間切れになった。収録データから探すか、もう一度試してほしい。'
        : '国土地理院の地名検索につながらなかった。収録データから探せる。',
    };
  } finally {
    window.clearTimeout(timer);
    signal?.removeEventListener('abort', onOuterAbort);
  }
}

export { landmarkById };
