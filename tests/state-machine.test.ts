import { describe, expect, test } from 'vitest';

import { transitionState } from '../src/app/game-state-machine.js';

describe('game-state-machine', () => {
  test('supports esc abort during playing', () => {
    const next = transitionState('Playing', 'Abort');
    expect(next).toBe('Result');
  });

  test('keeps valid flow', () => {
    expect(transitionState('Idle', 'StartLoading')).toBe('Loading');
    expect(transitionState('Loading', 'Loaded')).toBe('Ready');
    expect(transitionState('Ready', 'StartPlaying')).toBe('Playing');
    expect(transitionState('Playing', 'Complete')).toBe('Result');
    expect(transitionState('Result', 'Reset')).toBe('Idle');
  });
});
