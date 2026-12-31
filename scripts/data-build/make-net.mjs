// 国土数値情報「鉄道時系列データ(N05-22)」「高速道路時系列データ(N06-25)」から、年つきの交通網を作る。
// 使い方: node scripts/data-build/make-net.mjs <N05のUTF-8フォルダ> <N06のUTF-8フォルダ> <N02-24のフォルダ>
// N05 は2022年末までなので、その後の開業は N02-24 の線と駅で足し、廃止は下の after で閉じる。
// 線路の N05_004 は「路線が最初に開いた年」で、区間ごとの開業年ではない。そのため駅で線を切り、両側にある駅の開業年から区間の年を決める。
import fs from 'node:fs';
const [, , D5, D6, D2] = process.argv; const rd = (f) => JSON.parse(fs.readFileSync(f, 'utf8')).features;
const L = rd(D5 + '/N05-22_RailroadSection2.geojson'), P = rd(D5 + '/N05-22_Station2.geojson');
const ls = (g) => (g.type === 'LineString' ? [g.coordinates] : g.coordinates); const cos = Math.cos((36 * Math.PI) / 180);
const km = (a, b) => Math.hypot((a[0] - b[0]) * cos, a[1] - b[1]) * 111.2;
function dp(p, tol) { const keep = new Uint8Array(p.length); keep[0] = keep[p.length - 1] = 1; const st = [[0, p.length - 1]]; while (st.length) { const [a, b] = st.pop(); let m = 0, mi = -1; const dx = (p[b][0] - p[a][0]) * cos, dy = p[b][1] - p[a][1], q = dx * dx + dy * dy; for (let i = a + 1; i < b; i++) { const x = (p[i][0] - p[a][0]) * cos, y = p[i][1] - p[a][1]; const t = q ? Math.max(0, Math.min(1, (x * dx + y * dy) / q)) : 0; const d = Math.hypot(x - t * dx, y - t * dy); if (d > m) { m = d; mi = i; } } if (m > tol) { keep[mi] = 1; st.push([a, mi], [mi, b]); } } return p.filter((_, i) => keep[i]); }
/* 1) 駅のレコード。会社名が変わるたびに別レコードになるので、線名＋駅名＋近さでまとめる */
const cname = (s) => s.replace(/（旧国鉄）|（旧[^）]*）/g, '').replace(/旅客鉄道$/, '旅客鉄道');
const recs = P.map((f) => { const p = f.properties, c = f.geometry.type === 'Point' ? [f.geometry.coordinates] : ls(f.geometry).flat(); return { n: p.N05_011, l: p.N05_002, c: cname(p.N05_003), t: +p.N05_001, y: +p.N05_004, b: +p.N05_005b, e: +p.N05_005e, at: c[c.length >> 1] }; }).filter((r) => r.n && r.y > 1800);
for (const r of recs) if (r.e === 999) r.e = 0; // 廃止年が不明
/* 2) 線を駅で切る */
const byLine = new Map(); for (const r of recs) { const k = r.l; (byLine.get(k) ?? byLine.set(k, []).get(k)).push(r); }
const proj = (line, cum, q) => { let best = [9e9, 0]; for (let i = 1; i < line.length; i++) { const a = line[i - 1], b = line[i]; const dx = (b[0] - a[0]) * cos, dy = b[1] - a[1], x = (q[0] - a[0]) * cos, y = q[1] - a[1], s = dx * dx + dy * dy, t = s ? Math.max(0, Math.min(1, (x * dx + y * dy) / s)) : 0; const d = Math.hypot(x - t * dx, y - t * dy) * 111.2; if (d < best[0]) best = [d, cum[i - 1] + t * (cum[i] - cum[i - 1])]; } return best; };
const cut = (line, cum, a, b) => { const at = (s) => { let i = 1; while (i < cum.length - 1 && cum[i] < s) i++; const t = cum[i] === cum[i - 1] ? 0 : (s - cum[i - 1]) / (cum[i] - cum[i - 1]); return [line[i - 1][0] + t * (line[i][0] - line[i - 1][0]), line[i - 1][1] + t * (line[i][1] - line[i - 1][1])]; }; return [at(a), ...line.filter((_, i) => cum[i] > a + 1e-6 && cum[i] < b - 1e-6), at(b)]; };
/* 新幹線は駅の間が長く、あとから足された駅の年に引きずられるので、区間の開業年を直接決める（駅の位置で分ける） */
const shin = (l, [x, y]) => { if (/東海道/.test(l)) return 1964; if (/山陽/.test(l)) return x > 133.918 ? 1972 : 1975; if (/東北/.test(l)) return y < 35.7137 ? 1991 : y < 35.906 ? 1985 : y < 39.7016 ? 1982 : y < 40.509 ? 2002 : 2010; if (/上越/.test(l)) return 1982; if (/北陸/.test(l)) return x < 137.5 || y > 36.6435 ? 2015 : 1997; if (/西九州/.test(l)) return 2022; if (/九州/.test(l)) return y < 32.52 ? 2004 : 2011; if (/北海道/.test(l)) return 2016; throw new Error('新幹線の年がない: ' + l); };
/* 路面電車：駅の間隔が短い公営・民営の線 */
const segs = new Map(); const spacing = new Map(); let lost = 0;
for (const f of L) { const p = f.properties; const type = +p.N05_001; const sts = byLine.get(p.N05_002) ?? []; const b = +p.N05_005b, e = +p.N05_005e === 999 ? 0 : +p.N05_005e;
  for (const line of ls(f.geometry)) { const cum = [0]; for (let i = 1; i < line.length; i++) cum.push(cum[i - 1] + km(line[i - 1], line[i])); const tot = cum.at(-1); if (tot < 0.02) continue;
    let x0 = 9e9, y0 = 9e9, x1 = -9e9, y1 = -9e9; for (const q of line) { x0 = Math.min(x0, q[0]); y0 = Math.min(y0, q[1]); x1 = Math.max(x1, q[0]); y1 = Math.max(y1, q[1]); }
    const on = new Map(); for (const s of sts) { if (s.at[0] < x0 - 0.004 || s.at[0] > x1 + 0.004 || s.at[1] < y0 - 0.004 || s.at[1] > y1 + 0.004) continue; const [d, at] = proj(line, cum, s.at); if (d < 0.25) { const k = s.n; const o = on.get(k); if (!o || s.y < o.y) on.set(k, { at, y: s.y }); } }
    const st = [...on.values()].sort((a, b) => a.at - b.at); if (st.length > 2 && tot > 1) { const k = p.N05_002 + '|' + type; const o = spacing.get(k) ?? [0, 0]; o[0] += tot; o[1] += st.length - 1; spacing.set(k, o); }
    if (!st.length) lost++; const cuts = [0, ...st.map((s) => s.at), tot].filter((v, i, a) => i === 0 || v - a[i - 1] > 0.03);
    for (let i = 1; i < cuts.length; i++) { const m = (cuts[i] + cuts[i - 1]) / 2; const R = 14; let left = 9e9, right = 9e9; for (const s of st) { const d = Math.abs(s.at - m); if (d > R + (cuts[i] - cuts[i - 1]) / 2) continue; if (s.at <= m) left = Math.min(left, s.y); else right = Math.min(right, s.y); }
      let y = left < 9e9 && right < 9e9 ? Math.max(left, right) : Math.min(left, right); if (y > 9e8) y = +p.N05_004; y = Math.max(y, +p.N05_004); if (b > 1950) y = Math.max(y, b);
      const g = cut(line, cum, cuts[i - 1], cuts[i]); if (type === 1) y = shin(p.N05_002, cut(line, cum, m, Math.min(tot, m + 0.01))[0]); const q = (v) => v.map((z) => Math.round(z * 700)).join(','); const mid = g[g.length >> 1]; const ends = [q(g[0]), q(g.at(-1))].sort(); const k = [p.N05_002, type, ...ends, Math.round(cuts[i] * 2 - cuts[i - 1] * 2)].join('|'); const o = segs.get(k); const end = e || b + 1;
      if (!o) segs.set(k, { g, y, e: end, l: p.N05_002, t: type, len: cuts[i] - cuts[i - 1] }); else { o.y = Math.min(o.y, y); if (end > o.e) { o.e = end; o.g = g; } } } } }
