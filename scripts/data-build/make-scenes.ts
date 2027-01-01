/** 場面の文の、意味の近さの表を作る（worker/src/scenes.bin と scenes.list.json）。変わった文だけを作り直す。
 *  先に worker フォルダで `npx wrangler dev src/embed.ts --port 8792` を動かしておく。`npx tsx scripts/data-build/make-scenes.ts` */
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { gist, scenes } from '../../src/lib/scenes';
const DIM = 1024, B = 'worker/src/scenes.bin', L = 'worker/src/scenes.list.json', hash = (s: string) => createHash('sha1').update(s).digest('hex').slice(0, 10), old = new Map<string, Int8Array>();
if (existsSync(L)) { const b = new Int8Array(readFileSync(B)); (JSON.parse(readFileSync(L, 'utf8')) as [string, string][]).forEach(([, h], i) => { if (b.length >= (i + 1) * DIM) old.set(h, b.slice(i * DIM, (i + 1) * DIM)); }); }
const all = scenes.map((s) => ({ key: s.key, text: gist(s), h: hash(gist(s)) })), need = all.filter((x) => !old.has(x.h)); console.log(`${all.length}場面のうち、作るのは${need.length}`);
for (let i = 0; i < need.length; i += 50) { const part = need.slice(i, i + 50), r = await fetch(process.env.EMBED_URL ?? 'http://localhost:8792/', { method: 'POST', body: JSON.stringify({ text: part.map((x) => x.text) }) }); if (!r.ok) throw new Error(`${r.status} ${(await r.text()).slice(0, 300)}`); const { data } = (await r.json()) as { data: number[][] }; if (data.length !== part.length || data[0].length !== DIM) throw new Error('数が合わない'); part.forEach((x, j) => { const m = Math.max(...data[j].map(Math.abs)); old.set(x.h, Int8Array.from(data[j], (v) => Math.round((v / m) * 127))); }); }
const out = new Int8Array(all.length * DIM); all.forEach((x, i) => out.set(old.get(x.h)!, i * DIM)); writeFileSync(B, out); writeFileSync(L, JSON.stringify(all.map((x) => [x.key, x.h])) + '\n'); console.log('できた', out.length); process.exit(0);
