# 要件

音楽ゲームを作成する。ただし、音は無音でよい。

## 画面

* 画面上の表示列は `ASDF | GH | JKL; [Ent]` の11列とする
* レーン描画幅は固定値とし, 通常10レーンは各`50px`, Enterレーンは`100px`(合計`600px`)とする
* レーン帯(600px)はcanvas内で中央寄せ配置とする
* Editor/Play両画面で, 赤キー列の区切り `Q | WER | TY | UIO | P` に対応する境界線を強調表示する
* 内部の入力/判定系統は12系統(`laneId: 0..11`)とする
  * `0..9`: 通常レーン(`A S D F G H J K L ;`)
  * `10`: Space専用レーン
  * `11`: Enter専用レーン
* Spaceノーツは `G/H` の2キー幅に重ねて表示する
* 以下の22種類のノーツを表示できる
  * 白ノーツ
    * A
    * S
    * D
    * F
    * G
    * H
    * J
    * K
    * L
    * ;
  * 赤ノーツ
    * Q
    * W
    * E
    * R
    * T
    * Y
    * U
    * I
    * O
    * P
  * Spaceノーツ
  * Enterノーツ

## 機能

* 譜面を作成・編集できる
* 譜面を演奏できる
  * 押したボタンに応じて本来のタイミングとの差を判定できる
  * play画面で`charts`配下の譜面JSONを選択して読み込める
  * play中に1小節ごとの小節線(`M0,M1,M2...`)を横線として流して表示する
* 演奏時に、ノーツが落下してくる速度を1から100の100段階で調整できる
* 演奏時に、画面の下部X%だけが表示されるように、上部を隠すことができる
* 演奏時に、再生速度の倍率を1~200%(整数)で設定できる
* 画像を入力として、自動的に譜面を作成できる

## 設計時の制約

* 譜面を内部表現する場合は秒数ではなく小節で管理する
* 1つの譜面の構成要素
  * 曲名
  * BPM
  * ノーツの配置
* 1つの譜面はBPM一定としてよい

## 追加仕様(確定)

### レーンと入力

* 白ノーツは `ASDFGHJKL;` で入力する
* 赤ノーツは同位置に対して `QWERTYUIOP` で入力する
* Spaceノーツは `Space` キー, Enterノーツは `Enter` キーで入力する
* キーコンフィグは初版では提供しない
* 英字キー入力は大文字/小文字のどちらでも受理する

### 判定

* 判定は `Perfect, Great, Good, Bad, Miss` の5種類
* 初期判定幅
  * Perfect: ±32ms
  * Great: ±60ms
  * Good: ±110ms
  * Bad: ±160ms
  * Miss: `badMs` 超過または未入力
* Miss境界は `JudgementWindow.badMs` で管理する(初期値160ms)
* 判定はレーンごとに独立して行う
* 長押しノーツは始点(`keydown`)と終点(`keyup`)をそれぞれ同じ判定基準で判定する
* 長押しノーツは終点より前に離した場合(判定窓外の早離し)はMissとする
* 長押し始点をMissした場合、終点判定は発生しない

### 初版実装方針

* 初回リリース範囲はMVP最小
* 譜面保存形式は `JSON + schemaVersion`
* 譜面エディタの配置解像度は1小節を1/16固定
* 画像入力による譜面生成はI/Fのみ実装
* スコア加点
  * Perfect: 1000
  * Great: 700
  * Good: 400
  * Bad: 100
  * Miss: 0
* 長押しノーツは始点/終点の2回分を加点対象とする
* 最大コンボは `tap数 + hold数 * 2` で算出する
* クリア/失敗は導入せず、演奏終了時は常に結果表示

### 演奏状態と遷移

* 状態は `Idle -> Loading -> Ready -> Playing -> Result -> Idle`
* `Playing` 中に `Esc` で `Result` へ遷移できる
* `Esc` 遷移時は `aborted=true` を結果に記録
* 演奏開始時に2秒のlead-inを入れる

### play画面の譜面選択

* `charts/**/*.json` を対象に譜面候補を列挙する
* 候補の表示名は譜面`title`を基本とし、同名重複時はファイル名を補足する
* 初期選択は `default.json` を優先し、存在しない場合はパス昇順先頭を選択する
* 譜面は選択変更時に即時読み込みする
* 読み込み失敗時は `Start` を無効化し、理由を表示する

### 演奏時フィードバック表示

* 判定/入力フィードバック(`Perfect, Great, Good, Bad, NoHit, Aborted`)は固定座標 `x=640, y=252` に表示する
* プレイ画面のレーン縦寸法は、ノーツ流入上端から判定線まで `530px`、判定線から下端まで `120px` とする

### 入力処理とノーツ消費

* 1フレーム順序は `入力収集(keydown/keyup) -> 候補抽出 -> 判定確定 -> スコア更新 -> 描画`
* 1回の入力イベントで条件を満たす複数ノーツを同時消費可能
* 白キー入力は白ノーツのみ、赤キー入力は赤ノーツのみ判定対象
* 色不一致入力は無効入力として扱い、Missは発生させない
* `Ctrl` 押下中のキー入力は演奏打鍵として扱わない
* Play画面ショートカット
  * `Ctrl-r`: 最初から再生
  * `Ctrl-k`: `visibleBottomPercent` を `+1`
  * `Ctrl-j`: `visibleBottomPercent` を `-1`
  * `Ctrl-l`: `playSpeed` を `+1`
  * `Ctrl-h`: `playSpeed` を `-1`
