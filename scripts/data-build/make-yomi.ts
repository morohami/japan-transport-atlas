/** 「さがす」に使う読みと市区町村を、Wikidata（CC0）から作る。`npx tsx scripts/data-build/make-yomi.ts [控えを置くフォルダ]`
 *  書き出す先は src/data/yomi.json。駅のデータ（net-stations.json）か市区町村が変わったら作り直す */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import net from '../../src/data/net-stations.json';
import { hira, kanaOf, plain } from '../../src/lib/yomi';
type B = Record<'s' | 'ja' | 'k' | 'en' | 'c' | 'code' | 'end' | 'pop', { value: string } | undefined>;
const dir = process.argv[2] ?? 'node_modules/.cache/yomi'; mkdirSync(dir, { recursive: true });
const ask = async (name: string, q: string): Promise<B[]> => { const f = join(dir, name + '.json'); if (!existsSync(f)) { const r = await fetch('https://query.wikidata.org/sparql', { method: 'POST', headers: { 'User-Agent': 'map-search-build/1.0', Accept: 'application/sparql-results+json', 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'query=' + encodeURIComponent(q) }); if (!r.ok) throw new Error(`${name} ${r.status}`); writeFileSync(f, await r.text()); } return JSON.parse(readFileSync(f, 'utf8')).results.bindings; };
const names = 'rdfs:label ?ja. FILTER(LANG(?ja)="ja") OPTIONAL { ?s wdt:P1814 ?k } OPTIONAL { ?s rdfs:label ?en. FILTER(LANG(?en)="en") }';
const sta = await ask('sta', `SELECT ?s ?ja ?k ?en ?c WHERE { ?s wdt:P17 wd:Q17; wdt:P31/wdt:P279* wd:Q55488; wdt:P625 ?c; ${names} }`);
const tram = await ask('tram', `SELECT ?s ?ja ?k ?en ?c WHERE { ?s wdt:P17 wd:Q17; wdt:P31 wd:Q2175765; wdt:P625 ?c; ${names} }`);
const city = await ask('city', `SELECT ?s ?ja ?k ?en ?c ?code ?end ?pop WHERE { ?s wdt:P17 wd:Q17; wdt:P429 ?code; wdt:P625 ?c; ${names} OPTIONAL { ?s wdt:P576 ?end } OPTIONAL { ?s wdt:P1082 ?pop } }`);
const at = (b: B) => { const m = /^Point\(([-\d.]+) ([-\d.]+)/.exec(b.c!.value); return m ? [+m[1], +m[2]] : undefined; }; const good = (k?: string) => (k && /^[ぁ-ゖー]+$/.test(k) ? k : undefined);
const base = (s: string) => plain(s.replace(/[（(].*?[)）]/g, '')).replace(/(駅|停留場|停留所|電停|駅跡)$/, '');
const read = (b: B, tail: RegExp, en: RegExp) => good(hira(b.k?.value ?? '').replace(/[\s・･]/g, '').replace(/[(（].*$/, '').replace(tail, '')) ?? good(kanaOf((b.en?.value ?? '').replace(/\(.*$/, '').replace(en, '').trim()));
const by = new Map<string, [number, number, string][]>(); for (const b of [...sta, ...tram]) { const p = at(b), k = read(b, /(えき|ていりゅうじょう|ていりゅうじょ|でんてい)$/, /\s*(Railway |Subway |Train )?(Station|Stop|Tram Stop|Terminal)$/i); if (p && k) { const n = base(b.ja!.value); by.set(n, [...(by.get(n) ?? []), [p[0], p[1], k]]); } }
const far = (a: number[], b: number[]) => Math.hypot((a[0] - b[0]) * 91, (a[1] - b[1]) * 111);
/** Wikidata の名前と合わない駅の読み */
const hand: Record<string, string> = Object.fromEntries('松山市 まつやまし 大鰐 おおわに 越前武生 えちぜんたけふ 人吉温泉 ひとよしおんせん 雄信内 おのっぷない 東滝川 ひがしたきかわ 飛騨金山 ひだかなやま 飛騨萩原 ひだはぎわら 飛騨小坂 ひだおさか 飛騨古川 ひだふるかわ 飛騨一ノ宮 ひだいちのみや 飛騨国府 ひだこくふ 飛騨宮田 ひだみやだ 津軽五所川原 つがるごしょがわら 鷹巣 たかのす 遥堪 ようかん 十国峠 じっこくとうげ 鹿児島中央駅前 かごしまちゅうおうえきまえ 鹿児島駅前 かごしまえきまえ 西鉄千早 にしてつちはや 鈴鹿サーキット稲生 すずかさーきっといのう 国際センター こくさいせんたー'.split(' ').reduce<string[][]>((a, x, i) => (i % 2 ? a[a.length - 1].push(x) : a.push([x]), a), []));
const got = new Map<string, [string, number, number][]>(); let miss = 0, all = 0; const open: string[] = [];
for (const [name, x, y, , l] of (net as unknown as { stations: [string, number, number, number, number[]][] }).stations) { all++; const p = [x / 1e5, y / 1e5], c = by.get(base(name)); const d = c?.map((q) => ({ k: q[2], m: far(q, p) })).sort((a, b) => a.m - b.m); const k = d && (d[0].m < 5 || new Set(d.map((q) => q.k)).size === 1) ? d[0].k : hand[name] ? hand[name] : /^[ぁ-ゖァ-ヶー]+$/.test(name) ? hira(name) : undefined; if (!k) { miss++; if (l.some((v, i) => i % 5 === 4 && v === 9999)) open.push(name); continue; } const g = got.get(name) ?? []; if (!g.some((q) => q[0] === k)) got.set(name, [...g, [k, +p[0].toFixed(2), +p[1].toFixed(2)]]); }
const one: Record<string, string> = {}, many: Record<string, [string, number, number][]> = {}; for (const [n, g] of got) { if (g.length > 1) many[n] = g; else if (g[0][0] !== hira(n)) one[n] = g[0][0]; }
const seen = new Map<string, [string, string, number, number, number, number]>(); const pref: string[] = [];
for (const b of city) { const p = at(b), code = b.code!.value.padStart(6, '0'), no = +code.slice(0, 2); if (!p || b.end) continue; const k = read(b, /$^/, /$^/) ?? ''; if (code.slice(2, 5) === '000') { pref[no] = b.ja!.value + '|' + k; continue; } const pop = Math.round(+(b.pop?.value ?? 0) / 1000), o = seen.get(code); if (!o || pop > o[4]) seen.set(code, [b.ja!.value, k, +p[0].toFixed(3), +p[1].toFixed(3), pop, no]); }
writeFileSync('src/data/yomi.json', JSON.stringify({ one, many, cities: [...seen.values()].sort((a, b) => a[5] - b[5] || b[4] - a[4]), prefs: pref.slice(1) }));
console.log(`駅 ${all}、読みなし ${miss}（いまある駅 ${open.length}）`, open.slice(0, 80).join(' ')); console.log(`読み ${Object.keys(one).length}、場所で違う ${Object.keys(many).length}、市区町村 ${seen.size}、県 ${pref.filter(Boolean).length}`, pref.filter(Boolean).slice(0, 4).join(' '));
