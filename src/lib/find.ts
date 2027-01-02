import { civicsTree } from '../data/civicsTree';
import { corridors } from '../data/corridors';
import { corStories } from '../data/corStories';
import { facts } from '../data/generated';
import { landmarks } from '../data/landmarks';
import { posts, roads, shinStations } from '../data/posts';
import { routes } from '../data/routes';
import { stories } from '../data/stories';
import { techTree } from '../data/techTree';
import { treeTale } from '../data/treeStory';
import { terrainCases, type TerrCase } from '../data/terrainCases';
import { markKana, postKana, terrKana } from '../data/yomiNames';
import { columns } from './columns';
import type { LngLat } from '../types/atlas';
import { prefAt, type Box } from './geo';
import { netData, type Net, type Sta } from './net';
import { nroadData, type NRoads } from './nroads';
import { dull, hira, plain, romaOf, romaQ, short } from './yomi';
/** さがす。町や駅の名前からでも、いちばん近い「地形」の話へ着くようにする。漢字・ひらがな・ローマ字で探せて、話の中の言葉でも見つかる */
export type Snip = [text: string, on: boolean][];
export interface Tale { id: string; name: string; headline: string; /** 入れた町からの距離(km)。名前や言葉で見つかった話には付けない */ km?: number; /** 探した言葉が出てくる文 */ snip?: Snip }
/** 町に来たもの。押すと、その年の地図が開く */
export type Came = { k: 'post'; id: string; label: string } | { k: 'sta'; id: string; at: LngLat; year: number; label: string; /** 新幹線の駅として開く */ shin?: boolean } | { k: 'at'; at: LngLat; label: string };
export interface Town { key: string; name: string; at: LngLat; where: string; came: Came[] }
export type Way = { key: string; name: string; sub: string } & ({ k: 'route'; id: string } | { k: 'mark'; id: string } | { k: 'nr'; id: string; y: number; box: Box });
/** 地形のほかの読みもの */
export interface Word { key: string; kind: string; name: string; snip: Snip; to: { k: 'cor' | 'mark' | 'tree' | 'post' | 'story' | 'fact' | 'tale' | 'sheet'; id: string } }
export interface Found { tales: Tale[]; towns: Town[]; ways: Way[]; words: Word[]; /** 名前のぴったり合う町がない。住所でも探せる */ loose: boolean; /** 問いの文。AIに聞ける。'ask' は、tales も切れはしが合っただけ */ lost: boolean | 'ask' }
interface Yomi { one: Record<string, string>; many: Record<string, [string, number, number][]>; cities: [name: string, kana: string, x: number, y: number, pop: number, pref: number][]; prefs: string[] }

