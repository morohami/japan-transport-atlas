import { useStore } from '../../lib/store';
import { TerrainPick } from './TerrainPick';
import { Tour } from './Tour';
/** 地形の画面。場所を選ぶ日本地図と、場所ひとつ分は、同じ地図の上で続いている。「さがす」の問いにAIが場面を選んだときは、その問いの地図 */
export function TerrainView() { const { s } = useStore(); return s.tour ? <Tour t={s.tour} /> : <TerrainPick />; }
