import { describe, expect, test } from 'vitest';

import { getLaneRect, LANE_COLUMN_COUNT } from '../src/ui/pixi/lane-layout.js';

describe('lane-layout', () => {
  test('uses 11 visual columns', () => {
    expect(LANE_COLUMN_COUNT).toBe(11);
  });

  test('uses fixed lane widths with centered lane band', () => {
    const width = 1280;
    const lane0 = getLaneRect(0, width);
    const lane9 = getLaneRect(9, width);
    const enter = getLaneRect(11, width);

    expect(lane0.x).toBe(340);
    expect(lane0.width).toBe(50);
    expect(lane9.x).toBe(790);
    expect(lane9.width).toBe(50);
    expect(enter.x).toBe(840);
    expect(enter.width).toBe(100);
    expect(enter.x + enter.width).toBe(940);
  });

  test('space lane spans G/H width', () => {
    const width = 1280;
    const g = getLaneRect(4, width);
    const h = getLaneRect(5, width);
    const space = getLaneRect(10, width);
    expect(space.x).toBe(g.x);
    expect(space.width).toBe(g.width + h.width);
    expect(space.width).toBe(100);
  });

  test('enter lane is double-width lane', () => {
    const width = 1280;
    const enter = getLaneRect(11, width);
    expect(enter.width).toBe(100);
  });
});
