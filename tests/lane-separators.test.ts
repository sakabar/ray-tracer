import { describe, expect, test } from 'vitest';

import { EMPHASIZED_LANE_SEPARATOR_COLUMNS, isEmphasizedLaneSeparator } from '../src/ui/pixi/lane-separators.js';

describe('lane-separators', () => {
  test('exposes emphasized separator columns for Q|WER|TY|UIO|P groups', () => {
    expect(EMPHASIZED_LANE_SEPARATOR_COLUMNS).toEqual([1, 4, 6, 9]);
  });

  test.each([1, 4, 6, 9])('returns true for emphasized separator %i', (column) => {
    expect(isEmphasizedLaneSeparator(column)).toBe(true);
  });

  test.each([0, 2, 3, 5, 7, 8, 10, 11])('returns false for non-emphasized separator %i', (column) => {
    expect(isEmphasizedLaneSeparator(column)).toBe(false);
  });
});
