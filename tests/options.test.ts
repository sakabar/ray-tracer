import { describe, expect, test } from 'vitest';

import { normalizePlayOptions } from '../src/usecase/options.js';

describe('normalizePlayOptions', () => {
  test('clamps out of range values and rounds playSpeed', () => {
    expect(normalizePlayOptions({ noteSpeed: 0, playSpeed: 200.7, visibleBottomPercent: 999 })).toEqual({
      noteSpeed: 1,
      playSpeed: 200,
      visibleBottomPercent: 100
    });
  });

  test('uses defaults', () => {
    expect(normalizePlayOptions({})).toEqual({
      noteSpeed: 100,
      playSpeed: 100,
      visibleBottomPercent: 100
    });
  });
});
