import { useSyncExternalStore } from 'react';
/** 時代を替えたときに、前の時代の終わりから新しい時代の終わりまで、線を年の順に延ばす。id は延ばすたびに増える */
export interface Sweep { id: number; from: number; to: number; ms: number; /** 1872→2053 を一気に通して見る */ film?: boolean }
/** 1本の線が延びきるまでの時間 */
export const TAIL = 900;
/** 通し再生で、実データ(1872〜2025)に割り当てる時間の割合。残りで未来(2026〜2053)を延ばす */
const SPLIT_YEAR = 2025, SPLIT_FRAC = 0.85;
/** その年の線が延びはじめる時刻（延ばしはじめからのミリ秒） */
export function startOf(w: Sweep, year: number): number {
  if (w.film && w.from < SPLIT_YEAR && w.to > SPLIT_YEAR) {
    if (year <= SPLIT_YEAR) return (Math.max(0, year - w.from - 1) / Math.max(1, SPLIT_YEAR - w.from)) * (w.ms * SPLIT_FRAC);
    return w.ms * SPLIT_FRAC + ((year - SPLIT_YEAR) / Math.max(1, w.to - SPLIT_YEAR)) * (w.ms * (1 - SPLIT_FRAC));
  }
  return (Math.max(0, year - w.from - 1) / Math.max(1, w.to - w.from)) * w.ms;
}
/** 経過ミリ秒から、画面に出す年を求める */
function yearAt(w: Sweep, t: number): number {
  if (w.film && w.from < SPLIT_YEAR && w.to > SPLIT_YEAR) {
    const u = Math.max(0, Math.min(1, t / w.ms));
    if (u < SPLIT_FRAC) return Math.min(SPLIT_YEAR, Math.floor(w.from + 1 + (u / SPLIT_FRAC) * (SPLIT_YEAR - w.from)));
    return Math.min(w.to, Math.floor(SPLIT_YEAR + ((u - SPLIT_FRAC) / (1 - SPLIT_FRAC)) * (w.to - SPLIT_YEAR)));
  }
  const f = t / (w.ms + TAIL * 0.5);
  return Math.min(w.to, Math.floor(w.from + 1 + f * (w.to - w.from)));
}
/** 延ばす長さ（年）に合わせた時間 */
export const sweepMs = (years: number) => Math.min(7200, 1300 + years * 40);
export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export interface SweepState { active: boolean; film: boolean; paused: boolean; rate: number; year: number | null; end: boolean; id: number }
const IDLE: SweepState = { active: false, film: false, paused: false, rate: 1, year: null, end: false, id: 0 };

interface Clock { w: Sweep; elapsed: number; last: number; paused: boolean; rate: number; end: boolean; started: boolean }
let clock: Clock | null = null, timer = 0, snap: SweepState = IDLE, prefRate = 1, doneId = 0;
const subs = new Set<() => void>();
const tell = () => subs.forEach((f) => f());

function advance(): number {
  if (!clock) return 0;
  const now = performance.now();
  if (!clock.paused && clock.started) clock.elapsed += Math.min(now - clock.last, 80) * clock.rate;
  clock.last = now;
  return clock.elapsed;
}

function sync() {
  if (!clock) {
    if (snap !== IDLE) { snap = IDLE; tell(); }
    return;
  }
  const t = advance(), w = clock.w, doneAt = w.ms + TAIL + 250, clearAt = doneAt + 600;
  if (t >= clearAt) {
    clearInterval(timer);
    doneId = w.id;
    clock = null;
    snap = IDLE;
    tell();
    return;
  }
  const end = t >= doneAt;
  clock.end = end;
  const year = end ? null : yearAt(w, t);
  if (
    snap.active !== true ||
    snap.film !== !!w.film ||
    snap.paused !== clock.paused ||
    snap.rate !== clock.rate ||
    snap.year !== year ||
    snap.end !== end ||
    snap.id !== w.id
  ) {
    snap = { active: true, film: !!w.film, paused: clock.paused, rate: clock.rate, year, end, id: w.id };
    tell();
  }
}

export function runYears(w: Sweep, hold = false) {
  clearInterval(timer);
  clock = { w, elapsed: 0, last: performance.now(), paused: false, rate: w.film ? prefRate : 1, end: false, started: !hold };
  timer = window.setInterval(sync, 60);
  sync();
}
export function beginSweep(id: number) {
  if (!clock || clock.w.id !== id || clock.started) return;
  clock.started = true;
  clock.elapsed = 0;
  clock.last = performance.now();
  sync();
}
export function stopYears() {
  clearInterval(timer);
  if (clock) doneId = clock.w.id;
  clock = null;
  if (snap !== IDLE) { snap = IDLE; tell(); }
}
export function filmPending(sweep: Sweep | null | undefined, sw: SweepState): boolean {
  return !!sweep?.film && !calm() && !sw.active && doneId !== sweep.id;
}
export function setSweepPaused(paused: boolean) {
  if (!clock || clock.paused === paused) return;
  advance();
  clock.paused = paused;
  clock.last = performance.now();
  sync();
}
export function setSweepRate(rate: number) {
  prefRate = rate;
  if (!clock || !clock.w.film || clock.rate === rate) return;
  advance();
  clock.rate = rate;
  clock.last = performance.now();
  sync();
}
export function getSweepRate(): number { return prefRate; }
export function sweepElapsed(): number { return advance(); }
export function isSweepPaused(): boolean { return !!clock?.paused; }

const sub = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };
export const useSweepState = (): SweepState => useSyncExternalStore(sub, () => snap);
/** parts を渡すと、全体をその数に区切って、粗く進める（重いものを何度も描き直さないため） */
export const useSweepYear = (parts = 0) => useSyncExternalStore(sub, () => {
  if (snap.year === null || !parts || !clock) return snap.year;
  const span = Math.max(1, clock.w.to - clock.w.from), step = Math.max(1, Math.round(span / parts));
  return clock.w.from + Math.floor((snap.year - clock.w.from) / step) * step;
});
