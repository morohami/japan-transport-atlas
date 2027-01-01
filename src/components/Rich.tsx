import { Fragment, useEffect, useState } from 'react';
import type { AuditRule } from '../data/sourceAudit';
import { linkify, type Go } from '../lib/links';
import { useStore } from '../lib/store';
export const plain = (s: string) => s.replace(/\*\*/g, '').replace(/<br>/g, ' ');
/** 文章。道・峠・宿場・関所・制度などの名前は、押すとそのページへ飛ぶ */
export function Rich({ text, era }: { text: string; /** 話の時代。1なら古代の官道へ飛ぶ */ era?: number }) {
  const { s, d } = useStore(); const here = (g: Go) => (s.tab === 'map' ? !!s.sel && (s.sel.type === g.k && s.sel.id === g.id) : s.tab === 'terr' ? g.k === 'terr' && s.pick.terr === g.id : s.tab === 'tree' ? g.k === 'tree' && s.treeSel === g.id : false); const seen = new Set<string>();
  const run = (p: string) => linkify(p, here, seen, era).map((x, i) => (typeof x === 'string' ? x : <button key={i} type="button" className="lk" onClick={() => d({ t: 'go', go: x.go })}>{x.t}</button>));
  return <>{text.split('<br>').map((l, i) => <Fragment key={i}>{i > 0 && <br />}{l.split(/\*\*(.+?)\*\*/g).map((p, j) => (j % 2 ? <strong key={j}>{run(p)}</strong> : <Fragment key={j}>{run(p)}</Fragment>))}</Fragment>)}</>;
}
type SrcMod = { sourceById: typeof import('../data/sources').sourceById; auditFor: (id: string, text?: string, all?: readonly string[]) => AuditRule | undefined };
let srcCache: SrcMod | null = null;
let srcPromise: Promise<SrcMod> | null = null;
const loadSources = (): Promise<SrcMod> => {
  if (srcCache) return Promise.resolve(srcCache);
  return (srcPromise ??= Promise.all([import('../data/sources'), import('../data/sourceAudit')]).then(([a, b]) => (srcCache = { sourceById: a.sourceById, auditFor: b.auditFor }), (e) => { srcPromise = null; throw e; }));
};
/** 出典。本文には「出典」の一言だけを置き、押すと資料の名前が開く。1つの画面に1か所だけ。照合で食い違ったものは、開いた中に理由を添える */
export function Sources({ ids, text = '', notes = true }: { ids: readonly string[]; text?: string; notes?: boolean }) {
  const [open, setOpen] = useState(false);
  const [mod, setMod] = useState<SrcMod | null>(() => srcCache); const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!open || mod) return;
    let live = true; setFailed(false);
    loadSources().then((m) => { if (live) setMod(m); }, () => { if (live) setFailed(true); });
    return () => { live = false; };
  }, [open, mod]);
  const l = [...new Set(ids)]; if (!l.length) return <p className="cite">出典なし</p>;
  return <details className="cite" onToggle={(e) => setOpen(e.currentTarget.open)}><summary>出典</summary>{open && (mod ? <ul>{l.map((id) => { const s = mod.sourceById.get(id), a = notes ? mod.auditFor(id, text, l) : undefined; return s && <li key={id}><a href={s.url} target="_blank" rel="noreferrer">{s.title}</a> {s.publisher}{a && <p>{a.note}</p>}</li>; })}</ul> : <p className="small">{failed ? '読み込めなかった。開き直すと、もう一度読む。' : '読み込み中…'}</p>)}</details>;
}
