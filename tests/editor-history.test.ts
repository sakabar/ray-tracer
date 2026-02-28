import { describe, expect, test } from 'vitest';

import type { Chart } from '../src/domain/chart.js';
import { commitEditorHistory, createEditorHistory, redoEditorHistory, undoEditorHistory } from '../src/usecase/editor-history.js';

const chartA: Chart = {
  schemaVersion: 2,
  title: 'A',
  bpm: 120,
  notes: []
};

const chartB: Chart = {
  ...chartA,
  title: 'B'
};

const chartC: Chart = {
  ...chartA,
  title: 'C'
};

describe('editor-history', () => {
  test('commits and clears future', () => {
    const initial = createEditorHistory(chartA);
    const committed = commitEditorHistory(initial, chartB);
    expect(committed.past).toHaveLength(1);
    expect(committed.present.title).toBe('B');
    expect(committed.future).toHaveLength(0);
  });

  test('undo then redo', () => {
    const first = commitEditorHistory(createEditorHistory(chartA), chartB);
    const second = commitEditorHistory(first, chartC);

    const undone = undoEditorHistory(second);
    expect(undone.present.title).toBe('B');

    const redone = redoEditorHistory(undone);
    expect(redone.present.title).toBe('C');
  });

  test('undo without past is no-op', () => {
    const initial = createEditorHistory(chartA);
    const undone = undoEditorHistory(initial);
    expect(undone).toBe(initial);
  });
});
