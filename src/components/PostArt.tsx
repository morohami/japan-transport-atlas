import { X } from 'lucide-react';
import { useRef, useState, useSyncExternalStore } from 'react';
import { postArt } from '../data/postArt';
const pics = import.meta.glob('../assets/art/*.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>; const pic = (id: string, big = false) => pics[`../assets/art/${id}${big ? '-l' : ''}.webp`];
/** 絵を出すか隠すか。一度選んだら、ほかの宿場でも、次に開いたときも同じ */
let off = (() => { try { return localStorage.getItem('art') === 'off'; } catch { return false; } })(); const subs = new Set<() => void>(); const hide = (x: boolean) => { off = x; try { localStorage.setItem('art', x ? 'off' : 'on'); } catch { /* 保存できなくてもよい */ } subs.forEach((f) => f()); };
const useOff = () => useSyncExternalStore((f) => { subs.add(f); return () => { subs.delete(f); }; }, () => off);
/** 宿場の絵。押すと大きく出て、もう一度押すと、もとの大きさで細かい所まで見られる */
export function PostPicture({ id, onOpen, brief, also }: { id: string; /** 2枚目の絵。隠しているときは何も出さない */ also?: boolean; onOpen?: () => void; /** 見どころを省いて、題だけ添える */ brief?: boolean }) {
  const a = postArt[id]; const box = useRef<HTMLDialogElement>(null); const [open, setOpen] = useState(false), [full, setFull] = useState(false); const gone = useOff(); if (!a || (gone && also)) return null;
  if (gone) return <button className="art-off art-show" onClick={() => hide(false)}>絵を表示</button>;
  const show = () => { onOpen?.(); setOpen(true); setFull(false); box.current?.showModal(); };
  /* 押した所を真ん中にして寄る */ const zoom = (e: React.MouseEvent<HTMLButtonElement>) => { const w = e.currentTarget, r = w.querySelector('img')!.getBoundingClientRect(); const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height, f = !full; setFull(f); if (f) requestAnimationFrame(() => { const p = w.parentElement!, i = w.querySelector('img')!; p.scrollTo(x * i.offsetWidth - p.clientWidth / 2, y * i.offsetHeight - p.clientHeight / 2); }); };
  return <figure className="art"><button className="art-b" onClick={show} aria-label={`${a.title}の絵を大きく見る`}><img src={pic(id)} width={880} height={a.h[0]} alt={`${a.by}「${a.title}」`} /></button>
    <figcaption>{!also && <button className="art-off" onClick={() => hide(true)} aria-label="絵を隠す">隠す</button>}{!brief && <p>{a.look}</p>}<p className="art-c">{a.by}「{a.title}」{a.when}{a.when.endsWith('降') ? '' : 'ごろ'}　<a href={a.page} target="_blank" rel="noreferrer">ColBase（東京国立博物館）</a>を縮小</p></figcaption>
    <dialog ref={box} className="art-d" onClose={() => setOpen(false)} onClick={(e) => e.target === e.currentTarget && box.current?.close()} aria-label={a.title}><div className={`art-v${full ? ' full' : ''}`}><button onClick={zoom} aria-label={full ? '全体を見る' : '細かい所を見る'}>{open && <img src={pic(id, true)} width={2200} height={a.h[1]} alt={`${a.by}「${a.title}」`} />}</button></div><footer><p><b>{a.title}</b>{a.look}</p><button className="art-x" onClick={() => box.current?.close()} aria-label="閉じる"><X size={22} /></button></footer></dialog></figure>;
}
