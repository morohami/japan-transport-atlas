// 地形の選ぶ画面で、道の形を切り出す枠（地図の内部座標の x, y, 幅, 高さ）→ src/data/terrain-thumb.json
// 使い方: node scripts/data-build/terrain-thumb.mjs（場所を足したあと）。座標は src/lib/geo.ts の toXY と同じ式
import fs from 'node:fs';
const S = 1000 / 24, my = (lat) => (Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360)) * 180) / Math.PI, XY = (lon, lat) => [(lon - 122) * S, (my(46) - my(lat)) * S], R = 4 / 3, out = {};
/* 山手線は terrainCases.ts の towns */ for (const c of [...JSON.parse(fs.readFileSync('src/data/terrain-cases.json', 'utf8')), { id: 'yamanote', box: [139.655, 35.607, 139.822, 35.752] }]) { const [x0, y0] = XY(c.box[0], c.box[3]), [x1, y1] = XY(c.box[2], c.box[1]), h = Math.max(y1 - y0, (x1 - x0) / R) * 1.06, w = h * R; out[c.id] = [(x0 + x1 - w) / 2, (y0 + y1 - h) / 2, w, h].map((v) => +v.toFixed(3)); }
fs.writeFileSync('src/data/terrain-thumb.json', JSON.stringify(out)); console.log(Object.keys(out).length, 'か所');
