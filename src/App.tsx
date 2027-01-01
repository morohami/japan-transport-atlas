import { ArrowLeft, BookImage, BookOpen, CalendarDays, GitFork, List, Map as MapIcon, Mountain, Route as RouteIcon, Search } from 'lucide-react';
import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Boundary } from './components/Boundary';
import { StrategyMap, useMobile } from './components/map/StrategyMap';
import { loadRealGeo } from './lib/geo';
import { callsOf, tales, type TaleLine } from './data/tale';
import { actOf, StoreProvider, telling, useStore, type Tab } from './lib/store';
import { TaleHot } from './lib/taleHot';
import { inWay, topOf, wayOf } from './lib/ways';
const IndexView = lazy(() => Promise.all([import('./components/layout/IndexView'), loadRealGeo()]).then(([m]) => ({ default: m.IndexView })));
const WayView = lazy(() => Promise.all([import('./components/dictionary/WayView'), loadRealGeo()]).then(([m]) => ({ default: m.WayView })));
const TerrainView = lazy(() => Promise.all([import('./components/lab/TerrainView'), loadRealGeo()]).then(([m]) => ({ default: m.TerrainView })));
const ZukanView = lazy(() => Promise.all([import('./components/lab/ZukanView'), loadRealGeo()]).then(([m]) => ({ default: m.ZukanView })));
const Story = lazy(() => import('./components/map/Story').then((m) => ({ default: m.Story })));
const Tale = lazy(() => import('./components/map/Tale').then((m) => ({ default: m.Tale })));
const Find = lazy(() => import('./components/Find').then((m) => ({ default: m.Find })));
const TechCivicsView = lazy(() => import('./components/trees/TechCivicsView').then((m) => ({ default: m.TechCivicsView })));
const DictView = lazy(() => import('./components/dictionary/DictView').then((m) => ({ default: m.DictView })));
/** 左から順に見ていくと、道のことがわかる並び。宿場と速さは、道筋の中にある */
const tabs: [Tab, string, typeof MapIcon][] = [['index', '目次', List], ['map', '地図', MapIcon], ['terr', '地形', Mountain], ['cor', '道筋', RouteIcon], ['tree', '技術と制度', GitFork], ['zukan', 'コラム', BookImage], ['chron', '年表', CalendarDays], ['src', '出典', BookOpen]];
const page = (t: Tab) => {
  switch (t) {
    case 'map': return <StrategyMap />;
    case 'index': return <IndexView />;
    case 'cor': case 'sta': case 'speed': return <WayView />;
    case 'terr': return <TerrainView />;
    case 'zukan': return <ZukanView />;
    case 'tree': return <TechCivicsView />;
    case 'chron': return <DictView key="f" sec="fact" />;
    case 'src': return <DictView key="s" sec="source" />;
  }
};
function Shell() {
  const { s, d, back, past } = useStore(); const nav = useRef<HTMLElement>(null); const [seek, setSeek] = useState(false), shut = useCallback(() => setSeek(false), []);
  useEffect(() => { const f = (e: KeyboardEvent) => { if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey || (e.target as HTMLElement).closest('input,textarea,select')) return; e.preventDefault(); setSeek(true); }; addEventListener('keydown', f); return () => removeEventListener('keydown', f); }, []);
  useEffect(() => { const n = nav.current, b = n?.querySelector<HTMLElement>('[aria-current]'); if (n && b) n.scrollTo({ left: b.offsetLeft - n.clientWidth / 2 + b.offsetWidth / 2 }); }, [s.tab]);
  /** 横で読む話。左の画面は、その段のものに替わる。次の段が別の画面なら、上のその名前が光り、押すと話も進む */ const mobile = useMobile(), [hot, setHot] = useState<TaleLine | null>(null), line = useMemo(() => ({ hot, setHot }), [hot]), told = telling(s), steps = tales[s.taleId].steps, next = told && callsOf(steps[s.tale!]).some((c) => c.k === 'next' && c.at === 'tab') ? topOf(steps[s.tale! + 1].tab ?? 'map') : null;
  /** 道筋は、いま見ている道のまま開く。物語が宿場や速さへ呼んでいれば、そこを開く */
  const open = (id: Tab) => { if (id === next) return d({ t: 'tale', step: s.tale! + 1 }); const x = actOf(s.story); if (id !== 'cor') d({ t: 'tab', tab: id }); else if (x?.k === 'tab' && inWay(x.tab)) d({ t: 'tab', tab: x.tab }); else d({ t: 'pick', key: 'cor', id: wayOf(s), tab: 'cor' }); };
  return <TaleHot.Provider value={line}><div className={`app${s.story?.id ? ' reading' : ''}`}><header className="top">{past && <button className="back" onClick={back} aria-label={`${past}に戻る`}><ArrowLeft size={17} /><span>{past}</span></button>}<h1><button onClick={() => d({ t: 'tab', tab: 'map' })} title="地図へ">日本の交通網と道の成り立ち</button></h1><nav ref={nav} aria-label="画面の切り替え">{tabs.map(([id, l, I]) => <button key={id} data-tab={id} className={id === 'chron' ? 'ref first' : id === 'src' ? 'ref' : id === next ? 'call' : undefined} aria-current={topOf(s.tab) === id ? 'page' : undefined} onClick={() => open(id)}><I size={16} />{l}</button>)}</nav><button className="top-find" aria-expanded={seek} onClick={() => setSeek((v) => !v)}><Search size={16} /><span>さがす</span></button></header>
    <main><Boundary key={topOf(s.tab)}><Suspense fallback={<p className="view-wait" role="status"><i />読み込み中…</p>}>{told && s.tab !== 'map' ? <div className={`told-page at-${s.tab}`}>{page(s.tab)}</div> : page(s.tab)}</Suspense></Boundary>{told && <Suspense fallback={null}><Tale mobile={mobile} onHot={setHot} onFind={() => setSeek(true)} /></Suspense>}{seek && <Suspense fallback={null}><Find onClose={shut} /></Suspense>}{s.story && <Suspense fallback={null}><Story /></Suspense>}</main></div></TaleHot.Provider>;
}
export default function App() { return <StoreProvider><Shell /></StoreProvider>; }
