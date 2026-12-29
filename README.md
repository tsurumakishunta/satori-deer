# 鹿よ、悟るな。 ― SATORI

**[▶ ブラウザで遊ぶ](https://tsurumakishunta.github.io/satori-deer/)**　·　[プレイ動画（13秒・結末あり）](https://github.com/tsurumakishunta/satori-deer/raw/refs/heads/main/preview.mp4)　·　[English](README.en.md)

[![奈良の星空の下で、金色の光の輪を背に空を見上げる鹿](docs/preview.jpg)](https://tsurumakishunta.github.io/satori-deer/)

夜の奈良公園で、宇宙の真理に近づく鹿の気をそらす30秒の3Dミニゲームです。

## 遊び方

1. Chrome や Edge などの WebGL 2 対応ブラウザで[ゲームを開き](https://tsurumakishunta.github.io/satori-deer/)、「はじめる」を押します。
2. 光の輪が出た鹿か、その上の吹き出しをクリックまたはタップすると、せんべいを投げます。キーボードでは左から **1・2・3**。縦画面では左下・中央上・右下の順です。
3. どの鹿もゲージが満ちる前に気をそらせば成功。30秒間、全21回の思考を止めてください。

せんべいの上限は4枚で、1.08秒に1枚ずつ補充されます。1回100点で、連続成功すると最大100点の追加ボーナスがあります。ゲージが74%以上ならさらに50点。投げた時点で判定するので、着弾前にゲージがいっぱいになっても大丈夫です。

右上の一時停止ボタン、Pキー、Escキーで休憩できます。別のタブに移ると自動で一時停止します。音の設定と最高得点は、ブラウザでローカル保存が許可されている場合に保持されます。

## 登場キャラクター

[ミカサ、カスガ、ワカクサを3Dで見る](https://tsurumakishunta.github.io/satori-deer/#characters)

タイトルの「遊び方」からも開けます。スマホでは「登場キャラクター」タブを選んでください。左右のボタンで3頭を切り替え、上下左右にドラッグすると、見る角度を変えられます。拡大・縮小は ＋・− ボタン、ホイール、ピンチ操作に対応しています。キーボードでは鹿の表示部分にフォーカスして、矢印キーで回転、＋・− キーで拡大・縮小、Homeキーで視点を戻せます。

3頭の名前と考えごとはゲームのために作ったものです。奈良の鹿については、[文化庁「奈良のシカ」](https://online.bunka.go.jp/heritages/detail/162848)の天然記念物指定記録と、[春日大社「春日大社について」](https://www.kasugataisha.or.jp/about/)に伝わる白い鹿の伝承を紹介しています。

## ファイル

- [docs/index.html](docs/index.html) がゲーム本体です。このファイルを保存するとオフラインでも遊べます。
- [preview.mp4](preview.mp4) はプレイ例を収録した13.4秒の動画です。失敗時の結末を一つ含みます。
- [docs/preview.jpg](docs/preview.jpg) はタイトル画面です。
- `src/round.js` に出現順、制限時間、得点判定、鹿の思考と真理をまとめました。
- `src/body.js`、`src/mesh.js`、`src/face.js` でニホンジカの胴体や脚、頭、耳を立体にします。`src/deer.js` で角を作り、呼吸、耳の動き、まばたき、せんべいを噛む動作を制御します。
- `src/pelt.js` と `src/fur.js` で毛並みと光の当たり方を表現します。`src/world.js` がカメラとせんべいの飛行、`src/meadow.js` と `src/sky.js` が草原や光の輪を描きます。
- `src/thought.js` で思考の進みに合わせて数式を流し、星を結ぶ線に光を走らせます。`src/guide.js` は「遊び方」内の3Dビューを担当します。
- `src/main.js` と `src/audio.js` は入力、画面遷移、音を担当します。`src/template.html` と `src/style.css` は画面の構成とレイアウトです。

## 開発と動作確認

ソースを変更した場合は、このフォルダで Node.js と npm を使ってビルドします。公開用の `docs/index.html` と手元で遊ぶための `index.html` が生成されます。

```sh
npm ci
npm run build
npm test
npm run check
npm run check:mobile
npm run check:guide
```

最後の3つはローカルの Chrome または Edge を使うブラウザテストです。必要であれば環境変数 `CHROME` にブラウザ本体のパスを指定できます。縦画面は390×844のタッチ操作をエミュレートします。動画の再生成は `npm run preview` で行えます。

## 素材

3Dモデルとエフェクトはこのゲーム用にコードで作成しました。[奈良公園の夜景](assets/nara.webp)と、鹿の[胴体](assets/sika-coat.webp)・[顔と耳](assets/sika-head.webp)のテクスチャには imagegen で生成した画像を使用しています。BGMは Sound で作成したオリジナルのインスト曲をフェード処理してMP3に変換しました。投げる音やせんべいの効果音には Web Audio を使用しています。

Three.js、しっぽり明朝、Zen Kaku Gothic New のライセンスは `docs/index.html` の冒頭に収録しています。
