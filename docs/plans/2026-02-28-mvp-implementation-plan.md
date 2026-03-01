# Ray Tracer Music Game MVP Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** doc/requirement.mdとdoc/design.mdに沿って、TypeScript+PixiJSのMVP実装とテスト基盤を完成させる。

**Architecture:** ドメインロジックは純粋関数として`src/domain`と`src/usecase`に集約し、永続化は`src/infra`、状態遷移は`src/app`、PixiJS描画は`src/ui/pixi`へ分離する。判定はレーン単位で処理し、Miss境界は`JudgementWindow.badMs`で扱う。譜面はschemaVersion付きJSONで保存し、未対応versionは拒否する。

**Tech Stack:** Node.js, TypeScript, PixiJS, Vitest, ESLint

---

### Task 1: 開発基盤の初期化

**Files:**
- Create: `package.json`
- Create: `tsconfig.json`
- Create: `eslint.config.js`
- Create: `vitest.config.ts`
- Create: `.gitignore`

**Step 1: テストの器を作る**

`tests/smoke.test.ts` を追加し、最初は失敗する状態を確認する。

**Step 2: 依存関係を導入する**

`pixi.js`, `typescript`, `vitest`, `eslint`, `@typescript-eslint/*` を追加し、`npm run lint`と`npm test`のスクリプトを定義する。

**Step 3: 設定を実装する**

TypeScript compile/lint/test設定を追加し、smoke testが動く状態にする。

### Task 2: ドメイン仕様のTDD実装

**Files:**
- Create: `tests/judgement.test.ts`
- Create: `tests/input-map.test.ts`
- Create: `tests/options.test.ts`
- Create: `tests/chart-repo.test.ts`
- Create: `src/usecase/judgement.ts`
- Create: `src/domain/input-map.ts`
- Create: `src/usecase/options.ts`
- Create: `src/domain/chart.ts`
- Create: `src/infra/chart-repo.ts`

**Step 1: 失敗テストを先に書く**

境界値判定、固定キー全網羅、オプションclamp、schemaVersionと譜面制約をテストで固定する。

**Step 2: 最小実装で通す**

各モジュールを最小実装し、テストを通す。

### Task 3: 演奏ロジックのTDD実装

**Files:**
- Create: `tests/play-session.test.ts`
- Create: `tests/state-machine.test.ts`
- Create: `src/usecase/timing.ts`
- Create: `src/usecase/scoring.ts`
- Create: `src/usecase/play-session.ts`
- Create: `src/app/game-state-machine.ts`

**Step 1: 失敗テストを先に書く**

レーン独立判定、多重同時消費、auto miss、Esc中断(aborted=true)をテスト化する。

**Step 2: 最小実装で通す**

時刻変換、判定割当、結果集計、状態遷移を実装してテストを通す。

### Task 4: エディタと画像I/F

**Files:**
- Create: `tests/chart-editor.test.ts`
- Create: `tests/image-import.test.ts`
- Create: `src/usecase/chart-editor.ts`
- Create: `src/usecase/image-import.ts`

**Step 1: 失敗テストを先に書く**

1/16固定編集、追加削除、未実装I/Fのエラー契約をテスト化する。

**Step 2: 最小実装で通す**

テストを満たす編集ロジックとNotImplemented I/Fを実装する。

### Task 5: PixiJS UI骨格

**Files:**
- Create: `src/ui/pixi/game-scene.ts`
- Create: `src/ui/pixi/lane-renderer.ts`
- Create: `src/ui/pixi/note-renderer.ts`
- Create: `src/ui/pixi/result-view.ts`
- Create: `src/main.ts`

**Step 1: 最小表示を実装する**

12レーンと判定ライン、ノーツ種別色分け描画関数を用意する。

**Step 2: ユースケースと接続する**

play-sessionの結果を結果ビューに反映できるI/Fを定義する。

### Task 6: 最終検証

**Files:**
- Modify: `README.md`

**Step 1: 実行方法を追記する**

セットアップ、lint/test、起動コマンドをREADMEへ追記する。

**Step 2: 検証コマンドを実行する**

`npm run lint` と `npm test` を実行し、出力を確認して完了報告する。