* 上記ショートカットは `Ready` と `Result` でのみ有効とし, `Playing` 中は無効とする

### Miss確定ルール

* 各ノーツは `scheduledTime + badMs` を過ぎた時点で自動Miss
* 一度消費済みのノーツは再判定不可
* 長押し中(`holding`)は終点時刻に対して `badMs` 超過で終点Missを自動確定する

### リザルト

* 必須項目
  * `title`
  * `bpm`
  * `totalNotes`
  * `perfect`
  * `great`
  * `good`
  * `bad`
  * `miss`
  * `score`
  * `maxCombo`
  * `accuracy`
  * `playSpeed`
  * `preSpawnMs`
  * `visibleBottomPercent`
  * `aborted`
  * `playedAt`
* `accuracy` はスコア比率に基づく0~100%で算出

### オプション値の扱い

* `preSpawnMs`: `100..10000`
* `preSpawnMs` の既定値は `800`
* `playSpeed`: `1..200`(整数%)
* `visibleBottomPercent`: `1..100`
* 範囲外入力はクラッシュさせず補正して適用
* `bpm` は拍/分(beat per minute)として扱う(4/4前提)
* 判定時刻に使う小節進行速度は `bpm/4 * (playSpeed/100)` 小節/分で算出する
* 小節時間は `measureMs = 240000 / (bpm * (playSpeed/100))` で算出する
* 旧BPM定義との互換変換は行わない(完全切替)
* `playSpeed` は譜面時間軸専用のオプションとし, 判定時刻および小節線時刻の算出にのみ適用する
* `preSpawnMs` は描画開始タイミング専用とする
* `visibleBottomPercent=100` のとき, ノーツは判定時刻の `preSpawnMs` ms前から表示される
* `visibleBottomPercent=x` のとき, 表示開始は判定時刻の `preSpawnMs * (x/100)` ms前とする
* `preSpawnMs` による表示リード時間は `playSpeed` 変更の影響を受けない
* `visibleBottomPercent` が小さく判定線が見えない場合でも、そのまま処理する
* Play画面のオプション表示は `preSpawnMs` 表記とする(`preSpawnMs(ms)` では表示しない)
* Play画面のStartボタン左に `visibleMs` と `greenValue` を表示する
* `visibleMs = preSpawnMs * visibleBottomPercent / 100.0`
* `greenValue = visibleMs / (1000.0 / 60.0) * 10`
* `visibleMs` と `greenValue` は整数で表示する(四捨五入)
* Play画面で`chart`,`preSpawnMs`,`playSpeed`,`visibleBottomPercent`を変更したら`localStorage`へ保存する
* Play画面起動時の初期値は`localStorage`から復元する
* `localStorage`に値がない場合は既定値`preSpawnMs=800`,`playSpeed=100`,`visibleBottomPercent=100`を使う

### 譜面データ仕様

* 現行保存は `schemaVersion=3`
* `schemaVersion=1` は読込時に `2` へ変換し, さらに `3` へ変換する
* `schemaVersion=2` は読込時に `3` へ変換する
* 未対応versionは読み込み拒否し理由を表示
* 保存時は差分安定のためキー順固定
* ノーツ制約
  * `note.id` は譜面内一意
  * `laneId` は `0..11`
  * `kind` は `tap|hold`
  * `measure` は0以上の整数
  * `tick` は `0..15`
  * holdは `endPos` を持ち, `endPos` は `pos` より後
  * 同一 `laneId,color,measure,tick` の重複を禁止
  * 長押し区間中に同一laneの別ノーツ配置を禁止
  * Space(lane10)の長押し区間中はG/H/T/Y(lane4/5)のノーツ配置を禁止(逆も同様)

### 画像入力I/F(初版)

* 初版は未実装で `NotImplemented` 相当を返す
* 戻り値型とエラー型のみ固定
* UIは未実装理由を明示し、クラッシュしない

### 受け入れ基準

* 判定境界値(±32ms, ±60ms, ±110ms, ±160ms, `badMs`)のテストを持つ
* 固定キー `asdfghjkl; qwertyuiop space enter` と大文字入力のテストを持つ
* `npm run lint` と `npm test` が成功すること

### 譜面編集画面MVP(実装)

* 編集画面は `editor.html` としてプレー画面から分離する
* 初期譜面は空譜面(`schemaVersion=3`, `title=Untitled`, `bpm=120`)
* ノーツパレットでTap/Holdを選択して配置する
* エディット中に `qwertyuiopasdfghjkl; space enter` を押すと対応パレットを選択する
* 文字入力欄(`input/textarea/select/contenteditable`)にフォーカス中はキー選択を無効化する
* 左クリックで追加, 右クリックで削除, 左ドラッグで移動する
* Holdノーツは2クリック(`start -> end`)で配置する
* 縦スクロールはマウスホイールで行い(ホイール上回転で上方向へ移動), 小節ジャンプ入力を提供する
* 履歴操作として `Undo/Redo` ボタンと `Ctrl+Z/Ctrl+Y` を提供する
* 保存はJSONダウンロード, 読込はローカルJSONファイル選択で行う
