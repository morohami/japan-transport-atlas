import { ArrowRight, Hand, Undo2, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { modes } from '../../data/modes';
import { routeById } from '../../data/routes';
import { stories, storyById, type Do } from '../../data/stories';
import { netData } from '../../lib/net';
import { actOf, beatOf, useStore, type State } from '../../lib/store';
import { calm } from '../../lib/sweep';
import { topOf } from '../../lib/ways';
import { fromStart } from '../../lib/seen';
import { Sources } from '../Rich';
import { Stage } from '../Stage';
const inside = { zoom: '.zoomer button[aria-label="拡大"]', grew: '.grew .layers-h', 'sta:tokaido-1': '.wy-s>.on .jn-sign button:last-child', 'terr:hakone:2': '.pl-t>.on+li>button', cor: '.cor-act .btn', speed: '.du-play' };
/** いま押してもらう所。ふだん使うのと同じボタンや線を光らせる。「道」の枠が閉じていれば、まず枠の見出し */
const spotOf = (x: Do, s: State): string => { const shut = '.layers.shut:not(.grew) .layers-h'; switch (x.k) {
  case 'route': return `.rt[data-route="${x.id}"] .rt-glow`; case 'nr': return `.nr-tag[data-nr="${x.id}"] path`; case 'mark': return `[data-mark="${x.id}"] .unscale>*`; case 'node': return `[data-node="${x.id}"] .nd-halo`; case 'sta': return '.beacon circle:last-child';
  case 'era': return `.erabar>ol>li:nth-child(${x.era}) button`; case 'year': return x.drag ? '.yb-track input,.yb-goal' : x.fast ? '.yb-play,.yb-fast,.yb-goal' : '.yb-play'; case 'scale': return `.scale-switch [data-scale="${x.scale}"]`;
  case 'mode': return `${shut},.layers-m [data-mode="${x.mode}"]`; case 'only': return `${shut},${s.modes.size ? '.layers-all' : `.layers-m [data-mode="${x.mode}"]`}`; case 'layer': return `${shut},[data-layer="${x.layer}"]`;
  case 'tab': return `.top nav [data-tab="${topOf(x.tab)}"]`; case 'tree': return `[data-tree="${x.id}"].tnode,[data-tree="${x.id}"] .tnode`; case 'did': return inside[x.id]; case 'plan': return '.story-go'; } };
const kind = (x: Do) => (x.k === 'route' ? 'line' : x.k === 'nr' || x.k === 'mark' || x.k === 'node' || x.k === 'sta' ? 'dot' : 'box');
/** 線を押したら、その道を旅人が走り、通ったあとが色で残る */
function run(id: string, color: string) {
  const g = document.querySelector<SVGGElement>(`.rt[data-route="${id}"]`), line = g?.querySelector<SVGPathElement>('.rt-line'); if (!g || !line) return;
  const make = (tag: string, attrs: Record<string, string>, to: Element) => { const e = document.createElementNS('http://www.w3.org/2000/svg', tag); for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v); return to.appendChild(e) as SVGGraphicsElement; };
  /* ほかの線に隠れないよう、線の束のいちばん上に置く */ const top = make('g', {}, g); top.style.setProperty('--w', g.style.getPropertyValue('--w')); [...g.parentElement!.querySelectorAll(':scope > .rt')].at(-1)!.after(top); const trail = make('path', { class: 'run-trail', d: line.getAttribute('d')!, stroke: '#fff' }, top) as SVGPathElement; const len = trail.getTotalLength(); const off = () => { cancelAnimationFrame(raf); top.remove(); }; let raf = 0, man: SVGGraphicsElement | undefined;
  if (calm()) return off;
  man = make('g', {}, top); make('circle', { r: '8', fill: '#fff', stroke: color, 'stroke-width': '4' }, make('g', { class: 'unscale' }, man)); let t0 = 0;
  const step = (now: number) => { t0 ||= now; const f = Math.min(1, (now - t0) / 1900), e = f * f * (3 - 2 * f), p = trail.getPointAtLength(len * e); trail.style.strokeDasharray = `${len * e} ${len}`; man!.setAttribute('transform', `translate(${p.x},${p.y})`); if (f < 1) raf = requestAnimationFrame(step); else trail.style.strokeDasharray = ''; };
  raf = requestAnimationFrame(step); return off;
}
/** 物語の札。問いがあり、本物のボタンで一手を打つと、答えが出る。ほかの画面へ行っても、話の続く所では付いていく */
export function Story() {
  const { s, d } = useStore(); const r = s.story, tale = r && storyById(r.id), b = beatOf(r), x = actOf(r); const mobile = matchMedia('(max-width: 767px)').matches; const next = useRef<HTMLButtonElement>(null), card = useRef<HTMLElement>(null);
  useEffect(() => { netData().catch(() => {}); }, []); useEffect(() => { fromStart(); }, [r?.id, r?.step]);
  /* 一手が済んだら、続けて Enter だけで読み進められるようにする */ useEffect(() => { if (r?.done) next.current?.focus({ preventScroll: true }); }, [r?.done, r?.step]);
  const way = r?.done ? b?.do.find((q) => q.k === 'route') : undefined, wayId = way?.k === 'route' ? way.id : ''; const color = tale?.color ?? ''; useEffect(() => (wayId ? run(wayId, color) : undefined), [wayId, color]);
  /* しばらく押されなければ、代わりに押すボタンを出す */ const turn = r && !r.done ? `${r.id}.${r.step}.${r.at}` : ''; const [late, setLate] = useState(''); useEffect(() => { if (!turn) return; let t = 0; /* 何か押しているあいだは、待つ */ const wait = () => { clearTimeout(t); t = window.setTimeout(() => setLate(turn), 12000); }; wait(); document.addEventListener('pointerdown', wait); return () => { clearTimeout(t); document.removeEventListener('pointerdown', wait); }; }, [turn]);
  /** 話が続いている画面。それ以外の画面では、戻る札だけにする */ const upto = r && b ? b.do.slice(0, r.done ? undefined : r.at) : []; const last0 = upto.filter((q) => q.k === 'tab').at(-1), home = last0?.k === 'tab' ? last0.tab : 'map'; const here = s.tab === home;
  /* 押す所が隠れていれば、見える所まで送る。画面の中で一手進むと押す所も動くので、そのたびに確かめる */ const spot = x && here ? spotOf(x, s) : ''; useEffect(() => { if (!spot || home === 'map') return; let t = 0; const look = () => { clearTimeout(t); t = window.setTimeout(() => { const e = document.querySelector(spot); if (!e) return; const q = e.getBoundingClientRect(), at = document.elementFromPoint(q.x + q.width / 2, q.y + q.height / 2); if (!at || !(e.contains(at) || at.contains(e) && at !== document.body && !at.contains(card.current))) e.scrollIntoView({ block: mobile ? 'end' : 'center', inline: 'center', behavior: calm() ? 'auto' : 'smooth' }); }, 450); }; look(); document.addEventListener('click', look); return () => { clearTimeout(t); document.removeEventListener('click', look); }; }, [spot, home, mobile, late]);
  useEffect(() => { const e = x?.k === 'tab' ? document.querySelector(`.top nav [data-tab="${topOf(x.tab)}"]`) : null, n = e?.parentElement; if (e && n) n.scrollTo({ left: (e as HTMLElement).offsetLeft - n.clientWidth / 2 + (e as HTMLElement).offsetWidth / 2, behavior: 'smooth' }); }, [x]);
  /* 携帯のほかの画面では、札の高さだけ画面を縮める */ useEffect(() => { const e = card.current, app = document.querySelector<HTMLElement>('.app'); if (!e || !app) return; const ro = new ResizeObserver(() => app.style.setProperty('--card', e.offsetHeight + 'px')); ro.observe(e); return () => { ro.disconnect(); app.style.removeProperty('--card'); }; }, [here, r?.id]);
  /* 答えが出たら、断面図を見える所へ送る */ useEffect(() => { if (!r?.done || home !== 'terr') return; const t = setTimeout(() => document.querySelector(mobile ? '.case-card .sec svg' : '.case-card .sec')?.scrollIntoView({ block: mobile ? 'end' : 'center', behavior: calm() ? 'auto' : 'smooth' }), 700); return () => clearTimeout(t); }, [r?.done, home, mobile]);
  if (!r) return null; const end = () => d({ t: 'story', id: null });
  if (!tale || !b) return s.tab !== 'map' ? null : <aside className="story pick" aria-label="物語を選ぶ"><button className="story-x" onClick={end} aria-label="物語を閉じる"><X size={18} /></button>
    <ol>{stories.map((q) => <li key={q.id}><button style={{ background: q.color, color: q.ink }} onClick={() => d({ t: 'story', id: q.id })}><Stage story={q} /><small>{q.span}</small><strong>{q.title}</strong><span>{q.who}</span></button></li>)}</ol></aside>;
  const look = { '--sc': tale.color, '--si': tale.ink } as React.CSSProperties;
  if (!here) return <button ref={card as unknown as React.Ref<HTMLButtonElement>} className="story-back" style={look} onClick={() => d({ t: 'tab', tab: home })}><Undo2 size={16} />物語のつづきへ</button>;
  const last = r.step === tale.beats.length - 1, after = storyById(r.id + 1);
  return <aside ref={card} className={`story${r.done ? ' hit' : ''}${r.done && b.sum ? ' end' : ''}${home === 'map' ? '' : ` away at-${home}`}`} style={look} aria-label={`物語　${tale.title}`}>
    {x && <style>{`${spot.split(',').map((q) => q).join(',')}{animation:call-${kind(x)} 1.25s ease-in-out ${calm() ? '-.62s infinite paused !important' : 'infinite'}}`}</style>}
    <header><p>{tale.title}</p><i aria-label={`${tale.beats.length}場面のうち${r.step + 1}場面め`}>{tale.beats.map((_, i) => <u key={i} className={i < r.step || (i === r.step && r.done) ? 'won' : i === r.step ? 'on' : ''} />)}</i><button className="story-x" onClick={end} aria-label="物語を閉じる"><X size={18} /></button></header>
    <div className="story-b" key={r.step}>{r.done ? <><p className="story-q">{b.ask}</p><div role="status"><h2 className="ans">{b.ans}</h2><p className="story-h">{b.hit}</p>{b.sum && <p className="story-sum">{b.sum}</p>}</div><Sources ids={b.ids} /></> : <><h2>{b.ask}</h2><p className={`story-s${r.at ? ' past' : ''}`}>{b.scene}</p></>}</div>
    <footer>{x ? x.k === 'plan' ? <button className="story-go" onClick={() => d({ t: 'act' })}>{x.say}</button> : <><p className="story-do" key={r.at} role="status"><Hand size={19} />{(mobile && x.say2) || x.say}</p>{late === turn && <button className="story-door" onClick={() => d({ t: 'act' })}>見つからないときは、代わりに進める</button>}</>
      : !last ? <button ref={next} className="story-go nx" onClick={() => d({ t: 'story', id: r.id, step: r.step + 1 })}>{tale.beats[r.step + 1].ask}<ArrowRight size={17} /></button>
      : after ? <button ref={next} className="story-go nx" style={{ background: after.color, color: after.ink }} onClick={() => d({ t: 'story', id: after.id })}>{after.title}<ArrowRight size={17} /></button>
      : <button ref={next} className="story-go nx" onClick={() => { end(); d({ t: 'tab', tab: 'index' }); }}>この先は、好きな所へ<ArrowRight size={17} /></button>}</footer></aside>;
}
/** 道の枠に出す、残した線の名前 */
export const Kept = ({ ids, onPick }: { ids: readonly string[]; onPick: (id: string) => void }) => <ul className="kept">{ids.map((id) => { const r = routeById.get(id)!; return <li key={id}><button onClick={() => onPick(id)}><i style={{ background: modes.find((m) => m.id === r.mode)!.color }} />{r.name.replace('（七道）', '（古代）').replace(/（.*区間）/, '')}</button></li>; })}</ul>;
