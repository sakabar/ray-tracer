# PixiJS音楽ゲームMVP設計(doc/requirement.md準拠)

## 1. 目的

TypeScript(Node.js)+PixiJSで、要件準拠の音楽ゲームMVPを実装する。

## 2. レーン設計

### 2.1 表示と内部の分離

* 画面表示は11列: `ASDF | GH | JKL; [Ent]`
* 内部の判定系統は12系統: `laneId 0..11`
  * `0..9`: 通常レーン
  * `10`: Space専用
  * `11`: Enter専用

### 2.2 描画ジオメトリ

* `laneId 0..9` は同名キー列へ1:1で描画
* 通常レーン幅は各`50px`, Enterレーン幅は`100px`, 合計レーン帯は`600px`固定
* レーン帯はcanvas内で中央寄せ配置とする
* `laneId 10(space)` は `G/H` の2列幅に重ねて描画
* `laneId 11(enter)` は右端1列に描画
* Editor/Playともに `Q | WER | TY | UIO | P` 境界(列インデックス `1,4,6,9`)を通常境界の約3倍太さで描画する
* ノーツ色は `white=#f5f5f5, red=#ff5858, space=#ffff00(黄色), enter=#66ccff(水色)` を使用
* レイアウト計算は `lane-layout.ts` に集約する

## 3. ドメインモデル

* `SchemaVersion = 1 | 2 | 3`
* 保存は `schemaVersion=3`
* `Note` は判別可能union
  * `TapNote = { id, laneId, color, kind:'tap', pos }`
  * `HoldNote = { id, laneId, color, kind:'hold', pos, endPos }`
* `laneId in [0,11]`, `tick in [0,15]`, `measure >= 0`

## 4. 入力設計

* 白: `ASDFGHJKL;`
* 赤: `QWERTYUIOP`
* Space: `Space`
* Enter: `Enter`
* 英字は `toLowerCase` で統一し、Shift入力を受理
* 色不一致入力は無効(ミスにしない)
* `Ctrl` 押下中のキー入力は演奏打鍵として扱わない
* Playショートカット(`Ctrl-r/j/k/h/l`)は `Ready` と `Result` でのみ有効にする
* `Ctrl-h/l` は `playSpeed` を `1..200` で増減し, `Ctrl-j/k` は `visibleBottomPercent` を `1..100` で増減する

## 5. 時間と判定

* 譜面は小節+tick管理
* 判定はms管理
* `bpm` は拍/分(beat per minute)として扱う(4/4前提)
* 判定時刻に使う小節進行速度は `bpm/4 * (playSpeed/100)` 小節/分で算出する
* 基準は `BPM60, playSpeed=100` で `15小節/分(1小節4秒)` とする
* 小節時間は `measureMs = 240000 / (bpm * (playSpeed/100))` で算出する
* 旧BPM定義との互換変換は行わない(完全切替)
* `playSpeed` は譜面時間軸専用のオプションとし, 判定時刻および小節線時刻の算出にのみ適用する
* `preSpawnMs` は描画開始タイミング専用とする
* `visibleBottomPercent=100` のとき, ノーツは判定時刻の `preSpawnMs` ms前から表示される
* `visibleBottomPercent=x` のとき, 表示開始は判定時刻の `preSpawnMs * (x/100)` ms前とする
* `preSpawnMs` による表示リード時間は `playSpeed` 変更の影響を受けない
* `visibleBottomPercent` が小さく判定線が見えない場合でも、そのまま処理する
* Play画面の入力ラベルは `preSpawnMs` と表示する
* Startボタン左に派生値 `visibleMs` と `greenValue` を表示する
* `visibleMs = preSpawnMs * visibleBottomPercent / 100.0`
* `greenValue = visibleMs / (1000.0 / 60.0) * 10`
* 表示は四捨五入した整数値とする
* Play画面の縦レーン寸法は、ノーツ流入上端から判定線まで `530px`、判定線から下端まで `120px` とする
* lead-inを2秒固定で追加し、実判定時刻は `elapsed - 2000ms`
* 判定窓: Perfect32/Great60/Good110/Bad160/Miss
* Miss境界は `JudgementWindow.badMs` を使用する(初期160)
* Holdは `keydown` で始点判定, `keyup` で終点判定を行う
* Hold終点前の早離し(判定窓外)はMiss
* Hold中の終点放置は `end + badMs` 超過でauto miss

