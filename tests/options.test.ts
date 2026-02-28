import { describe, expect, test } from 'vitest';

import { normalizePlayOptions } from '../src/usecase/options.js';

describe('normalizePlayOptions', () => {
  test('clamps out of range values and rounds playSpeed', () => {
    expect(normalizePlayOptions({ noteSpeed: 0, playSpeed: 200.7, visibleBottomPercent: 999 })).toEqual({
      noteSpeed: 1,
      playSpeed: 200,
      visibleBottomPercent: 100,
      missWindowMs: 140
    });
  });

  test('uses defaults', () => {
    expect(normalizePlayOptions({})).toEqual({
      noteSpeed: 50,
      playSpeed: 100,
      visibleBottomPercent: 100,
      missWindowMs: 140
    });
  });

  test('supports configurable miss window', () => {
    expect(normalizePlayOptions({ missWindowMs: 250 }).missWindowMs).toBe(250);
  });
});
