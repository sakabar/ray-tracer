import { describe, expect, test } from 'vitest';

import {
  DEFAULT_JUDGEMENT_WINDOW,
  isAutoMiss,
  judgeDelta
} from '../src/usecase/judgement.js';

describe('judgeDelta', () => {
  test('returns expected judgement at boundaries', () => {
    expect(judgeDelta(-32)).toBe('Perfect');
    expect(judgeDelta(32)).toBe('Perfect');
    expect(judgeDelta(33)).toBe('Great');
    expect(judgeDelta(-60)).toBe('Great');
    expect(judgeDelta(61)).toBe('Good');
    expect(judgeDelta(-110)).toBe('Good');
    expect(judgeDelta(111)).toBe('Bad');
    expect(judgeDelta(-160)).toBe('Bad');
    expect(judgeDelta(161)).toBe('Miss');
  });

  test('supports custom window', () => {
    const custom = { ...DEFAULT_JUDGEMENT_WINDOW, badMs: 100 };
    expect(judgeDelta(111, custom)).toBe('Miss');
  });
});

describe('isAutoMiss', () => {
  test('uses default badMs when omitted', () => {
    expect(isAutoMiss(1160, 1000)).toBe(false);
    expect(isAutoMiss(1161, 1000)).toBe(true);
  });

  test('uses configurable window.badMs', () => {
    const customWindow = { ...DEFAULT_JUDGEMENT_WINDOW, badMs: 200 };
    expect(isAutoMiss(1180, 1000, customWindow)).toBe(false);
    expect(isAutoMiss(1201, 1000, customWindow)).toBe(true);
  });
});
