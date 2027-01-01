/** 「さがす」の点検。言葉を入れて、ねらいの結果が上に出るかを見る。`npx tsx scripts/check-find.ts`（言葉を付けると、その結果だけを出す） */
import { postKanaSize, terrKana } from '../src/data/yomiNames'; import { posts } from '../src/data/posts'; import { terrainCases } from '../src/data/terrainCases'; import { columns } from '../src/lib/columns'; import { find, stockUp } from '../src/lib/find';
/** 言葉 → 期待するもの。t=いちばん上の話、T=話のどれか、p=いちばん上の町、w=道、s=ほかの読みもの。名前の一部でよい */
const want = `三島 p三島 t箱根峠
みしま p三島 t箱根峠
mishima p三島 t箱根峠
三島駅 p三島
みしまえき p三島
三島宿 p三島
新宿 p新宿
しんじゅく p新宿
Shinjuku p新宿
とうきょう p東京
tokyo p東京
おおさか p大阪
osaka p大阪
Ōsaka p大阪
新大阪 p新大阪
shinosaka p新大阪
関が原 p関ケ原
関ヶ原 p関ケ原
せきがはら p関ケ原
保土ケ谷 p保土ケ谷
濱松 p浜松
よこがわ p横川
長浜 p長浜
滋賀 長浜 p長浜
愛媛 長浜 p伊予長浜
滋賀県 T逢坂山
軽井沢町 p軽井沢
世田谷区 p世田谷
豊岡市 p豊岡
はこだて p函館 T函館港
おやしらず t親不知
oyashirazu t親不知
うすいとうげ t碓氷峠
多摩川 t六郷川
たまがわ T六郷川
相模川 t馬入川
浜名湖 t今切
丹那トンネル t箱根峠 w丹那トンネル
アクアライン t東京湾 w東京湾アクアライン
しまなみ海道 t瀬戸内海
青函トンネル t津軽海峡
国道17号 w国道17号
17号 w国道17号
こくどう1ごう w国道1号
国道１号線 w国道1号
東名 w東名高速道路
とうめい w東名高速道路
東海道新幹線 w東海道新幹線
箱根関所 w箱根関所
五畿七道 s五畿七道
いちばん高い峠はどこ？ t神坂峠
一番長いトンネル t津軽海峡
石垣島 p石垣
東海道五十三次 w東海道
箱根駅伝 T箱根峠
島根県の港 t温泉津港
新幹線はいつできた w東海道新幹線
三島はなぜ栄えたの p三島
海底トンネル T津軽海峡
峠 T箱根峠
国境の長いトンネル t三国峠
熱海 p熱海
塩の道 w千国街道
紫式部 T木ノ芽峠
清盛 T深坂越
ぼた餅 T境木
ロシア T十三本木峠
なぜ大井川に橋がないの？ t大井川
大井川はなぜ橋がない t大井川
青函トンネルはなぜ掘ったの t津軽海峡
海の下のトンネル T津軽海峡
歯車で登る坂 T碓氷峠
人の肩で渡った川 T酒匂川
渋沢栄一 T境川
はまなつ p浜松
しんじゅっく p新宿
tokyp p東京
高松 p高松
福島 p福島
日本橋 p日本橋
田中角栄 s*
運河 T*
神戸 p神戸 t神戸港
京都 p京都
那覇 p*
稚内 p稚内`.split('\n').map((l) => { const m = /^(.*?) ([tTpws](?:\S+)(?: [tTpws]\S+)*)$/.exec(l)!; return [m[1], m[2].split(' ')] as const; });
const st = await stockUp(); const say = (q: string) => { const r = find(q, st); return !r ? 'なし' : `話 ${r.tales.map((t) => t.name + (t.km === undefined ? '' : ` ${Math.round(t.km)}km`) + (t.snip ? `〔${t.snip.map(([x, o]) => (o ? `*${x}*` : x)).join('')}〕` : '')).join('、')} ¦ 町 ${r.towns.map((t) => `${t.name}（${t.where}）${t.came.map((c) => c.label).join('/')}`).join('、')} ¦ 道 ${r.ways.map((w) => w.name).join('、')} ¦ 言葉 ${r.words.map((w) => `${w.name}〔${w.snip.map(([x, o]) => (o ? `*${x}*` : x)).join('')}〕`).join('、')}${r.loose ? ' ¦ 住所' : ''}`; };
const args = process.argv.slice(2); if (args.length) { for (const q of args) console.log(q, '→', say(q)); process.exit(0); }
let bad = 0; if (postKanaSize !== posts.length) { bad++; console.log(`宿場の読み ${postKanaSize}、宿場 ${posts.length}`); } for (const c of terrainCases) if (!terrKana.has(c.id)) { bad++; console.log('読みのない話', c.id); }
/* コラムは、足しただけで、題から引けること */ for (const c of columns) if (!find(c.title, st)!.words.some((w) => w.to.k === c.to.k && w.to.id === c.to.id)) { bad++; console.log('題で引けないコラム', c.title); }
let slow = 0, sum = 0; for (const [q, ws] of want) { const t0 = performance.now(), r = find(q, st)!, ms = performance.now() - t0; slow = Math.max(slow, ms); sum += ms; const has = (l: string[], x: string) => (x === '*' ? l.length > 0 : l.some((n) => n.includes(x)));
  const no = ws.filter((w) => { const k = w[0], x = w.slice(1); return !(k === 't' ? has(r.tales.slice(0, 1).map((v) => v.name), x) : k === 'T' ? has(r.tales.map((v) => v.name), x) : k === 'p' ? has(r.towns.slice(0, 1).map((v) => v.name.replace(/[ヶヵ]/g, 'ケ')), x) : k === 'w' ? has(r.ways.map((v) => v.name), x) : has(r.words.map((v) => v.name), x)); }); if (no.length) { bad++; console.log('×', q, no.join(' '), '→', say(q).slice(0, 420)); } }
console.log(`${want.length}語、外れ${bad}。1語の平均${(sum / want.length).toFixed(1)}ミリ秒、いちばん遅くて${slow.toFixed(0)}ミリ秒`); process.exit(bad ? 1 : 0);
