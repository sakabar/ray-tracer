import { describe, expect, test } from 'vitest';

import type { Chart } from '../src/domain/chart.js';
import { calculateMaxScore } from '../src/usecase/scoring.js';

describe('scoring', () => {
  test('calculates max score from note count with perfect points', () => {
    const chart: Chart = {
      schemaVersion: 2,
      title: 'song',
      bpm: 120,
      notes: [
        { id: 'n1', laneId: 0, color: 'white', pos: { measure: 0, tick: 0 } },
        { id: 'n2', laneId: 1, color: 'white', pos: { measure: 0, tick: 4 } },
        { id: 'n3', laneId: 10, color: 'space', pos: { measure: 0, tick: 8 } }
      ]
    };

    expect(calculateMaxScore(chart)).toBe(3000);
  });

  test('returns 0 when chart has no notes', () => {
    const chart: Chart = {
      schemaVersion: 2,
      title: 'empty',
      bpm: 120,
      notes: []
    };

    expect(calculateMaxScore(chart)).toBe(0);
  });
});
