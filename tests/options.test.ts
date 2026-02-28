import { describe, expect, test } from 'vitest';

import { normalizePlayOptions } from '../src/usecase/options.js';

describe('normalizePlayOptions', () => {
  test('clamps out of range values and rounds playSpeed', () => {
    expect(normalizePlayOptions({ preSpawnMs: 0, playSpeed: 200.7, visibleBottomPercent: 999 })).toEqual({
      preSpawnMs: 100,
      playSpeed: 200,
      visibleBottomPercent: 100
    });
  });

  test('uses defaults', () => {
    expect(normalizePlayOptions({})).toEqual({
      preSpawnMs: 800,
      playSpeed: 100,
      visibleBottomPercent: 100
    });
  });
});
