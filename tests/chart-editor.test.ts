import { describe, expect, test } from 'vitest';

import type { Chart } from '../src/domain/chart.js';
import { addNote, moveNoteById, removeNoteById } from '../src/usecase/chart-editor.js';

const base: Chart = {
  schemaVersion: 2,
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

  test('moves note by id', () => {
    const withNote = addNote(base, { id: 'n1', laneId: 0, color: 'white', pos: { measure: 0, tick: 1 } });
    const moved = moveNoteById(withNote, 'n1', 9, { measure: 2, tick: 3 });
    expect(moved.notes[0]).toMatchObject({
      laneId: 9,
      pos: { measure: 2, tick: 3 }
    });
  });

  test('rejects move creating duplicate lane/color/measure/tick', () => {
    const withA = addNote(base, { id: 'a', laneId: 0, color: 'white', pos: { measure: 0, tick: 1 } });
    const withB = addNote(withA, { id: 'b', laneId: 1, color: 'white', pos: { measure: 0, tick: 1 } });
    expect(() => moveNoteById(withB, 'b', 0, { measure: 0, tick: 1 })).toThrow(/Duplicate note/);
  });
});
