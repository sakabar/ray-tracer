import { describe, expect, test } from 'vitest';

import {
  FEEDBACK_OFFSET_Y,
  FIXED_FEEDBACK_POSITION,
  formatTimingOffset
} from '../src/ui/pixi/feedback-layout.js';

describe('feedback-layout', () => {
  test('uses fixed feedback coordinates', () => {
    expect(FIXED_FEEDBACK_POSITION).toEqual({ x: 640, y: 252 });
  });

  test('uses fixed offset feedback y gap', () => {
    expect(FEEDBACK_OFFSET_Y).toBe(34);
  });

  test('formats fast offset in blue', () => {
    expect(formatTimingOffset(-12.6)).toEqual({
      text: 'Fast 13 ms',
      color: 0x3b82f6
    });
  });

  test('formats slow offset in red', () => {
    expect(formatTimingOffset(8.2)).toEqual({
      text: 'Slow 8 ms',
      color: 0xef4444
    });
  });
});
