import { Pause, Play, TrainTrack } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { eraEnd, moments, totals, YEAR0, YEAR1, type Net } from '../../lib/net';
import { dayText, growth, yearMs, type GrowChain } from '../../lib/grow';
import { useStore } from '../../lib/store';
import { useSweepYear } from '../../lib/sweep';
const pc = (y: number) => ((y - YEAR0) / (YEAR1 - YEAR0)) * 100; const zones: [number, number, string][] = [[YEAR0, 1945, '明治〜戦前'], [1945, 1988, '高度成長期'], [1988, 2019, '平成'], [2019, YEAR1, '現代']];
/** 年を動かすと、線路・駅・高速道路がその年の姿になる */
export function YearBar({ net }: { net: Net | null }) {
  const { s, d } = useStore(); const [play, setPlay] = useState(false); const [fast, setFast] = useState(false); const y = s.year; const big = (v: number) => moments.some((m) => m[0] === v); const ms = (v: number) => yearMs(net, v, big(v)) / (fast ? 2.5 : 1);
  /* 時代を替えた直後は、線が延びるのに合わせて年も進む */ const see = useSweepYear() ?? y; const t = useMemo(() => (net ? totals(net, see) : null), [net, see]); const last = moments.filter((m) => m[0] <= see).at(-1)!;
  useEffect(() => { if (!play) return; if (y >= YEAR1) { setPlay(false); return; } const id = setTimeout(() => d({ t: 'year', year: y + 1, ms: ms(y + 1) }), s.grow || 60); return () => clearTimeout(id); }, [play, y, d, fast, net]); // eslint-disable-line
  return <section className="yearbar" aria-label="年を動かす">
    <button className="yb-play" onClick={() => { if (!play && y >= YEAR1) d({ t: 'year', year: YEAR0, ms: ms(YEAR0) }); setPlay(!play); }} aria-label={play ? '止める' : '1年ずつ進める'}>{play ? <Pause size={20} /> : <Play size={20} />}</button>
    <button className="yb-fast" aria-pressed={fast} onClick={() => setFast(!fast)} aria-label="速く進める">速く</button>
    <output className="yb-year">{see}<small>年</small></output>
    <p className="yb-say"><span><b>{last[0] === see ? '' : `${last[0]}年 `}</b>{last[1]}</span></p>
    <dl className="yb-sum">{t ? <><div><dt>鉄道</dt><dd>{(Math.round((t.rail + t.shin) / 50) * 50).toLocaleString()}<small>km</small></dd></div><div className={t.road < 1 ? 'zero' : ''}><dt>高速道路</dt><dd>{(Math.round(t.road / 50) * 50).toLocaleString()}<small>km</small></dd></div><div><dt>駅</dt><dd>{t.sta.toLocaleString()}</dd></div></> : <div><dt>鉄道網</dt><dd className="wait">読み込み中</dd></div>}</dl>
    <div className="yb-track"><div className="yb-zones" aria-hidden>{zones.map(([a, b, l]) => <i key={l} style={{ left: pc(a) + '%', width: pc(b) - pc(a) + '%' }} className={eraEnd[s.era] === b ? 'on' : ''}><span>{l}</span></i>)}{moments.map((m) => <u key={m[0]} style={{ left: pc(m[0]) + '%' }} />)}</div><input type="range" min={YEAR0} max={YEAR1} value={see} aria-label="年" aria-valuetext={`${y}年`} onChange={(e) => { setPlay(false); const n = +e.target.value; d({ t: 'year', year: n, ms: n === y + 1 ? ms(n) : 0 }); }} /></div>
  </section>;
}

/** 長く延びた順に4本。高速道路のように端の名前がない線は、同じ道の区間を1行にまとめる */
const lines = (l: readonly GrowChain[]) => { const m = new Map<string, GrowChain>(); for (const c of l) { const k = c.line + c.from + c.to + c.day, o = m.get(k); m.set(k, o ? { ...o, km: o.km + c.km } : c); } return [...m.values()].sort((a, b) => b.km - a.km).slice(0, 4).sort((a, b) => (a.day ?? 999) - (b.day ?? 999)); };
/** その年に延びた線。「道」と同じ形の小窓。行の数が変わっても、窓の高さは変えない */
export function GrewBox({ net, open, onOpen }: { net: Net | null; open: boolean; onOpen: (v: boolean) => void }) {
  const { s } = useStore(); const y = s.year; const grew = useMemo(() => (net ? lines(growth(net, y).chains) : []), [net, y]);
  return <section className={`layers grew${open ? '' : ' shut'}`} aria-label="延びた線"><button className="layers-h" aria-expanded={open} onClick={() => onOpen(!open)}><TrainTrack size={15} />{y}年に延びた線</button>
    {open && <div className="grew-b">{grew.length ? <ol>{grew.map((c) => <li key={c.line + c.from + c.to + c.day}><b>{c.line}</b><time>{c.day !== undefined ? dayText(c.day) : ''}</time><span>{c.from ? `${c.from}→${c.to}` : `${Math.round(c.km)}km`}</span></li>)}</ol> : <p>{net ? 'この年は、延びた線がない。' : '読み込み中'}</p>}</div>}
  </section>;
}
