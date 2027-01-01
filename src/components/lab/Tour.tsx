import { ArrowRight } from 'lucide-react';
import { useEffect, useMemo, useRef } from 'react';
import { routeById } from '../../data/routes';
import { terrainById } from '../../data/terrainCases';
import { boxOf, type Box } from '../../lib/geo';
import { columnScenes } from '../../lib/columns';
import { sceneByKey, type Scene } from '../../lib/scenes';
import { seen, steps } from '../../lib/seen';
import { useStore, type Tour as T } from '../../lib/store';
import type { TaleId } from '../../data/tale';
import type { LngLat } from '../../types/atlas';
import { AtlasMap, type MapRoute } from '../map/AtlasMap';
import { Rich } from '../Rich';
import { Names, useCaseMap } from './TerrainCase';
const wide = ([a, b, c, d]: Box): Box => { const x = Math.max(0.05, (c - a) * 0.06), y = Math.max(0.05, (d - b) * 0.06); return [a - x, b - y, c + x, d + y]; };
/** 場面の地図。地形の話は、その画面と同じ絵で。ほかの話は、線と印で描く */
function useSceneMap(s: Scene) {
  const c = useCaseMap(s.step && terrainById.get(s.step[0]), s.step?.[1] ?? 0, true);
  const own = useMemo(() => { if (s.step) return undefined; const of = (ids: readonly string[], state: MapRoute['state']) => ids.flatMap((id): MapRoute[] => { const route = routeById.get(id); return route ? [{ route, state }] : []; }), on = of(s.lines, 'hl'), land = on.filter((r) => r.route.mode !== 'sea_route' && r.route.mode !== 'air'), fit = land.length && !s.key.startsWith('route:') ? land : on;
    /* 線が3本までなら、線にも名前を付ける */ const names: { at: LngLat; name: string; bare?: boolean }[] = s.pin ? [s.pin] : on.length < 4 ? on.map(({ route: r }) => ({ at: r.coordinates[r.coordinates.length >> 1] as LngLat, name: r.name.split('（')[0], bare: true })) : [];
    return { routes: [...of(s.old ?? [], 'ghost'), ...on], box: s.box ? ([...s.box] as Box) : wide(boxOf(fit.length ? fit.flatMap((r) => [...r.route.coordinates]) : [s.pin!.at])), fitKey: s.key, drawKey: s.key, hide: names.map((n) => n.name).join('、'), children: <Names ds={[]} pins={names} /> }; }, [s]);
  return (c ?? own)!;
}
/** 問いの地図。AIが選んだ場面を、順に地図で見せる。文も線も教材のもので、AIが書くのは一文の答えだけ */
export function Tour({ t }: { t: T }) {
  const { d } = useStore(); const l = t.scenes.map((k) => (sceneByKey.get(k) ?? columnScenes.get(k))!), s = l[t.at], map = useSceneMap(s), card = useRef<HTMLElement>(null); const go = (at: number) => d({ t: 'tourAt', at }), next = l[t.at + 1];
  /* 開いたときは題と答えから。進んだら、その場面が見える所まで */ const was = useRef(t.at); useEffect(() => { if (was.current !== t.at) card.current?.querySelector('.steps .on')?.scrollIntoView({ block: 'nearest' }); was.current = t.at; }, [t.at]);
  const open = ({ go: g }: Scene) => { switch (g.k) {
    case 'terr': steps.set(g.id, g.n ?? 0); return d({ t: 'pick', key: 'terr', id: g.id, tab: 'terr' });
    case 'cor': return d({ t: 'pick', key: 'cor', id: g.id, tab: 'cor' });
    case 'trip': seen.set(g.id, g.n ?? 0); return d({ t: 'pick', key: 'trip', id: g.id, tab: 'sta' });
    case 'tale': return d({ t: 'tale', id: g.id as TaleId, step: g.n ?? 0 });
    case 'sheet': return d({ t: 'read', id: g.id });
    case 'speed': return d({ t: 'tab', tab: 'speed' });
    case 'story': return d({ t: 'story', id: +g.id, step: g.n });
    case 'fact': d({ t: 'tab', tab: 'chron' }); setTimeout(() => document.getElementById('fact-' + g.id)?.scrollIntoView({ block: 'start' }), 120); return;
    default: return d({ t: 'go', go: { k: g.k, id: g.id } });
  } };
  const name = (x: Scene) => x.name.split('（')[0], max = Math.max(...(s.bars ?? []).map((b) => b[1]));
  return <div className="lab-body solo terr"><div className="case tour"><div className="case-map"><AtlasMap label={`${s.name}の地図`} {...map} /></div>
    <article className="case-card" ref={card}><h2>{t.q}</h2>{t.a ? <p className="case-lead"><Rich text={t.a} /><small>AIの答え</small></p> : t.loose && <p className="case-lead">ぴったりの答えはありませんでした。近い話です。</p>}
      <ol className="steps">{l.map((x, i) => { const head = <><span>{x.name}{x.year && <time>{x.year}</time>}</span><b>{i === t.at ? <Rich text={x.what} /> : x.what.replace(/\*\*/g, '')}</b></>; return <li key={x.key} className={i === t.at ? 'on' : ''}>{i === t.at ? <><div className="st-open">{head}</div><div>{x.effect && <p><Rich text={x.effect} /></p>}{x.bars && <ul className="bars">{x.bars.map(([k, v, w]) => <li key={k}><span>{k}</span><i style={{ width: `${(v / max) * 100}%` }} /><b>{w}</b></li>)}</ul>}<p className="tour-go">{next && <button className="btn st-next" onClick={() => go(i + 1)}>{next.src === x.src && next.year ? `次の${next.year}へ` : name(next).length > 14 ? '次へ' : `${name(next)}へ`}<ArrowRight size={14} /></button>}<button className="lk" onClick={() => open(x)}>{x.go.say}</button></p></div></> : <button onClick={() => go(i)}>{head}</button>}</li>; })}</ol>
    </article></div></div>;
}
