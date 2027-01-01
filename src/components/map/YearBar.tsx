import { Pause, Play, Square, TrainTrack } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { future } from '../../data/future';
import { eraEnd, eraOfYear, moments, totals, YEAR0, YEAR1, YEARX, type Net } from '../../lib/net';
import { dayText, growth, yearMs, type GrowChain } from '../../lib/grow';
import { nroadData } from '../../lib/nroads';
import { tales } from '../../data/tale';
import { beatOf, telling, useStore } from '../../lib/store';
import { filmPending, getSweepRate, setSweepPaused, setSweepRate, stopYears, useSweepState } from '../../lib/sweep';
const pc = (y: number) => ((y - YEAR0) / (YEARX - YEAR0)) * 100; const zones: [number, number, string][] = [[YEAR0, 1945, '明治〜戦前'], [1945, 1988, '高度成長期'], [1988, 2019, '平成'], [2019, YEAR1, '現代'], [YEAR1, YEARX, '未来']];
/** 年を動かすと、線路・駅・高速道路がその年の姿になる */
export function YearBar({ net }: { net: Net | null }) {
  const { s, d } = useStore(), tale = telling(s) ? s.tale : null, taleSteps = tales[s.taleId].steps; const [play, setPlay] = useState(false); const [fast, setFast] = useState(() => getSweepRate() > 1); const y = s.year; /** 物語で年を進める場面では、その年で止まる */ const stop = beatOf(s.story)?.do.find((x) => x.k === 'year'), goal = stop?.k === 'year' ? stop.year : tale !== null ? taleSteps.find((x, i) => i > tale! && x.year !== undefined && x.year > (taleSteps[tale!].year ?? 0))?.year ?? YEAR1 : YEARX; const big = (v: number) => moments.some((m) => m[0] === v); const ms = (v: number) => yearMs(net, v, big(v)) / (fast ? 2.5 : 1);
  /* 時代を替えた直後や通し再生では、線が延びるのに合わせて年も進む */ const sw = useSweepState(), pending = filmPending(s.sweep, sw), filmOn = (sw.active && sw.film && !sw.end) || pending;
  const see = sw.year ?? (pending ? YEAR0 : y), seeEra = eraOfYear(see);
  const t = useMemo(() => (net ? totals(net, see) : null), [net, see]); const last = moments.filter((m) => m[0] <= see).at(-1)!;
  /* 話を読んでいるあいだの▶は、次の段の年で止まる */ const pace = tale === null ? 60 : Math.min(450, 4200 / Math.max(1, goal - (taleSteps[tale].year ?? y))); useEffect(() => { if (tale !== null) setPlay(false); }, [tale]);
  useEffect(() => { if (!play) return; if (y >= goal) { setPlay(false); return; } /* 話の中で何十年も進むときは、線の延びを待たずに6秒ほどで着く */ const cap = tale === null ? Infinity : Math.max(pace, 6000 / Math.max(1, goal - (taleSteps[tale].year ?? y))); const id = setTimeout(() => d({ t: 'year', year: y + 1, ms: Math.min(ms(y + 1), cap) }), Math.min(s.grow || pace, cap)); return () => clearTimeout(id); }, [play, y, d, fast, net, goal]); // eslint-disable-line
  const playing = filmOn ? !sw.paused : play;
  const onPlay = () => {
    if (filmOn) { if (!pending) setSweepPaused(!sw.paused); return; }
    if (!play && y >= YEARX) d({ t: 'year', year: YEAR0, ms: ms(YEAR0) });
    setPlay(!play);
  };
  const onFast = () => { const next = !fast; setFast(next); setSweepRate(next ? 2 : 1); };
  const onFilm = () => {
    setPlay(false);
    if (filmOn) { stopYears(); d({ t: 'year', year: see }); return; }
    d({ t: 'film' });
  };
  const railKm = t ? Math.round((t.rail + t.shin + future.reduce((v, f) => v + (f.year <= see ? f.km : 0), 0)) / 50) * 50 : 0;
  const roadKm = t ? Math.round(t.road / 50) * 50 : 0;
  return <section className={`yearbar${filmOn ? ' yb-film-on' : ''}`} aria-label="年を動かす">
    <div className="yb-ctl">
      <button className="yb-play" onClick={onPlay} aria-label={filmOn ? (sw.paused ? '再開' : '一時停止') : play ? '止める' : '1年ずつ進める'}>{playing ? <Pause size={20} /> : <Play size={20} />}</button>
      <button className="yb-fast" aria-pressed={fast} onClick={onFast} aria-label="速く進める">速く</button>
      {!s.story && tale === null && <button className="yb-film" aria-pressed={filmOn} onPointerEnter={() => nroadData().catch(() => {})} onClick={onFilm} title="1872年から2053年まで一気に延ばす">{filmOn ? <><Square size={11} />止める</> : 'タイムラプス'}</button>}
    </div>
    <output className="yb-year">{see}<small>年</small></output>
    <p className="yb-say"><span key={last[0]} className="yb-note"><b>{last[0] === see ? '' : `${last[0]}年 `}</b>{last[1]}</span></p>
    <dl className="yb-sum">{t ? <><div><dt>鉄道</dt><dd>{railKm.toLocaleString()}<small>km</small></dd></div><div className={t.road < 1 ? 'zero' : ''}><dt>高速道路</dt><dd>{roadKm.toLocaleString()}<small>km</small></dd></div><div><dt>駅</dt><dd>{t.sta.toLocaleString()}</dd></div></> : <div><dt>鉄道網</dt><dd className="wait">読み込み中</dd></div>}</dl>
    <div className="yb-track"><div className="yb-zones" aria-hidden>{zones.map(([a, b, l]) => <i key={l} style={{ left: pc(a) + '%', width: pc(b) - pc(a) + '%' }} className={eraEnd[seeEra] === b ? 'on' : ''}><span>{l}</span></i>)}{moments.map((m) => <u key={m[0]} style={{ left: pc(m[0]) + '%' }} />)}</div>{goal < YEARX && tale === null && <em className="yb-goal" style={{ left: pc(goal) + '%' }} />}<input type="range" min={YEAR0} max={YEARX} value={see} aria-label="年" aria-valuetext={`${see}年`} onChange={(e) => { setPlay(false); if (sw.active) stopYears(); const n = Math.min(tale === null ? goal : YEAR1, +e.target.value); d({ t: 'year', year: n, ms: n === y + 1 && !sw.active ? ms(n) : 0 }); }} /></div>
  </section>;
}

