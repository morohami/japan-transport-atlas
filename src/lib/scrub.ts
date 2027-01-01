import { useEffect, useRef } from 'react';
import { calm } from './sweep';
/** スクロールの位置。i は場面、p はその場面の中でどこまで来たか（0〜1） */
const at = { i: 0, p: 0 }; export const setAt = (i: number, p: number) => { at.i = i; at.p = p; };
const aim = (i: number) => (at.i === i ? at.p : at.i > i ? 1 : 0);
/** 場面 i の進みぐあいを、なめらかに追いかける */
export function useScrub(i: number, f: (v: number) => void) {
  const ref = useRef(f); ref.current = f;
  useEffect(() => { let raf = 0, v = aim(i), t0 = 0; ref.current(v); const tick = (t: number) => { const to = aim(i), d = to - v; if (d) { v = calm() || Math.abs(d) < 0.0008 ? to : v + d * (1 - Math.exp(-Math.min(60, t - t0) / 110)); ref.current(v); } t0 = t; raf = requestAnimationFrame(tick); }; raf = requestAnimationFrame(tick); return () => cancelAnimationFrame(raf); }, [i]);
}
/** はじめと終わりに、止まっている間をとる */
export const ease = (v: number, a = 0.12, b = 0.9) => Math.max(0, Math.min(1, (v - a) / (b - a)));
/** いくつかの区間を続けて進むとき、いまの区間と、その中の進み */
export const legAt = (ws: readonly number[], v: number): [number, number] => { const sum = ws.reduce((a, b) => a + b, 0); let x = Math.min(0.99999, v) * sum, i = 0; while (i < ws.length - 1 && x > ws[i]) x -= ws[i++]; return [i, Math.min(1, x / ws[i])]; };
/** 一覧の札で、くり返し走らせる時計。on のあいだ 0〜1 を ms かけて進み、少し止まって戻る */
export function useLoop(on: boolean, ms: number, f: (v: number) => void) {
  const ref = useRef(f); ref.current = f;
  useEffect(() => { if (!on || calm()) { ref.current(1); return; } let raf = 0, t0 = 0; const tick = (t: number) => { t0 ||= t; ref.current(Math.min(1, ((t - t0) % (ms + 900)) / ms)); raf = requestAnimationFrame(tick); }; raf = requestAnimationFrame(tick); return () => cancelAnimationFrame(raf); }, [on, ms]);
}
