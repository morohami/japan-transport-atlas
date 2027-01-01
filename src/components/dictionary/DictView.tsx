import { Search } from 'lucide-react';
import { useState } from 'react';
import { eras } from '../../data/eras';
import { facts } from '../../data/generated';
import { modeById, modes } from '../../data/modes';
import { auditRules } from '../../data/sourceAudit';
import { sources } from '../../data/sources';
import type { TransportMode } from '../../types/atlas';
import { stopData } from '../../lib/stops';
import { useLazy } from '../map/Overlays';
import { plain, Rich, Sources } from '../Rich';
const audited = new Map(auditRules.map((a) => [a.sourceId, auditRules.filter((b) => b.sourceId === a.sourceId)]));
/** 快速などの停車駅を照らし合わせた、鉄道会社の案内。会社ごとにまとめる */
function StopGuides({ hit }: { hit: (...t: string[]) => boolean }) {
  const { data } = useLazy(true, stopData); if (!data) return null; const typed = data.filter((l) => l.t.length), done = typed.filter((l) => l.src); const m = new Map<string, Map<string, { t: string; n: string[]; d: string }>>();
  for (const l of done) { const [co, t, u, d] = l.src!; if (!m.has(co)) m.set(co, new Map()); const g = m.get(co)!; if (!g.has(u)) g.set(u, { t, n: [], d }); const x = g.get(u)!; if (!x.n.includes(l.n)) x.n.push(l.n); }
  const list = [...m].map(([co, g]) => [co, [...g].filter(([u, x]) => hit(co, x.t, u, ...x.n))] as const).filter(([, g]) => g.length); if (!list.length) return null;
  return <section className="guides"><h3>停車駅を照合した鉄道会社の案内</h3><ul>{list.map(([co, g]) => <li key={co}><b>{co}</b><div>{g.map(([u, x]) => <p key={u}><a href={u} target="_blank" rel="noreferrer">{x.t || u}</a><small>{x.n.join('、')}{x.d && `・${x.d}`}</small></p>)}</div></li>)}</ul></section>; }
/** 年表と出典。どちらも言葉で探せる */
export function DictView({ sec }: { sec: 'fact' | 'source' }) {
  const [q, setQ] = useState(''); const [m, setM] = useState<TransportMode | ''>(''); const words = q.normalize('NFKC').toLowerCase().split(/\s+/).filter(Boolean); const hit = (...t: string[]) => { const s = plain(t.join(' ')).normalize('NFKC').toLowerCase(); return words.every((w) => s.includes(w)); };
  const withSrc = facts.filter((f) => f.sourceIds.length); const fs = withSrc.filter((f) => hit(f.name, f.fact, f.effect, eras[f.eraId - 1].name, ...f.sourceIds) && (!m || f.mode === m)); const ss = sources.filter((s) => hit(s.id, s.title, s.publisher, s.url));
  const count = sec === 'fact' ? fs.length : ss.length, total = sec === 'fact' ? withSrc.length : sources.length;
  return <div className="dict"><div className="dict-h"><h2>{sec === 'fact' ? '年表' : '出典'}<small className="dict-cnt">{count === total ? `全${total}件` : `${count}件／全${total}件`}</small></h2>
    <div className="filters"><label className="search"><Search size={15} /><input type="search" placeholder={sec === 'fact' ? '例：東海道、大井川、新幹線' : '例：国土地理院、東海道、SRC-19'} value={q} onChange={(e) => setQ(e.target.value)} aria-label="キーワード検索" /></label>{sec !== 'source' && <select value={m} onChange={(e) => setM(e.target.value as TransportMode | '')} aria-label="交通手段で絞り込む"><option value="">すべての交通手段</option>{modes.map((x) => <option key={x.id} value={x.id}>{x.label}</option>)}</select>}</div></div>
    <div className="dict-body">
      {sec === 'fact' && <div className="ages">{eras.filter((e) => fs.some((f) => f.eraId === e.id)).map((e) => <section key={e.id} id={'age-' + e.id}><header><h2>{e.short}</h2><p>{e.periodLabel}</p></header><ul>{fs.filter((f) => f.eraId === e.id).map((f) => { const M = modeById[f.mode as TransportMode]; return <li key={f.id} id={'fact-' + f.id}><div><h3><Rich text={f.name} era={f.eraId} /></h3><p className="td-k"><i style={{ background: M.ink }} />{M.label}</p></div><div><p className="fx"><Rich text={f.effect} era={f.eraId} /></p><details open={!!words.length || undefined}><summary>詳細</summary><p><Rich text={f.fact} era={f.eraId} /></p><Sources ids={f.sourceIds} text={f.name + f.fact + f.effect} /></details></div></li>; })}</ul></section>)}</div>}
      {sec === 'source' && <><ul className="srcs">{ss.map((s) => { const a = audited.get(s.id as never) ?? []; return <li key={s.id} className={a.some((x) => !x.coveredBy) ? 'warn' : ''}><b>{s.id}</b><div><a href={s.url} target="_blank" rel="noreferrer">{s.title}</a><p className="small">{s.publisher}{s.publishedOrUpdated ? `・${s.publishedOrUpdated}` : ''}{s.pdfUrl && <>・<a href={s.pdfUrl} target="_blank" rel="noreferrer">詳細PDF</a></>}</p>{a.map((x) => x.coveredBy ? <p key={x.claim} className="small">{x.claim}は、このページに記載がないため {x.coveredBy.join('・')} で確認</p> : <p key={x.claim} className="src-note"><strong>{x.kind === 'unreachable' ? '未確認' : x.kind === 'inconsistent' ? '数字の食い違い' : '本文で見つからない'}：{x.claim}</strong><br />{x.note}</p>)}</div></li>; })}</ul><StopGuides hit={hit} /></>}
      {((sec === 'fact' && !fs.length) || (sec === 'source' && !ss.length)) && <p className="empty">条件に合う項目がない。<button onClick={() => { setQ(''); setM(''); }}>条件を消す</button></p>}
    </div></div>;
}
