/** 地形の場所がある、いまの都道府県。線の通る県を japan-prefectures の形と照らして書いた（昔の流れだけが通る県は省く） */
const t: Record<string, string> = {
  北海道: 'kushiro p-hakodate', '青森 北海道': 'seikan', 岩手: 'nakayama', '岩手 宮城': 'kitakami', 秋田: 'omono', 山形: 'p-sakata', '福島 宮城': 'kunimi', '栃木 福島': 'k-sakai-myojin',
  新潟: 'shinano agano oyashirazu p-ogi p-niigata', '群馬 新潟': 'mikuni', '群馬 長野': 'usui', '埼玉 群馬': 'k-kannagawa', '埼玉 茨城': 'k-kurihashi', '茨城 栃木': 'k-nogi', '埼玉 茨城 千葉': 'tone', '埼玉 東京': 'arakawa', 東京: 'sumida p-tokyo',
  '東京 神奈川': 'rokugo k-kobotoke', '神奈川 千葉': 'aqualine-case', 神奈川: 'banyu sakawa p-yokohama k-sakaigi', '神奈川 静岡': 'hakone', '神奈川 山梨': 'k-suwa-bansho', 山梨: 'sasago', '山梨 長野': 'k-kunizakai', '山梨 静岡': 'fujikawa', 長野: 'shiojiri', '長野 岐阜': 'misaka k-shinchaya',
  静岡: 'satta okitsu abekawa oigawa tenryugawa imagire setogawa p-shimoda k-senganhi', '静岡 愛知': 'k-sakaijuku', 愛知: 'p-nagoya k-sakaibashi', '愛知 三重': 'shichiri', '岐阜 愛知 三重': 'kiso', '岐阜 滋賀': 'k-nemonogatari', 三重: 'p-hoza p-anori', '三重 滋賀': 'suzuka',
  石川: 'p-fukura', '石川 富山': 'kurikara', 福井: 'kinome p-tsuruga', '滋賀 福井': 'fukasaka', 滋賀: 'yokota', '滋賀 京都': 'ousaka', '京都 大阪': 'yodogawa', '奈良 大阪': 'yamatogawa', 大阪: 'kankuu p-osaka', 兵庫: 'p-shibayama p-kobe', 和歌山: 'p-oshima',
  '兵庫 徳島 岡山 香川 広島 愛媛': 'honshi-case', 島根: 'p-yunotsu', 広島: 'oyama', 山口: 'kinmeiji p-shimonoseki', '山口 福岡': 'kanmon-strait', 愛媛: 'misaka-iyo tosaka', '愛媛 高知': 'sasagamine', 福岡: 'p-hakata', '佐賀 長崎': 'tawarazaka', 長崎: 'p-nagasaki', 熊本: 'futae',
};
const full = (p: string) => p + (p === '北海道' ? '' : p === '東京' ? '都' : p === '京都' || p === '大阪' ? '府' : '県');
const by = new Map(Object.entries(t).flatMap(([p, ids]) => ids.split(' ').map((id) => [id, p.split(' ')] as const)));
/** 地図の形の名前（県・都・府・道つき） */
export const prefsOf = (id: string) => (by.get(id) ?? []).map(full);
/** 札に出す短い書き方 */
export const prefLabel = (id: string) => { const p = by.get(id) ?? []; return p.length > 3 ? `${full(p[0])}ほか${p.length - 1}県` : p.length === 1 ? full(p[0]) : p.join('・'); };
/** いまの呼び名 */
export const nowName: Record<string, string> = { rokugo: '多摩川', banyu: '相模川', yokota: '野洲川', imagire: '浜名湖' };
/** 地図の点。山越えは峠、ほかは名所の1つめか範囲の中ほど。それで外れる所だけ書く */
export const spotAt: Record<string, [number, number]> = { fujikawa: [138.632, 35.135] };
