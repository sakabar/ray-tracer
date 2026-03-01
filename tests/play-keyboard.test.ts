import { describe, expect, test } from 'vitest';

import {
  clampPlaySpeed,
  clampVisibleBottomPercent,
  resolveCtrlShortcut,
  shouldSuppressGameplayInput,
  type CtrlShortcutAction,
  type PlayKeyboardPhase
} from '../src/usecase/play-keyboard.js';

function shortcut(key: string, phase: PlayKeyboardPhase): CtrlShortcutAction | null {
  return resolveCtrlShortcut({ key, ctrlKey: true }, phase);
}

describe('resolveCtrlShortcut', () => {
  test('accepts ctrl shortcuts in Ready', () => {
    expect(shortcut('r', 'Ready')).toBe('RestartFromBeginning');
    expect(shortcut('k', 'Ready')).toBe('IncreaseVisibleBottomPercent');
    expect(shortcut('j', 'Ready')).toBe('DecreaseVisibleBottomPercent');
    expect(shortcut('h', 'Ready')).toBe('DecreasePlaySpeedPercent');
    expect(shortcut('l', 'Ready')).toBe('IncreasePlaySpeedPercent');
  });

  test('accepts uppercase ctrl shortcuts in Result', () => {
    expect(shortcut('R', 'Result')).toBe('RestartFromBeginning');
    expect(shortcut('K', 'Result')).toBe('IncreaseVisibleBottomPercent');
    expect(shortcut('J', 'Result')).toBe('DecreaseVisibleBottomPercent');
    expect(shortcut('H', 'Result')).toBe('DecreasePlaySpeedPercent');
    expect(shortcut('L', 'Result')).toBe('IncreasePlaySpeedPercent');
  });

  test('disables ctrl shortcuts during Playing', () => {
    expect(shortcut('r', 'Playing')).toBeNull();
    expect(shortcut('k', 'Playing')).toBeNull();
    expect(shortcut('j', 'Playing')).toBeNull();
    expect(shortcut('h', 'Playing')).toBeNull();
    expect(shortcut('l', 'Playing')).toBeNull();
  });

  test('ignores non-ctrl keydown', () => {
    expect(resolveCtrlShortcut({ key: 'r', ctrlKey: false }, 'Ready')).toBeNull();
  });
});

describe('shouldSuppressGameplayInput', () => {
  test('suppresses gameplay input whenever ctrl is pressed', () => {
    expect(shouldSuppressGameplayInput({ ctrlKey: true })).toBe(true);
  });

  test('does not suppress gameplay input without ctrl', () => {
    expect(shouldSuppressGameplayInput({ ctrlKey: false })).toBe(false);
  });
});

describe('option clamping for shortcuts', () => {
  test('clamps playSpeed to 1..200', () => {
    expect(clampPlaySpeed(-1)).toBe(1);
    expect(clampPlaySpeed(100)).toBe(100);
    expect(clampPlaySpeed(999)).toBe(200);
  });

  test('clamps visibleBottomPercent to 1..100', () => {
    expect(clampVisibleBottomPercent(-1)).toBe(1);
    expect(clampVisibleBottomPercent(50)).toBe(50);
    expect(clampVisibleBottomPercent(999)).toBe(100);
  });
});
