import { assertValidChart, type Chart, type LaneId, type MeasurePos, type Note } from '../domain/chart.js';

function toAbsoluteTick(pos: MeasurePos): number {
  return pos.measure * 16 + pos.tick;
}

function fromAbsoluteTick(absoluteTick: number): MeasurePos {
  return {
    measure: Math.floor(absoluteTick / 16),
    tick: absoluteTick % 16
  };
}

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

  let moved: Note;
  if (target.kind === 'hold') {
    const deltaTick = toAbsoluteTick(pos) - toAbsoluteTick(target.pos);
    const nextEndTick = toAbsoluteTick(target.endPos) + deltaTick;
    moved = {
      ...target,
      laneId,
      pos,
      endPos: fromAbsoluteTick(nextEndTick)
    };
  } else {
    moved = {
      ...target,
      laneId,
      pos
    };
  }

  const next: Chart = {
    ...chart,
    notes: chart.notes.map((note) => (note.id === noteId ? moved : note))
  };
  assertValidChart(next);
  return next;
}
