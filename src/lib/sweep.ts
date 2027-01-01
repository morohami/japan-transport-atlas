import { useSyncExternalStore } from 'react';
/** 時代を替えたときに、前の時代の終わりから新しい時代の終わりまで、線を年の順に延ばす。id は延ばすたびに増える */
export interface Sweep { id: number; from: number; to: number; ms: number }
/** 1本の線が延びきるまでの時間 */
export const TAIL = 900;
/** その年の線が延びはじめる時刻（延ばしはじめからのミリ秒） */
export const startOf = (w: Sweep, year: number) => (Math.max(0, year - w.from - 1) / Math.max(1, w.to - w.from)) * w.ms;
/** 延ばす長さ（年）に合わせた時間 */
export const sweepMs = (years: number) => Math.min(7200, 1300 + years * 40);
export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
/** いま画面に出す年。延ばしているあいだだけ数が入る。年のつまみと駅だけが読む */
let shown: number | null = null, span = 1, base = 0, timer = 0; const subs = new Set<() => void>(); const tell = () => subs.forEach((f) => f());
export function runYears(w: Sweep, at: number) { clearInterval(timer); span = w.to - w.from; base = w.from; const tick = () => { const f = (performance.now() - at) / (w.ms + TAIL * 0.5); shown = f >= 1 ? null : Math.min(w.to, Math.floor(w.from + 1 + f * span)); if (f >= 1) clearInterval(timer); tell(); }; timer = window.setInterval(tick, 80); tick(); }
export function stopYears() { clearInterval(timer); if (shown !== null) { shown = null; tell(); } }
const sub = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };
/** parts を渡すと、全体をその数に区切って、粗く進める（重いものを何度も描き直さないため） */
export const useSweepYear = (parts = 0) => useSyncExternalStore(sub, () => { if (shown === null || !parts) return shown; const step = Math.max(1, Math.round(span / parts)); return base + Math.floor((shown - base) / step) * step; });
