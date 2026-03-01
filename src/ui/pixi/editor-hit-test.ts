import type { LaneId, MeasurePos, Note, NoteColor } from '../../domain/chart.js';
import { BASE_LANE_WIDTH_PX, getColumnBoundaryX, getLaneRect } from './lane-layout.js';

export interface ViewportMetrics {
  canvasWidth: number;
  canvasHeight: number;
  tickHeight: number;
  bottomPadding: number;
  viewportStartTick: number;
}

export interface NoteBounds {
  noteId: string;
  x: number;
  y: number;
  width: number;
  height: number;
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

  const left = getColumnBoundaryX(0, canvasWidth);
  const right = getColumnBoundaryX(10, canvasWidth);
  if (x < left || x >= right) {
    return null;
  }
  const lane = Math.floor((x - left) / BASE_LANE_WIDTH_PX);
  return lane as LaneId;
}

export function measurePosFromY(y: number, metrics: ViewportMetrics): MeasurePos | null {
  if (y < 0 || y >= metrics.canvasHeight) {
    return null;
  }
  const gridBottomY = metrics.canvasHeight - metrics.bottomPadding - 1;
  if (y > gridBottomY) {
    return null;
  }
  const tickOffset = Math.floor((gridBottomY - y) / metrics.tickHeight);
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
  const gridBottomY = metrics.canvasHeight - metrics.bottomPadding;
  const startY = gridBottomY - (startTick - metrics.viewportStartTick + 1) * metrics.tickHeight + 1;
  const laneRect = getLaneRect(note.laneId, metrics.canvasWidth);
  if (note.kind === 'hold') {
    const endTick = note.endPos.measure * 16 + note.endPos.tick;
    const endY = gridBottomY - (endTick - metrics.viewportStartTick + 1) * metrics.tickHeight + 1;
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
