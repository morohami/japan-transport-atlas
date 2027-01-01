import { ArrowRight } from 'lucide-react';
import { chapters, sheetNo, sheets, three } from '../../data/zukan';
import type { TaleId } from '../../data/tale';
import { useStore } from '../../lib/store';
import { Ask, pic, Reading } from './Reading';
import { towns } from '../../data/terrainCases';
import { reliefOf } from './TerrainCase';
import { Course } from './TerrainPick';
import { FirstTale, NextTale } from '../layout/FirstTale';
/** コラム。はじめの1話を先頭に置く。その下に、「道は、地形をどうしたか」で4つに分けた12の問いと、町をよけた道の話。1枚ずつ開いても、1から通しでも読める */
export function ZukanView() {
  const { s, d } = useStore(); if (s.read) return <Reading key={s.read.id} id={s.read.id} from={s.read.at} />; const open = (id: string) => d({ t: 'read', id });
  return <div className="zk"><header className="zk-h"><h2>コラム</h2><p>道は、地形と町をどうしたか。</p></header><FirstTale /><NextTale />
    <div className="zk-s"><h3>{sheets.length + towns.length}の問い</h3><button onClick={() => open(sheets[0].id)}>1から読む<ArrowRight size={18} /></button></div>
    <div className="zk-g">{chapters.map(([t, l]) => <section key={t}><h3>{t}</h3><ol>{l.map((x) => <li key={x.id}><button onClick={() => open(x.id)}><img src={three.has(x.id) ? pic(`${x.id}-in`) : reliefOf(x.id)} alt="" loading="lazy" /><i>{sheetNo.get(x.id)! + 1}</i>{three.has(x.id) && <em>３Ｄ</em>}<span><small>{x.name}</small><b><Ask q={x.q} /></b></span></button></li>)}</ol></section>)}<section className="zk-t"><h3>町をよける</h3><ol>{towns.map((c, i) => <li key={c.id}><button onClick={() => d({ t: 'tale', id: c.id as TaleId, step: 0 })}><Course id={c.id} big still /><i>{sheets.length + i + 1}</i><span><small>{c.name}</small><b>{c.tale!.title}</b></span></button></li>)}</ol></section></div></div>;
}
