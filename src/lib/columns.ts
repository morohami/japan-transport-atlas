/** コラムの一覧。「さがす」とAIは、ここだけを見る。話を tale.ts に、問いを zukan.ts に足せば、どちらも自動で見つける。サイトを作るときに columns.json にも書き出し、AIの中継（worker/）はそれを読みに来るので、表の作り直しも中継の公開もいらない */
import { tales, type TaleDef, type TaleStep } from '../data/tale';
import { routeById } from '../data/routes';
import { terrainById, towns } from '../data/terrainCases';
import { sheets, type Sheet } from '../data/zukan';
import type { Scene } from './scenes';
export interface Column { /** 「col:yamanote」など */ src: string; title: string; /** 名前や短い説明。探すときに題と同じに扱う */ also: string; /** 題で見つかったときに、下に出す一文 */ say: string; lines: string[]; scenes: Scene[]; to: { k: 'tale' | 'sheet'; id: string } }
const stop = (s: string) => (/[。？！]$/.test(s) ? s : s + '。'), text = (s: string) => s.replace(/\[\[[^\]|]*\|([^\]]*)\]\]/g, '$1'), parts = (s: string) => s.split(/(?<=。)(?!」)/).map((x) => x.trim()).filter(Boolean);
/** 読む文だけにする。「〜を押すと」のような、地図の使い方の文は外す */
const told = (x: TaleStep) => x.text.flatMap(parts).filter((s) => !/\{\{|読み進め|棒を|下の図|地図の上で|立体で見たところ|さっきの|線を押すと|通る町が出る|時代を選|同じやり方|光っているのは|^ここには、|^上が技術|^点線は/.test(s)).map(text);
const taleCol = (t: TaleDef): Column => {
  const src = 'col:' + t.id, title = t.open.title, route = towns.find((x) => x.tale?.id === t.id)?.tale?.route;
  const scenes = t.steps.flatMap((x, n): Scene[] => { const l = told(x), /* 送って読むコラムは、模型の走る道を渡す。線のない段は、地名を1つ渡す */ legs = [...(x.trip?.was ?? []), ...(x.trip?.go ?? []), ...(x.trip?.two?.flat() ?? [])].map((g) => g.route).filter((id) => routeById.has(id)), lines = [...new Set([...(x.keep ?? []), ...(x.line ? [x.line] : []), ...legs, ...(route ? [route] : [])])], spot = x.trip?.names[0], pin = spot && { name: spot[0], at: spot[1] }; return l.length && (lines.length || pin) ? [{ key: `${src}:${n}`, src, name: title, year: x.where ? `江戸時代、${x.where}` : x.when, what: x.head ? stop(x.head) : l[0], effect: (x.head ? l : l.slice(1)).join(''), lines, ...(lines.length ? {} : { pin }), box: x.box ?? t.box, go: { k: 'tale', id: t.id, n, say: 'このコラムを読む' } }] : []; });
  return { src, title, also: t.open.lead, say: t.open.lead, lines: t.steps.flatMap((x) => [...(x.head ? [stop(x.head)] : []), ...told(x), ...(x.body ?? []).flatMap((b) => (typeof b === 'string' ? [] : b.map(([who, t]) => (who ? `${who}「${t.replace(/。$/, '')}」` : t))))]), scenes, to: { k: 'tale', id: t.id } };
};
const sheetCol = (x: Sheet): Column => { const src = 'col:' + x.id, c = terrainById.get(x.terr ?? ''), at = (c?.steps.length ?? 0) - 1;
  return { src, title: x.q.replace(/。$/, ''), also: x.name, say: x.intro, lines: [x.a, x.intro, ...x.eras.flatMap((e) => [`${e.name}。`, ...e.text]), x.end ?? ''].flatMap(parts).map(text), scenes: c ? [{ key: src + ':0', src, name: x.q.replace(/。$/, ''), year: '', what: x.a, effect: x.intro + (x.end ?? ''), step: [c.id, at], lines: c.steps[at].routeIds, go: { k: 'sheet', id: x.id, say: 'この読みものを開く' } }] : [], to: { k: 'sheet', id: x.id } }; };
export const columns: readonly Column[] = [...Object.values(tales).filter((t) => !t.off).map(taleCol), ...sheets.map(sheetCol)];
export const columnScenes = new Map(columns.flatMap((c) => c.scenes).map((s) => [s.key, s]));
/** 中継に渡す形。gist は、問いとの意味の近さを測る文 */
export interface Card { src: string; name: string; gist: string; scenes: [key: string, year: string, what: string, effect: string][] }
export const cards = (): Card[] => columns.filter((c) => c.scenes.length).map((c) => ({ src: c.src, name: c.title, gist: `${c.title}。${c.also}。${c.scenes.map((s) => s.what).join('')}`.slice(0, 420), scenes: c.scenes.map((s) => [s.key, s.year, s.what, s.effect.slice(0, 200)]) }));
