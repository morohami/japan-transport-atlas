import { ArrowDown, ArrowRight, Castle, Landmark, Map as MapIcon, Mountain, Palette, Play, TrainFront, X } from 'lucide-react';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, Fragment, type ReactNode } from 'react';
import raw from '../../data/tale-hakone.json';
import { modeById } from '../../data/modes';
import { routeById } from '../../data/routes';
import { columnOf, phrases, shelf } from '../../data/columns';
import { callsOf, dig, taleLines, tales, type TaleCall, type TaleId, type TaleLine } from '../../data/tale';
import { toXY } from '../../lib/geo';
import { setAt } from '../../lib/scrub';
import { spotNo, spotsOf, type Spot } from '../../lib/spots';
import { netData } from '../../lib/net';
import { useStore } from '../../lib/store';
import { calm } from '../../lib/sweep';
import { modes } from '../../data/modes';
import { PostPicture } from '../PostArt';
import { Sources } from '../Rich';
import { Talk } from '../Talk';
import { ColumnStrip } from './ColumnStrip';
import { RingBars, RingCut } from './TaleRing';
import { RoadCut } from './TaleRoad';

type Shape = { km: number; prof: number[] };
/** 図の線は、地図のその線と同じ色 */ const colorOf = (id: TaleLine) => ({ '--c': modeById[routeById.get(id)!.mode].color }) as React.CSSProperties;
const data = raw as unknown as Record<TaleLine, Shape> & { sec: number[]; secA: number; secZ: number };
/** 数字が、いまの値から次の値へなめらかに動く */
function useGlide(to: number, ms = 900) { const [v, set] = useState(to), at = useRef(to); useEffect(() => { const from = at.current; if (from === to) return; if (calm() || document.hidden) { at.current = to; set(to); return; } let raf = 0, t0 = 0; const f = (t: number) => { t0 ||= t; const q = Math.min(1, (t - t0) / ms), e = q < 0.5 ? 2 * q * q : 1 - (2 - 2 * q) ** 2 / 2; at.current = from + (to - from) * e; set(at.current); if (q < 1) raf = requestAnimationFrame(f); }; raf = requestAnimationFrame(f); return () => cancelAnimationFrame(raf); }, [to, ms]); return v; }
const between = (l: readonly (readonly [number, number])[], y: number) => { if (y <= l[0][0]) return l[0][1]; for (let i = 1; i < l.length; i++) if (y <= l[i][0]) { const [a, p] = l[i - 1], [b, q] = l[i]; return p + ((q - p) * (y - a)) / (b - a); } return l.at(-1)![1]; };
/** 東口と西口から掘れた分（km） */
const dug = (y: number, done?: boolean): [number, number] => [between(done ? dig.eastDone : dig.east, y) / 1000, between(done ? dig.westDone : dig.west, y) / 1000];

