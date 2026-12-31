import { X } from 'lucide-react';
import { useRef, useState } from 'react';
import { postArt } from '../data/postArt';
const pics = import.meta.glob('../assets/art/*.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>; const pic = (id: string, big = false) => pics[`../assets/art/${id}${big ? '-l' : ''}.webp`];
/** 宿場の絵。押すと大きく出て、もう一度押すと、もとの大きさで細かい所まで見られる */
export function PostPicture({ id, onOpen, brief }: { id: string; onOpen?: () => void; /** 見どころを省いて、題だけ添える */ brief?: boolean }) {
  const a = postArt[id]; const box = useRef<HTMLDialogElement>(null); const [open, setOpen] = useState(false), [full, setFull] = useState(false); if (!a) return null;
  const show = () => { onOpen?.(); setOpen(true); setFull(false); box.current?.showModal(); };
  /* 押した所を真ん中にして寄る */ const zoom = (e: React.MouseEvent<HTMLButtonElement>) => { const w = e.currentTarget, r = w.querySelector('img')!.getBoundingClientRect(); const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height, f = !full; setFull(f); if (f) requestAnimationFrame(() => { const p = w.parentElement!, i = w.querySelector('img')!; p.scrollTo(x * i.offsetWidth - p.clientWidth / 2, y * i.offsetHeight - p.clientHeight / 2); }); };
  return <figure className="art"><button className="art-b" onClick={show} aria-label={`${a.title}の絵を大きく見る`}><img src={pic(id)} width={880} height={a.h[0]} alt={`${a.by}「${a.title}」`} /></button>
    <figcaption>{!brief && <p>{a.look}</p>}<p className="art-c">{a.by}「{a.title}」{a.when}{a.when.endsWith('降') ? '' : 'ごろ'}　東京国立博物館蔵<br />出典：<a href={a.page} target="_blank" rel="noreferrer">ColBase</a> をもとに縮小　{a.from[0]}：<a href={a.guide} target="_blank" rel="noreferrer">{a.from[1]}</a></p></figcaption>
    <dialog ref={box} className="art-d" onClose={() => setOpen(false)} onClick={(e) => e.target === e.currentTarget && box.current?.close()} aria-label={a.title}><div className={`art-v${full ? ' full' : ''}`}><button onClick={zoom} aria-label={full ? '全体を見る' : '細かい所を見る'}>{open && <img src={pic(id, true)} width={2200} height={a.h[1]} alt={`${a.by}「${a.title}」`} />}</button></div><footer><p><b>{a.title}</b>{a.look}</p><button className="art-x" onClick={() => box.current?.close()} aria-label="閉じる"><X size={22} /></button></footer></dialog></figure>;
}
