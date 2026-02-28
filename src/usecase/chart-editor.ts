import { assertValidChart, type Chart, type LaneId, type MeasurePos, type Note } from '../domain/chart.js';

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

export function moveNoteById(chart: Chart, noteId: string, laneId: LaneId, pos: MeasurePos): Chart {
  const target = chart.notes.find((note) => note.id === noteId);
  if (!target) {
    return chart;
  }

  const moved: Note = {
    ...target,
    laneId,
    pos
  };

  const next: Chart = {
    ...chart,
    notes: chart.notes.map((note) => (note.id === noteId ? moved : note))
  };
  assertValidChart(next);
  return next;
}
