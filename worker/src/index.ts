import { close, EMBED, FAR, known, sure } from './near';
import { readScenes, sceneAsk } from './talk';
interface Env { AI: { run(model: string, input: unknown): Promise<unknown> }; LIMIT?: { limit(o: { key: string }): Promise<{ success: boolean }> }; ORIGINS: string; MODEL: string; /** 手元で確かめるときだけ。引いた場面も返す */ SHOW?: string }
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
      const v = ((await env.AI.run(EMBED, { text: [q] })) as { data: number[][] }).data[0], near = (Array.isArray(b?.near) ? b.near : []).filter((x): x is string => typeof x === 'string' && known(x)), got = close(v, near), l = got.map((x) => x.s);
      if (!got.length || got[0].c < FAR) return say(200, { a: '', scenes: [], ...(env.SHOW ? { top: got.slice(0, 3).map((x) => [x.s.key, x.c]) } : {}) });
      const r = await env.AI.run(env.MODEL, { messages: sceneAsk(l, q), max_completion_tokens: 160, temperature: 0, chat_template_kwargs: { enable_thinking: false } }), u = (r as { usage?: { prompt_tokens?: number; completion_tokens?: number } })?.usage;
      console.log('tokens', u?.prompt_tokens, u?.completion_tokens); /* 質問の中身は残さない */
      const o = readScenes(l, textOf(r)), loose = !o.scenes.length && sure(got);
      return say(200, { ...(loose ? { a: '', scenes: got.slice(0, sure(got) === 1 ? 1 : 2).map((x) => x.s.key), loose } : o), ...(env.SHOW ? { top: got.map((x) => [x.s.key, +x.c.toFixed(3)]), raw: textOf(r), used: [u?.prompt_tokens, u?.completion_tokens] } : {}) });
    } catch (e) {
      console.error(e); /* 1日の無料分を使い切ると、ここに来る。朝9時に戻る */
      return say(503, { e: /neuron|allocation|4006|3036/i.test(String(e)) ? 'closed' : 'down' });
    }
  },
};
