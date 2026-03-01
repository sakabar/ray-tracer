import { describe, expect, test } from 'vitest';

import { buildResultLines } from '../src/ui/pixi/result-lines.js';
import type { PlayResult } from '../src/usecase/play-session.js';

describe('result-view', () => {
  test('formats score line with current and max score', () => {
    const result: PlayResult = {
      title: 'song',
      bpm: 120,
      totalNotes: 3,
      perfect: 0,
      great: 0,
      good: 0,
      bad: 0,
      miss: 3,
      score: 0,
      maxScore: 3000,
      maxCombo: 0,
      accuracy: 0,
      playSpeed: 100,
      preSpawnMs: 800,
      visibleBottomPercent: 100,
      aborted: false,
      playedAt: '2026-02-28T00:00:00.000Z'
    };

    const lines = buildResultLines(result);
    expect(lines[1]).toBe('Score: 0/3000');
  });
});
