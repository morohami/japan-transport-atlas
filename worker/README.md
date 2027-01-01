# AIの答え（中継）

「さがす」に打った問いに、ぴったりの話が見つからないときの答えを作る所。Cloudflare Workers で動き、Cloudflare のAI（Workers AI）を呼ぶ。鍵はない。

- 書き方と決まりは `src/talk.ts`。質問を bge-m3 で数に変え、`src/near.ts` が意味の近い場面を8〜11件引く。近さは、場面の全体と、いちばん近い一文の両方で測る（全体だけでは、長い話の中の一文が埋もれて引けなかった）。Gemma 4 がその中から見せる場面を1〜4つ選び、一文の答えを書く
- 場面の一覧は、画面と同じ `../src/lib/scenes.ts`。新しい種類の話を足すときは、ここに「地図の1場面と短い文」として足す
- 意味の近さの表は `src/scenes.bin`（場面ごと）、`src/says.bin`（文ごと）、`src/scenes.list.json`。文を直したら作り直す：この `worker` フォルダで `npx wrangler dev src/embed.ts --port 8792` を動かし、リポジトリの根元で `npx tsx scripts/data-build/make-scenes.ts`。変わった文だけを作り直す。`embed.ts` は公開しない
- **コラムは、足すだけでよい**。サイトを作るたびに `columns.json` が書き出され（`src/lib/columns.ts`、`scripts/write-columns.ts`）、ここが10分ごとに読みに行く（`src/columns.ts`）。表の作り直しも、ここの公開もいらない
- 手元で確かめるとき、`--var SHOW:1` を付けると、引いた場面と使った量も返す
- **コラムのほかの `src/data` の文を直したら、ここも公開し直す**。中継が文を持っているため
- 画面は `src/components/Find.tsx`、送る所は `src/lib/answer.ts`。`VITE_ANSWER_URL`（中継の場所）がなければ、ボタンは出ない
- 呼べるのは `wrangler.jsonc` の `ORIGINS` のサイトだけ。1人1分8問まで。Cloudflare の無料プランのままなら、1日の無料分を使い切った所で止まり、料金はかからない

この `worker` フォルダで `npx wrangler login`（最初だけ）、`npx wrangler deploy`。出てきたURLは、リポジトリには書かず、`gh secret set ANSWER_URL` で入れる。公開の手順（`.github/workflows/pages.yml`）が、サイトを作るときに読む。