/** 道の高さ。右が東、左が西。地図と向きをそろえる */
function Profile({ line, past, w, h }: { line: TaleLine | undefined; past: readonly TaleLine[]; w: number; h: number }) {
  const L = 62, top = 1000, T = 26, B = 20, X = (k: number) => w - 20 - (k / L) * (w - 40), Y = (m: number) => h - B - (m / top) * (h - T - B);
  const path = (id: TaleLine, k: 1 | 2) => { const p = data[id].prof; let d = ''; for (let i = 0; i < p.length; i += 4) d += (i ? 'L' : 'M') + X(p[i]).toFixed(1) + ',' + Y(p[i + k]).toFixed(1); return d; }; const info = line && taleLines.find((x) => x.id === line)!; const p = line ? data[line].prof : []; let k = 0; for (let i = 0; i < p.length; i += 4) if (p[i + 2] > p[k + 2]) k = i; const km = line ? data[line].km : 0, px = X(p[k] ?? 0), py = Y(p[k + 2] ?? 0), r = px > w - 150;
  return <svg className="tf" width={w} height={h} role="img" aria-label={info ? `${info.name}の高さ${info.top ? `。いちばん高い所は${info.top}メートル` : ''}` : '道の高さ'}>
    {[0, 500, 1000].map((m) => <g key={m}><line x1={20} x2={w - 20} y1={Y(m)} y2={Y(m)} /><text x={20} y={Y(m) - 4}>{m ? `${m.toLocaleString()}m` : ''}</text></g>)}
    {!line && !past.length && <><path className="tf-g" d={path('edo-tokaido', 1) + `L${X(data['edo-tokaido'].km)},${Y(0)}L${X(0)},${Y(0)}Z`} /><text className="tf-e" x={X(0)} y={h - 5} textAnchor="end">小田原</text><text className="tf-e" x={X(data['edo-tokaido'].km)} y={h - 5} textAnchor="middle">三島</text><text className="ts-b" x={X(data['edo-tokaido'].km * 0.46)} y={Y(330)} textAnchor="middle">箱根の山</text></>}
    {line && <path className="tf-g" d={path(line, 1) + `L${X(km)},${Y(0)}L${X(0)},${Y(0)}Z`} />}
    {past.filter((x) => data[x].prof.length).map((x) => <path key={x} className="tf-p" style={colorOf(x)} d={path(x, 2)} />)}
    {line && p.length > 0 && <g key={line} style={colorOf(line)}><path className="tf-l" d={path(line, 2)} pathLength={1} />{info!.top > 0 && <><circle cx={px} cy={py} r={4.5} /><text className="tf-m" x={px + (r ? -10 : 10)} y={Math.max(22, py - 9)} textAnchor={r ? 'end' : 'start'}>{info!.peak && <tspan>{info!.peak} </tspan>}{info!.top}<tspan>メートル</tspan></text></>}<text className="tf-e" x={X(0)} y={h - 5} textAnchor="end">{info!.ends[0]}</text><text className="tf-e" x={X(km)} y={h - 5} textAnchor={X(km) < 60 ? 'start' : 'middle'}>{info!.ends[1]}</text><text className="tf-e" x={(X(0) + X(km)) / 2} y={h - 5} textAnchor="middle">{Math.round(km)}km</text></g>}
  </svg>;
}
/** 丹那の山を、線路にそって縦に切った図。掘れた分だけ穴があく */
function Section({ y, w, h, crack }: { y: number; w: number; h: number; crack?: boolean }) {
  const s = data.sec, L = s.at(-2)!, T = 30, B = 22, X = (k: number) => w - 14 - (k / L) * (w - 28), Y = (m: number) => h - B - ((m - 20) / 640) * (h - T - B); let d = ''; for (let i = 0; i < s.length; i += 2) d += (i ? 'L' : 'M') + X(s[i]).toFixed(1) + ',' + Y(s[i + 1]).toFixed(1); const [e, v] = dug(y), [ed, vd] = dug(y, true), a = data.secA, z = data.secZ, yy = Y(80), m = (k: number) => (Math.round(k * 100) * 10).toLocaleString(), done = e + v >= z - a - 0.02;
  return <svg className="tf tf-sec" style={colorOf('rl-tanna')} width={w} height={h} role="img" aria-label={`丹那トンネルの断面。東から${m(e)}メートル、西から${m(v)}メートル`}>
    <path className="ts-g" d={d + `L${X(L)},${h - B}L${X(0)},${h - B}Z`} /><path className="ts-s" d={d} />
    <line className="ts-plan" x1={X(a)} x2={X(z)} y1={yy} y2={yy} /><line className="ts-d" x1={X(a)} x2={X(a + e)} y1={yy} y2={yy} /><line className="ts-d" x1={X(z)} x2={X(z - v)} y1={yy} y2={yy} />
    <line className="ts-f" x1={X(a)} x2={X(a + ed)} y1={yy} y2={yy} /><line className="ts-f" x1={X(z)} x2={X(z - vd)} y1={yy} y2={yy} />
    {crack && <path className="ts-c" d={`M${X(z - 3.6) - 3},${Y(232)}L${X(z - 3.6) + 3},${Y(170)}L${X(z - 3.6) - 4},${Y(110)}L${X(z - 3.6) + 2},${h - B}`} />}
    <text className="ts-b" x={X(5.3)} y={Y(237) - 10} textAnchor="middle">丹那盆地</text><text className="tf-e" x={X(a)} y={h - 5} textAnchor="middle">熱海口</text><text className="tf-e" x={X(z)} y={h - 5} textAnchor="middle">函南口</text>
    {done ? <text className="ts-n" x={X(a + 2.4)} y={yy - 13} textAnchor="middle">{dig.length.toLocaleString()}メートル</text> : <><text className="ts-n" x={X(a)} y={yy - 11} textAnchor="end" dx={-6}>{m(e)}m</text><text className="ts-n" x={X(z)} y={yy - 11} dx={6}>{m(v)}m</text></>}
  </svg>;
}
function Panel({ children, all }: { children: (w: number, h: number) => ReactNode; all: boolean }) { const ref = useRef<HTMLDivElement>(null), [z, set] = useState({ w: 0, h: 0 }); useLayoutEffect(() => { const ro = new ResizeObserver(([e]) => set({ w: e.contentRect.width, h: e.contentRect.height })); ro.observe(ref.current!); return () => ro.disconnect(); }, []); return <div ref={ref} className={`ta-cut${all ? ' all' : ''}`}>{z.w > 0 && children(z.w, z.h)}</div>; }

