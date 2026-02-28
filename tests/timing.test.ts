import { describe, expect, test } from 'vitest';

import { measurePosToMs } from '../src/usecase/timing.js';

describe('measurePosToMs', () => {
  test('maps one measure to 1000ms when bpm60 noteSpeed100 playSpeed100', () => {
    expect(measurePosToMs({ measure: 1, tick: 0 }, 60, 100, 100)).toBe(1000);
  });

  test('slows to 2000ms per measure when noteSpeed50', () => {
    expect(measurePosToMs({ measure: 1, tick: 0 }, 60, 100, 50)).toBe(2000);
  });

  test('speeds to 500ms per measure when playSpeed200', () => {
    expect(measurePosToMs({ measure: 1, tick: 0 }, 60, 200, 100)).toBe(500);
  });

  test('uses 1/16 measure resolution for ticks', () => {
    expect(measurePosToMs({ measure: 0, tick: 8 }, 60, 100, 100)).toBe(500);
    expect(measurePosToMs({ measure: 0, tick: 1 }, 60, 100, 100)).toBeCloseTo(62.5, 5);
  });
});
