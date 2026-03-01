# ray-tracer

TypeScript(Node.js) + PixiJSで実装する音楽ゲームMVPです。

## セットアップ

```bash
npm install
```

## 開発コマンド

```bash
npm run lint
npm test
npm run test:watch
npm run build
npm run dev
```

## 仕様ドキュメント

* 要件: `doc/requirement.md`
* 設計: `doc/design.md`
* 実装計画: `docs/plans/2026-02-28-mvp-implementation-plan.md`

## 現在の実装範囲(MVP)

* 表示11列(`ASDF|GH|JKL;[Ent]`) + 内部12系統(`laneId 0..11`)のレーンモデル
* 固定キー入力マップ(`asdfghjkl; qwertyuiop space enter`)
* 英字キーの大文字入力(Shift付き)も受理
* 判定5種(Perfect/Great/Good/Bad/Miss)とJudgementWindow.badMsによるMiss境界管理
* 2秒lead-inつきの演奏開始
* レーン単位判定の演奏セッション(同一入力で複数ノーツ消費可)
* Esc中断を含むゲーム状態遷移
* 譜面JSON保存/読込(schemaVersion=2, v1読込移行対応)
* 譜面エディタ画面(`editor.html`)での追加/削除/移動, undo/redo, JSON保存/読込
* 画像入力I/F(未実装エラーを返す契約)
* PixiJS描画と入力反応可視化(判定テキスト/キー点灯/NoHit表示)

## プレー画面

1. `npm install`
2. `npm run dev`
3. ブラウザで表示されたURL(例: `http://127.0.0.1:5173/`)を開く
4. オプション値を設定して `Start` を押す
5. `ASDFGHJKL;`, `QWERTYUIOP`, `Space`, `Enter` で入力する
6. `Esc` で中断して結果画面へ遷移できる

## 譜面編集画面

1. 開発サーバ起動後に `http://127.0.0.1:5173/editor.html` を開く
2. ノーツパレットから種別を選択する
3. 左クリックで追加, 右クリックで削除, 左ドラッグで移動
4. マウスホイールで縦スクロール(ホイール上回転で上方向に移動), `jump M` で小節ジャンプ
5. `Undo/Redo` または `Ctrl+Z/Ctrl+Y` で履歴操作
6. `Save` でJSON保存, `Load` でJSON読込
