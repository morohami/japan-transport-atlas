# 地図に重ねるデータの作り方（控え）

作ったときの手順をそのまま残したもの。作業用フォルダで順に動かした道具なので、パスは動かす場所に合わせて直す。

- 宿場：`shuku.mjs`（Wikipedia の一覧と座標）→ `fill.mjs`（座標のない宿を国土地理院の住所検索で補う）→ `src/data/shukuba.json`
- 鉄道：国土数値情報 N02-24 の GeoJSON → `rail.mjs`（路線ごとにまとめ、Wikipedia の案内色をつける）→ `pack.mjs` → `src/data/rail-metro.json`、`shinkansen-stations.json`
- 藩：`tiles.mjs`（『幕末期近世村領域データセット』のタイル）→ `decode.mjs` → `assign.mjs`（支藩は本藩へ、複数の領主は「相給」）→ 次の mapshaper → `src/data/han.topo.json`

```
npx mapshaper -i ../tiles/d_6_5*.geojson combine-files snap -merge-layers force -dissolve2 k gap-fill-area=2km2 -explode -filter 'this.area>1.5e6' -clean gap-fill-area=6km2 -dissolve2 k -simplify weighted 3% -clean gap-fill-area=1km2 -each 'a=…,x=+this.innerX.toFixed(3),y=…' -rename-layers han -o han_f.topo.json format=topojson quantization=8000
```

## 2026-12-28 に足したもの

- 海岸線・県境・川：`make-base.mjs` → `japan-prefectures.topo.json` `coast-fine.topo.json` `water.json`。続けて `split-coast.mjs` で、細かい海岸線を地方ごとの `src/data/coast/0〜9.json` に分ける（画面が読むのはこちら）
- 路線の線形：`make-routes.mjs` → `route-geo.json`
- 年ごとの鉄道・高速・駅：`node --max-old-space-size=4000 scripts/data-build/make-net.mjs <N05のUTF-8> <N06のUTF-8> <N02-24のフォルダ>` → `net-lines.json` `net-stations.json`。2023〜2025年の開業と廃止は、この道具の中に直接書いてある
- 路線が何年に何割できていたか：`tsx scripts/data-build/make-route-years.ts` → `route-years.json`（上の2つの後に動かす）
- 複数の線にまたがる路線の線形：`tsx scripts/data-build/from-net-path.ts` → `route-geo.json` に足す（紀勢本線、しまなみ海道など）

## 2026-12-29 に足したもの

- 停車駅の照合：`stops.ts`（Wikipedia の駅一覧 → `stops-wiki.json`）→ `add-stations.mjs`（駅データの抜けと、1872年の区間の年の直し）→ `stops-apply.ts`（鉄道会社の案内との照合 `stop-checks.json` を重ねる）→ `src/data/stops.json`。直すときは `stop-checks.json` に書く。`stops.json` を直に直すと、次に作り直したときに消える
- 線路が開いた順：`station-days.mts`（駅の記事の「開業年月日」と Wikidata）→ `src/data/net-days.json`。駅の番号は `net-stations.json` の並びなので、駅を作り直したらこれも作り直す
- 街道と古代の道：`road-merge.mjs`（通過点をまとめる）→ `road-points.json` → `roads.ts`（旧道の線は OpenStreetMap、ない区間は標高タイルから推定）→ `route-geo.json` `route-approx.json`。`avoid.ts` は船の線だけを作る
- 国道1〜9号の線形：`national-roads.mjs <Overpassの結果のフォルダ> [--write]` → `route-geo.json`（OpenStreetMap）
- 路線の色を昔の区間につける表：`tsx scripts/data-build/make-line-segs.ts` → `line-segs.json`。区間の番号は `net-lines.json` の並びなので、作り直したらこれも作り直す
- 線路がない年の駅：`tsx scripts/data-build/station-gaps.ts` → `sta-off.json`
- `net-lines.json` は、作ったあとに10区間の開業年を手で直してある（区間番号 295・299・300 夕張線 1892、947 歌志内線 1891、175・176 室蘭線 1892、1864 東北線 1890、1897・1898 東北線 1891、2310 水郡線 1897）。`make-net.mjs` で作り直すと消える
- 線の開業日（駅の開業日だけでは決まらない区間）：`npx tsx scripts/data-build/open-days.ts`。`open-days.json`（1区間1行、出典つき。直すときはここ）→ `src/data/seg-days.json` と、`net-lines.json` の年の直し・区間の切り分け（1回だけ。`cutFrom` があれば済みの印。切り分けの日付は `open-cuts.json`）。`net-lines.json` を作り直したら、`open-days.json` の区間番号も合わせ直し、`station-gaps.ts` と `make-route-years.ts` も流す
- 西海道の枝は `road-points.json` の anc-saikai-*。駅の場所の根拠は各点の `note`
- 高速道路の長さの二重計上を除く割合：`npx tsx scripts/data-build/road-dup.ts` → `src/data/road-dup.json`。`open-days.ts` のあとに流す
- 線の開業日を全線ぶん足す：`open-days-add.mjs <フォルダ> <担当…> [--write]`。全区間を路線の年表と突き合わせた結果から、直しのいる区間だけを `open-days.json` に足す（既存の行は変えない）。線路を付け替えた区間は最初に線路が来た日、改軌・電化の日が入っていた区間は馬車鉄道などの開業日、貨物が先の区間は貨物の日（おおさか東線だけ旅客の日）。`net-lines.json` を元の形（18,493区間・道路1,500本、`cutFrom` なし）に戻してから、open-days → road-dup → station-gaps → make-route-years → make-line-segs の順に流す
- 地形の画面：`terrain-pack.ts <cases.json> <タイルの控え>` → 橋・港・国境だけ `terrain-water.mjs <水面の控え>` → `terrain-relief.mjs <タイルの控え> "" <水面の控え>`（材料は `terrain-cases.src.json`。出典のURLを仕様書の番号に直し、山越えは街道の線に沿って標高を読む。陰影は国土地理院の標高タイルから焼く）
- 国道459路線：`national-all.mjs <材料のフォルダ> [1/4]`（OpenStreetMap の路線の線を、起点から終点まで1本に引く。バイパスは通りにくくし、通り残した本線は経由点に足す。海は切れたまま）→ `national-pack.mjs` → `src/data/nroads.json`。端を手で直した路線は材料の `fix.json`。総延長は道路統計年報の数字で、線の長さと合わない路線がある
- 地図に名前を出す川と山を選ぶ決まりは `src/data/terrain.ts` の頭にある。川を足すときは `water-add.mjs`
