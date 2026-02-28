import { describe, expect, test } from 'vitest';

import type { Chart } from '../src/domain/chart.js';
import { addNote, removeNoteById } from '../src/usecase/chart-editor.js';

const base: Chart = {
  schemaVersion: 1,
  title: 'editor',
  bpm: 120,
  notes: []
};

describe('chart-editor', () => {
  test('adds note on 1/16 grid', () => {
    const next = addNote(base, { id: 'n1', laneId: 0, color: 'white', pos: { measure: 0, tick: 15 } });
    expect(next.notes).toHaveLength(1);
  });

  test('rejects invalid tick', () => {
    expect(() => addNote(base, { id: 'x', laneId: 0, color: 'white', pos: { measure: 0, tick: 16 } })).toThrow(/tick/);
  });

  test('removes note by id', () => {
    const next = addNote(base, { id: 'n1', laneId: 0, color: 'white', pos: { measure: 0, tick: 1 } });
    const removed = removeNoteById(next, 'n1');
    expect(removed.notes).toHaveLength(0);
  });
});
