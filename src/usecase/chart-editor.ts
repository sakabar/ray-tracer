import { assertValidChart, type Chart, type Note } from '../domain/chart.js';

export function addNote(chart: Chart, note: Note): Chart {
  const next: Chart = {
    ...chart,
    notes: [...chart.notes, note]
  };
  assertValidChart(next);
  return next;
}

export function removeNoteById(chart: Chart, noteId: string): Chart {
  return {
    ...chart,
    notes: chart.notes.filter((n) => n.id !== noteId)
  };
}
