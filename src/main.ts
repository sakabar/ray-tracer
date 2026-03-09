import { Graphics, Text } from 'pixi.js';

import type { LaneId, Chart } from './domain/chart.js';
import { resolveLaneAction } from './domain/input-map.js';
import { GameRuntime } from './app/game-runtime.js';
import { createGameScene } from './ui/pixi/game-scene.js';
import { createNoteGraphic } from './ui/pixi/note-renderer.js';
import { createResultView } from './ui/pixi/result-view.js';
import { FEEDBACK_OFFSET_Y, FIXED_FEEDBACK_POSITION, formatTimingOffset } from './ui/pixi/feedback-layout.js';
import { normalizePlayOptions, type PlayOptionsInput } from './usecase/options.js';
import { getLaneRect } from './ui/pixi/lane-layout.js';
import { computeGreenValue, computeScrollPxPerMs, computeVisibleMs, measurePosToMs } from './usecase/timing.js';
import { getPlayfieldLayout } from './ui/pixi/playfield-layout.js';
import { blurActiveElement } from './ui/blur-active-element.js';
import {
  clampPlaySpeed,
  clampVisibleBottomPercent,
  resolveCtrlShortcut,
  shouldSuppressGameplayInput,
  type PlayKeyboardPhase
} from './usecase/play-keyboard.js';
import { barlineYFromElapsed, buildMeasureBarlines } from './ui/pixi/barline-timeline.js';
import {
  buildChartOptions,
  loadChartAssets,
  pickInitialChartPath,
  toPublicChartPath,
  type ChartOption,
  type ChartRawLoader
} from './app/chart-catalog.js';
import { loadPlaySettings, savePlaySettings } from './app/play-settings-storage.js';

interface LiveContext {
  runtime: GameRuntime;
  startedAtMs: number;
  options: Required<Pick<PlayOptionsInput, 'preSpawnMs' | 'playSpeed' | 'visibleBottomPercent'>>;
  scene: Awaited<ReturnType<typeof createGameScene>>;
  mask: Graphics;
  barlineLayer: Graphics;
  barlineScheduledTimesMs: number[];
  hud: Text;
  feedback: Text;
  offsetFeedback: Text;
  flashLayer: Graphics;
  flashUntilByLane: Map<LaneId, number>;
  feedbackUntilMs: number;
}

function readOptionsFromForm(): LiveContext['options'] {
  const preSpawnMs = Number((document.getElementById('preSpawnMs') as HTMLInputElement).value);
  const playSpeed = Number((document.getElementById('playSpeed') as HTMLInputElement).value);
  const visibleBottomPercent = Number((document.getElementById('visibleBottomPercent') as HTMLInputElement).value);

  return {
    preSpawnMs,
    playSpeed,
    visibleBottomPercent
  };
}

function renderDerivedValues(target: HTMLElement): void {
  const preSpawnMs = Number((document.getElementById('preSpawnMs') as HTMLInputElement).value);
  const visibleBottomPercent = Number((document.getElementById('visibleBottomPercent') as HTMLInputElement).value);
  const visibleMs = computeVisibleMs(preSpawnMs, visibleBottomPercent);
  const greenValue = computeGreenValue(visibleMs);
  target.innerHTML = `visibleMs: ${Math.round(visibleMs)}ms | <span class="green-value">greenValue: ${Math.round(greenValue)}</span>`;
}

function drawMask(mask: Graphics, width: number, height: number, visibleBottomPercent: number): void {
  const layout = getPlayfieldLayout(height);
  const visibleHeight = Math.floor(layout.laneHeight * (visibleBottomPercent / 100));
  const y = height - visibleHeight;
  mask.clear();
  mask.rect(0, y, width, visibleHeight);
  mask.fill(0xffffff);
}

function mountCanvas(canvas: HTMLCanvasElement): void {
  const mount = document.getElementById('game');
  if (!mount) {
    throw new Error('Missing #game container');
  }
  mount.innerHTML = '';
  mount.appendChild(canvas);
}

