import { ArrowRight } from 'lucide-react';
import { chapters, sheetNo, sheets, three } from '../../data/zukan';
import { useStore } from '../../lib/store';
import { Ask, pic, Reading } from './Reading';
import { towns } from '../../data/terrainCases';
import { reliefOf } from './TerrainCase';
import { Course } from './TerrainPick';
/** コラム。「道は、地形をどうしたか」で4つに分けた12の問いと、町をよけた道の話。1枚ずつ開いても、1から通しでも読める */
export function ZukanView() {
  const { s, d } = useStore(); if (s.read) return <Reading key={s.read.id} id={s.read.id} from={s.read.at} />; const open = (id: string) => d({ t: 'read', id });
  return <div className="zk"><header className="zk-h"><h2>コラム</h2><p>道は、地形と町をどうしたか。{sheets.length + towns.length}の問い。</p><button onClick={() => open(sheets[0].id)}>1から読む<ArrowRight size={18} /></button></header>
    <div className="zk-g">{chapters.map(([t, l]) => <section key={t}><h3>{t}</h3><ol>{l.map((x) => <li key={x.id}><button onClick={() => open(x.id)}><img src={three.has(x.id) ? pic(`${x.id}-in`) : reliefOf(x.id)} alt="" loading="lazy" /><i>{sheetNo.get(x.id)! + 1}</i>{three.has(x.id) && <em>３Ｄ</em>}<span><small>{x.name}</small><b><Ask q={x.q} /></b></span></button></li>)}</ol></section>)}<section className="zk-t"><h3>町をよける</h3><ol>{towns.map((c, i) => <li key={c.id}><button onClick={() => /* 話の仕組みが入ったら d({ t: 'tale', id: c.id, step: 0 }) に替え、「準備中」を消す */ d({ t: 'jump', routeIds: [c.tale!.route], label: c.name })}><Course id={c.id} big still /><i>{sheets.length + i + 1}</i><em>話は準備中</em><span><small>{c.name}</small><b>{c.tale!.title}</b></span></button></li>)}</ol></section></div></div>;
}
