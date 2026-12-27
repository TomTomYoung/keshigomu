# 出撃選手の製図と3Dモデル

[選手名鑑で見る](https://tomtomyoung.github.io/physics/keshigomu/guide/?view=3)　[AltSpiceで図面を開く](https://tomtomyoung.github.io/AltSpice/)

## データの関係

1. `draft.cjs` が AltSpice の製図エンジンで幅・高さ・奥行、回転体に使う半断面を作ります。模型の寸法は mm 単位で、20 mm がゲーム内の1単位です。名鑑番号は内部IDに1を加えた番号です。
2. 尺度を含む製図データを検証し、寸法線の両端と基準線を読み取って `3d/sections.js` に格納します。3D版と名鑑は同じ `3d/solids.js` でこれを参照します。積層、溝、具、串、管、球面の縫い目などは選手ごとの形状定義で作ります。
3. `export.cjs` が同じモデルから三面図、等角図、幅の中央で切った断面図、GLBを作ります。投影線は奥行き判定と折れ線の簡略化を含むため、加工用の許容差は保証しません。断面はメッシュと平面の交線です。寸法は投影画像の丸めの影響を受けません。
4. `pack.cjs` が検証した179枚の編集用図面を名鑑に内蔵します。JSONはAltSpiceの「製図」→「開く」で編集できます。GLBはメートル単位で、変形や破断前の姿を保存します。

一般の食材の衝突は立体の外側の頂点から凸包を計算します。細い隙間や貫通穴までを物理判定に使う方式ではありません。豆腐の分割、球体、偏心や多角形の駒、弾性体には専用の判定を使用します。実在品の採寸値ではなくゲームの模型寸法です。

## 再生成

Node.js を使用します。製図には [AltSpice のこの版](https://github.com/TomTomYoung/AltSpice/tree/7ea7f691b032328893d9eb8a318d9afc4b9b8dcf) の cad-geometry.js と cad-io.js が必要です。プロジェクトのルートで実行します。

```sh
export ALTSPICE_DIR=/path/to/AltSpice
node tools/models/draft.cjs
node tools/models/export.cjs kit
node tools/models/pack.cjs kit
node tools/measure-roster.cjs --only-3d
node tools/bundle-guide.js > Roster.html
node tools/bundle-3d.js > Game3D.html
node tools/models/check.cjs Roster.html Game3D.html
node 3d/check.cjs Game3D.html
node --test test/*.test.js
```

ブラウザ試験には Playwright と Chromium を使います。任意の実行ファイルを指定するときは環境変数 CHROMIUM を設定します。

既存の図面から作り直す場合は、最初の製図コマンドを `node tools/models/draft.cjs kit/CAD` に変更します。W・H・D の寸法要素と非表示の回転体基準線を参照します。投影線だけを動かしても立体の定義は変わりません。出力先のファイルは生成し直されるため、編集原本は別に保持してください。

## 確認結果

- AltSpice-CAD-1の検証と再読み込み、A3横のSVG、GLBの出力を全179件で確認しました。Blender 4.3.2 で各GLBを読み込み、部品数と3方向の外形寸法が一致しました。GLB用の数値は mm に直して小数第3位まで照合しました。
- 3Dを選んだ名鑑の一覧で、絹ごし豆腐を選び「立体・図面」で表示し、「AltSpice 図面」に切り替えました。1365×850、表示倍率100%、ポインター開始点 (682,425) の自動操縦で立体まで2クリック・移動1,207 CSS px、図面まで累計3クリック・1,776 CSS px。pointermove の座標間距離の合計です。スクロール、キー入力、画面の往復はありません。
- 390×844のタッチ操作では同じ経路で2タップ、図面まで3タップ。3Dゲームの盤面を開始点にすると「対戦設定」「選手名鑑」の2タップが加わります。図面の切替、前後の選手移動、向きの変更、JSONとGLBの保存、名鑑に戻っての出撃を確認しました。
