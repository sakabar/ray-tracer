# PixiJS音楽ゲームMVP実装計画(doc/requirement.md準拠)

## 概要

* 目的: 12レーン音楽ゲームのMVPをTypeScript(Node.js)+PixiJSで実装する。
* 初回範囲: MVP最小を採用する。
* 画像から譜面生成: 初版はインターフェースのみを実装し、変換ロジックは後続に分離する。
* 譜面保存形式: JSON+schemaVersionを採用する。

## 成功条件

* 12レーン表示と22種類ノーツ表示(白/赤/Space/Enter)が動作する。
* 譜面作成・編集が可能(1/16固定グリッド)。
* 演奏時に判定(5種), スコア, 速度/表示範囲/再生倍率調整が可能。
* BPMは譜面内で一定だが、内部表現は小節ベースで管理する。
* npm run lintとnpm testが通る。

## 仕様確定(決定事項)

* レーン/入力
  * レーン配置: A S D F G / Space / H J K L ; / Enter
  * 白ノーツ: ASDFG, HJKL;キーでヒット
  * 赤ノーツ: 同一レーンに降るが入力はQWERT, YUIOP
  * Spaceノーツ: Space, Enterノーツ: Enter
* 判定
  * 5種類: Perfect, Great, Good, Bad, Miss
  * 判定幅: Perfect±30ms, Great±60ms, Good±100ms, Bad±140ms, Miss(>140msまたは見逃し)
* スコア
  * 段階加点: Perfect=1000, Great=700, Good=400, Bad=100, Miss=0
* 編集解像度
  * 1小節を1/16固定で編集

## 公開API/型/インターフェース変更(新規)

* src/domain/chart.ts
  * type SchemaVersion = 1
  * type LaneId = 0..11
  * type NoteColor = "white" | "red" | "space" | "enter"
  * type MeasurePos = { measure: number; tick: number } (ticksPerMeasure=16)
  * type Note = { id: string; laneId: LaneId; color: NoteColor; pos: MeasurePos }
  * type Chart = { schemaVersion: 1; title: string; bpm: number; notes: Note[] }
* src/domain/input-map.ts
  * resolveLaneAction(key: string): { laneId: LaneId; colorIntent: "white"|"red"|"space"|"enter" } | null
* src/usecase/judgement.ts
  * judge(deltaMs: number): "Perfect"|"Great"|"Good"|"Bad"|"Miss"
* src/usecase/scoring.ts
  * scoreOf(judgement): number
* src/infra/chart-repo.ts
  * loadChart(json): Chart (schema validation含む)
  * saveChart(chart): string
* src/usecase/image-import.ts
  * import interfaceのみ: generateChartFromImage(input): Promise<ChartDraft> (未実装エラーorモック)

## 実装フェーズ

1. プロジェクト骨格整備
* npm初期化, TypeScript設定, lint/test基盤(JestまたはVitest)を追加。
* PixiJS起動とゲームループ, 画面リサイズ対応を追加。

2. ドメインモデルと永続化
* Chart JSON schemaVersion=1を定義。
* 小節ベース座標(MeasurePos)とバリデーションを実装。
* JSON入出力と互換チェック(unknown version拒否)を実装。

3. レンダリング基盤
* 12レーン, 判定ライン, ノーツ描画(白/赤/Space/Enter)を実装。
* 譜面時間軸を小節->再生時刻へ変換して落下表示。

4. 入力と判定
* 白/赤同一レーンの入力分岐を実装。
* 判定ウィンドウ5種, 見逃し判定, 判定結果表示を実装。
* スコアとコンボ(任意表示)を実装。

5. 演奏オプション
* 落下速度1..100段階の反映。
* 表示範囲マスク(下部X%表示)を反映。
* 再生倍率1..200%(整数)を反映(判定基準も倍率適用後時刻で整合)。

6. 譜面エディタ(MVP)
* 1/16グリッド配置, ノーツ追加/削除, 色種選択, 保存/読込を実装。
* タイムライン移動と基本操作(UI最小)を実装。

7. 画像入力インターフェース
* ファイル選択UIとgenerateChartFromImage呼び出し導線のみ実装。
* 変換未実装メッセージと将来差し替え可能なアダプタ構造を用意。

## テスト計画

* 単体テスト
  * judge(deltaMs)境界値(-30,-31,30,31,...,140,141)
  * resolveLaneAction(白/赤/Space/Enter全キー, 不正キー)
  * Chartバリデーション(schemaVersion, lane範囲, tick範囲, bpm>0)
  * scoreOfの点数整合
* 統合テスト
  * Chart読込->描画投入->入力判定->スコア更新の一連動作
  * 再生倍率変更時の判定時刻整合
  * 表示範囲マスクX%の反映
* E2E相当シナリオ
  * エディタで作成した譜面を保存し、演奏で正しく判定される
  * 白/赤ノーツが同一レーンに混在しても正しいキーのみ受理される

## 受け入れシナリオ

* シナリオ1: ユーザーが譜面を新規作成し、白/赤/Space/Enterノーツを配置して保存できる。
* シナリオ2: 保存譜面を演奏し、入力タイミング差に応じて5種判定が表示される。
* シナリオ3: 落下速度, 表示範囲X%, 再生倍率を変更してもクラッシュせず反映される。
* シナリオ4: 画像入力UIから取り込みを実行すると、未実装導線が明示される。

## 非機能/品質

* パフォーマンス: 60fps目標, 低負荷時のGCスパイクを抑制。
* 可読性: 機能を小さく分割し、domain/usecase/infra/uiで責務分離。
* 保守性: schemaVersionで将来互換を担保。

## 前提/デフォルト(明示)

* BPMは譜面ごとに一定(要件準拠)。
* 1小節の内部分解能は16tick固定。
* 初版は音声再生なし(無音)。
* 画像譜面生成は初版未実装で、I/Fのみ提供。
