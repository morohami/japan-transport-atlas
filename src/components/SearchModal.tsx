import { MapPin, Search, X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { loadLazyIndex, searchGsiAddress, searchLocal, type LazyIndex, type SearchHit } from '../lib/search';
import { useStore } from '../lib/store';

export function SearchModal({ onClose }: { onClose: () => void }) {
  const { d } = useStore();
  const [q, setQ] = useState('');
  const [extra, setExtra] = useState<LazyIndex | null>(null);
  const [loadingIdx, setLoadingIdx] = useState(true);
  const [gsiHits, setGsiHits] = useState<SearchHit[]>([]);
  const [gsiState, setGsiState] = useState<'idle' | 'loading' | 'done' | 'error'>('idle');
  const [gsiMsg, setGsiMsg] = useState<string | null>(null);
  const [idx, setIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    inputRef.current?.focus();
    let live = true;
    loadLazyIndex().then((data) => {
      if (live) { setExtra(data); setLoadingIdx(false); }
    }, () => { if (live) setLoadingIdx(false); });
    return () => { live = false; abortRef.current?.abort(); };
  }, []);

  const localHits = useMemo(() => searchLocal(q, extra), [q, extra]);

  const runGsi = useCallback((query: string) => {
    const trimmed = query.trim();
    abortRef.current?.abort();
    if (trimmed.length < 2) {
      setGsiHits([]); setGsiState('idle'); setGsiMsg(null);
      return;
    }
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    setGsiState('loading');
    setGsiMsg(null);
    searchGsiAddress(trimmed, ctrl.signal).then((res) => {
      if (ctrl.signal.aborted) return;
      setGsiHits(res.items);
      setGsiState(res.status === 'error' ? 'error' : 'done');
      setGsiMsg(res.message ?? null);
    }).catch(() => { /* aborted */ });
  }, []);

  useEffect(() => {
    const trimmed = q.trim();
    if (trimmed.length < 2) {
      abortRef.current?.abort();
      setGsiHits([]); setGsiState('idle'); setGsiMsg(null);
      return;
    }
    if (localHits.length >= 3) {
      abortRef.current?.abort();
      setGsiHits([]); setGsiState('idle'); setGsiMsg(null);
      return;
    }
    const timer = window.setTimeout(() => runGsi(trimmed), 420);
    return () => window.clearTimeout(timer);
  }, [q, localHits.length, runGsi]);

  const allHits = useMemo(() => [...localHits, ...gsiHits], [localHits, gsiHits]);
  useEffect(() => { setIdx(0); }, [q, allHits.length]);

  const pick = useCallback((hit: SearchHit) => {
    const t = hit.target;
    switch (t.k) {
      case 'route': d({ t: 'jump', routeIds: [t.id], label: t.label }); break;
      case 'node': d({ t: 'jumpNode', id: t.id }); break;
      case 'post': d({ t: 'jumpPost', id: t.id }); break;
      case 'shin': d({ t: 'jumpShin', id: t.id, at: t.at, from: t.from }); break;
      case 'mark': d({ t: 'jumpMark', id: t.id }); break;
      case 'terr': d({ t: 'pick', key: 'terr', id: t.id, tab: 'terr' }); break;
      case 'nr': d({ t: 'jumpNr', id: t.id, y: t.y, box: t.box }); break;
      case 'sta': d({ t: 'jumpSta', id: t.id, at: t.at, from: t.from, to: t.to }); break;
      case 'han': d({ t: 'jumpHan', id: t.id, at: t.at }); break;
      case 'gsi': d({ t: 'place', at: t.at, name: t.name }); break;
    }
    onClose();
  }, [d, onClose]);

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); onClose(); return; }
    if (e.key === 'ArrowDown') { e.preventDefault(); setIdx((i) => (allHits.length ? (i + 1) % allHits.length : 0)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setIdx((i) => (allHits.length ? (i - 1 + allHits.length) % allHits.length : 0)); }
    else if (e.key === 'Enter') {
      e.preventDefault();
      if (allHits[idx]) pick(allHits[idx]);
      else if (q.trim().length >= 2) runGsi(q);
    }
  };

  const trimmed = q.trim();
  const examples = ['東海道', '箱根', '国道17号', '長浜', '青函トンネル', '品川'];

  return (
    <div className="search-bg" role="presentation" onClick={onClose}>
      <section className="search-dlg" role="dialog" aria-modal="true" aria-label="地名・路線検索" onClick={(e) => e.stopPropagation()} onKeyDown={onKeyDown}>
        <div className="search-in">
          <Search size={17} aria-hidden />
          <input
            ref={inputRef}
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="路線・駅・国道・宿場・関所・地名を探す"
            aria-label="路線・駅・国道・宿場・関所・地名を探す"
            autoComplete="off"
          />
          {q && <button className="search-clr" onClick={() => { setQ(''); inputRef.current?.focus(); }} aria-label="入力を消す"><X size={15} /></button>}
          <button className="search-x" onClick={onClose} aria-label="検索を閉じる"><X size={18} /></button>
        </div>

        <div className="search-body">
          {!trimmed ? (
            <div className="search-empty">
              <p>路線・拠点・宿場・関所・地形・国道459路線・鉄道駅・幕末の藩からすぐ探せる。見つからない住所や地名は国土地理院から引く。</p>
              <div className="search-chips" aria-label="検索の例">
                {examples.map((ex) => <button key={ex} onClick={() => { setQ(ex); inputRef.current?.focus(); }}>{ex}</button>)}
              </div>
              {loadingIdx && <p className="search-note">駅・国道・藩の索引を読み込み中…</p>}
            </div>
          ) : (
            <>
              {localHits.length > 0 && (
                <div className="search-sec">
                  <h3>収録データ（{localHits.length}件）</h3>
                  <ul role="listbox" aria-label="収録データの検索結果">
                    {localHits.map((h, i) => (
                      <li key={h.key}>
                        <button className={idx === i ? 'on' : undefined} onMouseEnter={() => setIdx(i)} onClick={() => pick(h)}>
                          <span className="search-b">{h.badge}</span>
                          <span className="search-t"><strong>{h.title}</strong><small>{h.sub}</small></span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {trimmed.length >= 2 && (
                <div className="search-sec">
                  <div className="search-sh">
                    <h3>地名・住所（国土地理院）</h3>
                    {gsiState !== 'loading' && (
                      <button className="search-more" onClick={() => runGsi(trimmed)}>
                        <MapPin size={13} />{gsiState === 'idle' ? '地名でも探す' : 'もう一度探す'}
                      </button>
                    )}
                  </div>
                  {gsiState === 'loading' && <p className="search-note">国土地理院の地名検索に問い合わせ中…</p>}
                  {gsiState === 'error' && gsiMsg && <p className="search-err" role="status">{gsiMsg}</p>}
                  {gsiState === 'done' && gsiHits.length === 0 && <p className="search-note">該当する地名は見つからなかった。</p>}
                  {gsiHits.length > 0 && (
                    <ul role="listbox" aria-label="国土地理院の検索結果">
                      {gsiHits.map((h, j) => {
                        const i = localHits.length + j;
                        return (
                          <li key={h.key}>
                            <button className={idx === i ? 'on' : undefined} onMouseEnter={() => setIdx(i)} onClick={() => pick(h)}>
                              <span className="search-b gsi-b">{h.badge}</span>
                              <span className="search-t"><strong>{h.title}</strong><small>{h.sub}</small></span>
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              )}

              {localHits.length === 0 && gsiState !== 'loading' && gsiHits.length === 0 && !gsiMsg && (
                <p className="search-note">{loadingIdx ? '駅・国道・藩の索引を読み込み中…' : '該当する項目が見つからなかった。'}</p>
              )}
            </>
          )}
        </div>
      </section>
    </div>
  );
}
