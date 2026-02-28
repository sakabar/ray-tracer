import { describe, expect, test } from 'vitest';

import { getNoteColorHex } from '../src/ui/pixi/note-colors.js';

describe('note renderer color map', () => {
  test('uses yellow for space and light blue for enter', () => {
    expect(getNoteColorHex('space')).toBe(0xffff00);
    expect(getNoteColorHex('enter')).toBe(0x66ccff);
  });
});
