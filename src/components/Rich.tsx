import { AlertTriangle, ExternalLink } from 'lucide-react';
import { Fragment } from 'react';
import { auditFor } from '../data/sourceAudit';
import { sourceById } from '../data/sources';
import { linkify, type Go } from '../lib/links';
import { useStore } from '../lib/store';
export const plain = (s: string) => s.replace(/\*\*/g, '').replace(/<br>/g, ' ');
/** 文章。道・峠・宿場・関所・制度などの名前は、押すとそのページへ飛ぶ */
export function Rich({ text, era }: { text: string; /** 話の時代。1なら古代の官道へ飛ぶ */ era?: number }) {
  const { s, d } = useStore(); const here = (g: Go) => (s.tab === 'map' ? !!s.sel && (s.sel.type === g.k && s.sel.id === g.id) : s.tab === 'terr' ? g.k === 'terr' && s.pick.terr === g.id : s.tab === 'tree' ? g.k === 'tree' && s.treeSel === g.id : false); const seen = new Set<string>();
  const run = (p: string) => linkify(p, here, seen, era).map((x, i) => (typeof x === 'string' ? x : <button key={i} type="button" className="lk" onClick={() => d({ t: 'go', go: x.go })}>{x.t}</button>));
  return <>{text.split('<br>').map((l, i) => <Fragment key={i}>{i > 0 && <br />}{l.split(/\*\*(.+?)\*\*/g).map((p, j) => (j % 2 ? <strong key={j}>{run(p)}</strong> : <Fragment key={j}>{run(p)}</Fragment>))}</Fragment>)}</>;
}
export function SourceBadge({ id, text = '', all = [] }: { id: string; text?: string; all?: readonly string[] }) {
  const s = sourceById.get(id); if (!s) return null; const a = auditFor(id, text, all);
  return <a className={a ? 'src src-warn' : 'src'} href={s.url} target="_blank" rel="noreferrer" title={`${s.publisher}「${s.title}」${a ? '\n要確認: ' + a.note : ''}`}>{a && <AlertTriangle size={11} aria-label="要確認" />}{id}<ExternalLink size={10} aria-hidden /></a>;
}
/** 出典バッジの並び。出典IDが無ければ「出典なし」、照合で食い違ったものは理由を添える */
export function Sources({ ids, text = '', notes = true }: { ids: readonly string[]; text?: string; notes?: boolean }) {
  if (!ids.length) return <p className="src-row"><span className="src src-none" title="確かめられた出典がまだ付いていない項目">出典なし</span></p>;
  const warn = notes ? ids.map((id) => ({ id, a: auditFor(id, text, ids) })).filter((x) => x.a) : [];
  return <div><p className="src-row">{ids.map((id) => <SourceBadge key={id} id={id} text={text} all={ids} />)}</p>{warn.map(({ id, a }) => <p key={id} className="src-note">{id}：{a!.note}</p>)}</div>;
}
