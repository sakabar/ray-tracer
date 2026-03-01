import { describe, expect, test } from 'vitest';

import type { Note } from '../src/domain/chart.js';
import { hitTestNoteId, laneIdFromXForColor, measurePosFromY, type ViewportMetrics } from '../src/ui/pixi/editor-hit-test.js';

const metrics: ViewportMetrics = {
  canvasWidth: 1280,
  canvasHeight: 720,
  tickHeight: 40,
  bottomPadding: 40,
  viewportStartTick: 0
};

describe('editor-hit-test', () => {
  test('maps y to measure/tick from bottom to top', () => {
    expect(measurePosFromY(679, metrics)).toEqual({ measure: 0, tick: 0 });
    expect(measurePosFromY(79, metrics)).toEqual({ measure: 0, tick: 15 });
    expect(measurePosFromY(39, metrics)).toEqual({ measure: 1, tick: 0 });
  });

  test('returns null in bottom padding area', () => {
    expect(measurePosFromY(719, metrics)).toBeNull();
    expect(measurePosFromY(680, metrics)).toBeNull();
  });

  test('maps x to lane depending on color', () => {
    expect(laneIdFromXForColor(339, metrics.canvasWidth, 'white')).toBeNull();
    expect(laneIdFromXForColor(340, metrics.canvasWidth, 'white')).toBe(0);
    expect(laneIdFromXForColor(839, metrics.canvasWidth, 'white')).toBe(9);
    expect(laneIdFromXForColor(840, metrics.canvasWidth, 'white')).toBeNull();
    expect(laneIdFromXForColor(100, metrics.canvasWidth, 'enter')).toBe(11);
    expect(laneIdFromXForColor(500, metrics.canvasWidth, 'space')).toBe(10);
  });

  test('hit-tests top note by reverse order', () => {
    const notes: Note[] = [
      { id: 'a', laneId: 0, color: 'white', pos: { measure: 0, tick: 1 } },
      { id: 'b', laneId: 0, color: 'red', pos: { measure: 0, tick: 1 } }
    ];
    const hit = hitTestNoteId(notes, 360, 620, metrics);
    expect(hit).toBe('b');
  });

  test('returns null when click is outside any note bounds', () => {
    const notes: Note[] = [{ id: 'a', laneId: 0, color: 'white', pos: { measure: 0, tick: 1 } }];
    const hit = hitTestNoteId(notes, 1200, 20, metrics);
    expect(hit).toBeNull();
  });
});
