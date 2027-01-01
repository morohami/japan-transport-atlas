import { ArrowLeft, BookImage, BookOpen, CalendarDays, Footprints, GitFork, List, Map as MapIcon, Mountain, Route as RouteIcon, Search, Timer } from 'lucide-react';
import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { Boundary } from './components/Boundary';
import { StrategyMap } from './components/map/StrategyMap';
import { loadRealGeo } from './lib/geo';
import { StoreProvider, useStore, type Tab } from './lib/store';
const IndexView = lazy(() => Promise.all([import('./components/layout/IndexView'), loadRealGeo()]).then(([m]) => ({ default: m.IndexView })));
const CorridorView = lazy(() => Promise.all([import('./components/dictionary/CorridorView'), loadRealGeo()]).then(([m]) => ({ default: m.CorridorView })));
const TerrainView = lazy(() => Promise.all([import('./components/lab/TerrainView'), loadRealGeo()]).then(([m]) => ({ default: m.TerrainView })));
const ZukanView = lazy(() => Promise.all([import('./components/lab/ZukanView'), loadRealGeo()]).then(([m]) => ({ default: m.ZukanView })));
const JourneyView = lazy(() => Promise.all([import('./components/lab/JourneyView'), loadRealGeo()]).then(([m]) => ({ default: m.JourneyView })));
const SpeedView = lazy(() => Promise.all([import('./components/lab/SpeedView'), loadRealGeo()]).then(([m]) => ({ default: m.SpeedView })));
const Story = lazy(() => import('./components/map/Story').then((m) => ({ default: m.Story })));
const Find = lazy(() => import('./components/Find').then((m) => ({ default: m.Find })));
const TechCivicsView = lazy(() => import('./components/trees/TechCivicsView').then((m) => ({ default: m.TechCivicsView })));
const DictView = lazy(() => import('./components/dictionary/DictView').then((m) => ({ default: m.DictView })));
const tabs: [Tab, string, typeof MapIcon][] = [['index', '目次', List], ['map', '地図', MapIcon], ['cor', '道筋', RouteIcon], ['terr', '地形', Mountain], ['zukan', 'コラム', BookImage], ['sta', '宿場', Footprints], ['speed', '速さ', Timer], ['tree', '技術と制度', GitFork], ['chron', '年表', CalendarDays], ['src', '出典', BookOpen]];
const page = (t: Tab) => {
  switch (t) {
    case 'map': return <StrategyMap />;
    case 'index': return <IndexView />;
    case 'cor': return <div className="page"><CorridorView /></div>;
    case 'terr': return <TerrainView />;
    case 'zukan': return <ZukanView />;
    case 'sta': return <JourneyView />;
    case 'speed': return <SpeedView />;
    case 'tree': return <TechCivicsView />;
    case 'chron': return <DictView key="f" sec="fact" />;
    case 'src': return <DictView key="s" sec="source" />;
  }
};
function Shell() {
  const { s, d, back, past } = useStore(); const nav = useRef<HTMLElement>(null); const [seek, setSeek] = useState(false), shut = useCallback(() => setSeek(false), []);
  useEffect(() => { const f = (e: KeyboardEvent) => { if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey || (e.target as HTMLElement).closest('input,textarea,select')) return; e.preventDefault(); setSeek(true); }; addEventListener('keydown', f); return () => removeEventListener('keydown', f); }, []);
  useEffect(() => { const n = nav.current, b = n?.querySelector<HTMLElement>('[aria-current]'); if (n && b) n.scrollTo({ left: b.offsetLeft - n.clientWidth / 2 + b.offsetWidth / 2 }); }, [s.tab]);
  return <div className={`app${s.story?.id ? ' reading' : ''}`}><header className="top">{past && <button className="back" onClick={back} aria-label={`${past}に戻る`}><ArrowLeft size={17} /><span>{past}</span></button>}<h1><button onClick={() => d({ t: 'tab', tab: 'index' })}>日本の交通網と道の成り立ち</button></h1><nav ref={nav} aria-label="画面の切り替え">{tabs.map(([id, l, I]) => <button key={id} data-tab={id} className={id === 'chron' ? 'ref first' : id === 'src' ? 'ref' : undefined} aria-current={s.tab === id ? 'page' : undefined} onClick={() => d({ t: 'tab', tab: id })}><I size={16} />{l}</button>)}</nav><button className="top-find" aria-expanded={seek} onClick={() => setSeek((v) => !v)}><Search size={16} /><span>さがす</span></button></header>
    <main><Boundary key={s.tab}><Suspense fallback={<p className="view-wait" role="status"><i />読み込み中…</p>}>{page(s.tab)}</Suspense></Boundary>{seek && <Suspense fallback={null}><Find onClose={shut} /></Suspense>}{s.story && <Suspense fallback={null}><Story /></Suspense>}</main></div>;
}
export default function App() { return <StoreProvider><Shell /></StoreProvider>; }
