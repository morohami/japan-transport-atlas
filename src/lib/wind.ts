import { useEffect, useLayoutEffect, useRef, type RefObject } from 'react';
import { calm } from './sweep';
/** 縦の年表を送ると、いまの段が替わる。段には data-wd、いちばん下には余白の .wd-pad を置く。板の上から3割あまりの高さに来た段が、いまの段。lead は、段を呼んだときに止める高さ（板の高さに対する割合） */
export function useWind(box: RefObject<HTMLElement | null>, key: string, step: number, turn: (n: number) => void, { lead = 0.14, off = false }: { lead?: number; /** 横で話を読んでいて、板を出さないとき */ off?: boolean } = {}) {
  const hold = useRef(0), rel = useRef(0);
  const gauge = () => {
    const e = box.current!, r = e.getBoundingClientRect(), h = r.height, now = e.scrollTop, pad = e.querySelector<HTMLElement>('.wd-pad')!; const at = [...e.querySelectorAll('[data-wd]')].map((l) => l.getBoundingClientRect().top - r.top + now); const from = [0];
    at.forEach((y, i) => { if (i) from.push(Math.max(from[i - 1] + 90, y < h * 0.7 ? y / 2 : y - h * 0.35)); }); const need = at.length > 1 ? Math.max(0, Math.ceil(from[from.length - 1] + 40 + h - (e.scrollHeight - pad.offsetHeight))) : 0; if (Math.abs(need - pad.offsetHeight) > 1) pad.style.height = need + 'px';
    return { e, h, at, now, n: from.findLastIndex((y) => y <= now + 1), to: (i: number) => (i ? Math.max(from[i] + 2, Math.min(at[i] - h * lead, (from[i + 1] ?? Infinity) - 4)) : 0) };
  };
  const wind = () => { if (off || performance.now() < hold.current) return; const { h, n, at, now } = gauge(); if (!h) return; rel.current = now - at[n]; if (n !== step) turn(n); };
  /** 段を呼ぶ。遠い段へは、送らずに飛ぶ */
  const go = (n: number) => { if (!off && box.current) { const q = gauge(), near = Math.abs(n - step) < 3 && !calm(); const top = q.to(n); rel.current = top - q.at[n]; hold.current = performance.now() + (near ? 900 : 200); q.e.scrollTo({ top, behavior: near ? 'smooth' : 'auto' }); } if (n !== step) turn(n); };
  /** force は、段の頭へ。そうでなければ、絵が読みこまれて上の高さが変わっても、いまの段の同じ所に留める */
  const set = (force: boolean) => { if (off || !box.current) return; const q = gauge(); if (!q.h) return; const top = force ? q.to(step) : q.at[step] + rel.current; if (force) rel.current = top - q.at[step]; if (Math.abs(top - q.now) > 1) { hold.current = performance.now() + 200; q.e.scrollTop = top; } }; const fresh = useRef(set); fresh.current = set;
  /* 開いたときは、前に見ていた段から。板の大きさが変わったときも、段に合わせ直す */
  useLayoutEffect(() => { fresh.current(true); const t = setTimeout(() => { if (performance.now() > hold.current) fresh.current(false); }, 380); return () => clearTimeout(t); }, [key, off]);
  useEffect(() => { const e = box.current; if (!e) return; const o = new ResizeObserver(() => { if (performance.now() > hold.current) fresh.current(false); }); o.observe(e); const l = e.querySelector('[data-wd-all]') ?? e.querySelector('[data-wd]')?.parentElement; if (l) o.observe(l); return () => o.disconnect(); }, [key, off]); // eslint-disable-line
  /* 板にさわったら、すぐ送りに合わせる。地図の上のホイールは、地図の拡大・縮小のまま */
  useEffect(() => { const e = box.current; if (!e) return; const free = () => { hold.current = 0; }; e.addEventListener('wheel', free, { passive: true }); e.addEventListener('touchmove', free, { passive: true }); return () => { e.removeEventListener('wheel', free); e.removeEventListener('touchmove', free); }; }, [key, off]); // eslint-disable-line
  return { wind, go };
}