/** その年に延びた線。線ごとに1行。to から先は、その線がいちばん長かったときの長さ */
interface Row { key: string; line: string; when: string; from: string; to: string; /** 前の年まで・この年まで・全部の長さ(km) */ was: number; now: number; all: number; route?: string }
const sums = new WeakMap<Net, Map<string, Float64Array>>();
/** 線ごとの、年ごとの長さ */
function byYear(net: Net) { let m = sums.get(net); if (m) return m; m = new Map(); for (const s of net.segs) { if (s.kind === 3) continue; const k = s.line + (s.kind === 1 ? '|s' : s.kind === 4 ? '|r' : ''); let a = m.get(k); if (!a) m.set(k, (a = new Float64Array(YEAR1 - YEAR0 + 1))); for (let y = Math.max(s.y, YEAR0); y <= YEAR1 && y < s.e; y++) a[y - YEAR0] += s.km; } sums.set(net, m); return m; }
/** 長く延びた順に4本 */
function grown(net: Net, y: number): Row[] {
  const m = new Map<string, GrowChain[]>(); for (const c of growth(net, y).chains) { if (c.kind === 3) continue; const k = c.line + (c.kind === 1 ? '|s' : c.kind === 4 ? '|r' : ''), a = m.get(k); if (a) a.push(c); else m.set(k, [c]); }
  return [...m].map(([k, l]) => ({ k, l: [...l].sort((a, b) => b.km - a.km), km: l.reduce((v, c) => v + c.km, 0) })).sort((a, b) => b.km - a.km).slice(0, 4).sort((a, b) => (a.l[0].day ?? 999) - (b.l[0].day ?? 999)).map(({ k, l, km }) => { const c = l[0], t = byYear(net).get(k)!, now = t[y - YEAR0] || km; return { key: k, line: c.line, when: c.day === undefined ? '' : `${dayText(c.day)} 開業`, from: c.from, to: c.to, was: Math.max(0, now - km), now, all: Math.max(now, ...t.subarray(y - YEAR0)) }; });
}
/** これから延びる線 */
function coming(net: Net, y: number): Row[] {
  const sum = (l: string) => future.filter((f) => f.line === l); return future.map((f) => { const t = byYear(net).get(f.line + '|s')?.[YEAR1 - YEAR0] ?? 0, l = sum(f.line), now = t + l.reduce((v, x) => v + (x.year <= y ? x.km : 0), 0); return { key: f.id, route: f.id, line: f.line, when: f.when, from: f.from, to: f.to, was: now - (f.year <= y ? f.km : 0), now, all: t + l.reduce((v, x) => v + x.km, 0) }; });
}
const km = (v: number) => Math.round(v).toLocaleString();
/** 「道」と同じ形の小窓。棒は線の全体、黄色はこの年に延びた分。行の数が変わっても、窓の高さは変えない */
export function GrewBox({ net, open, onOpen }: { net: Net | null; open: boolean; onOpen: (v: boolean) => void }) {
  const { s, d } = useStore(); const sw = useSweepState(); const pending = filmPending(s.sweep, sw); const y = sw.year ?? (pending ? YEAR0 : s.year), soon = (sw.year !== null ? eraOfYear(sw.year) : pending ? 3 : s.era) === 7; const rows = useMemo(() => (!net ? [] : soon ? coming(net, y) : grown(net, y)), [net, y, soon]);
  const body = (r: Row) => <><p><b>{r.line}</b><time>{r.when}</time></p><p><span>{r.from ? `${r.from}→${r.to}` : `この年に${km(r.now - r.was)}km`}</span><em>{soon ? <s>{y}年</s> : 'いま'}<strong>{km(r.now)}</strong>／全線{km(r.all)}km</em></p><i aria-hidden><u style={{ width: `${(r.now / r.all) * 100}%` }} /><u className="new" style={{ left: `${(r.was / r.all) * 100}%`, width: `${((r.now - r.was) / r.all) * 100}%` }} /></i></>;
  return <section className={`layers grew${open ? '' : ' shut'}`} aria-label={soon ? 'これから延びる線' : '延びた線'}><button className="layers-h" aria-expanded={open} onClick={() => onOpen(!open)}><TrainTrack size={15} />{soon ? 'これから延びる線' : `${y}年に延びた線`}</button>
    {open && <div className="grew-b">{rows.length ? <ol>{rows.map((r) => <li key={r.key}>{r.route ? <button onClick={() => d({ t: 'select', sel: { type: 'route', id: r.route! } })}>{body(r)}</button> : <div>{body(r)}</div>}</li>)}</ol> : <p>{net ? 'この年は、延びた線がない。' : '読み込み中'}</p>}</div>}
  </section>;
}
