import { describe, expect, test } from 'vitest';

import { isTypingTarget, resolvePaletteTemplateIndexByKey } from '../src/usecase/editor-keyboard.js';
import type { LaneId, NoteColor } from '../src/domain/chart.js';

type TemplateStub = {
  laneId: LaneId;
  color: NoteColor;
};

const templates: TemplateStub[] = [
  { laneId: 0, color: 'red' },
  { laneId: 1, color: 'red' },
  { laneId: 0, color: 'white' },
  { laneId: 1, color: 'white' },
  { laneId: 10, color: 'space' },
  { laneId: 11, color: 'enter' }
];

describe('resolvePaletteTemplateIndexByKey', () => {
  test('maps q key to red lane template index', () => {
    expect(resolvePaletteTemplateIndexByKey('q', templates)).toBe(0);
  });

  test('maps a key to white lane template index', () => {
    expect(resolvePaletteTemplateIndexByKey('a', templates)).toBe(2);
  });

  test('maps space and enter to special templates', () => {
    expect(resolvePaletteTemplateIndexByKey(' ', templates)).toBe(4);
    expect(resolvePaletteTemplateIndexByKey('Enter', templates)).toBe(5);
  });

  test('accepts uppercase alphabet input', () => {
    expect(resolvePaletteTemplateIndexByKey('Q', templates)).toBe(0);
    expect(resolvePaletteTemplateIndexByKey('A', templates)).toBe(2);
  });

  test('returns null for unmapped key', () => {
    expect(resolvePaletteTemplateIndexByKey('z', templates)).toBeNull();
  });
});

describe('isTypingTarget', () => {
  test('returns true for text input-like elements and contenteditable elements', () => {
    const input = { tagName: 'INPUT' } as unknown as EventTarget;
    const textarea = { tagName: 'textarea' } as unknown as EventTarget;
    const select = { tagName: 'Select' } as unknown as EventTarget;
    const editable = { isContentEditable: true } as unknown as EventTarget;

    expect(isTypingTarget(input)).toBe(true);
    expect(isTypingTarget(textarea)).toBe(true);
    expect(isTypingTarget(select)).toBe(true);
    expect(isTypingTarget(editable)).toBe(true);
  });

  test('returns false for non editable element or null', () => {
    const div = { tagName: 'div' } as unknown as EventTarget;

    expect(isTypingTarget(div)).toBe(false);
    expect(isTypingTarget(null)).toBe(false);
  });
});
