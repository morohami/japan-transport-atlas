import { createContext, useContext, useLayoutEffect, type ComponentProps, type DependencyList, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import type { Box } from '../../lib/geo';
import type { AtlasMap } from '../map/AtlasMap';
/** 道筋の3つの見方が、地図に頼むこと。地図は1枚で、見方を替えても作り直さない。reach は、その道のふだんの範囲に収まらないときだけ */
export type WayMap = Partial<Pick<ComponentProps<typeof AtlasMap>, 'label' | 'routes' | 'hide' | 'onRoute' | 'drawKey' | 'spot'>> & { reach?: Box };
export interface Frame { side: HTMLElement; foot: HTMLElement; over: HTMLElement; map: (m: WayMap) => void }
export const FrameCtx = createContext<Frame | null>(null);
const put = (k: 'side' | 'foot' | 'over') => ({ children }: { children: ReactNode }) => createPortal(children, useContext(FrameCtx)![k]);
/** 横の1枚・地図の下の帯・地図の上に置く言葉。見方の部品は地図の中にあり、ここから外へ出す */
export const Side = put('side'), Foot = put('foot'), Over = put('over');
export function useWayMap(m: WayMap, deps: DependencyList) { const { map } = useContext(FrameCtx)!; useLayoutEffect(() => { map(m); return () => map({}); }, deps); } // eslint-disable-line
