import { ArrowLeft, BookOpen, CalendarDays, Footprints, GitFork, List, Map as MapIcon, Mountain, Route as RouteIcon, Timer } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { CorridorView } from './components/dictionary/CorridorView';
import { DictView } from './components/dictionary/DictView';
import { SpeedView } from './components/lab/SpeedView';
import { JourneyView } from './components/lab/JourneyView';
import { TerrainView } from './components/lab/TerrainView';
import { IndexView } from './components/layout/IndexView';
import { StrategyMap } from './components/map/StrategyMap';
import { TechCivicsView } from './components/trees/TechCivicsView';
import { StoreProvider, useStore, type Tab } from './lib/store';
const tabs: [Tab, string, typeof MapIcon][] = [['index', '目次', List], ['map', '地図', MapIcon], ['cor', '道筋', RouteIcon], ['terr', '地形', Mountain], ['sta', '宿場', Footprints], ['speed', '速さ', Timer], ['tree', '技術と制度', GitFork], ['chron', '年表', CalendarDays], ['src', '出典', BookOpen]];
const page = (t: Tab) => { switch (t) { case 'index': return <IndexView />; case 'map': return <StrategyMap />; case 'cor': return <div className="page"><CorridorView /></div>; case 'terr': return <TerrainView />; case 'sta': return <JourneyView />; case 'speed': return <SpeedView />; case 'tree': return <TechCivicsView />; case 'chron': return <DictView key="f" sec="fact" />; case 'src': return <DictView key="s" sec="source" />; } };
function Shell() {
  const { s, d, back, past } = useStore(); const nav = useRef<HTMLElement>(null); useEffect(() => { const n = nav.current, b = n?.querySelector<HTMLElement>('[aria-current]'); if (n && b) n.scrollTo({ left: b.offsetLeft - n.clientWidth / 2 + b.offsetWidth / 2 }); }, [s.tab]);
  return <div className="app"><header className="top">{past && <button className="back" onClick={back} aria-label={`${past}に戻る`}><ArrowLeft size={17} /><span>{past}</span></button>}<h1><button onClick={() => d({ t: 'tab', tab: 'index' })}>日本の交通網と道の成り立ち</button></h1><nav ref={nav} aria-label="画面の切り替え">{tabs.map(([id, l, I]) => <button key={id} className={id === 'chron' ? 'ref first' : id === 'src' ? 'ref' : undefined} aria-current={s.tab === id ? 'page' : undefined} onClick={() => d({ t: 'tab', tab: id })}><I size={16} />{l}</button>)}</nav></header>
    <main>{page(s.tab)}</main></div>;
}
export default function App() { return <StoreProvider><Shell /></StoreProvider>; }
