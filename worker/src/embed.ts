/** 場面の文を、意味の近さの数に変える。手元で表（scenes.bin）を作るときだけ動かし、公開はしない。scripts/data-build/make-scenes.ts から呼ぶ */
import { EMBED } from './near';
export default { async fetch(req: Request, env: { AI: { run(m: string, i: unknown): Promise<unknown> } }): Promise<Response> { const { text } = (await req.json()) as { text: string[] }; return Response.json(await env.AI.run(EMBED, { text })); } };