function renderNotes(ctx: LiveContext, nowMs: number): void {
  const { noteLayer } = ctx.scene;
  noteLayer.removeChildren();

  const elapsed = nowMs - ctx.startedAtMs - 2000;
  const noteSnapshots = ctx.runtime.getSession().getNotesSnapshot();
  const canvasWidth = ctx.scene.app.canvas.width;
  const canvasHeight = ctx.scene.app.canvas.height;
  const layout = getPlayfieldLayout(canvasHeight);
  const scrollPxPerMs = computeScrollPxPerMs(
    layout.laneTravelHeight,
    ctx.options.preSpawnMs,
    ctx.options.visibleBottomPercent
  );
  const failedHoldAlpha = 0.4;

  for (const note of noteSnapshots) {
    if (note.kind === 'tap' && note.consumed) {
      continue;
    }
    if (note.kind === 'hold' && note.consumed && !note.failedVisual) {
      continue;
    }

    const rect = getLaneRect(note.laneId, canvasWidth);
    if (note.kind === 'tap') {
      const y = layout.judgeY - (note.scheduledTimeMs - elapsed) * scrollPxPerMs;
      if (y < layout.topY - 30 || y > canvasHeight + 30) {
        continue;
      }
      noteLayer.addChild(createNoteGraphic(note.color, rect.x + 4, y, rect.width - 8, 14));
      continue;
    }

    if (note.endScheduledTimeMs === undefined) {
      continue;
    }
    const startY = layout.judgeY - (note.scheduledTimeMs - elapsed) * scrollPxPerMs;
    const endY = layout.judgeY - (note.endScheduledTimeMs - elapsed) * scrollPxPerMs;
    const minY = Math.min(startY, endY);
    const maxY = Math.max(startY, endY);
    if (maxY < layout.topY - 30 || minY > canvasHeight + 30) {
      continue;
    }

    const bodyHeight = Math.max(2, maxY - minY);
    const alpha = note.failedVisual ? failedHoldAlpha : 1;
    noteLayer.addChild(createNoteGraphic(note.color, rect.x + 12, minY, rect.width - 24, bodyHeight, alpha));
    noteLayer.addChild(createNoteGraphic(note.color, rect.x + 4, startY, rect.width - 8, 14, alpha));
    noteLayer.addChild(createNoteGraphic(note.color, rect.x + 4, endY, rect.width - 8, 14, alpha));
  }
}

function renderBarlines(ctx: LiveContext, nowMs: number): void {
  const layer = ctx.barlineLayer;
  layer.clear();

  const elapsed = nowMs - ctx.startedAtMs - 2000;
  const canvasWidth = ctx.scene.app.canvas.width;
  const canvasHeight = ctx.scene.app.canvas.height;
  const layout = getPlayfieldLayout(canvasHeight);
  const scrollPxPerMs = computeScrollPxPerMs(
    layout.laneTravelHeight,
    ctx.options.preSpawnMs,
    ctx.options.visibleBottomPercent
  );

  for (const scheduledTimeMs of ctx.barlineScheduledTimesMs) {
    const y = barlineYFromElapsed(scheduledTimeMs, elapsed, layout.judgeY, scrollPxPerMs);
    if (y < layout.topY - 12 || y > canvasHeight + 12) {
      continue;
    }
    layer.moveTo(0, y);
    layer.lineTo(canvasWidth, y);
    layer.stroke({ width: 2, color: 0x9dc1e8, alpha: 0.45 });
  }
}

function renderFlashes(ctx: LiveContext, nowMs: number): void {
  const layer = ctx.flashLayer;
  layer.clear();
  const width = ctx.scene.app.canvas.width;
  const height = ctx.scene.app.canvas.height;
  const layout = getPlayfieldLayout(height);

  for (const [laneId, until] of ctx.flashUntilByLane.entries()) {
    if (until < nowMs) {
      continue;
    }
    const rect = getLaneRect(laneId, width);
    layer.rect(rect.x, layout.topY, rect.width, layout.laneHeight);
    layer.fill({ color: 0xffffff, alpha: 0.13 });
  }
}