const LayerIcon = ({ k }: { k: string }) => { const I = ({ stations: TrainFront, marks: Landmark, lines: Palette, gsi: MapIcon, terrain: Mountain, han: Castle } as Record<string, typeof MapIcon>)[k]; return <I size={15} />; };
/** ふだんの地図の横で読む話と、地図の下の図。地図そのものは StrategyMap のまま。読み進めると年が進み、時代や年を動かすと、話もそこへ移る */
export function Tale({ mobile, onHot, onFind }: { mobile: boolean; onFind: () => void; onHot: (id: TaleLine | null) => void }) {
  const { s, d } = useStore(), def = tales[s.taleId], { steps: taleSteps, lines: allLines } = def, i = Math.min(s.tale ?? 0, taleSteps.length - 1), step = taleSteps[i], spots = spotsOf(s.taleId), now = spotNo(s.taleId, i), here = columnOf(s.taleId); const col = useRef<HTMLDivElement>(null), from = useRef(-1), hold = useRef(0), /* 送りながら頼んだ場面。速く送ると、地図の側は遅れて1つずつ届く */ sent = useRef<number[]>([]), again = useRef(0);
  const free = () => { hold.current = 0; };
  const year = useGlide(step.dig ? Math.max(step.dig.from, Math.min(step.dig.to, s.year)) : s.year);
  /* 本文を送ると、読んでいる段に合わせて地図が変わる */
  const onScroll = useCallback(() => { const c = col.current; if (!c) return; const line = c.getBoundingClientRect().top + c.clientHeight * (mobile ? 0.5 : 0.55), rs = [...c.querySelectorAll('section')].map((q) => q.getBoundingClientRect()); let n = Math.max(0, rs.findLastIndex((r) => r.top <= line)); if (c.scrollTop + c.clientHeight >= c.scrollHeight - 4) n = spots.length - 1; /* 最後の段は、下まで送りきったところで終わりになるよう、残りの送りの分で割る */ const gone = line - rs[n].top, left = c.scrollHeight - c.clientHeight - c.scrollTop; setAt(n, Math.max(0, Math.min(1, gone / (n === spots.length - 1 ? Math.max(1, Math.min(rs[n].height, gone + left)) : rs[n].height)))); if (performance.now() < hold.current) return; if (n !== from.current) { from.current = n; sent.current.push(n); d({ t: 'tale', id: spots[n].id, step: spots[n].k }); } }, [d, mobile, spots]);
  /* 時代や年を動かして段が変わったときは、本文をそこへ送る */
  const go = useCallback((n: number, smooth: boolean) => { const c = col.current, q = c?.querySelectorAll('section')[n]; if (!c || !q) return; const ms = smooth ? 900 : 120; hold.current = performance.now() + ms; /* 送り終えたら、止まった所をもう一度見る */ clearTimeout(again.current); again.current = window.setTimeout(onScroll, ms + 60); const h = q.querySelector<HTMLElement>('h1') ?? q, top = h.getBoundingClientRect().top - c.getBoundingClientRect().top + c.scrollTop - c.clientHeight * (mobile ? 0.16 : 0.2); c.scrollTo({ top: n ? top : 0, behavior: smooth && !calm() ? 'smooth' : 'auto' }); }, [mobile, onScroll]);
  useEffect(() => () => clearTimeout(again.current), []);
  useEffect(() => { const q = sent.current.indexOf(now); if (q >= 0) { sent.current.splice(0, q + 1); return; } if (from.current === now) return; sent.current = []; const first = from.current < 0, far = Math.abs(now - from.current) > 2; from.current = now; if (first && now === 0) { setAt(0, 0.3); return; } go(now, !first && !far); }, [now, go]);
  /* 送るだけで読む話では、地図の上で車輪を回しても話が進む */ useEffect(() => { if (!def.own) return; const map = document.querySelector('.stage .atlas'), f = (e: Event) => { const w = e as WheelEvent, c = col.current; if (w.ctrlKey || !c) return; w.preventDefault(); w.stopPropagation(); hold.current = 0; c.scrollTop += w.deltaMode === 1 ? w.deltaY * 32 : w.deltaY; }; map?.addEventListener('wheel', f, { capture: true, passive: false }); return () => map?.removeEventListener('wheel', f, { capture: true }); }, [def.own]);
  useEffect(() => { col.current?.focus({ preventScroll: true }); return () => onHot(null); }, [onHot]);
  const lines = useMemo(() => allLines.map((l) => l.id).filter((id) => step.all || (id !== step.line && i > 0 && taleSteps.findIndex((x) => x.line === id) < i)), [i, step, allLines, taleSteps]); const idsOf = (id: TaleId) => [...new Set(tales[id].steps.flatMap((x) => x.ids))];
  /* 文の中のボタンは、地図の上の本物と同じ働きをする */
  const press = (c: TaleCall, k: number) => { if (c.k === 'next') d({ t: 'tale', step: k + 1 }); else if (c.k === 'mode') d({ t: 'mode', mode: c.mode }); else if (c.k === 'layer') d({ t: 'toggle', key: c.key }); else if (c.k === 'at') d({ t: 'taleAt', v: c.v }); else if (c.k === 'sel') d({ t: 'select', sel: { type: c.type, id: c.id } }); else if (c.k === 'open') d({ t: 'tab', tab: c.tab }); else if (c.k === 'find') onFind(); else netData().then((n) => { const [x, y] = toXY(c.at), q = n.stations.filter((z) => !z.tram && z.name === c.name).sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0]; if (q) d({ t: 'select', sel: { type: 'sta', id: String(q.id) } }); }, () => {}); };
  const callOn = (c: TaleCall) => (c.k === 'mode' ? s.modes.has(c.mode) : c.k === 'layer' ? s[c.key] : c.k === 'at' ? s.taleAt === c.v : undefined);
  const callBtn = (t: string, sp: Spot, j: number) => { const k = sp.k, mine = sp.id === s.taleId && k === i, c = callsOf(tales[sp.id].steps[k])[j]; if (!c) return t; const color = c.k === 'mode' ? modes.find((m) => m.id === c.mode)!.color : undefined; return <button className={`ta-call ta-${c.k}`} aria-pressed={mine ? callOn(c) : undefined} onClick={() => press(c, k)}>{color && <i style={{ background: color }} />}{c.k === 'layer' && <LayerIcon k={c.key} />}{c.k === 'next' && c.at === 'play' && <Play size={14} fill="currentColor" />}{t}</button>; };
  /** 前の段落までに出たボタンの数 */ const before = (x: readonly string[], j: number) => x.slice(0, j).join('').split('{{').length - 1;
  const say = (t: string, at: Spot, n0: number) => t.split(/(\[\[.+?\]\]|\{\{.+?\}\})/g).map((p, k, all) => { if (p.startsWith('{{')) return <Fragment key={k}>{callBtn(p.slice(2, -2), at, n0 + all.slice(0, k).filter((q) => q.startsWith('{{')).length)}</Fragment>; const m = p.match(/^\[\[(.+?)\|(.+?)\]\]$/), id = m?.[1] as TaleLine; return m ? <button key={k} className="ta-w" style={colorOf(id)} onPointerEnter={() => onHot(id)} onPointerLeave={() => onHot(null)} onFocus={() => onHot(id)} onBlur={() => onHot(null)} onClick={() => onHot(id)}>{m[2]}</button> : p; });
  return <>
    {!step.tab && <Panel all={!!step.all}>{(w, h) => step.strip ? <ColumnStrip step={step} i={now} w={w} h={h} /> : step.road ? <RoadCut road={step.road} w={w} h={h} /> : step.fig === 'rings' ? <RingBars w={w} h={h} /> : step.fig === 'ring' ? <RingCut year={s.era < 3 ? 0 : s.year} w={w} h={h} names={step.names ?? []} /> : step.sec ? <Section y={year} w={w} h={h} crack={step.crack} /> : <Profile line={step.line} past={lines} w={w} h={h} />}</Panel>}
    <article className={`ta-text${here ? ' chain' : ''}`} ref={col} onScroll={onScroll} onWheel={free} onTouchMove={free} tabIndex={-1} aria-label={`コラム　${def.open.title}`}>
      {here && <nav className="ta-nav" aria-label="コラムを選ぶ"><ol>{shelf.map((c) => <li key={c.n}><button disabled={!c.id} aria-current={c.id === s.taleId ? 'true' : undefined} title={c.id ? c.q : `${c.q}（これから）`} onClick={() => d({ t: 'tale', id: c.id!, step: 0 })}>{c.tag ?? c.n}</button></li>)}</ol></nav>}
      {spots.map((sp, n) => { const t = tales[sp.id], x = t.steps[sp.k], c = columnOf(sp.id), end = sp.k === t.steps.length - 1, move = !!x.trip && (!!x.trip.go || x.strip === 'hundred' || x.strip === 'rice' || x.trip.seven), body = x.body ? x.body.map((p, j) => (typeof p === 'string' ? <p key={j}>{p}</p> : <Talk key={j} lines={p} />)) : x.text.map((p, j) => <p key={j}>{say(p, sp, before(x.text, j))}</p>);
        return <section key={sp.id + sp.k} className={`${n === now ? 'on' : ''}${move && !x.body ? ' go' : ''}${x.body ? ' say' : ''}${sp.k === 0 ? ' cov' : ''}`}><div className="ta-in">{sp.k === 0 ? <>{n > 0 && c?.from && <p className="ta-from">{c.from}</p>}<h1 className={t.open.title.split('、')[0].length > 7 ? 'long' : undefined}>{phrases(t.open.title).map((q, j, l) => <span key={j}>{q}{j < l.length - 1 ? '、' : ''}</span>)}</h1>{body}<p className="ta-down"><ArrowDown size={18} aria-hidden />{t.open.down}</p></> : <><p className="ta-y">{x.where ?? x.when}</p>{x.head && <h2>{x.head}</h2>}{x.art && <PostPicture id={x.art} brief />}{body}</>}
        {end && <>{n === spots.length - 1 && <button className="ta-go ta-all" onClick={() => d({ t: 'tale', step: null })}>ほかのコラムを読む<ArrowRight size={18} /></button>}{/* 途中の話の終わりでは、次の問いへそのまま読み進める */ n === spots.length - 1 && <button className="ta-go" onClick={() => { d({ t: 'tale', step: null }); d({ t: 'tab', tab: 'map' }); }}>{t.open.end}<ArrowRight size={18} /></button>}<Sources ids={idsOf(sp.id)} /></>}</div>{move && !x.body && <i className="ta-sp" />}</section>; })}
    </article>
    <button className="ta-x" onClick={() => d({ t: 'tale', step: null })} aria-label={here ? 'コラムの一覧へ' : '物語を閉じる'} title={here ? 'コラムの一覧へ' : '物語を閉じる'}><X size={20} /></button>
  </>;
}
