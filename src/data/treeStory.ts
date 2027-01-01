import type { PlaceName } from './places';
/** 「技術と制度」の1項目の話。困りごと→きっかけ→解き方→残ったこと、の順。残ったことが、次の項目を呼ぶ */
export interface TreeTale {
  /** 困りごとを、問いの形で */ q: string;
  /** きっかけになった出来事 */ spark: readonly [when: string, what: string];
  trouble: string; how: string; left: string;
  /** いちばん目を引く数字 */ big: readonly [num: string, unit: string, of: string];
  /** くらべる2つ。数は棒の長さ、言葉は見出し */ vs?: readonly (readonly [name: string, n: number, shown: string])[];
  /** 次の項目が、なぜ要ったか */ next?: Record<string, string>;
  /** 地図に名前を出す所 */ pins?: readonly PlaceName[];
  ids: readonly string[];
}
export const treeTale: Record<string, TreeTale> = {};
