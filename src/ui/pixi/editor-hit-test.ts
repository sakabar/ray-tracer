import type { LaneId, MeasurePos, Note, NoteColor } from '../../domain/chart.js';
import { getLaneRect, LANE_COLUMN_COUNT } from './lane-layout.js';

export interface ViewportMetrics {
  canvasWidth: number;
  canvasHeight: number;
  tickHeight: number;
  viewportStartTick: number;
}

export interface NoteBounds {
  noteId: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

function toDisplayColumn(column: number): LaneId {
  if (column >= 0 && column <= 9) {
    return column as LaneId;
  }
  return 11;
}

export function laneIdFromXForColor(x: number, canvasWidth: number, color: NoteColor): LaneId | null {
  if (x < 0 || x >= canvasWidth) {
    return null;
  }
  if (color === 'space') {
    return 10;
  }
  if (color === 'enter') {
    return 11;
  }

  const column = Math.floor((x / canvasWidth) * LANE_COLUMN_COUNT);
  const laneId = toDisplayColumn(column);
  if (laneId > 9) {
    return null;
  }
  return laneId;
}

export function measurePosFromY(y: number, metrics: ViewportMetrics): MeasurePos | null {
  if (y < 0 || y >= metrics.canvasHeight) {
    return null;
  }
  const tickOffset = Math.floor((metrics.canvasHeight - 1 - y) / metrics.tickHeight);
  const absoluteTick = metrics.viewportStartTick + tickOffset;
  if (absoluteTick < 0) {
    return null;
  }
  return {
    measure: Math.floor(absoluteTick / 16),
    tick: absoluteTick % 16
  };
}

export function getNoteBounds(note: Note, metrics: ViewportMetrics): NoteBounds {
  const startTick = note.pos.measure * 16 + note.pos.tick;
  const startY = metrics.canvasHeight - (startTick - metrics.viewportStartTick + 1) * metrics.tickHeight + 1;
  const laneRect = getLaneRect(note.laneId, metrics.canvasWidth);
  if (note.kind === 'hold') {
    const endTick = note.endPos.measure * 16 + note.endPos.tick;
    const endY = metrics.canvasHeight - (endTick - metrics.viewportStartTick + 1) * metrics.tickHeight + 1;
    const top = Math.min(startY, endY);
    const height = Math.max(6, Math.abs(startY - endY) + (metrics.tickHeight - 2));
    return {
      noteId: note.id,
      x: laneRect.x + 2,
      y: top,
      width: Math.max(8, laneRect.width - 4),
      height
    };
  }
  return {
    noteId: note.id,
    x: laneRect.x + 2,
    y: startY,
    width: Math.max(8, laneRect.width - 4),
    height: Math.max(6, metrics.tickHeight - 2)
  };
}

export function hitTestNoteId(notes: Note[], x: number, y: number, metrics: ViewportMetrics): string | null {
  for (let i = notes.length - 1; i >= 0; i -= 1) {
    const bounds = getNoteBounds(notes[i], metrics);
    if (x >= bounds.x && x <= bounds.x + bounds.width && y >= bounds.y && y <= bounds.y + bounds.height) {
      return bounds.noteId;
    }
  }
  return null;
}
