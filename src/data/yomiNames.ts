import { posts } from './posts';
/** 「さがす」に使う、宿場・地形の話・関所の読みと別の名前。駅と市区町村の読みは yomi.json（scripts/data-build/make-yomi.ts が書く） */
const post = `しながわ かわさき かながわ ほどがや とつか ふじさわ ひらつか おおいそ おだわら はこね みしま ぬまづ はら よしわら かんばら ゆい おきつ えじり ふちゅう まりこ おかべ ふじえだ しまだ かなや にっさか かけがわ ふくろい みつけ はままつ まいさか あらい しらすか ふたがわ よしだ ごゆ あかさか ふじかわ おかざき ちりゅう なるみ みや くわな よっかいち いしやくし しょうの かめやま せき さかした つちやま みなくち いしべ くさつ おおつ ふしみ よど ひらかた もりぐち
いたばし わらび うらわ おおみや あげお おけがわ こうのす くまがや ふかや ほんじょう しんまち くらがの たかさき いたはな あんなか まついだ さかもと かるいざわ くつかけ おいわけ おたい いわむらだ しおなだ やわた もちづき あしだ ながくぼ わだ しもすわ しおじり せば もとやま にえかわ ならい やぶはら みやのこし ふくしま あげまつ すはら のじり みどの つまご まごめ おちあい なかつがわ おおい おおくて ほそくて みたけ ふしみ おおた うぬま かのう ごうど みえじ あかさか たるい せきがはら います かしわばら さめがい ばんば とりいもと たかみや えちがわ むさ もりやま くさつ おおつ
せんじゅ そうか こしがや かすかべ すぎと さって くりはし なかだ こが のぎ ままだ おやま しんでん こがねい いしばし すずめのみや うつのみや とくじら おおさわ いまいち はついし
しらさわ うじいえ きつれがわ さくやま おおたわら なべかけ こえぼり あしの しらさか しらかわ
ないとうしんじゅく しもたかいど かみたかいど こくりょう しもふだ かみふだ しもいしわら かみいしわら ふちゅう ひの はちおうじ こまぎの こぼとけ おばら よせ よしの せきの うえのはら つるかわ のたじり いぬめ しもとりさわ かみとりさわ さるはし こまはし おおつき しもはなさき かみはなさき しもはつかり なかはつかり しらの あみだかいどう くろのだ こまかい つるせ かつぬま くりはら いさわ こうふやなぎまち にらさき だいがはら きょうらいし つたき かなざわ かみすわ`.split(/\s+/);
export const postKana = new Map(posts.map((p, i) => [p.id, post[i]])); export const postKanaSize = post.length;
/** 読み｜別の名前。川は、いまの名前や大きな川の名前でも見つかるようにする */
const terr = `tone とねがわ|江戸川 えどがわ
arakawa あらかわ|荒川放水路
yodogawa よどがわ うじがわ|巨椋池 おぐらいけ
yamatogawa やまとがわ
kitakami きたかみがわ
shinano しなのがわ|大河津分水 関屋分水
agano あがのがわ
kiso きそさんせん きそがわ|木曽川 長良川 揖斐川 ながらがわ いびがわ
omono おものがわ
kushiro くしろがわ
seikan つがるかいきょう せいかん|青函トンネル 青函連絡船 海底トンネル
kanmon-strait かんもんかいきょう|関門トンネル 関門橋 海底トンネル
honshi-case せとないかい せとおおはし しまなみかいどう あかしかいきょう|瀬戸大橋 明石海峡大橋 しまなみ海道 大鳴門橋 本四架橋
aqualine-case とうきょうわん あくあらいん|アクアライン 海ほたる 海底トンネル
kankuu かんさいくうこう かんくう|関空 関西国際空港
hakone はこねとうげ|箱根の山 丹那トンネル たんなとんねる
satta さったとうげ|薩た峠
suzuka すずかとうげ
usui うすいとうげ|横川 アプト式
shiojiri しおじりとうげ|塩嶺トンネル
sasago ささごとうげ
nakayama じゅうさんぼんぎとうげ なかやまとうげ|中山峠
mikuni みくにとうげ|清水トンネル 大清水トンネル 谷川岳 国境の長いトンネル 雪国 しみずとんねる
kinome きのめとうげ|北陸トンネル ほくりくとんねる
oyama おおやまとうげ|瀬野八 せのはち
kunimi くにみとうげ
misaka みさかとうげ|恵那山トンネル えなさんとんねる
ousaka おうさかやま おうさかとうげ|逢坂の関
oyashirazu おやしらず|子不知 天険
tawarazaka たわらざかとうげ
kurikara くりからとうげ
fukasaka ふかさかごえ|深坂トンネル
futae ふたえのとうげ|立野
kinmeiji きんめいじとうげ
misaka-iyo みさかとうげ
tosaka とさかとうげ
sasagamine ささがみね
rokugo ろくごうがわ たまがわ|多摩川 六郷の渡し
banyu ばにゅうがわ さがみがわ|相模川
sakawa さかわがわ
fujikawa ふじかわ
okitsu おきつがわ
abekawa あべかわ|安倍川餅 あべかわもち
oigawa おおいがわ|蓬莱橋
tenryugawa てんりゅうがわ
imagire いまぎれ はまなこ|浜名湖 新居の渡し
shichiri しちりのわたし|宮の渡し 伊勢湾
setogawa せとがわ
yokota よこたがわ やすがわ|野洲川
sumida すみだがわのはし すみだがわ|隅田川
p-sakata さかたこう
p-ogi おぎこう|佐渡
p-fukura ふくらこう
p-shibayama しばやまこう
p-yunotsu ゆのつこう|石見銀山
p-shimonoseki しものせきこう
p-oshima おおしまこう
p-hoza ほうざうらこう
p-anori あのりこう
p-shimoda しもだこう|黒船
p-hakodate はこだてこう
p-yokohama よこはまこう
p-nagasaki ながさきこう|出島 でじま
p-kobe こうべこう|兵庫津
p-niigata にいがたこう
p-tokyo とうきょうこう
p-nagoya なごやこう
p-osaka おおさかこう
p-hakata はかたこう|鴻臚館 こうろかん
p-tsuruga つるがこう|松原客館
k-sakaigi さかいぎ
k-senganhi さかいがわ せんがんどい
k-sakaijuku さかいじゅく
k-sakaibashi さかいばし
k-kannagawa かんながわのわたし
k-shinchaya しんちゃや
k-nemonogatari ねものがたりのさと
k-kobotoke こぼとけとうげ
k-suwa-bansho すわばんしょ
k-kunizakai こっかいばし
k-kurihashi くりはしのわたし
k-nogi こが のぎ
k-sakai-myojin さかいのみょうじん
k-all くにざかい こっきょう`.split('\n');
export const terrKana = new Map(terr.map((l) => { const [id, ...r] = l.split(' '), all = r.join(' ').split(/[ |]/); return [id, { kana: all.filter((x) => /^[ぁ-ゖー]+$/.test(x)), also: all.filter((x) => !/^[ぁ-ゖー]+$/.test(x)) }]; }));
export const markKana: Record<string, string> = Object.fromEntries('横須賀停車場 よこすかていしゃじょう 野磨駅家跡 やまのうまや 鈴鹿関跡 すずかのせき 不破関跡 ふわのせき 白河関跡 しらかわのせき 箱根関所 はこねせきしょ 新居関所 あらいせきしょ 碓氷関所 うすいせきしょ 福島関所 ふくしませきしょ 小仏関所 こぼとけせきしょ 栃本関所 とちもとせきしょ 高輪大木戸 たかなわおおきど 四谷大木戸 よつやおおきど 千住大橋 せんじゅおおはし 両国橋 りょうごくばし 新大橋 しんおおはし 永代橋 えいたいばし 吾妻橋 あづまばし 旧新橋停車場 きゅうしんばしていしゃじょう'.split(' ').reduce<[string, string][]>((a, x, i) => { if (i % 2) a[a.length - 1][1] = x; else a.push([x, '']); return a; }, []));
