import { describe, expect, test } from 'vitest';

import { computeViewportScrollStep, applyViewportScroll } from '../src/usecase/editor-scroll.js';

describe('computeViewportScrollStep', () => {
  test('inverts sign: wheel up (deltaY < 0) returns positive step', () => {
    expect(computeViewportScrollStep(-30)).toBe(1);
  });

  test('inverts sign: wheel down (deltaY > 0) returns negative step', () => {
    expect(computeViewportScrollStep(30)).toBe(-1);
  });

  test('keeps minimum one tick movement for tiny deltas', () => {
    expect(computeViewportScrollStep(-1)).toBe(1);
    expect(computeViewportScrollStep(1)).toBe(-1);
  });

  test('uses trunc(deltaY / 24) tick scaling', () => {
    expect(computeViewportScrollStep(-48)).toBe(2);
    expect(computeViewportScrollStep(48)).toBe(-2);
  });
});

describe('applyViewportScroll', () => {
  test('clamps at zero when scrolling above chart start', () => {
    expect(applyViewportScroll(0, -1)).toBe(0);
    expect(applyViewportScroll(2, -5)).toBe(0);
  });

  test('applies positive movement when scrolling down', () => {
    expect(applyViewportScroll(10, 3)).toBe(13);
  });
});
