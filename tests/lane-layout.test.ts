import { describe, expect, test } from 'vitest';

import { getLaneRect, LANE_COLUMN_COUNT } from '../src/ui/pixi/lane-layout.js';

describe('lane-layout', () => {
  test('uses 11 visual columns', () => {
    expect(LANE_COLUMN_COUNT).toBe(11);
  });

  test('space lane spans G/H width', () => {
    const width = 1100;
    const g = getLaneRect(4, width);
    const h = getLaneRect(5, width);
    const space = getLaneRect(10, width);
    expect(space.x).toBe(g.x);
    expect(space.width).toBe(g.width + h.width);
  });

  test('enter lane is rightmost single column', () => {
    const width = 1100;
    const enter = getLaneRect(11, width);
    expect(enter.x + enter.width).toBe(width);
  });
});
