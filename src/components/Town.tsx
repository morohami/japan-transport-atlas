import { posts, roads, staffOf, type Post } from '../data/posts';
/** 街道の中で目立つ数だけに、順位を添える */
const rank = (p: Post, k: 'houses' | 'inns' | 'honjin' | 'waki') => { const v = p[k] ?? 0, l = posts.filter((x) => x.road === p.road).map((x) => x[k] ?? 0), n = l.filter((x) => x > v).length + 1, same = l.filter((x) => x === v).length, r = roads[p.road].name; if (same > 2) return ''; if (n === 1) return `${r}で最多`; if (k !== 'houses' && k !== 'inns') return ''; return n <= 3 ? `${r}で${n}番目` : v === Math.min(...l) ? `${r}で最少` : ''; };
/** 宿場の決まった数字。文章には書かず、ここにまとめる */
export function Town({ p }: { p: Post }) {
  const [men, horse] = staffOf(p).split('・'); const cells: [string, string, string, string][] = [['家数', p.houses.toLocaleString(), '軒', rank(p, 'houses')], ['旅籠（宿屋）', String(p.inns), '軒', rank(p, 'inns')], ['本陣', String(p.honjin), '軒', rank(p, 'honjin')], ['脇本陣', p.waki === null ? '—' : String(p.waki), p.waki === null ? '' : '軒', rank(p, 'waki')], ['人足', men.replace('人', ''), '人', ''], ['馬', horse.replace('疋', ''), '疋', '']];
  return <div><h3 className="town-h">1843年ごろの町</h3><dl className="town">{cells.map(([k, v, u, r]) => <div key={k}><dt>{k}</dt><dd>{v}<small>{u}</small></dd>{r && <dd className="town-r">{r}</dd>}</div>)}</dl></div>;
}
