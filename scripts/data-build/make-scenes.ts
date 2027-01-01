/** 場面の文の、意味の近さの表を作る。変わった場面だけを作り直す。
 *  scenes.bin＝場面ごとに1024の数。says.bin＝文ごとに1024の正負（はじめの4096バイトは、全体の平均）。scenes.list.json＝場面の名前、文の印、文の数
 *  先に worker フォルダで npx wrangler dev src/embed.ts --port 8792 を動かしておく。npx tsx scripts/data-build/make-scenes.ts */
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { gist, inked, says, scenes } from '../../src/lib/scenes';
const DIM = 1024, ROW = DIM / 8, HEAD = DIM * 4, B = 'worker/src/scenes.bin', P = 'worker/src/says.bin', L = 'worker/src/scenes.list.json', hash = (s: string) => createHash('sha1').update(s).digest('hex').slice(0, 10);
const old = new Map<string, { v: Int8Array; p: Uint8Array }>(); let mean: Float32Array | undefined;
if (existsSync(L) && existsSync(P) && readFileSync(P).length > HEAD) { const b = new Int8Array(readFileSync(B)), p = new Uint8Array(readFileSync(P)); mean = new Float32Array(p.slice(0, HEAD).buffer); let at = HEAD; (JSON.parse(readFileSync(L, 'utf8')) as [string, string, number][]).forEach(([, h, n], i) => { old.set(h, { v: b.slice(i * DIM, (i + 1) * DIM), p: p.slice(at, at + n * ROW) }); at += n * ROW; }); }
const all = scenes.map((s) => ({ key: s.key, h: hash(inked(s)), text: gist(s), says: says(s) })), need = all.filter((x) => !old.has(x.h)); console.log(`${all.length}場面のうち、作るのは${need.length}`);
/** 長さ1にそろえた数 */ const embed = async (text: string[]): Promise<number[][]> => { const out: number[][] = []; for (let i = 0; i < text.length; i += 100) { const part = text.slice(i, i + 100), r = await fetch(process.env.EMBED_URL ?? 'http://localhost:8792/', { method: 'POST', body: JSON.stringify({ text: part }) }); if (!r.ok) throw new Error(`${r.status} ${(await r.text()).slice(0, 300)}`); const { data } = (await r.json()) as { data: number[][] }; if (data.length !== part.length || data[0].length !== DIM) throw new Error('数が合わない'); out.push(...data.map((v) => { const m = Math.hypot(...v); return v.map((x) => x / m); })); } return out; };
const whole = await embed(need.map((x) => x.text)), each = await embed(need.flatMap((x) => x.says));
if (!mean) { const m = (mean = new Float32Array(DIM)); for (const v of each) v.forEach((x, i) => { m[i] += x / each.length; }); }
let n = 0; need.forEach((x, i) => { const m = Math.max(...whole[i].map(Math.abs)), p = new Uint8Array(x.says.length * ROW); x.says.forEach((_, j) => each[n++].forEach((v, d) => { if (v > mean![d]) p[j * ROW + (d >> 3)] |= 1 << (d & 7); })); old.set(x.h, { v: Int8Array.from(whole[i], (v) => Math.round((v / m) * 127)), p }); });
writeFileSync(B, Buffer.concat(all.map((x) => Buffer.from(old.get(x.h)!.v)))); writeFileSync(P, Buffer.concat([Buffer.from(mean.buffer), ...all.map((x) => Buffer.from(old.get(x.h)!.p))])); writeFileSync(L, JSON.stringify(all.map((x) => [x.key, x.h, x.says.length])) + '\n'); console.log('できた。文は', all.reduce((a, x) => a + x.says.length, 0)); process.exit(0);
