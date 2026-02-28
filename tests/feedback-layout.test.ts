import { describe, expect, test } from 'vitest';

import { FIXED_FEEDBACK_POSITION } from '../src/ui/pixi/feedback-layout.js';

describe('feedback-layout', () => {
  test('uses fixed feedback coordinates', () => {
    expect(FIXED_FEEDBACK_POSITION).toEqual({ x: 640, y: 252 });
  });
});
