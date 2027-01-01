import hakone from './hakone.json';
import oya from './oyashirazu.json';
/** コラムの３Ｄの絵と、その上に重ねる道の線・札。線は年の順で、src/data/zukan.ts の eras と同じ数にする */
export interface Scene { w: number; h: number; lines: { x: number; w: number; p: [string, string][] }[]; flags: [number, number, string][]; /** 動かない地名 */ places?: [number, number, string][] }
export interface Pic { alt: string; /** 絵についての断り */ note: string; wide: Scene; tall: Scene; /** 年ごとに絵を替えるとき、表紙・各年・終わりの順の絵の名前（src/assets/read/<id>-wide-<名前>.webp） */ shots?: string[]; /** 文字の下が明るい絵。陰を濃くする */ shade?: boolean }
export const scenes = new Map<string, Pic>([
  ['oyashirazu', { alt: '日本海の上空から見た親不知の崖。緑の山が海へ落ちこみ、波打ちぎわから山の奥へ、時代ごとの道が並ぶ。', note: '点線はトンネルの中。線はいまの位置で、1689年はいまの海岸線、1912年のトンネルはおよその位置。高さは1.2倍。', ...(oya as unknown as { wide: Scene; tall: Scene }) }],
  ['hakone', { alt: '海の上空から北西を見た箱根の立体地形。まん中に芦ノ湖をかかえた箱根の山、奥に雪の富士山、右に小田原の海。', note: '点線はトンネルの中。うすい線は、山のかげ。江戸の東海道は、地点のあいだを地形から計算した推定の道筋。高さは1.6倍で、山の切り口は絵としてつけたもの。', shade: true, shots: ['', '', '', 'cut', 'cut', ''], ...(hakone as unknown as { wide: Scene; tall: Scene }) }],
]);
