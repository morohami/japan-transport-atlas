import { useEffect, useState } from 'react';
import { A1 } from './A1';
import { A2 } from './A2';
import { A3 } from './A3';
import { A4 } from './A4';
import './an.css';
const list = [['地図がメニュー', A1], ['重ねた地図', A2], ['絵巻', A3], ['絵のタイル', A4]] as const;
const read = () => { const n = +(location.hash.match(/an-?(\d)/)?.[1] ?? 1); return n >= 1 && n <= 4 ? n : 1; };
/** 目次の案を見くらべる。上の小さな札で切り替える（見本だけのもの） */
export function IndexView() {
  const [n, set] = useState(read); useEffect(() => { const f = () => set(read()); addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); }, []); const V = list[n - 1][1];
  return <div className="an"><V key={n} /><div className="an-sw" role="group" aria-label="案を切り替える">{list.map(([t], i) => <button key={t} aria-pressed={n === i + 1} onClick={() => { history.replaceState(history.state, '', `#an${i + 1}`); set(i + 1); }}><b>案{i + 1}</b><span>{t}</span></button>)}</div></div>;
}