const tram = new Set([...spacing].filter(([k, [d, n]]) => d / n < 0.56 && !/\|[12]$/.test(k)).map(([k]) => k));
console.log('区間', segs.size, '駅のない線', lost, '路面電車とみなした線', tram.size, [...tram].slice(0, 40).join(' '));
/* 3) 駅をまとめる：同じ名前が350m以内なら1つの駅。来た路線を古い順に並べる */
const S = []; const grid = new Map(); const gk = (q) => q.map((v) => Math.floor(v * 100)).join(); recs.sort((a, b) => a.y - b.y);
for (const r of recs) { const tr = tram.has(r.l + '|' + r.t); let hit; const [gx, gy] = r.at.map((v) => Math.floor(v * 100)); for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const s of grid.get(gx + i + ',' + (gy + j)) ?? []) if (s.n === r.n && s.tr === tr && km(s.at, r.at) < 0.45) hit = s; if (!hit) { hit = { n: r.n, at: r.at, tr, ln: new Map() }; S.push(hit); const k = gk(r.at); (grid.get(k) ?? grid.set(k, []).get(k)).push(hit); }
  const k = r.l + '|' + r.t; const o = hit.ln.get(k); const e = r.e || r.b + 1; if (!o) hit.ln.set(k, { l: r.l, c: r.c, t: r.t, y: r.y, e }); else { o.y = Math.min(o.y, r.y); if (e >= o.e) { o.e = e; o.c = r.c; } } if (e === 9999) hit.at = r.at; }
