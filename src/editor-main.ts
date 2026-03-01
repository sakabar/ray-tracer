import { Text } from 'pixi.js';

import type { Chart, LaneId, MeasurePos, Note, NoteColor } from './domain/chart.js';
import { loadChart, saveChart } from './infra/chart-repo.js';
import { addNote, moveNoteById, removeNoteById } from './usecase/chart-editor.js';
import { commitEditorHistory, createEditorHistory, redoEditorHistory, undoEditorHistory, type EditorHistory } from './usecase/editor-history.js';
import { isTypingTarget, resolvePaletteTemplateIndexByKey } from './usecase/editor-keyboard.js';
import { applyViewportScroll, computeViewportScrollStep } from './usecase/editor-scroll.js';
import { createNoteGraphic } from './ui/pixi/note-renderer.js';
import { createEditorScene } from './ui/pixi/editor-scene.js';
import { getNoteBounds, hitTestNoteId, laneIdFromXForColor, measurePosFromY, type ViewportMetrics } from './ui/pixi/editor-hit-test.js';
import { getColumnBoundaryX, getLaneRect, LANE_COLUMN_COUNT } from './ui/pixi/lane-layout.js';
import { EMPHASIZED_LANE_SEPARATOR_COLUMNS } from './ui/pixi/lane-separators.js';

type NoteTemplate = {
  label: string;
  laneId: LaneId;
  color: NoteColor;
  kind: 'tap' | 'hold';
  row: number;
  columnStart: number;
  columnSpan?: number;
};

interface DragState {
  noteId: string;
  startX: number;
  startY: number;
  moved: boolean;
  targetLaneId: LaneId | null;
  targetPos: MeasurePos | null;
}

const TICK_HEIGHT = 40;
const EDITOR_BOTTOM_PADDING = 40;
const CANVAS_WIDTH = 1280;
const CANVAS_HEIGHT = 720;

const WHITE_KEYS = ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L', ';'] as const;
const RED_KEYS = ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'] as const;

function createTemplates(): NoteTemplate[] {
  const red = RED_KEYS.map((label, laneId) => ({
    label,
    laneId: laneId as LaneId,
    color: 'red' as const,
    kind: 'tap' as const,
    row: 1,
    columnStart: laneId + 1
  }));
  const white = WHITE_KEYS.map((label, laneId) => ({
    label,
    laneId: laneId as LaneId,
    color: 'white' as const,
    kind: 'tap' as const,
    row: 2,
    columnStart: laneId + 1
  }));
  const redHold = RED_KEYS.map((label, laneId) => ({
    label: `${label}-H`,
    laneId: laneId as LaneId,
    color: 'red' as const,
    kind: 'hold' as const,
    row: 4,
    columnStart: laneId + 1
  }));
  const whiteHold = WHITE_KEYS.map((label, laneId) => ({
    label: `${label}-H`,
    laneId: laneId as LaneId,
    color: 'white' as const,
    kind: 'hold' as const,
    row: 5,
    columnStart: laneId + 1
  }));
  return [
    ...red,
    ...white,
    { label: 'Enter', laneId: 11, color: 'enter', kind: 'tap', row: 2, columnStart: 11 },
    { label: 'Space', laneId: 10, color: 'space', kind: 'tap', row: 3, columnStart: 5, columnSpan: 2 },
    ...redHold,
    ...whiteHold,
    { label: 'Enter-H', laneId: 11, color: 'enter', kind: 'hold', row: 5, columnStart: 11 },
    { label: 'Space-H', laneId: 10, color: 'space', kind: 'hold', row: 6, columnStart: 5, columnSpan: 2 }
  ];
}

function createEmptyChart(): Chart {
  return {
    schemaVersion: 3,
    title: 'Untitled',
    bpm: 120,
    notes: []
  };
}

function nextNoteId(chart: Chart): string {
  let max = -1;
  for (const note of chart.notes) {
    const m = /^n(\d+)$/.exec(note.id);
    if (!m) {
      continue;
    }
    const value = Number(m[1]);
    if (value > max) {
      max = value;
    }
  }
  return `n${max + 1}`;
}

function eventToCanvasPos(event: MouseEvent, canvas: HTMLCanvasElement): { x: number; y: number } {
  const rect = canvas.getBoundingClientRect();
  const x = ((event.clientX - rect.left) * canvas.width) / rect.width;
  const y = ((event.clientY - rect.top) * canvas.height) / rect.height;
  return { x, y };
}

