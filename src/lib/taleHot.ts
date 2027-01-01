import { createContext } from 'react';
import type { TaleLine } from '../data/tale';
/** 話の文でさわっている線。文は画面の外側にあるので、地図へはここを通して伝える */
export const TaleHot = createContext<{ hot: TaleLine | null; setHot: (id: TaleLine | null) => void }>({ hot: null, setHot: () => {} });
