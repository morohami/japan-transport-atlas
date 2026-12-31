// 細かい海岸線を地方ごとに分ける。画面に入る地方だけを読むため。make-base.mjs の後に、プロジェクト直下で動かす
import fs from 'node:fs';
const t = JSON.parse(fs.readFileSync('src/data/coast-fine.topo.json', 'utf8')), key = Object.keys(t.objects)[0], g = t.objects[key].geometries;
/** 都道府県の番号。src/lib/geo.ts の coastParts と同じ並び */
const parts = [[1], [2, 3, 4, 5, 6, 7], [8, 9, 10, 11, 12, 13, 14], [15, 16, 17, 18, 19, 20, 21, 22, 23], [24, 25, 26, 27, 28, 29, 30], [31, 32, 33, 34, 35], [36, 37, 38, 39], [40, 41, 42], [43, 44, 45, 46], [47]];
const use = new Map(); const walk = (a, f) => (Array.isArray(a) ? a.map((x) => walk(x, f)) : f(a));
g.forEach((q, i) => walk(q.arcs, (x) => { const k = x < 0 ? ~x : x; if (!use.has(k)) use.set(k, new Set()); use.get(k).add(i); }));
fs.rmSync('src/data/coast', { recursive: true, force: true }); fs.mkdirSync('src/data/coast', { recursive: true }); let pts = 0;
parts.forEach((ids, n) => {
  const no = new Map(), arcs = [], border = []; const re = (x) => { const k = x < 0 ? ~x : x; if (!no.has(k)) { no.set(k, arcs.length); if (use.get(k).size > 1) border.push(arcs.length); arcs.push(t.arcs[k]); } const m = no.get(k); return x < 0 ? ~m : m; };
  const geometries = ids.map((i) => ({ type: g[i - 1].type, arcs: walk(g[i - 1].arcs, re) })); pts += arcs.length;
  fs.writeFileSync(`src/data/coast/${n}.json`, JSON.stringify({ type: 'Topology', transform: t.transform, arcs, border, objects: { p: { type: 'GeometryCollection', geometries } } }));
}); console.log('線の数', t.arcs.length, '→', pts);
