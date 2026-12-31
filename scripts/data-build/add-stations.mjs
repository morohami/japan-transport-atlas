/* 国土数値情報 N06 に入っていない駅（2023年以後の新駅と、抜けていた相模大塚）を、番号がずれないよう net-stations.json の末尾に足し、停車駅の一覧にも挟む。何度動かしても同じ結果になる
   使い方: node scripts/data-build/add-stations.mjs （make-net.mjs と stops.ts のあと、stops-apply.ts の前） */
import { readFileSync, writeFileSync } from 'node:fs';
const F = 'src/data/net-stations.json', W = 'scripts/data-build/stops-wiki.json', D = 'src/data/net-days.json'; const s = JSON.parse(readFileSync(F)), w = JSON.parse(readFileSync(W)), days = JSON.parse(readFileSync(D));
const L = [ // 名前, 経度, 緯度, 開業日, 同じ線の駅（線と会社の番号を借りる）, 一覧のどこに挟むか
  ['相模大塚', 139.44088, 35.47054, [1926, 5, 12], 'さがみ野', '本線', 'さがみ野', { 快速: 1, 通勤急行: 1, 特急: 0 }],
  ['幕張豊砂', 140.0272, 35.6579, [2023, 3, 18], '海浜幕張', '京葉線', '海浜幕張', { 快速: 0 }],
  ['西松任', 136.54891, 36.51769, [2024, 3, 16], '松任', 'IRいしかわ鉄道線', '松任', { 快速: 0 }],
  ['加木屋中ノ池', 136.90258, 35, [2024, 3, 16], '南加木屋'],
  ['夢洲', 135.38995, 34.65236, [2025, 1, 19], 'コスモスクエア'],
  ['桜並木', 130.46639, 33.54476, [2024, 3, 16], '春日原', '天神大牟田線', '春日原', {}],
  ['前潟', 141.101, 39.71303, [2023, 3, 18], '大釜'],
];
const add = [];
for (const [n, x, y, [Y, M, d], like, line, before, marks] of L) {
  let id = s.stations.findIndex((v) => v[0] === n); const sib = s.stations.filter((v) => v[0] === like).flatMap((v) => { const o = []; for (let i = 0; i < v[4].length; i += 5) if (v[4][i + 4] === 9999) o.push(v[4].slice(i, i + 5)); return o; });
  if (!sib.length) throw Error(like); const pick = sib.length > 1 ? sib.reduce((a, b) => (b[3] > a[3] ? b : a)) : sib[0];
  if (id < 0) { id = s.stations.length; s.stations.push([n, Math.round(x * 1e5), Math.round(y * 1e5), 0, [pick[0], pick[1], pick[2], Y, 9999]]); }
  add.push([id, Y, (M - 1) * 31 + d]); const l = line && w.find((v) => v.n === line && v.s.some((q) => s.stations[q[0]][0] === before));
  if (l && !l.s.some((q) => q[0] === id)) l.s.splice(l.s.findIndex((q) => s.stations[q[0]][0] === before), 0, [id, l.t.map((t) => marks[t] ?? 0).join('')]); console.log(id, n, s.names[pick[0]], s.names[pick[1]], l ? l.s.map((q) => s.stations[q[0]][0]).join(' ').slice(0, 160) : '');
}
/* 駅はあるのに、停車駅の一覧から抜けていた所。[一覧の番号, 駅の番号の探し方, どの駅の前に挟むか, 停まる種別] */
{ const old = s.stations.find((v) => v[0] === '試験場前'); if (old) old[0] = '聖マリア病院前'; const z = w.find((v) => v.n === '泉北高速鉄道線'); if (z) z.n = '泉北線'; /* 2025年4月に南海と合併 */ }
const put = (line, has, name, before, stops) => { const l = w.find((v) => v.n === line && v.s.some((q) => s.stations[q[0]][0] === has)); if (!l) throw Error(line); if (l.s.some((q) => s.stations[q[0]][0] === name)) return; const b = l.s.findIndex((q) => s.stations[q[0]][0] === before), p = s.stations[l.s[b][0]]; const id = s.stations.map((v, i) => [i, v]).filter(([, v]) => v[0] === name && !v[3] && v[4].some((q, i) => i % 5 === 4 && q === 9999)).sort((x, y) => Math.hypot(x[1][1] - p[1], x[1][2] - p[2]) - Math.hypot(y[1][1] - p[1], y[1][2] - p[2]))[0][0]; l.s.splice(b, 0, [id, l.t.map((t) => (stops === true || stops.includes(t) ? 1 : 0)).join('')]); console.log(line, name); };
put('奈良線', '近鉄奈良', '瓢箪山', '枚岡', ['区間準急']); put('河和線', '河和', '加木屋中ノ池', '南加木屋', []); put('天神大牟田線', '薬院', '西鉄福岡（天神）', '薬院', true); put('天神大牟田線', '津福', '聖マリア病院前', '津福', []); put('静岡清水線', '新静岡', '桜橋', '入江岡', true);
const rows = []; for (let i = 0, id = 0; i < days.length; i += 3) { id += days[i]; rows.push([id, days[i + 1], days[i + 2]]); } for (const a of add) if (!rows.some((r) => r[0] === a[0] && r[1] === a[1])) rows.push(a); rows.sort((a, b) => a[0] - b[0] || a[1] - b[1]); let p = 0; const o = []; for (const r of rows) { o.push(r[0] - p, r[1], r[2]); p = r[0]; }
writeFileSync(F, JSON.stringify(s)); writeFileSync(W, JSON.stringify(w)); writeFileSync(D, JSON.stringify(o));
/* 夢洲への延伸（2025年）の線は、国土数値情報の線にまだない。両端の駅を結ぶ海底トンネルの概略 */
const G = 'src/data/net-lines.json', g = JSON.parse(readFileSync(G)); const cos = s.stations.find((v) => v[0] === 'コスモスクエア'), yum = s.stations.find((v) => v[0] === '夢洲'); const nm = g.names.findIndex((n) => /中央線/.test(n) && /4号/.test(n));
if (nm < 0) throw Error('中央線の名前がない'); if (!g.rail.some((r) => r[1] === 2025 && r[3] === nm)) { g.rail.push([2, 2025, 9999, nm, [cos[1], cos[2], yum[1] - cos[1], yum[2] - cos[2]]]); writeFileSync(G, JSON.stringify(g)); }
/* 1872年の新橋〜横浜：国土数値情報では、品川〜新橋が1876・1909年、鶴見〜横浜が1887・1915年になっている。開業した1872年に直す（線の端の座標で見分ける） */
{ const g2 = JSON.parse(readFileSync(G)), tok = g2.names.findIndex((n) => n === '東海道線'); const ends = (c) => { let x = 0, y = 0; for (let i = 0; i < c.length; i += 2) { x += c[i]; y += c[i + 1]; } return [[c[0] / 1e5, c[1] / 1e5], [x / 1e5, y / 1e5]]; };
  const P = { 品川: [139.739, 35.6285], 田町: [139.7476, 35.6457], 浜松町: [139.757, 35.6554], 新橋: [139.7582, 35.6664], 鶴見: [139.6764, 35.5083], 東神奈川: [139.6333, 35.4777], 横浜: [139.6222, 35.4658], 桜木町: [139.6309, 35.4509], 高輪: [139.7391, 35.6345], 新子安: [139.6556, 35.4867] }; const near = (p) => Object.entries(P).map(([n, q]) => [n, Math.hypot((p[0] - q[0]) * 91, (p[1] - q[1]) * 111)]).sort((a, b) => a[1] - b[1])[0]; let k = 0; const done = new Set(); for (const r of g2.rail) if (r[0] === 0 && r[3] === tok && r[1] === 1872) { const [a, b] = ends(r[4]).map(near); if (a[1] < 0.6 && b[1] < 0.6) done.add([a[0], b[0]].sort().join()); } /* もう直してあれば、2度目は何もしない */
  for (const r of g2.rail) if (r[0] === 0 && r[3] === tok && [1876, 1887, 1909, 1915].includes(r[1])) { const [a, b] = ends(r[4]).map(near); if (a[1] < 0.6 && b[1] < 0.6 && a[0] !== b[0] && !(r[1] === 1909 && done.has([a[0], b[0]].sort().join()))) { /* 並んだ2本目（いまの山手線・京浜東北線の側）は1909年のまま */ const id = [a[0], b[0]].sort().join(); r[1] = done.has(id) ? 1909 : 1872; done.add(id); k++; } } console.log('1872年に直した線', k); writeFileSync(G, JSON.stringify(g2)); }
if (!s.stations.some((v) => v[0] === '新橋' && v[4][3] === 1872)) { const o = s.stations.find((v) => v[0] === '品川'); s.stations.push(['新橋', 13976150, 3566600, 0, [o[4][0], o[4][1], o[4][2], 1872, 1909]]); writeFileSync(F, JSON.stringify(s)); }
