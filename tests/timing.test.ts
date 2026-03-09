import { describe, expect, test } from 'vitest';

import { computeGreenValue, computeScrollPxPerMs, computeVisibleMs, measurePosToMs } from '../src/usecase/timing.js';
import { barlineYFromElapsed } from '../src/ui/pixi/barline-timeline.js';

describe('measurePosToMs', () => {
  test('maps one measure to 4000ms when bpm60 playSpeed100 in 4/4', () => {
    expect(measurePosToMs({ measure: 1, tick: 0 }, 60, 100)).toBe(4000);
  });

  test('is unaffected by preSpawnMs semantics and depends on bpm and playSpeed only', () => {
    expect(measurePosToMs({ measure: 1, tick: 0 }, 60, 100)).toBe(4000);
  });

  test('speeds to 2000ms per measure when playSpeed200', () => {
    expect(measurePosToMs({ measure: 1, tick: 0 }, 60, 200)).toBe(2000);
  });

  test('uses 1/16 measure resolution for ticks', () => {
    expect(measurePosToMs({ measure: 0, tick: 8 }, 60, 100)).toBe(2000);
    expect(measurePosToMs({ measure: 0, tick: 1 }, 60, 100)).toBeCloseTo(250, 5);
  });
});

describe('computeScrollPxPerMs', () => {
  test('spawns at preSpawnMs when visibleBottom is 100%', () => {
    const travelHeight = 530;
    const scroll = computeScrollPxPerMs(travelHeight, 800, 100);
    expect(travelHeight / scroll).toBeCloseTo(800, 8);
  });

  test('uses preSpawnMs multiplied by visibleBottom ratio', () => {
    const travelHeight = 530;
    const scroll = computeScrollPxPerMs(travelHeight, 800, 75);
    expect(travelHeight / scroll).toBeCloseTo(600, 8);
  });

  test('does not clamp small visibleBottom values', () => {
    const travelHeight = 530;
    const scroll = computeScrollPxPerMs(travelHeight, 800, 1);
    expect(travelHeight / scroll).toBeCloseTo(8, 8);
  });

  test('keeps preSpawn visibility window fixed even when playSpeed changes chart timing', () => {
    const judgeY = 600;
    const travelHeight = 530;
    const scroll = computeScrollPxPerMs(travelHeight, 800, 100);
    const slowScheduled = measurePosToMs({ measure: 1, tick: 0 }, 60, 100);
    const fastScheduled = measurePosToMs({ measure: 1, tick: 0 }, 60, 200);

    const slowSpawnY = barlineYFromElapsed(slowScheduled, slowScheduled - 800, judgeY, scroll);
    const fastSpawnY = barlineYFromElapsed(fastScheduled, fastScheduled - 800, judgeY, scroll);

    expect(slowSpawnY).toBe(70);
    expect(fastSpawnY).toBe(70);
  });
});

describe('derived timing values', () => {
  test('computes visibleMs from preSpawnMs and visibleBottomPercent', () => {
    expect(computeVisibleMs(1000, 100)).toBe(1000);
    expect(computeVisibleMs(800, 50)).toBe(400);
  });

  test('computes greenValue with required formula', () => {
    expect(computeGreenValue(1000)).toBe(600);
    expect(computeGreenValue(400)).toBe(240);
  });
});
