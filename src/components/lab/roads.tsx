import { useEffect, useRef } from 'react';
import { journeys } from '../../data/journeys';
import { scenes } from '../../data/hiza';
import { useStore } from '../../lib/store';
/** 戻ってきたときのために、街道ごとに今いる所を覚えておく。膝栗毛は 'hiza' */
export const seen = new Map<string, number>();
/** 宿場の画面を、決めた宿場から始める */
export const standAt = (road: string, id: string) => { seen.set(road, journeys.find((r) => r.id === road)!.stops.findIndex((s) => s.id === id)); };
/** 膝栗毛を、決めた場面から始める */
export const openScene = (i: number) => { seen.set('hiza', i); };
/** 上に並ぶ、道と膝栗毛の切り替え */
export function Roads() {
  const { s, d } = useStore(); const on = s.pick.trip; const row = useRef<HTMLDivElement>(null); useEffect(() => { const e = row.current, b = e?.querySelector<HTMLElement>('[aria-pressed=true]'); if (e && b) e.scrollTo({ left: b.offsetLeft - e.clientWidth / 2 + b.offsetWidth / 2 }); }, [on]); const pick = (id: string) => d({ t: 'pick', key: 'trip', id });
  return <div className="jn-roads" ref={row} role="group" aria-label="道を選ぶ">{journeys.map((x) => <button key={x.id} aria-pressed={x.id === on} onClick={() => pick(x.id)}><b>{x.name}</b><span>{x.from}→{x.to}</span></button>)}
    <button className="hz-tab" aria-pressed={on === 'hiza'} onClick={() => pick('hiza')}><b>東海道中膝栗毛</b><span>弥次さん喜多さんの旅　{scenes.length}場面</span></button></div>;
}