function setHud(ctx: LiveContext, nowMs: number): void {
  const leadIn = ctx.runtime.getLeadInRemainingMs(nowMs);
  if (leadIn > 0) {
    const sec = Math.ceil(leadIn / 1000);
    ctx.hud.text = `Ready ${sec} | Keys: ASDFGHJKL; QWERTYUIOP Space Enter`;
    return;
  }
  ctx.hud.text = 'Play keys: ASDFGHJKL; QWERTYUIOP Space Enter | Esc: abort';
}

function showFeedback(ctx: LiveContext, text: string, nowMs: number, deltaMs?: number): void {
  ctx.feedback.text = text;
  if (deltaMs === undefined) {
    ctx.offsetFeedback.text = '';
  } else {
    const offset = formatTimingOffset(deltaMs);
    ctx.offsetFeedback.text = offset.text;
    ctx.offsetFeedback.style.fill = offset.color;
  }
  ctx.feedbackUntilMs = nowMs + 500;
}

function updateFeedback(ctx: LiveContext, nowMs: number): void {
  if (ctx.feedbackUntilMs < nowMs) {
    ctx.feedback.text = '';
    ctx.offsetFeedback.text = '';
  }
}

async function startGame(chart: Chart): Promise<LiveContext> {
  const scene = await createGameScene();
  mountCanvas(scene.app.canvas);

  const options = readOptionsFromForm();
  const maxMeasure = chart.notes.reduce((max, note) => Math.max(max, note.pos.measure), 0);
  const barlineMeasures = buildMeasureBarlines(maxMeasure + 8);
  const barlineScheduledTimesMs = barlineMeasures.map((measure) =>
    measurePosToMs({ measure, tick: 0 }, chart.bpm, options.playSpeed)
  );

  const runtime = new GameRuntime(chart, options);
  const startedAtMs = Date.now();
  runtime.start(startedAtMs);

  const mask = new Graphics();
  scene.root.addChild(mask);
  scene.noteLayer.mask = mask;
  drawMask(mask, scene.app.canvas.width, scene.app.canvas.height, options.visibleBottomPercent);

  const barlineLayer = new Graphics();
  scene.root.addChildAt(barlineLayer, 1);

  const flashLayer = new Graphics();
  scene.root.addChild(flashLayer);

  const hud = new Text({
    text: '',
    style: {
      fill: 0xffffff,
      fontSize: 16
    }
  });
  hud.x = 10;
  hud.y = 8;
  scene.root.addChild(hud);

  const feedback = new Text({
    text: '',
    style: {
      fill: 0x57d9a3,
      fontSize: 28
    }
  });
  feedback.x = FIXED_FEEDBACK_POSITION.x;
  feedback.y = FIXED_FEEDBACK_POSITION.y;
  scene.root.addChild(feedback);

  const offsetFeedback = new Text({
    text: '',
    style: {
      fill: 0x3b82f6,
      fontSize: 22
    }
  });
  offsetFeedback.x = FIXED_FEEDBACK_POSITION.x;
  offsetFeedback.y = FIXED_FEEDBACK_POSITION.y + FEEDBACK_OFFSET_Y;
  scene.root.addChild(offsetFeedback);

  return {
    runtime,
    startedAtMs,
    options,
    scene,
    mask,
    barlineLayer,
    barlineScheduledTimesMs,
    hud,
    feedback,
    offsetFeedback,
    flashLayer,
    flashUntilByLane: new Map(),
    feedbackUntilMs: 0
  };
}

