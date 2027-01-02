# 日本の交通網と道の成り立ち

古代から現代までの交通網を、目次・地図・地形・道筋（移り変わり・宿場・速さ）・技術と制度の路線図・コラム・年表・出典で見る教材。

## 見る

- 公開サイト：https://morohami.github.io/japan-transport-atlas/ （`main` に push すると自動で更新される）

- `npm run build` のあと `dist/` を配信して開く（`file://` では動かない）。このPCでは Claude の `.claude/launch.json` の `transport-atlas`（http://localhost:3468）で配信できる
- 地図の地形と県境は同梱なので、通信なしで表示できる。「地理院地図を重ねる」だけ通信が必要

## 直す

- **文章・数値・出典の正本は `docs/spec.md`**。直したら `npm run gen` で `src/data/`（`sources.ts` `generated.ts` `statsRaw.ts`）を作り直す。この3つは手で直さない
- 路線の経由地は `src/data/places.ts` と `routes.ts`、拠点は `nodes.ts`。地形の画面の場所は、橋・港・国境もふくめて `terrain-cases.json`（文はここを直してよい。作り直しは `terrain-pack.ts`）、国道459路線は `nroads.json`
- 「地形」の画面は `src/components/lab/TerrainPick.tsx`、右の年表は `TerrainCase.tsx` の `PlaceCard`、分け方と並び順は `terrainTops.ts`。「コラム」の一覧は `ZukanView.tsx`、1枚ずつの画面は `Reading.tsx`、文は `src/data/zukan.ts` と `src/data/read/`。13番（山手線）の入口は `terrainCases.ts` の `towns`
- 関所・大木戸・渡し・橋・駅家は `landmarks.ts`、宿場と新幹線の駅は `posts.ts`、運ぶ速さは `speeds.ts`
- 宿場ごとの一文と家数・旅籠などは `post-text.json`、藩ごとの一言・藩主家・その後は `han-text.json`
- 年のつまみで動く鉄道・高速の線と駅は `net-lines.json` `net-stations.json`、路線の実際の線形は `route-geo.json`、年ごとの開通の割合は `route-years.json`
- `shukuba.json` `rail-metro.json` `shinkansen-stations.json` `han.topo.json` は加工したデータ。作り方は `scripts/data-build/README.md`
- 出典の本文と合わなかった記述は `src/data/sourceAudit.ts` に書く。画面に「要確認」と出る。別の出典で確かめたら `coveredBy` に書くと「要確認」が消える
- 枝番つきの出典（`SRC-03b` など）には、2026-12-28 に探し直して足したものがある。出典の件数を変えたら `scripts/check-data.ts` の件数も直す
- 最後に `npm run check`（出典・前提・路線のつながり・数字の写し漏れ）と `npm run build`

- 概略の線（古代の官道・航路など）の経由地を変えたら `npx tsx scripts/data-build/avoid.ts` で `route-approx.json` を作り直す。陸の線は海へ、海の線は陸へ出ない形に引き直す
- 駅の並びと、快速などが停まる駅は `src/data/stops.json`。鉄道会社の案内との照合は `scripts/data-build/stop-checks.json` に書き、`stops-apply.ts` で重ねる（手順は scripts/data-build/README.md）。`npx tsx scripts/data-build/stops.ts <作業フォルダ>` で Wikipedia の各路線の「駅一覧」から作り直す（1分10回までの制限があるので時間がかかる）。画面の部品は `src/components/map/LineWalk.tsx`
- あとから加えた鉄道の線形は `npx tsx scripts/data-build/from-net.ts` で `route-geo.json` に足す
- 「道筋」の画面は `src/components/dictionary/WayView.tsx`。宿場と速さはこの中で開き、どの道に何を並べるかは `src/lib/ways.ts` で決める。宿場を順に進む画面は `src/components/lab/JourneyView.tsx`。関所や渡しをどの宿場の前後に置くかは、`src/data/journeys.ts` の `weave` で決める
- 道筋の下の帯に出る山の高さは `src/data/road-profile.json`（`scripts/data-build/road-profile.ts` が、昔の道の線に沿って国土地理院の標高タイルから読む）。北海道と四国は線路ぞいの土地の高さ。道にまつわる話は `src/data/corStories.ts` の `at` の道の所に出す。コラムに同じ話があるものは `told` を付け、道筋では入口だけを置く
- 文章の中の名前（道・峠・宿場・関所・町・制度）は、`src/components/Rich.tsx` が自動でリンクにする。名前と飛び先の対応は `src/lib/links.ts`。飛び先があるかは `npm run check` が調べる
- 左上の「← 戻る」の履歴は `src/lib/store.tsx`。いま見ている所（`where`）が変わるたびに、前の画面とスクロールの位置を40件まで覚える
- 時代を替えたときに線が年の順に延びる動きは、時間割が `src/lib/sweep.ts`、絵が `src/components/map/NetSweep.tsx`、街道と航路の線が `AtlasMap.tsx` の `RouteLine`。直す人とAIへの決まりは `AGENTS.md`
- 年を進めたときに線が延びる順は `src/lib/grow.ts`。名前が変わっただけの線の見分けは `src/lib/net.ts` の `inherit`