function drawGrid(scene: Awaited<ReturnType<typeof createEditorScene>>, viewportStartTick: number): void {
  const g = scene.gridLayer;
  g.clear();

  const displayLaneIds: LaneId[] = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 11];
  for (const laneId of displayLaneIds) {
    const rect = getLaneRect(laneId, CANVAS_WIDTH);
    g.rect(rect.x, 0, rect.width - 1, CANVAS_HEIGHT);
    g.fill({ color: laneId === 11 ? 0x293244 : 0x1a2233, alpha: 0.9 });
  }

  for (let i = 0; i <= LANE_COLUMN_COUNT; i += 1) {
    const x = getColumnBoundaryX(i, CANVAS_WIDTH);
    g.moveTo(x, 0);
    g.lineTo(x, CANVAS_HEIGHT);
    g.stroke({ width: 1, color: 0x3b4a63, alpha: 0.8 });
  }

  for (const i of EMPHASIZED_LANE_SEPARATOR_COLUMNS) {
    const x = getColumnBoundaryX(i, CANVAS_WIDTH);
    g.moveTo(x, 0);
    g.lineTo(x, CANVAS_HEIGHT);
    g.stroke({ width: 3, color: 0x6d7f9e, alpha: 0.95 });
  }

  const visibleTickCount = Math.ceil((CANVAS_HEIGHT - EDITOR_BOTTOM_PADDING) / TICK_HEIGHT) + 1;
  for (let row = 0; row < visibleTickCount; row += 1) {
    const y = CANVAS_HEIGHT - EDITOR_BOTTOM_PADDING - row * TICK_HEIGHT;
    const absoluteTick = viewportStartTick + row;
    const isMeasure = absoluteTick % 16 === 0;

    g.moveTo(0, y);
    g.lineTo(CANVAS_WIDTH, y);
    g.stroke({
      width: isMeasure ? 2 : 1,
      color: isMeasure ? 0x90a4c7 : 0x3d4b64,
      alpha: isMeasure ? 0.85 : 0.45
    });
  }
}

function renderMeasureLabels(scene: Awaited<ReturnType<typeof createEditorScene>>, viewportStartTick: number): void {
  scene.overlayLayer.removeChildren();

  const visibleTickCount = Math.ceil((CANVAS_HEIGHT - EDITOR_BOTTOM_PADDING) / TICK_HEIGHT) + 1;
  for (let row = 0; row < visibleTickCount; row += 1) {
    const absoluteTick = viewportStartTick + row;
    if (absoluteTick % 16 !== 0) {
      continue;
    }
    const measure = Math.floor(absoluteTick / 16);
    const label = new Text({
      text: `M${measure}`,
      style: {
        fill: 0xd0e3ff,
        fontSize: 12
      }
    });
    label.x = 6;
    label.y = CANVAS_HEIGHT - EDITOR_BOTTOM_PADDING - (row + 1) * TICK_HEIGHT + 2;
    scene.overlayLayer.addChild(label);
  }
}

function renderNotes(scene: Awaited<ReturnType<typeof createEditorScene>>, chart: Chart, metrics: ViewportMetrics): void {
  scene.noteLayer.removeChildren();

  for (const note of chart.notes) {
    const bounds = getNoteBounds(note, metrics);
    if (bounds.y + bounds.height < 0 || bounds.y > metrics.canvasHeight) {
      continue;
    }
    scene.noteLayer.addChild(createNoteGraphic(note.color, bounds.x, bounds.y, bounds.width, bounds.height));
  }
}

function sanitizeFilename(input: string): string {
  const cleaned = input.trim().replace(/[^a-zA-Z0-9_-]+/g, '_');
  return cleaned.length > 0 ? cleaned : 'chart';
}

