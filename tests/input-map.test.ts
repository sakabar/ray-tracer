import { describe, expect, test } from 'vitest';

import { resolveLaneAction } from '../src/domain/input-map.js';

const whiteCases = [
  ['a', 0], ['s', 1], ['d', 2], ['f', 3], ['g', 4],
  ['h', 5], ['j', 6], ['k', 7], ['l', 8], [';', 9]
] as const;

const redCases = [
  ['q', 0], ['w', 1], ['e', 2], ['r', 3], ['t', 4],
  ['y', 5], ['u', 6], ['i', 7], ['o', 8], ['p', 9]
] as const;

describe('resolveLaneAction', () => {
  test.each(whiteCases)('maps white key %s', (key, laneId) => {
    expect(resolveLaneAction(key)).toEqual({ laneId, colorIntent: 'white' });
  });

  test.each(redCases)('maps red key %s', (key, laneId) => {
    expect(resolveLaneAction(key)).toEqual({ laneId, colorIntent: 'red' });
  });

  test('maps uppercase keys by lowering', () => {
    expect(resolveLaneAction('A')).toEqual({ laneId: 0, colorIntent: 'white' });
    expect(resolveLaneAction('Q')).toEqual({ laneId: 0, colorIntent: 'red' });
    expect(resolveLaneAction('H')).toEqual({ laneId: 5, colorIntent: 'white' });
  });

  test('maps space and enter', () => {
    expect(resolveLaneAction(' ')).toEqual({ laneId: 10, colorIntent: 'space' });
    expect(resolveLaneAction('Enter')).toEqual({ laneId: 11, colorIntent: 'enter' });
  });

  test('returns null for unknown key', () => {
    expect(resolveLaneAction('z')).toBeNull();
  });
});
