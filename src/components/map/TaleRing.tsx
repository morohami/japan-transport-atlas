import raw from '../../data/tale-yamanote.json';
import { toXY } from '../../lib/geo';
import type { LngLat } from '../../types/atlas';
interface Ring { km: number; step: number; prof: number[]; parts: { y: number; l: LngLat[] }[]; stops: [name: string, at: number, from: number, id: number, lng: number, lat: number][] }
const ring = raw as unknown as Ring, TOTAL = 34.5, GREEN = '#9fd93a';
const paths = ring.parts.map((p) => ({ y: p.y, d: 'M' + p.l.map((q) => toXY(q).map((v) => v.toFixed(3)).join(',')).join('L') }));
/** 1本にほどいた輪の、区間の始まりと終わり（km） */ const spans = (() => { const y = [1885, 1903, 1883, 1925, 1919, 1910, 1909, 1872], first = ['品川', '池袋', '田端', '上野', '神田', '東京', '新橋', '浜松町'].map((n) => ring.stops.find((s) => s[0] === n)![1]); return y.map((v, i) => ({ y: v, a: first[i], b: first[i + 1] ?? ring.km })); })();
/** 山手線の輪。できた区間だけを太く、まだの所は点線で */
/** 駅として開いた年。鉄道のデータでは、田町は仮の乗り場ができた1876年、東京は近くに仮の駅ができた1910年になっている。新橋は、いまの場所に移った年 */ const opened: Record<string, number> = { 田町: 1909, 新橋: 1909, 東京: 1914 };
const from = (s: Ring['stops'][number]) => opened[s[0]] ?? s[2];
/** いつも名前を出す駅 */ const SAY = ['品川', '渋谷', '新宿', '池袋', '田端', '上野', '神田', '東京', '新橋'], LEFT = ['目黒', '渋谷', '新宿', '高田馬場', '目白', '池袋'];
const pts = ring.parts.flatMap((p) => p.l.map(toXY));
/** 駅の点を、緑の線の上に乗せる */
const onRing = (p: readonly [number, number]) => { let b = p, m = Infinity; for (let i = 1; i < pts.length; i++) { const [x, y] = pts[i - 1], dx = pts[i][0] - x, dy = pts[i][1] - y, u = Math.max(0, Math.min(1, ((p[0] - x) * dx + (p[1] - y) * dy) / (dx * dx + dy * dy || 1))), q = [x + dx * u, y + dy * u] as const, e = Math.hypot(q[0] - p[0], q[1] - p[1]); if (e < m) { m = e; b = q; } } return b; };
const at = new Map(ring.stops.map((s) => [s[0], onRing(toXY([s[4], s[5]]))]));
/** はじめの新橋駅（のちの汐留）と、浜松町からそこまでの線路。輪からは少し外れている */ const OLD = toXY([139.7615, 35.666]), stub = 'M' + [at.get('浜松町')!, [739.94, 571.16], OLD].map((p) => p.join(',')).join('L'), BRIDGE = toXY([139.7744, 35.6838]);
/** 物語のあいだ、駅のレイヤーから外す駅。まだ駅になっていない所と、輪の側で点を打つ所 */
export const ringOwn = (name: string, year: number) => SAY.includes(name) || year < (opened[name] ?? 0);
export function TaleRing({ year, more = [], picked, small }: { /** 携帯では、込みあう名前を省く */ small: boolean; /** 江戸は 0 */ year: number; /** その段だけ名前を足す駅 */ more?: readonly string[]; /** 選んでいる駅。輪の側で点を打つ駅は、ここで黄色にする */ picked?: string }) {
  const names = ring.stops.filter((s) => from(s) <= year && (small ? SAY.includes(s[0]) && s[0] !== '神田' && s[0] !== '田端' : SAY.includes(s[0]) || more.includes(s[0]))).map((s) => ({ n: s[0], p: at.get(s[0])! })); if (year && year < 1909) names.push({ n: '新橋', p: OLD }); if (!year) names.push({ n: '日本橋', p: BRIDGE });
  return <g className="tr" aria-hidden>{year > 0 && year < 1909 && <path className="tr-stub" d={stub} />}{paths.map((p, i) => (p.y <= year ? <g key={`${i}on`} className="tr-on"><path className="tr-glow" d={p.d} /><path className="tr-case" d={p.d} /><path className="tr-line" d={p.d} pathLength={1} /></g> : <path key={i} className="tr-next" d={p.d} />))}{names.filter((q) => q.n !== picked || SAY.includes(q.n)).map(({ n, p }) => { const l = LEFT.includes(n); return <g key={n} className={n === picked ? 'tr-pick' : undefined} transform={`translate(${p[0]},${p[1]})`}><g className="unscale"><circle r={4.5} /><text x={l ? -11 : 11} y={4.5} textAnchor={l ? 'end' : 'start'}>{n}</text></g></g>; })}</g>;
}
/** 輪を品川で切って、1本にほどいた図。高さは地面 */
export function RingCut({ year, w, h, names }: { year: number; w: number; h: number; names: readonly string[] }) {
  const T = h < 120 ? 36 : 46, B = h < 120 ? 20 : 24, top = 44, X = (k: number) => 30 + (k / ring.km) * (w - 50), Y = (m: number) => h - B - (m / top) * (h - T - B), at = (k: number) => ring.prof[Math.max(0, Math.min(ring.prof.length - 1, Math.round(k / ring.step)))];
  const line = (a: number, b: number) => { let d = ''; for (let k = a; ; k = Math.min(b, k + 0.2)) { d += (d ? 'L' : 'M') + X(k).toFixed(1) + ',' + Y(at(k)).toFixed(1); if (k >= b) return d; } };
  const built = Math.round((spans.filter((s) => s.y <= year).reduce((v, s) => v + s.b - s.a, 0) * TOTAL) / ring.km); const whole = year >= 1925;
  const marks = [...ring.stops.map((s) => ({ n: s[0], k: s[1], from: from(s) })), { n: '品川', k: ring.km, from: 1872 }];
  return <svg className="tf tf-ring" width={w} height={h} role="img" aria-label={`山手線を品川で切ってほどいた図。34.5キロのうち${whole ? 'ぜんぶ' : `約${built}キロ`}がつながった`}>
    {(h < 120 ? [0, 40] : [0, 20, 40]).map((m) => <g key={m}><line x1={30} x2={w - 20} y1={Y(m)} y2={Y(m)} /><text x={24} y={Y(m) + 4} textAnchor="end">{m || ''}</text></g>)}<text x={6} y={Y(40) - 10}>高さ m</text>
    <path className="tf-g" d={line(0, ring.km) + `L${X(ring.km)},${Y(0)}L${X(0)},${Y(0)}Z`} />
    {spans.map((s, i) => <path key={i + (s.y <= year ? 'on' : '')} className={s.y <= year ? 'tc-on' : 'tc-next'} d={line(s.a, s.b)} pathLength={s.y <= year ? 1 : undefined} />)}
    {marks.filter((m) => m.from <= year).map((m) => <circle key={m.k} cx={X(m.k)} cy={Y(at(m.k))} r={names.includes(m.n) ? 4.5 : 2.6} />)}
    {marks.filter((m) => names.includes(m.n)).map((m) => <text key={m.k} className={m.from <= year ? 'tf-e' : 'tf-e tc-dim'} x={X(m.k)} y={h - 6} textAnchor={m.k > ring.km - 0.1 ? 'end' : m.k < 0.1 ? 'start' : 'middle'}>{m.n}</text>)}
    {year > 0 && <text className="tc-km" x={w - 20} y={h < 120 ? 22 : 32} textAnchor="end">{built === 35 || whole ? '34.5' : built}<tspan>km ／ 34.5km</tspan></text>}
  </svg>;
}
/** 環の長さくらべ。開いた分を塗る */
const loops: [name: string, km: number, open: number, color: string][] = [['都心環状線', 14.8, 14.8, '#3ecf8e'], ['山手線', 34.5, 34.5, GREEN], ['中央環状線', 47, 47, '#3ecf8e'], ['外環道', 85, 50, '#3ecf8e'], ['圏央道', 300, 278, '#3ecf8e']];
export function RingBars({ w, h }: { w: number; h: number }) { const g = (h - 16) / loops.length, L = 96, X = (k: number) => (k / 300) * (w - L - 90); return <svg className="tf tf-ring" width={w} height={h} role="img" aria-label={'環の長さ。' + loops.map((l) => `${l[0]}${l[1]}キロ`).join('、')}>{loops.map(([n, km, open, c], i) => { const y = 8 + g * i + g / 2; return <g key={n}><text className="tf-e" x={L - 10} y={y + 4} textAnchor="end">{n}</text><rect className="tb-all" x={L} y={y - g * 0.28} width={X(km)} height={g * 0.56} rx={3} /><rect x={L} y={y - g * 0.28} width={X(open)} height={g * 0.56} rx={3} fill={c} /><text className="tb-n" x={L + X(km) + 8} y={y + 5}>{km}km</text></g>; })}</svg>; }
/** 目次の札に置く、輪だけの絵 */
export const RingMark = () => { const all = ring.parts.flatMap((p) => p.l).map(toXY), xs = all.map((p) => p[0]), ys = all.map((p) => p[1]), x = Math.min(...xs), y = Math.min(...ys), w = Math.max(...xs) - x, h = Math.max(...ys) - y, m = h * 0.06; return <svg className="ix-ring" viewBox={`${x - m} ${y - m} ${w + m * 2} ${h + m * 2}`} aria-hidden><path d={'M' + all.map((p) => p.join(',')).join('L') + 'Z'} fill="none" stroke="currentColor" strokeWidth={h * 0.055} strokeLinejoin="round" /></svg>; };
