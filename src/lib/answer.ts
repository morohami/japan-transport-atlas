/** 中継（worker/）の場所。決まっていなければ、AIの答えは出さない */
const url = import.meta.env.VITE_ANSWER_URL as string | undefined; export const hasAi = !!url;
export interface Reply { /** 一文の答え。場面だけのこともある */ a: string; /** 場面の一覧（scenes.ts）の名前 */ scenes: string[]; /** ぴったりの答えはなく、近い場面だけ */ loose?: boolean; /** 混んでいるか止まっていて、答えられなかった */ shut?: boolean }
const sorry: Record<string, string> = { busy: 'いま混み合っています。1分ほどしてから、もう一度押してください。', closed: '今日の分は終わりました。朝9時から、また使えます。' }; const told = new Map<string, Reply>(); const shut = (e?: string): Reply => ({ a: sorry[e ?? ''] ?? '答えを受け取れませんでした。もう一度押してください。', scenes: [], shut: true });
/** AIに、問いに合う場面を選ばせる。押されたときだけ、質問を送る。見せる文も線も、教材のものだけ */
export async function askAi(q: string, near: string[]): Promise<Reply> {
  const k = q.trim().slice(0, 120), old = told.get(k); if (old) return old;
  try { const [{ sceneByKey }, { columnScenes }, r] = await Promise.all([import('./scenes'), import('./columns'), fetch(url!, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ q: k, near }), signal: AbortSignal.timeout(30000) })]), b = (await r.json()) as { a?: string; scenes?: string[]; loose?: boolean; e?: string }; if (!b.scenes) return shut(b.e); const v: Reply = { a: b.a ?? '', scenes: b.scenes.filter((k) => sceneByKey.has(k) || columnScenes.has(k)), loose: b.loose }; if (!v.scenes.length) v.a = 'この地図には、合う場面がありませんでした。'; told.set(k, v); return v; }
  catch { return shut(); }
}