/* 3b) 2023〜2025年の出入り */
const L2 = rd(D2 + '/N02-24_RailroadSection.geojson'), P2 = rd(D2 + '/N02-24_Station.geojson');
const add = [['東急新横浜線', '東急電鉄', 4, 2023, () => true], ['相鉄新横浜線', '相模鉄道', 4, 2023, (q) => q[0] > 139.5855], ['3号線(七隈線)', '福岡市', 3, 2023, (q) => q[0] > 130.4035], ['宇都宮芳賀ライトレール線', '宇都宮ライトレール', 5, 2023, () => true], ['南北線', '北大阪急行電鉄', 4, 2024, (q) => q[1] > 34.8115], ['北陸新幹線', '西日本旅客鉄道', 1, 2024, (q) => q[0] < 136.647]];
for (const [l, c, t, y, ok] of add) { let km1 = 0, n = 0; for (const f of L2) { const p = f.properties; if (p.N02_003 !== l || p.N02_004 !== c) continue; for (const g of ls(f.geometry)) { if (!ok(g[g.length >> 1])) continue; let len = 0; for (let i = 1; i < g.length; i++) len += km(g[i - 1], g[i]); km1 += len; segs.set('add|' + l + '|' + segs.size, { g, y, e: 9999, l, t, len }); } }
  if (l.includes('ライトレール')) tram.add(l + '|' + t); for (const f of P2) { const p = f.properties; const at = f.geometry.coordinates[f.geometry.coordinates.length >> 1]; if (p.N02_003 !== l || p.N02_004 !== c || (!ok(at) && !(t === 1 && at[0] < 136.647))) continue; if (S.some((s) => s.n === p.N02_005 && km(s.at, at) < 1 && [...s.ln.values()].some((o) => o.l === l && o.c === c))) continue; n++; let hit = S.find((s) => s.n === p.N02_005 && !s.tr && !tram.has(l + '|' + t) && km(s.at, at) < 0.6); if (!hit) { hit = { n: p.N02_005, at, tr: tram.has(l + '|' + t), ln: new Map() }; S.push(hit); } hit.ln.set(l + '|' + t, { l, c, t, y, e: 9999 }); } console.log('追加', l, y, km1.toFixed(1) + 'km', n + '駅'); }
