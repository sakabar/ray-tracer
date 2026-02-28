import { describe, expect, test } from 'vitest';

import {
  DEFAULT_JUDGEMENT_WINDOW,
  isAutoMiss,
  judgeDelta
} from '../src/usecase/judgement.js';

describe('judgeDelta', () => {
  test('returns expected judgement at boundaries', () => {
    expect(judgeDelta(-30)).toBe('Perfect');
    expect(judgeDelta(30)).toBe('Perfect');
    expect(judgeDelta(31)).toBe('Great');
    expect(judgeDelta(-60)).toBe('Great');
    expect(judgeDelta(61)).toBe('Good');
    expect(judgeDelta(-100)).toBe('Good');
    expect(judgeDelta(101)).toBe('Bad');
    expect(judgeDelta(-140)).toBe('Bad');
    expect(judgeDelta(141)).toBe('Miss');
  });

  test('supports custom window', () => {
    const custom = { ...DEFAULT_JUDGEMENT_WINDOW, badMs: 100 };
    expect(judgeDelta(101, custom)).toBe('Miss');
  });
});

describe('isAutoMiss', () => {
  test('uses default badMs when omitted', () => {
    expect(isAutoMiss(1140, 1000)).toBe(false);
    expect(isAutoMiss(1141, 1000)).toBe(true);
  });

  test('uses configurable window.badMs', () => {
    const customWindow = { ...DEFAULT_JUDGEMENT_WINDOW, badMs: 200 };
    expect(isAutoMiss(1180, 1000, customWindow)).toBe(false);
    expect(isAutoMiss(1201, 1000, customWindow)).toBe(true);
  });
});
