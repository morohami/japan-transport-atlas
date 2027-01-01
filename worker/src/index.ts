import { close, EMBED, FAR, known, sure } from './near';
import { pickColumns, readColumns } from './columns';
import { readScenes, sceneAsk } from './talk';
interface Env { AI: { run(model: string, input: unknown): Promise<unknown> }; LIMIT?: { limit(o: { key: string }): Promise<{ success: boolean }> }; ORIGINS: string; /** サイトが書き出す、コラムの一覧 */ COLUMNS: string; MODEL: string; /** 手元で確かめるときだけ。引いた場面も返す */ SHOW?: string }
const Q = 120;
const textOf = (r: unknown) => { const x = r as { response?: unknown; choices?: { message?: { content?: unknown } }[] }; const t = x?.choices?.[0]?.message?.content ?? x?.response; return typeof t === 'string' ? t.trim() : ''; };
export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const origin = req.headers.get('Origin') ?? '', ok = env.ORIGINS.split(',').includes(origin);
    const head = { 'Access-Control-Allow-Origin': ok ? origin : 'null', 'Access-Control-Allow-Methods': 'POST', 'Access-Control-Allow-Headers': 'Content-Type', Vary: 'Origin' };
    const say = (status: number, body: object) => Response.json(body, { status, headers: head });
    if (!ok) return say(403, { e: 'origin' });
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: head });
    if (req.method !== 'POST') return say(405, { e: 'method' });
    const b = (await req.json().catch(() => null)) as { q?: unknown; near?: unknown } | null, q = typeof b?.q === 'string' ? b.q.trim() : '';
    if (!q || q.length > Q) return say(400, { e: 'bad' });
    if (env.LIMIT && !(await env.LIMIT.limit({ key: req.headers.get('CF-Connecting-IP') ?? 'none' })).success) return say(429, { e: 'busy' });
    try {
      const asked = (Array.isArray(b?.near) ? b.near : []).filter((x): x is string => typeof x === 'string').slice(0, 8);
      /* はじめて見るコラムは、問いと一緒に数に変えて覚える。1回が重くならないよう20本までで、残りは次の問いのとき */ const cols = await readColumns(env.COLUMNS), bare = cols.filter((c) => !c.v).sort((x, y) => +asked.includes(y.src) - +asked.includes(x.src)).slice(0, 20), vs = ((await env.AI.run(EMBED, { text: [q, ...bare.map((c) => c.gist)] })) as { data: number[][] }).data, v = vs[0]; bare.forEach((c, i) => { c.v = vs[i + 1]; });
      const col = pickColumns(cols, v, asked), near = asked.filter(known), { list: got, top } = close(v, near), l = [...col.list, ...got.map((x) => x.s)];
      if (!col.list.length && (!top.length || top[0].c < FAR)) return say(200, { a: '', scenes: [], ...(env.SHOW ? { top: top.map((x) => [x.s.key, x.c]) } : {}) });
      const r = await env.AI.run(env.MODEL, { messages: sceneAsk(l, q), max_completion_tokens: 160, temperature: 0, chat_template_kwargs: { enable_thinking: false } }), u = (r as { usage?: { prompt_tokens?: number; completion_tokens?: number } })?.usage;
      console.log('tokens', u?.prompt_tokens, u?.completion_tokens); /* 質問の中身は残さない */
      const o = readScenes(l, textOf(r), q), loose = !o.scenes.length && !!sure(top);
      return say(200, { ...(loose ? { a: '', scenes: top.slice(0, sure(top)).map((x) => x.s.key), loose } : o), ...(env.SHOW ? { cols: col.top, top: got.map((x) => [x.s.key, +x.m.toFixed(3)]), raw: textOf(r), used: [u?.prompt_tokens, u?.completion_tokens] } : {}) });
    } catch (e) {
      console.error(e); /* 1日の無料分を使い切ると、ここに来る。朝9時に戻る */
      return say(503, { e: /neuron|allocation|4006|3036/i.test(String(e)) ? 'closed' : 'down' });
    }
  },
};
