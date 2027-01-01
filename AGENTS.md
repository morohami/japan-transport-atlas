# この教材を直す人・AIへ

「日本の交通網と道の成り立ち」は、古代から現代までの道を地図と話で見る地理教材。React + TypeScript + Vite。公開先は https://morohami.github.io/japan-transport-atlas/ で、`main` に push すると自動で入れ替わる。

## 手順

```
npm ci
npm run dev      # 見ながら直す
npm run gen      # docs/spec.md を直したあと
npm run check    # 出典・リンク・路線のつながりの検査
npm run build    # 型の検査も通る
```

push の前に `check` と `build` を必ず通し、幅1440pxと375pxで見る。くわしいファイルの場所は `README.md`、これまでの経過は `docs/変わった所.md`。

## 文章と出典

- 正本は `docs/spec.md`。`src/data/` の `sources.ts` `generated.ts` `statsRaw.ts` は自動で作るので、手で直さない
- 新しい事実には、開いて確かめたページの出典を付ける。数字の根拠に Wikipedia は使わない
- 言い伝えや諸説ある話は、そう書く。確かめられないことは載せない
- ふつうの大人が声に出して読める文にする。体言止めの連続、翻訳調、注意書きの追加は避ける

## 画面の決まり

- 地図を勝手に動かしたり拡大したりしない。動くのは、利用者が押したときだけ
- 名前は押せば飛べて、左上の「←」1回で戻れる（`src/lib/store.tsx`）
- 文字を増やさない。同じ形のカードや表を並べない。中身に合った図にする
- 「回廊」でなく「道筋」。道筋は13本で決まり
- 道の線は、時代や年に合わせて端から延びる。鉄道・高速・国道は `NetSweep.tsx`（数が多いので、延びた分だけ canvas に描き足す）、街道や航路は `AtlasMap.tsx` の `RouteLine`、順番と時間は `src/lib/sweep.ts` と `grow.ts`
- 端末の「動きを減らす」設定では動かさない

## データの条件

教材は非商用。年つきの鉄道・高速のデータは複製物の再配布ができないので、取り出して別に配らない。ほかのデータの条件は `README.md` の終わり。
