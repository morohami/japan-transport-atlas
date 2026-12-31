// 宿場の絵を2つの大きさに縮める。使い方: node scripts/data-build/post-art.mjs <tokaido か nakasendo> <元の絵の置き場>
// 元の絵は ColBase（東京国立博物館）の「作品画像一式」。東海道は <機関管理番号>.jpg、中山道は <A-12499- の枝番>.jpg の名で置く。どの絵を使うかは src/data/postArt.ts の一覧から読む
import fs from 'node:fs';
import sharp from 'sharp';
const [road, from] = process.argv.slice(2); const out = 'src/data/art-size.json'; const size = JSON.parse(fs.readFileSync(out, 'utf8')); const text = fs.readFileSync('src/data/postArt.ts', 'utf8');
const re = road === 'tokaido' ? /^  \[(\d+|'\w+'), '[^']+', '[^']+', '(A-[\d-]+)'/gm : /^  \[(\d+|'\w+'), '[^']+', '[^']+', (\d+),/gm;
const list = [...text.matchAll(re)].map((m) => [road + '-' + m[1].replaceAll("'", ''), m[2]]);
const one = async ([id, no]) => { size[id] = []; for (const [tail, w, q] of [['', 880, 80], ['-l', 2200, 82]]) { const o = await sharp(`${from}/${no}.jpg`).resize(w).webp({ quality: q }).toFile(`src/assets/art/${id}${tail}.webp`); size[id].push(o.height); } };
const rest = [...list]; await Promise.all(Array.from({ length: 4 }, async () => { while (rest.length) await one(rest.shift()); }));
fs.writeFileSync(out, JSON.stringify(size) + '\n'); console.log(list.length, '枚');