## 仕様書にないもの

- 停車駅は Wikipedia の表を、鉄道会社の案内と照合したもの（種別のある168の一覧すべて）。釜石線と東北線の一ノ関〜盛岡は、いま花巻〜遠野が運転見合わせ中なので、2026年9月号の平日の時刻表（保存版）で確かめた。都営新宿線は直通する京王の図による。2027年3月13日から都営新宿線の急行が岩本町にも停まるので、改正のあとに見直す。催しの日だけの臨時停車は、案内の図にないものを通過とした
- 線が延びる順は、駅の開業日（Wikipedia の駅の記事と Wikidata）で並べる。日付が分かるのは、道路を除く線路の約93%。残りと高速道路は、すでに開いていた線の端から先へ延ばす推定

- 鉄道・高速の線形は国のデータの形。街道と古代の道は、宿場・駅・峠を順に通る線で、旧道の実測線（OpenStreetMap）がある区間はそれをたどり、ない区間は標高から推定。古代の道は『延喜式』（10世紀）の駅を基準とし、場所に諸説ある駅を含む（`scripts/data-build/road-points.json` の c が「推定」のもの）。西海道は門司〜大宰府〜薩摩国府だけで、豊後・日向への道は引いていない。船の線は模式
- 鉄道と高速のデータは2025年まで（`src/lib/net.ts` の `YEAR1`）。年のつまみはその先の「未来」も2053年（`YEARX`）まで進む。リニアと整備新幹線の見込みは `src/data/future.ts`（名前・時期・ラベルの位置）、`route-years.json`（線が延びる年。9999は未定）、`routes.ts` の Turn 7（説明）の3か所を合わせて直す。線の形は OpenStreetMap の工事中・計画の線で、名古屋〜大阪だけは道筋が決まっていないので概略
- 版ごとに何が変わったかは `docs/変わった所.md`
- 地点の座標は、仕様書になく補ったもの。拠点ごとの時代別の役割名も同じ
- 運ぶ速さは、公的な資料で確かめた江戸・東京と京・大阪・神戸の間だけ。明治の郵便など、確かめられなかった値は載せていない
- 明治〜現代の駅と線は、国土数値情報の年に合わせて出す。元データが1950年からのため、それより前に廃止された駅や線は出ない。路線の色は現代だけ
- 「運ぶ速さ」の地図の位置は、同じ速さで進んだとみなした目安。「道のり」の帯の上の位置は、道のりの記録がない関所などを直線の距離で割りふった目安
- 藩のエリアは慶応4年（1868年）1月1日の一時点（使ったデータがこの時点だけ）。境目は現代の農業集落の境界で代用していて、北海道は元データにない
- 路線の色は Wikipedia の一覧にある案内色。京阪本線・鴨東線・阪神本線・阪神なんば線は、線ごとの色を確認できず灰色

## 地図データの出所