async function bootstrapEditor(): Promise<void> {
  const editorMount = document.getElementById('editor');
  const palette = document.getElementById('notePalette');
  const status = document.getElementById('editorStatus');
  const titleInput = document.getElementById('chartTitle');
  const bpmInput = document.getElementById('chartBpm');
  const jumpInput = document.getElementById('jumpMeasure');
  const jumpButton = document.getElementById('jumpButton');
  const undoButton = document.getElementById('undoButton');
  const redoButton = document.getElementById('redoButton');
  const saveButton = document.getElementById('saveButton');
  const loadInput = document.getElementById('loadInput');

  if (!(editorMount instanceof HTMLDivElement)) throw new Error('Missing #editor');
  if (!(palette instanceof HTMLDivElement)) throw new Error('Missing #notePalette');
  if (!(status instanceof HTMLDivElement)) throw new Error('Missing #editorStatus');
  if (!(titleInput instanceof HTMLInputElement)) throw new Error('Missing #chartTitle');
  if (!(bpmInput instanceof HTMLInputElement)) throw new Error('Missing #chartBpm');
  if (!(jumpInput instanceof HTMLInputElement)) throw new Error('Missing #jumpMeasure');
  if (!(jumpButton instanceof HTMLButtonElement)) throw new Error('Missing #jumpButton');
  if (!(undoButton instanceof HTMLButtonElement)) throw new Error('Missing #undoButton');
  if (!(redoButton instanceof HTMLButtonElement)) throw new Error('Missing #redoButton');
  if (!(saveButton instanceof HTMLButtonElement)) throw new Error('Missing #saveButton');
  if (!(loadInput instanceof HTMLInputElement)) throw new Error('Missing #loadInput');

  const scene = await createEditorScene();
  editorMount.innerHTML = '';
  editorMount.appendChild(scene.app.canvas);

  let history: EditorHistory = createEditorHistory(createEmptyChart());
  let selectedTemplate = createTemplates()[0];
  let viewportStartTick = 0;
  let dragState: DragState | null = null;
  let pendingHoldStart: MeasurePos | null = null;

  const templates = createTemplates();

  const setStatus = (message: string): void => {
    status.textContent = message;
  };

  const syncInputs = (): void => {
    titleInput.value = history.present.title;
    bpmInput.value = String(history.present.bpm);
    undoButton.disabled = history.past.length === 0;
    redoButton.disabled = history.future.length === 0;
  };

  const metrics = (): ViewportMetrics => ({
    canvasWidth: CANVAS_WIDTH,
    canvasHeight: CANVAS_HEIGHT,
    tickHeight: TICK_HEIGHT,
    bottomPadding: EDITOR_BOTTOM_PADDING,
    viewportStartTick
  });

  const render = (): void => {
    drawGrid(scene, viewportStartTick);
    renderMeasureLabels(scene, viewportStartTick);
    renderNotes(scene, history.present, metrics());
  };

  const setSelectedTemplate = (template: NoteTemplate): void => {
    selectedTemplate = template;
    pendingHoldStart = null;
    for (const element of palette.querySelectorAll('button[data-template]')) {
      if (!(element instanceof HTMLButtonElement)) {
        continue;
      }
      element.dataset.active = element.dataset.template === template.label ? 'true' : 'false';
    }
    setStatus(`selected: ${template.label}`);
  };

  const commit = (next: Chart, successMessage: string): void => {
    history = commitEditorHistory(history, next);
    syncInputs();
    render();
    setStatus(successMessage);
  };

  const replaceAll = (next: Chart, successMessage: string): void => {
    history = createEditorHistory(next);
    syncInputs();
    render();
    setStatus(successMessage);
  };

  for (const template of templates) {
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.template = template.label;
    button.textContent = template.label;
    button.style.gridRow = String(template.row);
    button.style.gridColumn = `${template.columnStart} / span ${template.columnSpan ?? 1}`;
    button.addEventListener('click', () => setSelectedTemplate(template));
    palette.appendChild(button);
  }
  setSelectedTemplate(selectedTemplate);

  scene.app.canvas.addEventListener('contextmenu', (event) => {
    event.preventDefault();
  });

  scene.app.canvas.addEventListener('mousedown', (event) => {
    const point = eventToCanvasPos(event, scene.app.canvas);
    const chart = history.present;
    const noteId = hitTestNoteId(chart.notes, point.x, point.y, metrics());

    if (event.button === 2) {
      if (!noteId) {
        return;
      }
      commit(removeNoteById(chart, noteId), `removed: ${noteId}`);
      return;
    }

    if (event.button !== 0) {
      return;
    }

    if (noteId) {
      dragState = {
        noteId,
        startX: point.x,
        startY: point.y,
        moved: false,
        targetLaneId: null,
        targetPos: null
      };
      return;
    }

    const pos = measurePosFromY(point.y, metrics());
    if (!pos) {
      return;
    }

    if (selectedTemplate.kind === 'hold') {
      if (pendingHoldStart === null) {
        pendingHoldStart = pos;
        setStatus(`hold start: M${pos.measure}:${pos.tick}`);
        return;
      }
      const startTick = pendingHoldStart.measure * 16 + pendingHoldStart.tick;
      const endTick = pos.measure * 16 + pos.tick;
      if (endTick <= startTick) {
        setStatus('error: hold end must be after start');
        return;
      }

      const nextNote: Note = {
        id: nextNoteId(chart),
        kind: 'hold',
        laneId: selectedTemplate.laneId,
        color: selectedTemplate.color,
        pos: pendingHoldStart,
        endPos: pos
      };
      pendingHoldStart = null;
      try {
        commit(addNote(chart, nextNote), `added: ${nextNote.id}`);
      } catch (error) {
        setStatus(`error: ${(error as Error).message}`);
      }
      return;
    }

    const nextNote: Note = {
      id: nextNoteId(chart),
      kind: 'tap',
      laneId: selectedTemplate.laneId,
      color: selectedTemplate.color,
      pos
    };

    try {
      commit(addNote(chart, nextNote), `added: ${nextNote.id}`);
    } catch (error) {
      setStatus(`error: ${(error as Error).message}`);
    }
  });

  scene.app.canvas.addEventListener('mousemove', (event) => {
    if (!dragState || (event.buttons & 1) !== 1) {
      return;
    }

    const point = eventToCanvasPos(event, scene.app.canvas);
    if (!dragState.moved) {
      const dx = Math.abs(point.x - dragState.startX);
      const dy = Math.abs(point.y - dragState.startY);
      if (dx + dy >= 4) {
        dragState.moved = true;
      }
    }

    if (!dragState.moved) {
      return;
    }

    const note = history.present.notes.find((item) => item.id === dragState?.noteId);
    if (!note) {
      return;
    }

    const targetPos = measurePosFromY(point.y, metrics());
    if (!targetPos) {
      return;
    }

    const targetLaneId = laneIdFromXForColor(point.x, CANVAS_WIDTH, note.color);
    if (targetLaneId === null) {
      return;
    }

    dragState.targetPos = targetPos;
    dragState.targetLaneId = targetLaneId;
  });

  scene.app.canvas.addEventListener('mouseup', () => {
    if (!dragState) {
      return;
    }

    if (dragState.moved && dragState.targetLaneId !== null && dragState.targetPos) {
      try {
        const next = moveNoteById(history.present, dragState.noteId, dragState.targetLaneId, dragState.targetPos);
        commit(next, `moved: ${dragState.noteId}`);
      } catch (error) {
        setStatus(`error: ${(error as Error).message}`);
      }
    }

    dragState = null;
  });

  scene.app.canvas.addEventListener('dblclick', (event) => {
    const point = eventToCanvasPos(event, scene.app.canvas);
    const noteId = hitTestNoteId(history.present.notes, point.x, point.y, metrics());
    if (!noteId) {
      return;
    }
    commit(removeNoteById(history.present, noteId), `removed: ${noteId}`);
  });

  scene.app.canvas.addEventListener(
    'wheel',
    (event) => {
      event.preventDefault();
      const step = computeViewportScrollStep(event.deltaY);
      viewportStartTick = applyViewportScroll(viewportStartTick, step);
      render();
    },
    { passive: false }
  );

  jumpButton.addEventListener('click', () => {
    const measure = Number(jumpInput.value);
    if (!Number.isInteger(measure) || measure < 0) {
      setStatus('error: jump measure must be integer >= 0');
      return;
    }
    viewportStartTick = measure * 16;
    render();
    setStatus(`jumped: M${measure}`);
  });

  undoButton.addEventListener('click', () => {
    const next = undoEditorHistory(history);
    if (next !== history) {
      history = next;
      syncInputs();
      render();
      setStatus('undo');
    }
  });

  redoButton.addEventListener('click', () => {
    const next = redoEditorHistory(history);
    if (next !== history) {
      history = next;
      syncInputs();
      render();
      setStatus('redo');
    }
  });

  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    if (event.ctrlKey || event.metaKey) {
      if (key === 'z' && !event.shiftKey) {
        event.preventDefault();
        const next = undoEditorHistory(history);
        if (next !== history) {
          history = next;
          syncInputs();
          render();
          setStatus('undo');
        }
        return;
      }

      if (key === 'y' || (key === 'z' && event.shiftKey)) {
        event.preventDefault();
        const next = redoEditorHistory(history);
        if (next !== history) {
          history = next;
          syncInputs();
          render();
          setStatus('redo');
        }
      }
      return;
    }

    if (isTypingTarget(event.target)) {
      return;
    }

    const index = resolvePaletteTemplateIndexByKey(event.key, templates);
    if (index === null) {
      return;
    }

    if (event.key === ' ' || event.key === 'Enter') {
      event.preventDefault();
    }

    setSelectedTemplate(templates[index]);
  });

  titleInput.addEventListener('change', () => {
    commit({
      ...history.present,
      title: titleInput.value
    }, 'title updated');
  });

  bpmInput.addEventListener('change', () => {
    const bpm = Number(bpmInput.value);
    if (!Number.isFinite(bpm) || bpm <= 0) {
      setStatus('error: bpm must be > 0');
      return;
    }

    commit({
      ...history.present,
      bpm
    }, 'bpm updated');
  });

  saveButton.addEventListener('click', () => {
    const json = saveChart(history.present);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${sanitizeFilename(history.present.title)}.json`;
    link.click();
    URL.revokeObjectURL(url);
    setStatus('saved');
  });

  loadInput.addEventListener('change', async () => {
    const file = loadInput.files?.[0];
    if (!file) {
      return;
    }

    try {
      const text = await file.text();
      const loaded = loadChart(text);
      replaceAll(loaded, 'loaded');
    } catch (error) {
      setStatus(`error: ${(error as Error).message}`);
    } finally {
      loadInput.value = '';
    }
  });

  syncInputs();
  render();
  setStatus('ready');
}

void bootstrapEditor();
