import { describe, expect, test } from 'vitest';

import { barlineYFromElapsed, buildFourMeasureBarlines } from '../src/ui/pixi/barline-timeline.js';

describe('buildFourMeasureBarlines', () => {
  test('includes measure zero when maxMeasure is zero', () => {
    expect(buildFourMeasureBarlines(0)).toEqual([0]);
  });

  test('builds every 4 measures up to maxMeasure', () => {
    expect(buildFourMeasureBarlines(9)).toEqual([0, 4, 8]);
  });
});

describe('barlineYFromElapsed', () => {
  test('matches judgeY when scheduled time equals elapsed', () => {
    expect(barlineYFromElapsed(1200, 1200, 600, 1.12)).toBe(600);
  });

  test('moves down as elapsed increases', () => {
    const early = barlineYFromElapsed(1000, 900, 500, 1.12);
    const late = barlineYFromElapsed(1000, 1100, 500, 1.12);
    expect(late).toBeGreaterThan(early);
  });
});