async function bootstrap(): Promise<void> {
  let live: LiveContext | null = null;
  let keyHandler: ((event: KeyboardEvent) => void) | null = null;
  let keyUpHandler: ((event: KeyboardEvent) => void) | null = null;
  let tickerHandler: (() => void) | null = null;
  let selectedChart: Chart | null = null;
  let chartOptions: ChartOption[] = [];
  let isStarting = false;

  const startButton = document.getElementById('start');
  if (!(startButton instanceof HTMLButtonElement)) {
    throw new Error('Missing #start button');
  }

  const status = document.getElementById('status');
  if (!(status instanceof HTMLDivElement)) {
    throw new Error('Missing #status');
  }

  const chartSelect = document.getElementById('chartSelect');
  if (!(chartSelect instanceof HTMLSelectElement)) {
    throw new Error('Missing #chartSelect');
  }

  const preSpawnMsInput = document.getElementById('preSpawnMs');
  if (!(preSpawnMsInput instanceof HTMLInputElement)) {
    throw new Error('Missing #preSpawnMs');
  }

  const visibleBottomInput = document.getElementById('visibleBottomPercent');
  if (!(visibleBottomInput instanceof HTMLInputElement)) {
    throw new Error('Missing #visibleBottomPercent');
  }

  const playSpeedInput = document.getElementById('playSpeed');
  if (!(playSpeedInput instanceof HTMLInputElement)) {
    throw new Error('Missing #playSpeed');
  }

  const derivedValues = document.getElementById('derivedValues');
  if (!(derivedValues instanceof HTMLSpanElement)) {
    throw new Error('Missing #derivedValues');
  }

  let storage: Storage | null = null;
  try {
    storage = window.localStorage;
  } catch {
    storage = null;
  }

  const persisted = loadPlaySettings(storage);
  preSpawnMsInput.value = String(persisted.options.preSpawnMs);
  playSpeedInput.value = String(persisted.options.playSpeed);
  visibleBottomInput.value = String(persisted.options.visibleBottomPercent);

  const refreshDerivedValues = (): void => {
    renderDerivedValues(derivedValues);
  };

  const persistFormValues = (): void => {
    const normalized = normalizePlayOptions(readOptionsFromForm());
    savePlaySettings(storage, {
      chartPath: chartSelect.value,
      preSpawnMs: normalized.preSpawnMs,
      playSpeed: normalized.playSpeed,
      visibleBottomPercent: normalized.visibleBottomPercent
    });
  };

  preSpawnMsInput.addEventListener('input', refreshDerivedValues);
  preSpawnMsInput.addEventListener('input', persistFormValues);
  visibleBottomInput.addEventListener('input', refreshDerivedValues);
  visibleBottomInput.addEventListener('input', persistFormValues);
  playSpeedInput.addEventListener('input', persistFormValues);
  refreshDerivedValues();

  const setLoadError = (message: string): void => {
    selectedChart = null;
    startButton.disabled = true;
    status.textContent = `error: ${message}`;
  };

  const loadSelectedChart = async (path: string): Promise<void> => {
    const selected = chartOptions.find((option) => option.path === path);
    if (!selected) {
      setLoadError('selected chart was not found');
      return;
    }
    selectedChart = selected.chart;
    startButton.disabled = false;
    status.textContent = `ready: ${selected.label}`;
  };

  const resolveKeyboardPhase = (): PlayKeyboardPhase => {
    if (!live) {
      return 'Ready';
    }
    return live.runtime.getState() === 'Result' ? 'Result' : 'Playing';
  };

  const adjustVisibleBottomPercent = (delta: number): void => {
    const current = Number(visibleBottomInput.value);
    const base = Number.isFinite(current) ? current : 100;
    visibleBottomInput.value = String(clampVisibleBottomPercent(base + delta));
    refreshDerivedValues();
    persistFormValues();
  };

  const adjustPlaySpeedPercent = (delta: number): void => {
    const current = Number(playSpeedInput.value);
    const base = Number.isFinite(current) ? current : 100;
    playSpeedInput.value = String(clampPlaySpeed(base + delta));
    persistFormValues();
  };

  const stopLive = (): void => {
    if (!live) {
      return;
    }
    if (tickerHandler) {
      live.scene.app.ticker.remove(tickerHandler);
      tickerHandler = null;
    }
    live.scene.app.destroy(true, { children: true });
    live = null;
  };

  const startOrRestartGame = async (): Promise<void> => {
    if (isStarting) {
      return;
    }
    blurActiveElement(document);

    try {
      isStarting = true;
      if (!selectedChart) {
        setLoadError('chart is not loaded');
        return;
      }

      stopLive();
      live = await startGame(selectedChart);

      tickerHandler = () => {
        if (!live) {
          return;
        }
        const now = Date.now();
        live.runtime.update(now);
        renderBarlines(live, now);
        renderNotes(live, now);
        renderFlashes(live, now);
        setHud(live, now);
        updateFeedback(live, now);

        if (live.runtime.getState() === 'Result') {
          const result = live.runtime.getResult();
          if (result) {
            live.scene.resultLayer.removeChildren();
            const view = createResultView(result);
            view.x = 12;
            view.y = 72;
            live.scene.resultLayer.addChild(view);
          }
        }
      };
      live.scene.app.ticker.add(tickerHandler);

      status.textContent = 'playing';
    } catch (error) {
      status.textContent = 'error';
      console.error(error);
    } finally {
      isStarting = false;
    }
  };

  try {
    startButton.disabled = true;
    status.textContent = 'loading charts...';

    const loaders = import.meta.glob('../charts/**/*.json', {
      query: '?raw',
      import: 'default'
    }) as Record<string, ChartRawLoader>;

    const assets = await loadChartAssets(loaders);
    const normalizedAssets = assets.map((asset) => ({
      path: toPublicChartPath(asset.path),
      json: asset.json
    }));
    const catalog = buildChartOptions(normalizedAssets);
    chartOptions = catalog.options;

    chartSelect.innerHTML = '';
    for (const option of chartOptions) {
      const element = document.createElement('option');
      element.value = option.path;
      element.textContent = option.label;
      chartSelect.appendChild(element);
    }

    if (chartOptions.length === 0) {
      const detail = catalog.errors.length > 0 ? catalog.errors.join('; ') : 'no valid chart found under /charts';
      setLoadError(detail);
      return;
    }

    const initialPath =
      persisted.chartPath && chartOptions.some((option) => option.path === persisted.chartPath)
        ? persisted.chartPath
        : pickInitialChartPath(chartOptions.map((option) => option.path));
    if (!initialPath) {
      setLoadError('no chart could be selected');
      return;
    }

    chartSelect.value = initialPath;
    await loadSelectedChart(initialPath);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    setLoadError(message);
    return;
  }

  chartSelect.addEventListener('change', () => {
    persistFormValues();
    void loadSelectedChart(chartSelect.value);
  });

  startButton.addEventListener('click', () => {
    void startOrRestartGame();
  });

  keyHandler = (event) => {
    const phase = resolveKeyboardPhase();
    const ctrlShortcut = resolveCtrlShortcut(event, phase);
    if (ctrlShortcut) {
      event.preventDefault();
      if (ctrlShortcut === 'RestartFromBeginning') {
        void startOrRestartGame();
        return;
      }
      if (ctrlShortcut === 'IncreaseVisibleBottomPercent') {
        adjustVisibleBottomPercent(1);
        return;
      }
      if (ctrlShortcut === 'DecreaseVisibleBottomPercent') {
        adjustVisibleBottomPercent(-1);
        return;
      }
      if (ctrlShortcut === 'IncreasePlaySpeedPercent') {
        adjustPlaySpeedPercent(1);
        return;
      }
      adjustPlaySpeedPercent(-1);
      return;
    }

    if (shouldSuppressGameplayInput(event)) {
      return;
    }

    if (!live || live.runtime.getState() !== 'Playing') {
      return;
    }

    const now = Date.now();
    const action = resolveLaneAction(event.key);
    if (action) {
      live.flashUntilByLane.set(action.laneId, now + 120);
    }

    const result = live.runtime.handleKeyDown(event.key, now);
    if (result.kind === 'abort') {
      showFeedback(live, 'Aborted', now);
      return;
    }
    if (result.kind !== 'input') {
      return;
    }

    if (result.hits.length === 0) {
      showFeedback(live, 'NoHit', now);
      return;
    }
    showFeedback(live, result.hits[0].judgement, now, result.hits[0].deltaMs);
  };
  window.addEventListener('keydown', keyHandler);

  keyUpHandler = (event) => {
    if (shouldSuppressGameplayInput(event)) {
      return;
    }
    if (!live || live.runtime.getState() !== 'Playing') {
      return;
    }
    const now = Date.now();
    const result = live.runtime.handleKeyUp(event.key, now);
    if (result.kind !== 'input') {
      return;
    }
    if (result.hits.length === 0) {
      return;
    }
    showFeedback(live, result.hits[0].judgement, now, result.hits[0].deltaMs);
  };
  window.addEventListener('keyup', keyUpHandler);
}

void bootstrap();