物語「東京から京都まで、どうやって行く？」の下の図（東海道と1889年の線路の高さ）、「箱根を、どう抜けるか」の下の図（箱根の道の高さと丹那の山の断面、山手線にそった地面の高さ）：国土地理院の標高タイルを加工。明朝体：Shippori Mincho B1（SIL Open Font License 1.1）から、使う字だけを抜き出したもの。図の足柄路と江戸の道は、知られた地点をいまの道でつないだおおよその道筋
地形と、橋・港・国境の地図の川幅：国土地理院の標高タイルとベクトルタイルを加工。海岸線・県境：国土数値情報 行政区域（平成26年）を加工。川と湖：© OpenStreetMap contributors（ODbL）

宿場の絵（歌川広重「東海道五拾三次之内」55枚、渓斎英泉・歌川広重「木曽海道六拾九次之内」71枚）：東京国立博物館蔵。ColBase（https://colbase.nich.go.jp/）をもとに縮小。『東海道中膝栗毛』の話と狂歌は、国立国会図書館デジタルコレクションの1910年版（著作権切れ）で確かめた

絵を足すときは `src/data/postArt.ts` の一覧に書き、`node scripts/data-build/post-art.mjs <tokaido か nakasendo> <元の絵の置き場>` で縮める。『東海道中膝栗毛』はコラムの番外で、文は `src/data/taleHiza.ts`。

## 重ねるデータの出所と利用条件

この教材は非商用。データごとの条件は次のとおりで、画面では「出典」に出る。

- 鉄道：国土数値情報 鉄道データ N02-24（国土交通省、CC BY 4.0）を加工
- **鉄道と駅の年つきデータ（`net-lines.json` `net-stations.json` `route-years.json`）：国土数値情報 N05-22。利用条件は非商用で、複製物の再配布は除かれている（[利用約款](https://nlftp.mlit.go.jp/ksj/other/agreement_02.html) 第1条）。このデータを取り出して配らない。商用で使うときは、外すか国土交通省に確認する**
- 高速道路：国土数値情報 N06-25（国土交通省）を加工。2018年度以降をその年の現況として使うなら CC BY 4.0、この教材のように時系列で使うなら非商用（条件は上の鉄道と同じ）
- 川・湖・国道459路線・旧道・橋（`water.json` `nroads.json` `route-geo.json` ほか）：© OpenStreetMap contributors（ODbL 1.0）を加工。加工したデータも同じ条件で扱う
- 地形と川幅、「地理院地図を重ねる」：国土地理院の地理院タイル（国土地理院コンテンツ利用規約、PDL1.0）を加工
- 宿場の絵：ColBase の利用規約（CC BY 4.0 互換）。出典と、縮小したことを書く
- 駅の開業日：Wikipedia（CC BY-SA 4.0）と Wikidata（CC0）
- 「さがす」の駅・市区町村の読みと、市区町村の位置（`src/data/yomi.json`）：Wikidata（CC0）。`npx tsx scripts/data-build/make-yomi.ts` で作り直せる。宿場と「地形」の話の読みは手書き（`src/data/yomiNames.ts`）。「住所で探す」を押したときだけ、打った言葉を国土地理院の住所検索へ送る
- 「AIが地図で答える」：「さがす」に打った問いに、ぴったりの話が見つからないときだけボタンが出る。押すと、打った質問が Cloudflare の中継（`worker/`）へ送られ、Workers AI の bge-m3 で意味の近い場面を引き、Gemma 4 がその中から選ぶ。中継の場所は `VITE_ANSWER_URL`。なければボタンは出ない
- 宿場の家数・本陣・旅籠：コトバンク「宿場（五街道宿駅一覧）」。藩の一言：Wikipedia の各藩の記事
- 藩のエリア（`src/data/han.topo.json`）：『幕末期近世村領域データセット』（ROIS-DS人文学オープンデータ共同利用センター作成）、「幕末期近世村領域データ」（本田謙一氏）、農業集落境界データ（農林水産省「地域の農業を見て・知って・活かすDB」）を加工。元が CC BY-SA 4.0 なので、このファイルも同じ条件で扱う
- 駅の並びと停車する種別（`src/data/stops.json`）：Wikipedia の各路線の駅一覧（CC BY-SA 4.0）を加工。このファイルも同じ条件で扱う
- 宿場の名称と位置、路線の案内色：Wikipedia（CC BY-SA 4.0）。座標のない宿場は国土地理院の住所検索
