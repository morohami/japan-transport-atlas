import type { Road, Stop } from '../../data/journeys';
import { postArt, artId, second } from '../../data/postArt';
import { PostPicture } from '../PostArt';
import { Rich, Sources } from '../Rich';
import { StationSign, type Side } from './StationSign';
import { TownPlan } from './TownPlan';
const bare = (s: string) => s.replace(/（.*/, '').replace(/宿$/, '');
/** 宿場・関所・渡しの中身。道筋から開いても、地図から開いても、これを使う。看板、絵、文、町の図の順 */
export function StopCard({ r, i, go, h = 'h2', onOpen, foot }: { r: Pick<Road, 'id' | 'name' | 'stops'>; i: number; go: (i: number) => void; h?: 'h2' | 'h3'; onOpen?: () => void; /** 出典の横に置くもの */ foot?: React.ReactNode }) {
  const s = r.stops[i]; const art = artId(r.id, s.id), two = second(s.id), p = s.post;
  const side = (j: number): Side | undefined => { const o: Stop | undefined = r.stops[j]; if (!o) return undefined; const km = o.km !== undefined && s.km !== undefined ? Math.abs(o.km - s.km) : 0; return { name: bare(o.name), far: km > 0 ? `${km.toFixed(1).replace(/\.0$/, '')}km` : undefined, go: () => go(j) }; };
  const km = s.km ?? p?.dist;
  return <div className="sc"><StationSign kind={s.mark ? 'mark' : 'post'} h={h} name={s.name} sub={`${r.stops[1] ? r.name + '　' : ''}${p && p.road === r.id ? `${p.no}番目の宿場` : s.act}`} more={s.mark ? s.mark.year : km ? `日本橋から${km}km` : undefined} prev={side(i - 1)} next={side(i + 1)} mid={r.name} />
    <PostPicture key={art} id={art} onOpen={onOpen} />{two && <PostPicture key={two} id={two} also onOpen={onOpen} />}
    <p className="sc-p"><Rich text={s.text} era={s.mark?.eraId} /></p>{p && <TownPlan p={p} />}
    <div className="jn-foot"><Sources ids={[...s.ids, ...(postArt[art]?.sourceIds ?? [])]} />{foot}</div></div>;
}
