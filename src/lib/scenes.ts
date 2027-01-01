/** 問いの地図に出せる場面の一覧。教材のどの画面の話も、「地図の1場面と、短い文」にそろえる。画面と中継（worker/）の両方が読むので、地図の部品は入れない */
import { civicsTree } from '../data/civicsTree';
import { corridors } from '../data/corridors';
import { corStories } from '../data/corStories';
import { eraBottlenecks, facts } from '../data/generated';
import { journeys } from '../data/journeys';
import { landmarks } from '../data/landmarks';
import { posts, roads, type RoadId } from '../data/posts';
import years from '../data/route-years.json';
import { routes } from '../data/routes';
import { speeds } from '../data/speeds';
import { stories } from '../data/stories';
import { techTree } from '../data/techTree';
import { terrainCases } from '../data/terrainCases';
import { treeSay } from '../data/treeSay';
import type { LngLat, Route } from '../types/atlas';
export interface Scene {
  /** 「terr:oigawa:0」など */ key: string; /** 話ひとつ分の名前。「terr:oigawa」など */ src: string; name: string; year: string; what: string; effect: string;
  /** ふだんの言葉での言いかえ。AIと、意味の近さだけに使い、画面には出さない */ also?: string;
  bars?: readonly (readonly [label: string, value: number, text: string])[];
  /** 地形の話の、何段めの地図か。なければ、線と印で描く */ step?: readonly [id: string, step: number];
  lines: readonly string[]; /** うすく描く、前の時代の線 */ old?: readonly string[]; pin?: { at: LngLat; name: string }; box?: readonly [number, number, number, number];
  /** もとの画面 */ go: { k: 'terr' | 'route' | 'mark' | 'post' | 'cor' | 'fact' | 'tree' | 'story' | 'trip' | 'speed' | 'tale' | 'sheet'; id: string; n?: number; /** 押す所に書く言葉 */ say: string };
}
const year = years as Record<string, number>, ids = (f: (r: Route) => boolean) => routes.filter((r) => r.eraId < 7 && f(r)).map((r) => r.id);
/** はじめの一文と、残り */
const two = (s: string): [string, string] => { const i = s.search(/。(?!」)/); return i < 0 ? [s, ''] : [s.slice(0, i + 1), s.slice(i + 1)]; };
const short = (s: string) => s.split('（')[0];
const near = (at: LngLat, r = 0.3) => [at[0] - r, at[1] - r * 0.8, at[0] + r, at[1] + r * 0.8] as const;
const roadLine: Record<RoadId, string> = { tokaido: 'edo-tokaido', nakasendo: 'edo-nakasendo', nikko: 'edo-nikko', oshu: 'edo-oshu', koshu: 'edo-koshu' };
/** 関所や橋が立つ道。古代の関は、官道の線に載せる */
const markLine = (road: string, era: number) => (era === 1 ? ids((r) => r.eraId === 1 && r.name.startsWith(road)).slice(0, 1) : era === 2 ? (Object.keys(roads) as RoadId[]).filter((k) => road.includes(roads[k].name)).map((k) => roadLine[k]) : []);
/** 話の中身に合わせた線。書いていない事項は、同じ時代の同じ種類の線をみな出す */
const factLines: Record<string, string[]> = { 'f2-2': ['edo-tokaido', 'edo-kyokaido'], 'f2-3': ['edo-nakasendo'], 'f2-4': ['edo-koshu'], 'f2-5': ['edo-nikko'], 'f2-6': ['edo-oshu'], 'f2-7': ['edo-tone', 'edo-edogawa'], 'f2-8': ['edo-arakawa'], 'f2-9': ['edo-mogami'], 'f2-10': ['edo-yodo'], 'f2-11': ['edo-nishimawari', 'edo-kitamae'], 'f2-12': ['edo-higashimawari', 'edo-boso'], 'f2-13': ['edo-higaki'], 'f4-17': ['sk-tokaido'] };
const taleLines: Record<string, string[]> = { '歩いて半月、いまは2時間台': ['edo-tokaido', 'rl-tokaido', 'sk-tokaido'], '7年の予定が16年。丹那トンネル': ['rl-tanna'], '灘の酒屋が、自分の船を持った': ['edo-higaki'], '西廻りを止めてほしい。敦賀の願い': ['edo-nishimawari', 'edo-shiotsu', 'edo-biwa'], '船と汽車の町、長浜の7年': ['sea-biwa', 'rl-tokaido'], '新幹線は、なぜ鈴鹿峠を越えなかったのか': ['sk-tokaido'], '並木は、旅人の日よけだった': ['edo-tokaido'], '宿場を動かしていた人たち': ['edo-tokaido'] };
const taleBox: Record<string, Scene['box']> = { '西廻りを止めてほしい。敦賀の願い': [135.3, 34.6, 136.9, 36.2], '船と汽車の町、長浜の7年': [135.6, 34.9, 136.6, 35.7], '新幹線は、なぜ鈴鹿峠を越えなかったのか': [135.6, 34.7, 137.1, 35.6] };
const speedLines: Record<string, string[]> = { walk: ['edo-tokaido'], taru: ['edo-higaki'], shinshu: ['edo-higaki'], tsugi: ['edo-tokaido'], machi: ['edo-tokaido', 'edo-kyokaido'], rail1889: ['rl-tokaido'], rail1912: ['rl-tokaido'], truck1959: ['nr-1'], truck1986: ['ex-tomei', 'ex-meishin'], src: ['rl-tokaido'], shin1964: ['sk-tokaido'], shin2020: ['sk-tokaido'], linear: ['sk-linear', 'sk-linear-2'] };
const ages = [['古代', 'ancient', [1]], ['江戸時代', 'edo', [2]], ['明治〜戦前', 'meiji', [3]], ['戦後〜いま', 'modern', [4, 5, 6]]] as const;
export const scenes: readonly Scene[] = [
  ...terrainCases.filter((c) => !c.table).flatMap((c) => c.steps.map((s, i): Scene => ({ key: `terr:${c.id}:${i}`, src: 'terr:' + c.id, name: c.name, year: s.year, what: s.what, effect: s.effect, step: [c.id, i], lines: s.routeIds, go: { k: 'terr', id: c.id, n: i, say: `${short(c.name)}の話を読む` } }))),
  /* いまの教材で、川止めそのものを書いた文は「時代ごとの難所」にだけある */ ...[eraBottlenecks[0]].map((b): Scene => ({ key: 'hard:oigawa', src: 'hard:oigawa', name: '大井川の川止め', year: '江戸時代', what: `${b.examples.split('<br>')[0].replace(/^・\*\*.*?\*\*：/, '')}`, effect: '', also: '雨が続いて川の水が増えると、渡れずに宿場で足止めになった', step: ['oigawa', 0], lines: ['edo-tokaido'], go: { k: 'terr', id: 'oigawa', n: 0, say: '大井川の話を読む' } })),
  /* 5本をまとめて見せる場面。1本ずつの話は route と fact にある */ { key: 'road:five', src: 'road:five', name: '五街道', year: '江戸時代', what: `江戸の日本橋から出る、${(Object.keys(roadLine) as RoadId[]).map((k) => roads[k].name).join('、')}の5本。`, effect: '奥州道中は、宇都宮まで日光道中と同じ道を通る。', also: '五街道とは何か。幕府が宿場を整えた、江戸時代のおもな道', lines: Object.values(roadLine), go: { k: 'fact', id: 'f2-2', say: '年表で見る' } },
  ...routes.map((r): Scene => ({ key: 'route:' + r.id, src: 'route:' + r.id, name: r.name, year: r.openedYear?.replace(/（.*/, '') ?? '', what: r.problemSolved, effect: r.historicalSignificance, lines: [r.id], go: { k: 'route', id: r.id, say: '地図の画面で見る' } })),
  ...landmarks.map((l): Scene => { const [what, effect] = two(l.text); return { key: 'mark:' + l.id, src: 'mark:' + l.id, name: l.name, year: l.year, what, effect, lines: markLine(l.road, l.eraId), pin: { at: l.at, name: short(l.name) }, box: near(l.at, l.near ? 0.06 : 0.3), go: { k: 'mark', id: l.id, say: '地図の画面で見る' } }; }),
  ...posts.filter((p) => p.note).map((p): Scene => ({ key: 'post:' + p.id, src: 'post:' + p.id, name: p.name, year: '江戸時代', what: p.note, effect: `${roads[p.road].name}の${p.no}番目の宿場。家は${p.houses.toLocaleString('en-US')}軒、旅籠は${p.inns}軒${p.dist ? `、日本橋から${p.dist}km` : ''}。`, lines: [roadLine[p.road]], pin: { at: p.at, name: p.name }, box: near(p.at), go: { k: 'post', id: p.id, say: '地図の画面で見る' } })),
  ...journeys.flatMap((j) => j.stops.flatMap((s, n) => (s.post || s.mark ? [] : [{ s, n }])).map(({ s, n }): Scene => { const [what, effect] = two(s.text); return { key: `trip:${j.id}:${s.id}`, src: `trip:${j.id}:${s.id}`, name: `${j.name}　${short(s.name)}`, year: '江戸時代', what, effect, lines: [roadLine[j.id]], pin: { at: s.at, name: short(s.name) }, go: { k: 'trip', id: j.id, n, say: `${j.name}を歩く` } }; })),
  ...corStories.map((x, i): Scene => { const [what, effect] = two(x.text); return { key: 'tale:' + i, src: 'tale:' + i, name: x.title, year: '', what, effect, bars: x.bars, ...(x.title.includes('丹那') ? { step: ['hakone', terrainCases.find((c) => c.id === 'hakone')!.steps.findIndex((s) => s.routeIds.includes('rl-tanna') || s.year.includes('1934'))] as const } : {}), lines: taleLines[x.title] ?? [], box: taleBox[x.title], go: { k: 'cor', id: x.cor, say: `${short(corridors.find((c) => c.id === x.cor)!.name)}の道筋を見る` } }; }),
  ...corridors.flatMap((c) => { const of = (es: readonly number[]) => c.routeIds.filter((id) => { const r = routes.find((x) => x.id === id)!; return r.mode !== 'air' && es.includes(r.eraId); }), go = { k: 'cor' as const, id: c.id, say: `${short(c.name)}の道筋を見る` };
    return [...ages.flatMap(([l, k, es], i): Scene[] => { const t = c[k], lines = of(es); if (t.length < 20 || !lines.length) return []; const [what, effect] = two(t); return [{ key: `cor:${c.id}:${i}`, src: 'cor:' + c.id, name: `${short(c.name)}の道筋`, year: l, what, effect, lines, old: of(ages.slice(0, i).flatMap((a) => [...a[2]])), go }]; }), ...[two(c.terrain)].map(([what, effect]): Scene => ({ key: `cor:${c.id}:4`, src: 'cor:' + c.id, name: `${short(c.name)}の難所`, year: '', what, effect, lines: of([1, 2, 3, 4, 5, 6]), go }))]; }),
  ...facts.filter((f) => f.sourceIds.length).map((f): Scene => ({ key: 'fact:' + f.id, src: 'fact:' + f.id, name: f.name, year: '', what: f.effect, effect: f.fact, lines: factLines[f.id] ?? ids((r) => r.eraId === f.eraId && r.mode === f.mode), go: { k: 'fact', id: f.id, say: '年表で見る' } })),
  ...techTree.map((t): Scene => ({ key: 'tree:' + t.id, src: 'tree:' + t.id, name: t.name, year: '', what: treeSay[t.id] + '。', effect: `${t.verifiedExamples.join('、')}。`, lines: t.unlockedRouteIds, go: { k: 'tree', id: t.id, say: '技術と制度で見る' } })),
  ...civicsTree.map((t): Scene => { const [what, effect] = two(t.whatItEnabled); return { key: 'tree:' + t.id, src: 'tree:' + t.id, name: t.name, year: t.year, what, effect, lines: t.unlockedRouteIds.length ? t.unlockedRouteIds : ids((r) => r.mode === 'conventional'), go: { k: 'tree', id: t.id, say: '技術と制度で見る' } }; }),
  ...stories.flatMap((s) => s.beats.map((b, i): Scene => { /* 一手を済ませたあとの時代。答えは、そこで出る */ const y = b.do.flatMap((x) => (x.k === 'year' ? [x.year] : []))[0] ?? b.year, e = b.do.flatMap((x) => (x.k === 'era' ? [x.era] : []))[0] ?? b.era; return { key: `story:${s.id}:${i}`, src: 'story:' + s.id, name: b.ask, year: y ? `${y}年` : e === 1 ? '古代' : '江戸時代', what: b.ans, effect: b.scene + b.hit, lines: b.keep?.length ? b.keep : ids((r) => (b.on === 'all' ? r.mode === 'national_road' : !!b.on?.includes(r.mode)) && (year[r.id] ?? 9999) <= (y ?? 0)), pin: b.pin, box: b.zoom ?? b.box, go: { k: 'story', id: String(s.id), n: i, say: `物語「${s.title}」で見る` } }; })),
  ...speeds.map((v): Scene => ({ key: 'speed:' + v.id, src: 'speed:' + v.id, name: v.name, year: v.year, what: `${v.from}から${v.to}まで、${v.text}。`, effect: v.note, also: v.name.startsWith('トラック') ? '車やトラックで道を走る' : { 書状: '手紙や書状を届ける', 荷物: '荷物を運ぶ', 人: '人が旅をする' }[v.cargo], lines: speedLines[v.id] ?? [], go: { k: 'speed', id: v.id, say: '速さをくらべる' } })),
];
export const sceneByKey = new Map(scenes.map((s) => [s.key, s]));
export const bareText = (s: string) => s.replace(/\*\*/g, '').replace(/<br>/g, ' ');
const caseHead = new Map(terrainCases.map((c) => [c.id, c.headline]));
/** 意味の近さを測るときの文 */
export const gist = (s: Scene) => bareText(`${s.name}${s.step && s.key.startsWith('terr:') ? `。${caseHead.get(s.step[0])}` : ''}。${s.year} ${s.what}${s.effect}${s.also ?? ''}`).slice(0, 420);
/** 文ごとに分けたもの。長い話の中の一文が、全体に埋もれないように、意味の近さは両方で測る */
export const says = (s: Scene): string[] => bareText(`${s.what}${s.effect}${s.also ? `。${s.also}` : ''}`).split(/(?<=。)/).map((x) => x.trim()).filter((x) => x.length > 7).map((x) => `${short(s.name)}。${x.slice(0, 160)}`);
/** 表が古くなっていないかを見るための、場面の文のすべて */ export const inked = (s: Scene) => [gist(s), ...says(s)].join('\n');
