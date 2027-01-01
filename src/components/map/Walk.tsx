import { useLayoutEffect, useRef } from 'react';
import { calm } from '../../lib/sweep';
/** 歩いた線。進んだ分だけ、いまの先から延びる。戻ったときは縮む */
function Leg({ d, className, full }: { d: string; className: string; /** 最初に出すときも、はじめから延ばす */ full: boolean }) {
  const ref = useRef<SVGPathElement>(null), was = useRef(full ? 0 : -1);
  useLayoutEffect(() => { const e = ref.current!, n = e.getTotalLength(), a = was.current; was.current = n; if (a < 0 || n <= a || calm() || document.hidden) return; const run = e.animate([{ strokeDasharray: `${n} ${n}`, strokeDashoffset: n - a }, { strokeDasharray: `${n} ${n}`, strokeDashoffset: 0 }], { duration: Math.min(1100, 350 + (n - a) * 30), easing: 'cubic-bezier(.35,.25,.4,1)' }); return () => run.cancel(); }, [d]);
  return <path ref={ref} className={className} d={d} />;
}
export const Walk = ({ d, className }: { d: string; className: string }) => <>{d.split(/(?=M)/).filter(Boolean).map((p, i) => <Leg key={i} d={p} className={className} full />)}</>;
/** 出たときに一度だけ、端から延びる線。破線は、実線のまま延ばしてから破線に替える */
export function Grown({ d, className }: { d: string; className: string }) { const ref = useRef<SVGPathElement>(null); useLayoutEffect(() => { const e = ref.current!; if (calm() || document.hidden) return; const n = e.getTotalLength(); const run = e.animate([{ strokeDasharray: `${n} ${n}`, strokeDashoffset: n }, { strokeDasharray: `${n} ${n}`, strokeDashoffset: 0 }], { duration: 1100, easing: 'cubic-bezier(.35,.25,.4,1)' }); return () => run.cancel(); }, []); return <path ref={ref} className={className} d={d} />; }
