/** 名前と読みを、書き方の違いを気にせず比べるための部品。画面の「さがす」と、読みのデータを作る台本の両方が使う */
const KANA: Record<string, string> = {}; const row = (c: string, k: string) => [...'aiueo'].forEach((v, i) => { const x = k.split(' ')[i]; if (x && x !== '-') KANA[c + v] = x; });
row('', 'あ い う え お'); row('k', 'か き く け こ'); row('s', 'さ し す せ そ'); row('t', 'た ち つ て と'); row('n', 'な に ぬ ね の'); row('h', 'は ひ ふ へ ほ'); row('m', 'ま み む め も'); row('y', 'や - ゆ - よ'); row('r', 'ら り る れ ろ'); row('w', 'わ うぃ - うぇ を'); row('g', 'が ぎ ぐ げ ご'); row('z', 'ざ じ ず ぜ ぞ'); row('d', 'だ ぢ づ で ど'); row('b', 'ば び ぶ べ ぼ'); row('p', 'ぱ ぴ ぷ ぺ ぽ'); row('f', 'ふぁ ふぃ ふ ふぇ ふぉ'); row('j', 'じゃ じ じゅ じぇ じょ'); row('v', 'ゔぁ ゔぃ ゔ ゔぇ ゔぉ');
for (const [c, k] of Object.entries({ ky: 'き', sy: 'し', ty: 'ち', ny: 'に', hy: 'ひ', my: 'み', ry: 'り', gy: 'ぎ', zy: 'じ', jy: 'じ', by: 'び', py: 'ぴ', sh: 'し', ch: 'ち' })) row(c, `${k}ゃ ${c === 'sh' || c === 'ch' ? k : '-'} ${k}ゅ ${k}ぇ ${k}ょ`);
KANA.tsu = 'つ'; const LONG: Record<string, string> = { ā: 'aa', ī: 'ii', ū: 'uu', ē: 'ee', ō: 'ou', â: 'aa', î: 'ii', û: 'uu', ê: 'ee', ô: 'ou' };
/** ローマ字を、ひらがなに。読めない綴りが混じれば undefined */
export function kanaOf(roman: string): string | undefined {
  const s = roman.normalize('NFC').toLowerCase().replace(/[āīūēōâîûêô]/g, (c) => LONG[c]).replace(/[\s\-・･.]/g, "'"); let o = '', i = 0;
  while (i < s.length) {
    const hit = [3, 2, 1].map((n) => s.slice(i, i + n)).find((x) => KANA[x]); if (hit) { o += KANA[hit]; i += hit.length; continue; }
    const c = s[i], n = s[i + 1]; if (c === "'") { i++; continue; } if ((c === 'n' || c === 'm') && (n === undefined ? c === 'n' : n === "'" || n === '’' || !/[aiueoy]/.test(n))) { o += 'ん'; i += n === "'" || n === '’' ? 2 : c === 'n' && n === 'n' && !/[aiueoy]/.test(s[i + 2] ?? '') ? 2 : 1; continue; }
    if (/[a-z]/.test(c) && (c === n || (c === 't' && n === 'c'))) { o += 'っ'; i++; continue; } return undefined;
  } return o || undefined;
}
export const hira = (s: string) => s.normalize('NFKC').replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60));
const same: [string, string][] = ['澤沢', '濱浜', '濵浜', '瀨瀬', '嶋島', '嶌島', '嶽岳', '龍竜', '國国', '廣広', '櫻桜', '髙高', '﨑崎', '齋斎', '邊辺', '條条', '鐵鉄', '縣県', '橫横', '圓円', '關関', '舘館', '藪薮', '籠篭', '檜桧', '萬万', '驛駅', '佛仏', '會会', '惠恵', '榮栄', '彌弥', '來来', '德徳', '眞真', '學学', '寶宝', '鹽塩', '淺浅', '溪渓', '峽峡', '灣湾', '鷗鴎', '祇祗', '靜静', '壽寿', '藏蔵', '豐豊', '舊旧', '莊荘', '莱来'].map((x) => [x[0], x[1]]); const plainOf = new Map(same);
/** 漢字の名前の、字体と「ヶ・が」「ノ・之」の違いをそろえる */
export const plain = (s: string) => [...s.normalize('NFKC').toLowerCase().replace(/[\s・･,、。]/g, '')].map((c) => plainOf.get(c) ?? c).join('').replace(/(?<=[一-龠々])[ヶケヵがガか](?=[一-龠])/g, 'ケ').replace(/(?<=[一-龠々])[ノの之乃](?=[一-龠])/g, 'ノ');
/** 読みの、のばす音の違いをそろえる。「おおさか」「おうさか」「osaka」が同じになる */
export const short = (k: string) => k.replace(/ー/g, '').replace(/ぢ/g, 'じ').replace(/づ/g, 'ず').replace(/([おこそとのほもよろをごぞどぼぽょ])[おう]/g, '$1').replace(/([うくすつぬふむゆるぐずぶぷゅ])う/g, '$1').replace(/([えけせてねへめれげぜでべぺ])[えい]/g, '$1');
const ROMA: Record<string, string> = {}; "あ a い i う u え e お o か ka き ki く ku け ke こ ko さ sa し si す su せ se そ so た ta ち ti つ tu て te と to な na に ni ぬ nu ね ne の no は ha ひ hi ふ hu へ he ほ ho ま ma み mi む mu め me も mo や ya ゆ yu よ yo ら ra り ri る ru れ re ろ ro わ wa を o が ga ぎ gi ぐ gu げ ge ご go ざ za じ zi ず zu ぜ ze ぞ zo だ da ぢ zi づ zu で de ど do ば ba び bi ぶ bu べ be ぼ bo ぱ pa ぴ pi ぷ pu ぺ pe ぽ po ゔ bu".split(" ").forEach((x, i, a) => { if (i % 2) ROMA[a[i - 1]] = x; });
/** のばす音と綴りの違いをそろえたローマ字。「shimbashi」も「しんばし」も sinbasi */
const flat = (r: string) => r.replace(/ou|oo/g, "o").replace(/uu/g, "u").replace(/ee|ei/g, "e");
export const romaOf = (k: string) => { let o = ""; for (const c of k) { if (c === "ん") o += "n"; else if (c === "っ") o += "*"; else if (/[ゃゅょ]/.test(c)) o = o.replace(/i$/, "") + "y" + { ゃ: "a", ゅ: "u", ょ: "o" }[c]; else if (/[ぁぃぅぇぉ]/.test(c)) o = o.replace(/[aiueo]$/, "") + { ぁ: "a", ぃ: "i", ぅ: "u", ぇ: "e", ぉ: "o" }[c]; else o += ROMA[c] ?? ""; } return flat(o.replace(/\*([a-z]?)/g, "$1$1")); };
/** 打たれたローマ字を、romaOf と同じ綴りに */
export const romaQ = (q: string) => flat(q.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z]/g, "").replace(/tch/g, "tti").replace(/ttii/g, "tti").replace(/tti([auo])/g, "tty$1").replace(/sh([auoe])/g, "sy$1").replace(/ch([auoe])/g, "ty$1").replace(/jy?([auoe])/g, "zy$1").replace(/sh/g, "s").replace(/ch/g, "t").replace(/ts/g, "t").replace(/f/g, "h").replace(/[jv]/g, (c) => (c === "j" ? "z" : "b")).replace(/d([iu])/g, "z$1").replace(/m(?=[bmp])/g, "n").replace(/l/g, "r").replace(/wo/g, "o"));
/** 濁りと小さい「っ」も見のがす。「よこかわ」と「よこがわ」 */
export const dull = (k: string) => short(k).normalize('NFD').replace(/[\u3099\u309A]/g, '').replace(/っ/g, 'つ');
