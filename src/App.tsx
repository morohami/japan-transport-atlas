import { ArrowLeft, BookOpen, CalendarDays, Compass, Footprints, GitFork, List, Map as MapIcon, Mountain, Route as RouteIcon, Search, Timer } from 'lucide-react';
import { Fragment, lazy, Suspense, useEffect, useRef, useState } from 'react';
import { Boundary } from './components/Boundary';
import { StrategyMap } from './components/map/StrategyMap';
import { loadRealGeo } from './lib/geo';
import { StoreProvider, useStore, type Tab } from './lib/store';
const IndexView = lazy(() => Promise.all([import('./components/layout/IndexView'), loadRealGeo()]).then(([m]) => ({ default: m.IndexView })));
const CorridorView = lazy(() => Promise.all([import('./components/dictionary/CorridorView'), loadRealGeo()]).then(([m]) => ({ default: m.CorridorView })));
const TerrainView = lazy(() => Promise.all([import('./components/lab/TerrainView'), loadRealGeo()]).then(([m]) => ({ default: m.TerrainView })));
const JourneyView = lazy(() => Promise.all([import('./components/lab/JourneyView'), loadRealGeo()]).then(([m]) => ({ default: m.JourneyView })));
const SpeedView = lazy(() => Promise.all([import('./components/lab/SpeedView'), loadRealGeo()]).then(([m]) => ({ default: m.SpeedView })));
const Story = lazy(() => import('./components/map/Story').then((m) => ({ default: m.Story })));
const SearchModal = lazy(() => import('./components/SearchModal').then((m) => ({ default: m.SearchModal })));
const TechCivicsView = lazy(() => import('./components/trees/TechCivicsView').then((m) => ({ default: m.TechCivicsView })));
const DictView = lazy(() => import('./components/dictionary/DictView').then((m) => ({ default: m.DictView })));
const tabs: [Tab, string, typeof MapIcon][] = [['index', '目次', List], ['map', '地図', MapIcon], ['cor', '道筋', RouteIcon], ['terr', '地形', Mountain], ['sta', '宿場', Footprints], ['speed', '速さ', Timer], ['tree', '技術と制度', GitFork], ['chron', '年表', CalendarDays], ['src', '出典', BookOpen]];
const page = (t: Tab) => {
  switch (t) {
    case 'map': return <StrategyMap />;
    case 'index': return <IndexView />;
    case 'cor': return <div className="page"><CorridorView /></div>;
    case 'terr': return <TerrainView />;
    case 'sta': return <JourneyView />;
    case 'speed': return <SpeedView />;
    case 'tree': return <TechCivicsView />;
    case 'chron': return <DictView key="f" sec="fact" />;
    case 'src': return <DictView key="s" sec="source" />;
  }
};
function Shell() {
  const { s, d, back, past } = useStore(); const nav = useRef<HTMLElement>(null); const [searchOpen, setSearchOpen] = useState(false);
  useEffect(() => { const n = nav.current, b = n?.querySelector<HTMLElement>('[aria-current]'); if (n && b) n.scrollTo({ left: b.offsetLeft - n.clientWidth / 2 + b.offsetWidth / 2 }); }, [s.tab]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setSearchOpen((v) => !v); return; }
      if (e.key === '/' && !e.ctrlKey && !e.metaKey && !e.altKey && !(e.target as HTMLElement).closest('input,textarea,select')) { e.preventDefault(); setSearchOpen(true); }
    };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, []);
  return <div className={`app${s.story?.id ? ' reading' : ''}`}><header className="top">{past && <button className="back" onClick={back} aria-label={`${past}に戻る`}><ArrowLeft size={17} /><span>{past}</span></button>}<h1><button onClick={() => d({ t: 'tab', tab: 'index' })}>日本の交通網と道の成り立ち</button></h1><nav ref={nav} aria-label="画面の切り替え">{tabs.map(([id, l, I]) => <Fragment key={id}><button data-tab={id} className={id === 'chron' ? 'ref first' : id === 'src' ? 'ref' : undefined} aria-current={s.tab === id && !(id === 'map' && s.story) ? 'page' : undefined} onClick={() => d({ t: 'tab', tab: id })}><I size={16} />{l}</button>{id === 'map' && <button data-tab="story" className={s.story ? 'story-on' : undefined} aria-current={s.story && s.tab === 'map' ? 'page' : undefined} onClick={() => d({ t: 'story', id: s.story?.id === 0 ? null : 0 })}><Compass size={16} />物語</button>}</Fragment>)}</nav><button className="top-search" onClick={() => setSearchOpen(true)} aria-label="地名・路線を検索" title="地名・路線を検索（/）"><Search size={15} /><span>検索</span></button></header>
    <main><Boundary key={s.tab}><Suspense fallback={<p className="view-wait" role="status"><i />読み込み中…</p>}>{page(s.tab)}</Suspense></Boundary>{s.story && <Suspense fallback={null}><Story /></Suspense>}{searchOpen && <Suspense fallback={null}><SearchModal onClose={() => setSearchOpen(false)} /></Suspense>}</main></div>;
}
export default function App() { return <StoreProvider><Shell /></StoreProvider>; }