const gone = [['留萌線', 2023, (q) => q[0] < 141.9335], ['根室線', 2024, (q) => q[0] > 142.3925 && q[0] < 142.832]];
for (const [l, y, ok] of gone) { let d = 0, n = 0; for (const s of segs.values()) if (s.l === l && s.e === 9999 && ok(s.g[s.g.length >> 1])) { s.e = y; d += s.len; } for (const s of S) for (const o of s.ln.values()) if (o.l === l && o.e === 9999 && ok(s.at)) { o.e = y; n++; } console.log('廃止', l, y, d.toFixed(1) + 'km', n + '駅'); }
/* 4) 高速道路 */
const H = rd(D6 + '/N06-25_HighwaySection.geojson'); console.log('高速', JSON.stringify(H[0].properties)); const hw = [];
for (const f of H) { const p = f.properties; const y = +p.N06_001, e = +p.N06_003; for (const g of ls(f.geometry)) hw.push({ g, y, e: e || 9999, l: p.N06_007 }); }
/* 5) 書き出し（座標は1e-5度の整数の差分） */
const enc = (g, tol) => { const p = dp(g, tol); let x = 0, y = 0; return p.flatMap((q) => { const a = Math.round(q[0] * 1e5), b = Math.round(q[1] * 1e5); const r = [a - x, b - y]; x = a; y = b; return r; }); };
const names = []; const id = new Map(); const nm = (s) => { if (!id.has(s)) { id.set(s, names.length); names.push(s); } return id.get(s); };
const T = 0.00016; const rail = [...segs.values()].map((s) => [s.t === 1 ? 1 : tram.has(s.l + '|' + s.t) ? 3 : s.t === 2 ? 0 : 2, s.y, s.e, nm(s.l), enc(s.g, T)]);
const stations = S.map((s) => [s.n, Math.round(s.at[0] * 1e5), Math.round(s.at[1] * 1e5), s.tr ? 1 : 0, [...s.ln.values()].sort((a, b) => a.y - b.y).flatMap((o) => [nm(o.l), nm(o.c), o.t, o.y, o.e])]);
const roads = hw.map((s) => [4, s.y, s.e, nm(s.l), enc(s.g, T)]);
fs.writeFileSync('src/data/net-lines.json', JSON.stringify({ names, rail, roads })); fs.writeFileSync('src/data/net-stations.json', JSON.stringify({ names: names, stations }));
/* 点検 */
for (const y of [1872, 1880, 1889, 1900, 1906, 1925, 1935, 1945, 1964, 1985, 2022, 2025]) { let a = 0, b = 0, c = 0; for (const s of segs.values()) if (s.y <= y && s.e > y) { if (s.t < 3) a += s.len; else if (tram.has(s.l + '|' + s.t)) c += s.len; else b += s.len; } let h = 0; for (const s of hw) if (s.y <= y && s.e > y) for (let i = 1; i < s.g.length; i++) h += km(s.g[i - 1], s.g[i]); console.log(y, '国鉄JR', a | 0, '私鉄・地下鉄', b | 0, '路面', c | 0, '高速', h | 0, '駅', S.filter((s) => !s.tr && [...s.ln.values()].some((o) => o.y <= y && o.e > y)).length); }
for (const s of segs.values()) if (s.t === 1) { const k = s.l + s.y; spacing.set('S' + k, (spacing.get('S' + k) ?? 0) + s.len); } console.log([...spacing].filter(([k]) => k[0] === 'S' && /新幹線/.test(k)).map(([k, v]) => k.slice(1) + ':' + (v | 0)).join(' '));
for (const l of ['東海道線', '東北線', '山陽線', '中央線']) { const o = [...segs.values()].filter((s) => s.l === l); const h = {}; for (const s of o) h[s.y] = (h[s.y] ?? 0) + s.len; console.log(l, Object.entries(h).filter(([, v]) => v > 8).map(([k, v]) => k + ':' + (v | 0)).join(' ')); }
