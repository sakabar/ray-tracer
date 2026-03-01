import { describe, expect, test, vi } from 'vitest';

import { blurActiveElement } from '../src/ui/blur-active-element.js';

describe('blurActiveElement', () => {
  test('calls blur when activeElement has blur function', () => {
    const blur = vi.fn();
    blurActiveElement({ activeElement: { blur } });
    expect(blur).toHaveBeenCalledTimes(1);
  });

  test('does nothing when activeElement is null', () => {
    expect(() => blurActiveElement({ activeElement: null })).not.toThrow();
  });

  test('does nothing when activeElement has no blur function', () => {
    expect(() => blurActiveElement({ activeElement: {} })).not.toThrow();
  });
});
