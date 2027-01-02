import { useStore } from '../../lib/store';
import { ColumnShelf } from './ColumnShelf';
import { Reading } from './Reading';
/** コラムのタブ。7つの問いの一覧。地形から開く1枚ずつの読みものも、ここに出す */
export function ZukanView() { const { s } = useStore(); return s.read ? <Reading key={s.read.id} id={s.read.id} from={s.read.at} /> : <ColumnShelf />; }
