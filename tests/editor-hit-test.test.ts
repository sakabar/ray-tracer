import { describe, expect, test } from 'vitest';

import type { Note } from '../src/domain/chart.js';
import { hitTestNoteId, laneIdFromXForColor, measurePosFromY, type ViewportMetrics } from '../src/ui/pixi/editor-hit-test.js';

const metrics: ViewportMetrics = {
  canvasWidth: 1280,
  canvasHeight: 720,
  tickHeight: 10,
  viewportStartTick: 0
};

describe('editor-hit-test', () => {
  test('maps y to measure/tick from bottom to top', () => {
    expect(measurePosFromY(719, metrics)).toEqual({ measure: 0, tick: 0 });
    expect(measurePosFromY(560, metrics)).toEqual({ measure: 0, tick: 15 });
    expect(measurePosFromY(559, metrics)).toEqual({ measure: 1, tick: 0 });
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
    const hit = hitTestNoteId(notes, 360, 705, metrics);
    expect(hit).toBe('b');
  });

  test('returns null when click is outside any note bounds', () => {
    const notes: Note[] = [{ id: 'a', laneId: 0, color: 'white', pos: { measure: 0, tick: 1 } }];
    const hit = hitTestNoteId(notes, 1200, 20, metrics);
    expect(hit).toBeNull();
  });
});
