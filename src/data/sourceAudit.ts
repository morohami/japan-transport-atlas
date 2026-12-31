import type { SourceId } from './sources';
/**
 * 2026-12-28 に出典の本文と突き合わせて見つけた不一致。
 * coveredBy あり：その出典には記載がないが、並べて付けた別の出典で確認できた（要確認は出ない）。
 * coveredBy なし：公的な出典を探しても確かめられなかった。画面に「要確認」と出る。
 */
export interface AuditRule { sourceId: SourceId; match: RegExp; coveredBy?: SourceId[]; claim: string; note: string; kind: 'missing' | 'unreachable' | 'inconsistent' }
export const auditRules: readonly AuditRule[] = [
  // --- 確かめられていないもの ---
  { sourceId: 'SRC-17', match: /[\s\S]/, claim: '首都高の技術ページ', note: 'ページを開けず、本文を確かめられなかった。代わりに、別の出典（SRC-17b）で確かめた。', kind: 'unreachable' },
  { sourceId: 'SRC-03b', match: /百貨店/, coveredBy: ['SRC-03d'], claim: '私鉄の鉄道＋宅地＋百貨店の一体経営', note: '鉄道国有法の公布（1906年）と私鉄の開業は載っているが、宅地や百貨店との一体経営の記述は見つからなかった。', kind: 'missing' },
  { sourceId: 'SRC-03b', match: /御殿場回りの急勾配/, coveredBy: ['SRC-03e'], claim: '丹那トンネルによる急勾配の解消', note: '1934年に御殿場経由から熱海経由へ替わったことは載っているが、急勾配の解消という説明は見つからなかった。', kind: 'missing' },
  // --- 別の出典で確かめたもの ---
  { sourceId: 'SRC-02', match: /淀川|三十石/, coveredBy: ['SRC-02b', 'SRC-02c'], claim: '淀川舟運（過書船・三十石船）', note: '五街道のページで、淀川舟運の記述は見つからなかった。', kind: 'missing' },
  { sourceId: 'SRC-06b', match: /羽田/, coveredBy: ['SRC-06c'], claim: '品川駅と羽田空港の直結', note: '品川駅の新設経緯のページで、羽田空港の記述は見つからなかった。', kind: 'missing' },
  { sourceId: 'SRC-07', match: /昭和45年法律第71号/, coveredBy: ['SRC-07d'], claim: '全国新幹線鉄道整備法の法令番号', note: '法令番号の記述は見つからなかった。', kind: 'missing' },
  { sourceId: 'SRC-10', match: /1672/, coveredBy: ['SRC-24'], claim: '1672年の西廻り航路整備', note: '本文に年の記述は見つからなかった。', kind: 'missing' },
  { sourceId: 'SRC-10', match: /小樽|三国/, coveredBy: ['SRC-10c', 'SRC-10d'], claim: '小樽・三国の寄港地', note: '本文に地名の記述は見つからなかった。', kind: 'missing' },
  { sourceId: 'SRC-12', match: /2013/, coveredBy: ['SRC-12b'], claim: '東横線×副都心線の直通開始 2013年', note: '検討開始と地下化決定までのページで、直通開始の記述は見つからなかった。', kind: 'missing' },
  { sourceId: 'SRC-13b', match: /津波|高波/, coveredBy: ['SRC-13c', 'SRC-13d'], claim: '東名の津波・高波リスクと新東名の山側ルート', note: '津波や高波の記述は見つからなかった。', kind: 'missing' },
  { sourceId: 'SRC-16', match: /2000年/, coveredBy: ['SRC-16b'], claim: '大深度地下使用法 2000年公布', note: '公布年の記述は見つからなかった。', kind: 'missing' },
  { sourceId: 'SRC-18', match: /瀬戸大橋/, coveredBy: ['SRC-18c'], claim: '瀬戸大橋 1988年', note: '明石海峡大橋のページで、瀬戸大橋の記述は見つからなかった。', kind: 'missing' },
  { sourceId: 'SRC-18b', match: /アウトレット/, coveredBy: ['SRC-18d'], claim: '木更津の大型商業施設（アウトレット等）', note: 'アウトレットの記述は本文にない。', kind: 'missing' },
  { sourceId: 'SRC-23', match: /丹那|碓氷|関門/, coveredBy: ['SRC-03b', 'SRC-03c'], claim: '丹那・関門トンネル、碓氷峠のアプト式', note: '青函トンネルのページで、丹那・関門・碓氷の記述は見つからなかった。', kind: 'missing' },
  { sourceId: 'SRC-29', match: /千歳/, coveredBy: ['SRC-29b'], claim: '千歳周辺の半導体工場に伴う需要', note: '半導体関連の需要は載っているが、概要に「千歳」の地名はない。', kind: 'missing' },
  { sourceId: 'SRC-136e', match: /上松|小野の滝/, coveredBy: ['SRC-136', 'SRC-136c'], claim: '上松の絵の作者は歌川広重', note: '資料は作者を英泉とするが、絵の署名と中山道広重美術館の記録は広重。', kind: 'inconsistent' },
];
export const openRules = auditRules.filter((a) => !a.coveredBy);
export function auditFor(sourceId: string, text = '', all: readonly string[] = []): AuditRule | undefined {
  return auditRules.find((a) => a.sourceId === sourceId && a.match.test(text) && !(a.coveredBy?.some((c) => all.includes(c))));
}