/** 名前の比べ方。小さいほどよく合う。0〜は全部、1〜は頭から、2〜は途中、3〜は打ち間違いかもしれないもの */
interface Name { n: string[]; k: string[]; s: string[]; r: string[] }
const named = (names: string[], kana: string[]): Name => ({ n: names.map(plain), k: kana, s: kana.map(short), r: kana.map(romaOf) });
interface Ask { q: string; kana: string; short: string; dull: string; roma: string; raw: string }
const ask = (raw: string): Ask => { const t = raw.normalize('NFKC').trim(), q = plain(t), roman = /^[a-zāīūēōâîûêô\s'’\-]+$/i.test(t), kana = /^[ぁ-ゖァ-ヶー\s]+$/.test(t) ? hira(t).replace(/\s/g, '') : ''; return { q, kana, short: short(kana), dull: dull(kana), roma: roman ? romaQ(t) : '', raw: t }; };
const best = (l: string[], q: string) => { let b = 9; for (const x of l) { if (x === q) return 0; if (x.startsWith(q)) b = Math.min(b, 1); else if (b > 2 && x.includes(q)) b = 2; } return b; };
/** 1字だけ違うか、抜けているか、入れかわっているか */
const near1 = (a: string, b: string) => { if (Math.abs(a.length - b.length) > 1) return false; let i = 0; while (i < a.length && a[i] === b[i]) i++; if (a.slice(i + 1) === b.slice(i + 1) || a.slice(i + 1) === b.slice(i) || a.slice(i) === b.slice(i + 1)) return true; return a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2); };
const fit = (x: Name, a: Ask, loose = false): number => {
  let b = best(x.n, a.q); if (b === 0) return 0;
  if (a.kana) { const k = best(x.k, a.kana); b = Math.min(b, k + 0.1, best(x.s, a.short) + (k ? 0.3 : 0.1)); }
  if (a.roma) b = Math.min(b, best(x.r, a.roma) + 0.1);
  /* 1文字だけのときは、頭から合うものだけ */ return b >= 2 && a.q.length < 2 && !loose ? 9 : b;
};
const slip = (x: Name, a: Ask): number => { if (a.kana.length > 2) { if (x.s.some((k) => dull(k) === a.dull)) return 3; if (a.short.length > 3 && x.s.some((k) => near1(k, a.short))) return 3.4; } if (a.roma.length > 4 && x.r.some((r) => near1(r, a.roma))) return 3.4; if (a.q.length > 3 && !a.kana && !a.roma && x.n.some((n) => n.length > 3 && near1(n, a.q))) return 3.5; return 9; };

const far = (a: LngLat, b: LngLat) => Math.hypot((a[0] - b[0]) * 111.3 * Math.cos(((a[1] + b[1]) / 2) * (Math.PI / 180)), (a[1] - b[1]) * 111);
/** 話の舞台。航路と広い土地は、端が遠くへ延びるので外す */
const stage = new Map<TerrCase, LngLat[]>(); const spots = (c: TerrCase) => { let p = stage.get(c); if (!p) stage.set(c, (p = [...c.pins.map((x) => x.at), ...(c.pass ? [c.pass.at] : []), ...c.steps.flatMap((s) => s.draw.filter((x) => x.kind !== 'ship' && x.kind !== 'land').flatMap((x) => x.pts))])); return p; };
const tale = (c: TerrCase, km?: number, snip?: Snip): Tale => ({ id: c.id, name: c.name, headline: c.headline, km, /* 見出しと同じ文は、くり返さない */ snip: snip && plain(snip.map((x) => x[0]).join('')) !== plain(c.headline) ? snip : undefined });
/** 近い順の話。近くになければ1つだけ */
const near = (at: LngLat, n = 3): Tale[] => terrainCases.filter((c) => !c.table).map((c) => tale(c, Math.min(...spots(c).map((p) => far(p, at))))).sort((a, b) => a.km! - b.km!).filter((t, i) => !i || t.km! <= 60).slice(0, n);

/* ── 町。駅・宿場・市区町村を、同じ名前で近ければ一つにまとめる ── */
interface Place { t: Town; x: Name; /** にぎわい。同じくらい合うときは、大きい町から */ size: number; line: string }
const bare = (s: string) => s.replace(/(市|区|町|村)$/, '');
const main = (s: Sta) => s.lines.find((l) => l.type !== 1) ?? s.lines[0];
function places(net: Net, y: Yomi): Place[] {
  const by = new Map<string, Place[]>(); const all: Place[] = [];
  const put = (name: string, at: LngLat, kana: string | undefined, size: number, line: string, km: number): Place => { const o = by.get(name)?.find((p) => far(p.t.at, at) < km); if (o) { o.size += size; if (kana && !o.x.k.includes(kana)) o.x = named([name], [...o.x.k, kana]); return o; } const p: Place = { t: { key: name + at, name, at, where: '', came: [] }, x: named([name], kana ? [kana] : []), size, line }; all.push(p); by.set(name, [...(by.get(name) ?? []), p]); return p; };
  const read = (s: Sta) => { const m = y.many[s.name]; return m ? [...m].sort((a, b) => far([a[1], a[2]], s.at) - far([b[1], b[2]], s.at))[0][0] : y.one[s.name] ?? (/^[ぁ-ゖァ-ヶー]+$/.test(s.name) ? hira(s.name) : undefined); };
  for (const s of net.stations) { const open = s.to === 9999, l = main(s), p = put(s.name, s.at, read(s), open ? (s.tram ? 0.3 : s.lines.filter((v) => v.e === 9999).length) : 0.1, l ? `${l.company} ${l.line}` : '', 8), i = p.t.came.findIndex((c) => c.k === 'sta'), c: Came = { k: 'sta', id: String(s.id), at: s.at, year: s.from, label: `${s.from}年 駅` }, o = p.t.came[i]; if (i < 0) p.t.came.push(c); else if (o.k === 'sta' && s.from < o.year && open) p.t.came[i] = c; }
  for (const s of shinStations) { const p = by.get(s.name)?.find((q) => far(q.t.at, s.at) < 8), st = p?.t.came.find((c) => c.k === 'sta'); if (!p) continue; p.size += 4; if (st?.k === 'sta' && s.from > st.year) p.t.came.push({ ...st, id: s.name, shin: true, year: s.from, label: `${s.from}年 新幹線` }); }
  for (const q of posts) { const name = q.name === '内藤新宿' ? q.name : q.name.replace(/宿$/, ''), p = put(name, q.at, postKana.get(q.id), 3, '', 8); p.t.came.unshift({ k: 'post', id: q.id, label: `${roads[q.road].name}の宿場` }); }
  for (const [name, kana, a, b, pop] of y.cities) { const at: LngLat = [a, b], size = Math.log2(1 + pop / 8), p = by.get(bare(name))?.find((q) => far(q.t.at, at) < 16); if (p && name.length > 2) { p.size += size; p.x = { ...p.x, n: [...p.x.n, plain(name)], k: [...p.x.k, ...(kana ? [kana] : [])], s: [...p.x.s, short(kana)], r: [...p.x.r, romaOf(kana)] }; continue; } const o = put(name, at, kana || undefined, size, '', 3); o.x = named([name, bare(name)], kana ? [kana, kana.replace(/(し|く|ちょう|まち|むら|そん)$/, '')] : []); o.t.came.push({ k: 'at', at, label: '地図で見る' }); }
  return all;
}

/* ── 言葉。話の本文から探す ── */
interface Doc { title: string; lines: string[]; head: string; body: string; c?: TerrCase; word?: Omit<Word, 'snip'> }
const cut = (s: string) => s.replace(/<br>|\*\*/g, '').replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').split(/(?<=。)(?!」)/).map((x) => x.trim()).filter(Boolean);
const doc = (title: string, head: string, body: string[], o: Pick<Doc, 'c' | 'word'>): Doc => { const lines = body.flatMap(cut); return { title, lines, head: plain(title + head), body: plain(lines.join('\n')), ...o }; };
const word = (k: Word['to']['k'], id: string, kind: string, name: string): Omit<Word, 'snip'> => ({ key: k + id + name, kind, name, to: { k, id } });
/** 「技術と制度」の画面に出る文 */ const told = (id: string) => { const t = treeTale[id]; return [`${t.spark[0]}、${t.spark[1]}。`, t.trouble, t.how, t.left]; };
let docs: Doc[] | undefined; const shelf = () => (docs ??= [
  ...columns.map((c) => doc(c.title, c.also + (terrKana.get(c.to.id)?.also.join('') ?? ''), c.lines, { word: word(c.to.k, c.to.id, c.to.k === 'sheet' ? '読みもの' : 'コラム', c.title) })),
  ...terrainCases.filter((c) => !c.table).map((c) => doc(c.name, c.headline + (terrKana.get(c.id)?.also.join('') ?? ''), [c.headline + '。', c.before, ...c.steps.flatMap((s) => [s.what, s.effect]), ...(c.works ?? []).map((w) => w.name)], { c })),
  ...corStories.map((x) => doc(x.title, '', [x.text], { word: x.told ? word('tale', x.told, 'コラム', x.title) : word('cor', x.cor, corridors.find((c) => c.id === x.cor)?.name ?? '道筋', x.title) })),
  ...stories.map((x) => doc(x.title, '', x.beats.flatMap((b) => [b.scene, b.ans, b.hit]), { word: word('story', String(x.id), '物語', x.title) })),
  ...facts.filter((x) => x.sourceIds.length).map((x) => doc(x.name, '', [x.effect, x.fact], { word: word('fact', x.id, '年表', x.name) })),
  ...landmarks.map((l) => doc(l.name, l.road, [l.text], { word: word('mark', l.id, l.road, l.name) })),
  ...posts.filter((p) => p.note).map((p) => doc(p.name, '', [p.note], { word: word('post', p.id, roads[p.road].name, p.name) })),
  ...techTree.map((t) => doc(t.name, '', told(t.id), { word: word('tree', t.id, '技術', t.name) })), ...civicsTree.map((t) => doc(t.name, '', told(t.id), { word: word('tree', t.id, '制度', t.name) })),
]);
/** 言いかえ。探した言葉と同じに数える */
const alike = ['電車 汽車 列車 鉄道', '船 舟 渡し', '高速 高速道路', 'トンネル 隧道', '飛行機 航空 空港', '洪水 水害 氾濫', '埋め立て 埋立', '橋 大橋 鉄橋', '殿様 大名', '海底 海の下', 'リニア 中央新幹線', '昔 江戸時代'].map((l) => l.split(' ').map(plain));
const idle = /(なぜ|なんで|どうして|どうやって|どうやっ|どこ|いつ|だれ|誰|何故|とは|って|について|という|した|する|してる|ている|たい|がない|がなかった|はない|ある|いる|教えて|知りたい|ください|の話|の歴史|の理由|理由|場所|です|ます|ですか|か)$/;
/** 文の形の問いから、探す言葉だけを取り出す */
export const terms = (raw: string): string[] => { const t = raw.normalize('NFKC').replace(/海の(?:下|底)(?:の|を通る)?/g, '海底').replace(/[「」『』（）()？?！!、。・,.]/g, ' ').replace(/なぜ|なんで|どうして|どうやって|どこ|いつ|だれ|誰が|何故|とは|について|という|教えて|ください|知りたい/g, ' '); const o: string[] = []; for (const w of t.split(/\s+/)) for (let p of w.split(/(?<=[一-龠々ァ-ヶーa-zA-Z0-9])(?:から|まで|より|には|では|へは|[はがをにでとへもやの])(?=[一-龠々ぁ-んァ-ヶa-zA-Z0-9]|$)/)) { for (let i = 0; i < 3; i++) p = p.replace(idle, ''); p = p.replace(/(?<=[一-龠々]{2})[いうくすつぬむるたてっん]+$/, ''); if (p && !/^[ぁ-ん]$/.test(p)) o.push(plain(p)); } const solid = o.filter((x) => !/^[ぁ-んケノ]{1,3}$/.test(x)); return [...new Set(solid.length ? solid : o)]; };
interface Hit { d: Doc; n: number; /** 出てきた言葉の重みの割合 */ w: number; all: boolean; on: string[][] }
/** 出てくる回数。1文字の漢字は、地名や熟語の一部（「塩尻」の塩）を数えない */
const one = new Map<string, RegExp>(); const reOf = (w: string) => { let x = one.get(w); if (!x) one.set(w, (x = new RegExp(`(?<![一-龠々ケノ])${w}(?![一-龠々ケノ])`, 'g'))); return x; };
const times = (s: string, w: string) => (w.length === 1 && /[一-龠]/.test(w) ? (s.match(reOf(w))?.length ?? 0) : s.split(w).length - 1);
function read(raw: string): Hit[] {
  const ds = shelf(), whole = plain(raw.replace(/海の(?:下|底)の?/g, '海底')); let ts = terms(raw).map((t) => [t, ...(alike.find((a) => a.includes(t)) ?? [])]); if (!ts.length) return []; if (whole.length > 1 && ds.some((d) => d.head.includes(whole) || d.body.includes(whole))) ts = [[whole]];
  /* どの話にも出ない言葉は、送りがなの前やかなと漢字の切れ目で分ける */ const known = (w: string) => ds.some((d) => times(d.head, w) || times(d.body, w));
  ts = ts.flatMap((w) => { if (w.some(known)) return [w]; const p = (w[0].match(/[一-龠々ケノ]+|[ァ-ヶー]{2,}|[a-z0-9]{2,}/g) ?? []).flatMap((x) => (known(x) || x.length < 4 || !/^[一-龠々]+$/.test(x) ? [x] : x.match(/.{1,2}/g)!)); return p.length ? p.map((x) => [x]) : [w]; });
  if (ts.every((w) => w[0].length < 2)) ts = ts.length === 1 && whole.length < 2 ? [] : ts.filter((w) => /[一-龠]/.test(w[0])); if (!ts.length) return [];
  const got = ts.map((w) => ds.map((d) => w.reduce((v, x, i) => Math.max(v, ((times(d.head, x) ? 4 : 0) + Math.min(3, times(d.body, x))) * (i ? 0.4 : 1)), 0))), idf = got.map((g, i) => Math.log(1 + ds.length / (1 + g.filter(Boolean).length)) * (ts[i][0].length < 2 ? 0.5 : 1)), sum = idf.reduce((a, b) => a + b, 0);
  /* 言葉の重みの半分より多くが出てくる話だけ。「国境の長いトンネル」は、ありふれた「長い」がなくても当たる */
  const all = ds.map((d, j): Hit => { const has = ts.map((_, i) => got[i][j] > 0), w = idf.reduce((v, x, i) => v + (has[i] ? x : 0), 0) / sum; return { d, n: w > 0.25 ? idf.reduce((v, x, i) => v + x * got[i][j], 0) * w ** 2 * (d.c ? 1.3 : 1) : 0, w, all: has.every(Boolean), on: ts.filter((_, i) => has[i]) }; }).filter((h) => h.n > 0).sort((a, b) => +b.all - +a.all || b.n - a.n); return all.some((h) => h.w > 0.5) ? all.filter((h) => h.w > 0.5) : all;
}
/** 探した言葉がいちばん多く出る文。長ければ、言葉のまわりだけ */
export function snipOf(d: { lines: string[] }, on: string[][]): Snip | undefined {
  const at = (l: string) => { const low = [...l].map((c) => { const p = plain(c); return p.length === 1 ? p : c; }).join('').replace(/(?<=[一-龠々])[ヶヵ](?=[一-龠])/g, 'ケ'), r: [number, number][] = []; let n = 0; for (const w of on) { let hit = 0; w.forEach((x, k) => { for (const v of new Set([x, x.replace(/ノ/g, 'の')])) for (let i = low.indexOf(v); i >= 0; i = low.indexOf(v, i + 1)) { if (v.length === 1 && times(low.slice(Math.max(0, i - 1), i + 2), v) === 0) continue; r.push([i, i + v.length]); hit = Math.max(hit, k ? 0.5 : 1); } }); n += hit; } return { n, r: r.sort((a, b) => a[0] - b[0] || b[1] - a[1]) }; };
  const l = d.lines.map((x) => ({ x, ...at(x) })).sort((a, b) => b.n - a.n || Math.min(b.x.length, 24) - Math.min(a.x.length, 24))[0]; if (!l?.r.length) return undefined;
  const from = l.x.length > 62 ? Math.max(0, Math.min(l.r[0][0] - 18, l.x.length - 60)) : 0, to = Math.min(l.x.length, from + 62), o: Snip = []; let p = from; if (from) o.push(['…', false]); for (const [i, j] of l.r) { if (i < p || j > to) continue; if (i > p) o.push([l.x.slice(p, i), false]); o.push([l.x.slice(i, j), true]); p = j; } o.push([l.x.slice(p, to) + (to < l.x.length ? '…' : ''), false]); return o;
}

/* ── 道と関所 ── */
const routeName = routes.map((r) => named([r.name], [])), markName = landmarks.map((l) => named([l.name], markKana[l.name] ? [markKana[l.name]] : []));
const roadKana: Record<string, string> = { とうかいどう: '東海道', なかせんどう: '中山道', こうしゅうかいどう: '甲州街道', にっこうかいどう: '日光', おうしゅうかいどう: '奥州', しんかんせん: '新幹線', とうめい: '東名', めいしん: '名神', りにあ: 'リニア', こくどう: '国道' };
function waysOf(a: Ask, nr: NRoads | null): { w: Way; n: number }[] {
  const num = /^(?:国道|こくどう|route|r|国)?0*(\d{1,3})(?:号|号線|線|ごう|ごうせん)?$/.exec(hira(a.q))?.[1]; const out: { w: Way; n: number }[] = []; const kana = a.kana.length > 2 ? Object.keys(roadKana).find((k) => k.startsWith(a.kana)) : a.roma.length > 4 ? Object.keys(roadKana).find((k) => romaOf(k).startsWith(a.roma)) : undefined, b = kana ? ask(roadKana[kana]) : a;
  for (const r of nr?.list ?? []) if (num && r.n === +num) out.push({ n: -1, w: { k: 'nr', id: String(r.n), y: r.y, box: r.box, key: 'n' + r.n, name: `国道${r.n}号`, sub: `${r.from}から${r.to}まで 約${Math.round(r.km)}km` } });
  routes.forEach((r, i) => { const n = fit(routeName[i], b); if (n < 3) out.push({ n, w: { k: 'route', id: r.id, key: r.id, name: r.name, sub: /^\d{4}/.exec(r.openedYear ?? '')?.[0].concat('年') ?? '' } }); });
  landmarks.forEach((l, i) => { const n = fit(markName[i], a); if (n < 3) out.push({ n: n + 0.5, w: { k: 'mark', id: l.id, key: l.id, name: l.name, sub: l.road } }); });
  return out.sort((x, y) => x.n - y.n);
}

export interface Stock { nr: NRoads; places: Place[]; prefs: { name: string; kana: string }[] }
let stock: Promise<Stock> | undefined;
export const stockUp = () => (stock ??= Promise.all([netData(), nroadData(), import('../data/yomi.json')]).then(([net, nr, y]) => { const m = y.default as unknown as Yomi; return { nr, places: places(net, m), prefs: m.prefs.map((p) => { const [name, kana] = p.split('|'); return { name, kana }; }) }; }).catch((e) => { stock = undefined; throw e; }));
const taleName = terrainCases.map((c) => { const k = terrKana.get(c.id); return { c, x: named([c.name.replace(/（.*$/, ''), ...(c.pass ? [c.pass.name] : []), ...(k?.also ?? [])], k?.kana ?? []), side: named([...c.pins.map((p) => p.name), ...(c.works ?? []).map((w) => w.name)], []) }; });
const show = (p: Place): Town => ({ ...p.t, where: [prefAt(p.t.at), p.line].filter(Boolean).join(' ') });
const fitTown = (st: Stock, a: Ask, pref?: string) => { const go = (f: typeof fit) => st.places.map((p) => ({ p, n: f(p.x, a) as number })).filter((h) => h.n < 9 && (!pref || prefAt(h.p.t.at) === pref)); let r = go(fit); if (!r.length && a.q.length > 2) r = go(slip); return r.sort((x, y) => Math.floor(x.n) - Math.floor(y.n) || y.p.size - x.p.size || x.n - y.n); };
/** 「いちばん高い峠」「一番長いトンネル」は、教材の数を並べて答える */
const rank = (q: string): Tale[] => {
  if (!/いちばん|一番|最も|最長|最高/.test(q)) return []; const n = (v: number) => v.toLocaleString('en-US') + 'm', out = (c: TerrCase, i: number, what: string, adj: string, v: string) => tale(c, undefined, [[`この地図の${what}で、${i ? `${i + 1}番目に` : 'いちばん'}${adj}。`, false], [v, true]]);
  if (/高/.test(q) && /峠/.test(q)) return terrainCases.filter((c) => c.pass).sort((a, b) => b.pass!.elev - a.pass!.elev).slice(0, 3).map((c, i) => out(c, i, '峠', '高い', n(c.pass!.elev)));
  const kind = /トンネル|橋/.exec(q)?.[0]; if (!/長/.test(q) || !kind) return []; const seen = new Set<string>();
  return terrainCases.flatMap((c) => (c.works ?? []).filter((w) => w.name.includes(kind)).map((w) => ({ c, w }))).sort((a, b) => b.w.m - a.w.m).slice(0, 3).map(({ c, w }, i) => ({ ...out(c, i, kind, '長い', `${w.name} ${n(w.m)}`) })).filter((x) => !seen.has(x.id) && !!seen.add(x.id));
};
export function find(text: string, st: Stock | null): Found | null {
  let raw = text.normalize('NFKC').trim(); if (!raw) return null; let pref: string | undefined;
  /* 「滋賀 長浜」「滋賀県の峠」のように県が入っていれば、県でしぼる */ const ws = raw.split(/\s+/), full = st?.prefs.find((p) => raw.startsWith(p.name) || raw === p.kana), part = full || ws.length < 2 ? undefined : st?.prefs.find((p) => ws.includes(p.name.replace(/[都府県]$/, '')));
  if (full) { pref = full.name; raw = raw === full.kana ? '' : raw.slice(full.name.length).replace(/^[\sの]+/, ''); } else if (part) { pref = part.name; raw = ws.filter((w) => w !== part.name.replace(/[都府県]$/, '')).join(' '); }
  const top3 = rank(raw); if (top3.length && !pref) return { tales: top3, towns: [], ways: [], words: [], loose: false, lost: false };
  const inPref = (c: TerrCase) => !pref || spots(c).some((p) => prefAt(p) === pref); if (pref && !raw) return { tales: terrainCases.filter((c) => !c.table && c.pins.some((p) => prefAt(p.at) === pref)).slice(0, 12).map((c) => tale(c)), towns: [], ways: [], words: [], loose: false, lost: false };
  const stem = raw.length > 1 ? raw.replace(/駅$/, '').replace(/(?<=[ぁ-ん]{2})えき$/, '') : raw; let a = ask(stem || raw), towns = st ? fitTown(st, a, pref) : []; /* 「三島宿」は「三島」で。「新宿」は、そのままで見つかる */ if (!towns.some((t) => t.n < 2) && /.宿$/.test(raw)) { a = ask(raw.slice(0, -1)); towns = st ? fitTown(st, a, pref) : []; }
  const top = towns[0], sure = !!top && (top.n < 1 || (top.n < 2 && a.q.length > 1)) && top.p.size > 0.2, b = sure && top.n < 1 ? ask(top.p.t.name) : a;
  const named1 = taleName.filter((t) => (!t.c.table || /国境|くにざ|こっき/.test(raw)) && inPref(t.c)).map((t) => ({ c: t.c, n: Math.min(fit(t.x, a, /^[川港峠山海橋渡]$/.test(a.q)), fit(t.x, b), fit(t.side, b) + 2.5) })).filter((t) => t.n < 5).sort((x, y) => x.n - y.n), ways = waysOf(a, st?.nr ?? null), texts = a.roma || /^\d+$/.test(a.q) ? [] : read(raw).filter((h) => !h.d.c || inPref(h.d.c));
  /* 「青函トンネルはなぜ掘ったの」のような問いは、中の名前からも当てる */ if (!named1.length && !top && !ways.length && !a.roma) { const ts = terms(raw).filter((x) => x.length > 1 && x !== a.q); for (const x of ts) { const q = ask(x); for (const t of taleName) if (!t.c.table && inPref(t.c) && fit(t.x, q) < 1) named1.push({ c: t.c, n: 1 }); ways.push(...waysOf(q, st?.nr ?? null).filter((w) => w.n < (ts.length === 1 ? 3 : 1))); if (st) towns.push(...fitTown(st, q, pref).filter((w) => w.n < 1 && w.p.size >= 2).slice(0, 2)); } }
  /* 「東海道五十三次」「石垣島」は、うしろから縮めて、頭の名前で */ if (!named1.length && !towns.length && !ways.length && !a.roma && !texts.some((h) => h.all)) for (let n = a.q.length - 1; n > 1; n--) { const q = ask(a.q.slice(0, n)), p = st ? fitTown(st, q, pref).filter((w) => w.n < 1 && w.p.size >= 2) : [], w = waysOf(q, st?.nr ?? null).filter((x) => x.n < 1); if (!p.length && !w.length) continue; towns.push(...p.slice(0, 2)); ways.push(...w); break; }
  const tales = named1.slice(0, pref ? 8 : 3).map((t) => tale(t.c)); const add = (t: Tale) => { if (tales.length < (sure ? 3 : 5) && !tales.some((x) => x.id === t.id)) tales.push(t); };
  /* 名前の合う話、町に近い話の順。町がなければ、言葉の出てくる話 */ if (sure && !(named1[0] && named1[0].n < 1 && top.n >= 1)) { const ns = near(top.p.t.at); /* 「運河」のように、小さな駅と同じ名前の言葉もある */ if (top.p.size < 3 && a.q.length > 1) { add(ns[0]); texts.filter((h) => h.d.c && h.all).slice(0, 3).forEach((h) => add(tale(h.d.c!, undefined, snipOf(h.d, h.on)))); } ns.forEach((t) => (tales.length && t.km! > 60 ? undefined : add(t))); } else { texts.filter((h) => h.d.c && h.all).forEach((h) => add(tale(h.d.c!, undefined, snipOf(h.d, h.on)))); if (!tales.length && !towns.length && !ways.length) texts.filter((h) => h.d.c).slice(0, 3).forEach((h) => add(tale(h.d.c!, undefined, snipOf(h.d, h.on)))); if (towns[0] && !top) near(towns[0].p.t.at).forEach(add); }
  const words = texts.filter((h) => h.all && !(h.d.c && tales.some((t) => t.id === h.d.c!.id))).flatMap((h): (Word | { t: Tale })[] => { const c = h.d.word?.kind === 'コラム' && h.on.every((w) => w.some((x) => h.d.head.includes(x))) ? columns.find((x) => x.title === h.d.title) : undefined, snip: Snip = c ? [[c.say, false]] : snipOf(h.d, h.on) ?? [[h.d.lines[0] ?? '', false]]; return h.d.word ? [{ ...h.d.word, snip }] : []; }).filter((w): w is Word => 'key' in w).slice(0, sure ? 3 : 5);
  const asks = /[？?]|なぜ|なんで|どう|いつ|だれ|誰|どこ|何|教えて|いちばん|一番|最も|いくら|いくつ|(?:の|か)$/.test(raw) && raw.length > 4 || raw.length > 7 && /[をがはにでへ].*[ぁ-ん]$/.test(raw),
    /* 問いの文は、3文字より長い言葉か、2つの言葉が合っているときだけ、見つかったと見る */ sharp = (top && top.n < 1) || ways.some((w) => w.n < 0.6) || (named1[0] && named1[0].n < 1) || texts.some((h) => h.all && (terms(raw).length < 2 && !asks ? true : h.on.some((w) => w[0].length > 2) || h.on.filter((w) => w[0].length > 1).length > 1));
  /* 打ち間違いらしいときは、にぎわう町を3つまで */ return { tales, towns: (top && top.n < 1 ? [...towns.filter((w) => w.n < 1), ...towns.filter((w) => w.n >= 1).slice(0, 2)] : towns).slice(0, top && top.n >= 3 ? 3 : 5).map((t) => show(t.p)), ways: ways.slice(0, 4).map((w) => w.w), words, /* 問いの中の名前が合っても、答えとはかぎらない。問いの文なら、結果の下にいつもAIを置く */ lost: asks && (!sharp && !towns.length && !ways.length && !named1.length ? 'ask' : true), loose: a.q.length > 1 && !asks && (!texts.some((h) => h.all) || /[都道府県市区町村郡\d]|丁目/.test(raw)) && !(top && top.n < 1) && !ways.some((w) => w.n < 0.6) && !(named1[0] && named1[0].n < 1) };
}
/** その場所のまわり。いちばん近い駅と話 */
export const around = (at: LngLat, name: string, st: Stock): Found => ({ tales: near(at), towns: [...(name ? [{ key: 'here', name, at, where: prefAt(at) ?? '', came: [{ k: 'at' as const, at, label: '地図で見る' }] }] : []), ...st.places.filter((p) => p.size >= 0.3 && p.t.came.some((c) => c.k === 'sta')).map((p) => ({ p, m: far(p.t.at, at) })).sort((x, y) => x.m - y.m).slice(0, 2).map((x) => show(x.p))], ways: [], words: [], loose: false, lost: false });
/** 国土地理院の住所検索。押されたときだけ、打った言葉を送る */
export async function address(q: string): Promise<{ name: string; at: LngLat }[]> { const r = await fetch('https://msearch.gsi.go.jp/address-search/AddressSearch?q=' + encodeURIComponent(q.trim()), { signal: AbortSignal.timeout(8000), referrerPolicy: 'no-referrer' }); if (!r.ok) throw new Error(String(r.status)); const l = (await r.json()) as { geometry: { coordinates: [number, number] }; properties: { title: string } }[], k = plain(q), seen = new Set<string>(); return l.map((x) => ({ name: x.properties.title, at: x.geometry.coordinates as LngLat })).filter((x) => { const same = plain(x.name).includes(k); if (!same || seen.has(x.name)) return false; seen.add(x.name); return true; }).sort((a, b) => a.name.length - b.name.length).slice(0, 5); }
/** AIに渡す手がかり。検索で少しでも合った話を、場面の一覧（scenes.ts）の名前で。町で見つかったときは、その宿場と近い話 */
export const hints = (r: Found | null): string[] => (r ? [...new Set([...r.towns.slice(0, 1).flatMap((t) => t.came.flatMap((c) => (c.k === 'post' ? ['post:' + c.id] : []))), ...r.words.slice(0, 3).map(({ to, name }) => { const i = to.k === 'cor' ? corStories.findIndex((x) => x.title === name) : -1; return to.k === 'tale' || to.k === 'sheet' ? 'col:' + to.id : i < 0 ? `${to.k}:${to.id}` : 'tale:' + i; }), ...r.tales.filter((t) => (t.km ?? 0) < 30).map((t) => 'terr:' + t.id), ...r.ways.flatMap((w) => (w.k === 'nr' ? [] : [`${w.k}:${w.id}`]))])].slice(0, 6) : []);
