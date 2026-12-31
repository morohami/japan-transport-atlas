// national-all.mjs の lines.json と、路線ごとの文（text.json）・政令の経過地（law.json）を、画面で読む src/data/nroads.json にまとめる。
// 使い方: node scripts/data-build/national-pack.mjs <材料のフォルダ>
import fs from 'node:fs';
const D = process.argv[2] + '/', J = (f) => JSON.parse(fs.readFileSync(D + f, 'utf8')); const lines = J('lines.json'), text = J('text.json'), law = new Map(J('law.json').map((x) => [x.n, x])), rep = J('report.json');
const cos = Math.cos((36 * Math.PI) / 180);
const dp = (p, tol) => { const keep = new Uint8Array(p.length); keep[0] = keep[p.length - 1] = 1; const st = [[0, p.length - 1]]; while (st.length) { const [a, b] = st.pop(); let m = 0, mi = -1; const dx = (p[b][0] - p[a][0]) * cos, dy = p[b][1] - p[a][1], q = dx * dx + dy * dy; for (let i = a + 1; i < b; i++) { const x = (p[i][0] - p[a][0]) * cos, y = p[i][1] - p[a][1], t = q ? Math.max(0, Math.min(1, (x * dx + y * dy) / q)) : 0, d = Math.hypot(x - t * dx, y - t * dy); if (d > m) { m = d; mi = i; } } if (m > tol) { keep[mi] = 1; st.push([a, mi], [mi, b]); } } return p.filter((_, i) => keep[i]); };
const enc = (p) => { let x = 0, y = 0; return p.flatMap((q) => { const a = Math.round(q[0] * 1e4), b = Math.round(q[1] * 1e4), r = [a - x, b - y]; x = a; y = b; return r; }); };
/** 政令の経過地。括弧の中の町名と、県・郡の名は省く */
const via = (l) => { const o = []; let k = ''; for (const s of l) { k = k ? k + '、' + s : s; if ((k.match(/（/g) ?? []).length === (k.match(/）/g) ?? []).length) { o.push(k); k = ''; } } if (k) o.push(k); return o.map((s) => s.replace(/（.*?）/g, '').replace(/^(東京都|北海道|京都府|大阪府|.{2,3}県|同[都道府県])(?=.)/, '').replace(/^(同郡|[^市区町村]{1,5}?郡)(?=.{1,}[町村]$)/, '').trim()).filter((s, i, a) => s && a.indexOf(s) === i); };
/** 起点か終点の近くで、行って戻る線になった所を切る。折り返した先が本当の端なので、そこから先（手前）の短い方を捨てる */
const km = (a, b) => Math.hypot((a[0] - b[0]) * cos, a[1] - b[1]) * 111.2;
const trim = (p, n) => { const at = [0]; for (let i = 1; i < p.length; i++) at.push(at[i - 1] + km(p[i - 1], p[i])); const L = at.at(-1), e = []; let k = 1; for (let d = 0; d <= L; d += 0.3) { while (k < p.length - 1 && at[k] < d) k++; const t = (d - at[k - 1]) / (at[k] - at[k - 1] || 1); e.push([p[k - 1][0] + (p[k][0] - p[k - 1][0]) * t, p[k - 1][1] + (p[k][1] - p[k - 1][1]) * t]); }
  for (let i = 11; i < e.length; i++) { let b = -1, m = 0.15; for (let j = 0; j < i - 10; j++) { const d = km(e[j], e[i]); if (d < m) { m = d; b = j; } } if (b < 0) continue; let c = 0; for (let q = 1; q <= 6; q++) if (e[i + q] && e[b - q] && km(e[i + q], e[b - q]) < 0.3) c++; if (c < 5) continue;
    let tip = b, far = 0; for (let q = b; q <= i; q++) { const d = km(e[q], e[i]); if (d > far) { far = d; tip = q; } } const x = tip * 0.3; if (Math.min(x, L - x) > 45) { console.log(n, '途中の折り返し', x.toFixed(0)); continue; } const r = x < L - x ? p.filter((_, z) => at[z] >= x) : p.filter((_, z) => at[z] <= x); console.log(n, '端を切った', L.toFixed(0) + '→' + (x < L - x ? L - x : x).toFixed(0) + 'km'); return trim(r, n); }
  return p; };
const out = [];
for (const t of [...text].sort((a, b) => a.n - b.n)) { const l = lines[t.n] ?? []; const L = law.get(t.n); const g = l.map((p) => dp(p.length > 1 ? trim(p, t.n) : p, 0.0004)).filter((p) => p.length > 1).map(enc); out.push([t.n, +t.on.replaceAll('-', ''), t.km ?? 0, t.from, t.to, t.say, t.before ?? '', via(L?.via ?? []).join(' '), g, Math.round((rep[t.n]?.sea ?? []).reduce((a, b) => a + b, 0))]); }
fs.writeFileSync('src/data/nroads.json', '[\n' + out.map((x) => JSON.stringify(x)).join(',\n') + '\n]\n'); console.log(out.length, '線なし', out.filter((x) => !x[8].length).map((x) => x[0]).join(), fs.statSync('src/data/nroads.json').size);
