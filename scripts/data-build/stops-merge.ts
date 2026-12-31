/* 照合の作業結果（番号つき result-*.json）を、一覧の名前で引ける stop-checks.json にまとめる。使い方: npx tsx scripts/data-build/stops-merge.ts <フォルダ> */
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'; import { netData } from '../../src/lib/net';
const net = await netData(); const all = JSON.parse(readFileSync(new URL('stops-wiki.json', import.meta.url), 'utf8')) as { n: string; s: [number, string][] }[]; const f = new URL('stop-checks.json', import.meta.url); const out: Record<string, unknown> = existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')) : {}; const dir = process.argv[2];
for (const g of readdirSync(dir).filter((x) => /^result-.*\.json$/.test(x))) for (const [i, c] of Object.entries(JSON.parse(readFileSync(`${dir}/${g}`, 'utf8')))) { const l = all[+i]; if (!l) continue; out[`${l.n}|${net.stations[l.s[0][0]].name}|${net.stations[l.s[l.s.length - 1][0]].name}`] = c; }
writeFileSync(f, JSON.stringify(out, null, 1)); console.log(Object.keys(out).length, '本');