## 6. ゲーム状態

`Idle -> Loading -> Ready -> Playing -> Result -> Idle`

* `Esc` で `Playing -> Result`
* Esc中断時は `aborted=true`

## 7. 譜面互換設計

### 7.1 保存

* 常にv3保存

### 7.2 読込

* v3: そのまま採用
* v2: v3へ移行(`kind:'tap'`付与)
* v1: v2へ移行後にv3へ移行
  * 旧 `space(lane=5)` -> `lane=10`
  * 旧 `lane 6..10` -> `lane-1`
  * 旧 `lane 0..4,11` は据え置き
* 未対応versionは拒否

## 8. UI反応設計

* キー入力時に対象レーンを短時間点灯
* フィードバック表示(`Perfect/Great/Good/Bad`, `NoHit`, `Aborted`)は固定座標 `x=640, y=252` に短時間表示
* HUDにlead-inカウントダウンを表示
* Play中は `M0,M1,M2...` の1小節線を横線としてノーツ背面に描画し, ノーツと同速度で流す
* play画面に譜面セレクタを配置し、`charts/**/*.json` を自動列挙する
* 譜面セレクタは選択変更時に即時読込し、読込成功時のみ`Start`を有効化する
* 初期譜面は `default.json` を優先し、未存在時はパス昇順先頭を採用する
* Play設定(`chart`,`preSpawnMs`,`playSpeed`,`visibleBottomPercent`)は`localStorage`単一キーにJSON保存する
* 保存タイミングは値変更時(`change`/`input`)とし、再読込時に復元する
* 保存値が無い場合、オプション初期値は`preSpawnMs=800`,`playSpeed=100`,`visibleBottomPercent=100`を使う
* 保存済み譜面パスが現行候補に無い場合、既存の初期譜面選択ルールへフォールバックする

## 9. テスト

* `input-map`: 新マップと大文字入力
* `lane-layout`: 通常50px x 10 + Enter100px = 600px, Space2幅, 中央寄せ
* `chart-repo`: v3保存/v1,v2移行
* `game-runtime`: lead-in中は未完了, 経過後は完了
* `play-session`: hold始点/終点判定, 途中離しmiss, holdのmaxCombo/maxScore集計
* 既存判定/スコア/状態遷移の回帰

## 10. 完了条件

* `npm run lint` 成功
* `npm test` 成功
* `npm run build` 成功

## 11. 譜面編集画面設計(追加)

### 11.1 画面構成

* プレー画面(`index.html`)と編集画面(`editor.html`)を分離
* 編集画面エントリポイントは `src/editor-main.ts`
* 描画は PixiJS(`editor-scene.ts`)を使用
* ノートパレットはcanvas表示幅(最大1280px)に合わせて中央配置する
* ノートパレットは11列グリッドでレーン幅に一致させる
  * 通常ノーツ/Enterは1列幅
  * Spaceは2列幅

### 11.2 編集操作

* 1/16グリッド上でノーツを編集
* Edit画面のtick縦幅は40px(従来比4倍)
* M0の下に40pxの余白を設け, 余白領域はノーツ配置対象外
* 左クリック: ノーツ追加
* 右クリック: ノーツ削除
* 左ドラッグ: ノーツ移動
* キー入力 `qwertyuiopasdfghjkl; space enter` で対応ノーツテンプレートを選択
* フォーム入力中(`input/textarea/select/contenteditable`)はキー選択を無効化
* 移動先はノーツ色ごとに有効レーンを解決
  * white/red: lane 0..9
  * space: lane 10固定
  * enter: lane 11固定

### 11.3 状態管理

* `EditorHistory`(`past/present/future`)で履歴を管理
* 編集確定時に `commitEditorHistory`
* `undoEditorHistory` / `redoEditorHistory` をボタンとショートカットから利用

### 11.4 保存/読込

* 保存は既存 `saveChart` を利用し `schemaVersion=3` でダウンロード
* 読込は `loadChart` を利用し, 不正データはエラー表示して反映しない
* Holdノーツは2クリック(`start->end`)で配置する
