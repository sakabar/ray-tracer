import { assertValidChart, type Chart, type LaneId, type Note } from '../domain/chart.js';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function toNote(value: unknown): Note {
  if (!isRecord(value) || !isRecord(value.pos)) {
    throw new Error('Invalid note');
  }

  const note: Note = {
    id: String(value.id),
    laneId: Number(value.laneId) as Note['laneId'],
    color: String(value.color) as Note['color'],
    pos: {
      measure: Number(value.pos.measure),
      tick: Number(value.pos.tick)
    }
  };
  return note;
}

function migrateV1ToV2(chart: Chart): Chart {
  const migratedNotes = chart.notes.map((note) => {
    let laneId: LaneId = note.laneId;

    if (note.color === 'space' && note.laneId === 5) {
      laneId = 10;
    } else if (note.laneId >= 6 && note.laneId <= 10) {
      laneId = (note.laneId - 1) as LaneId;
    }

    return {
      ...note,
      laneId
    };
  });

  return {
    ...chart,
    schemaVersion: 2,
    notes: migratedNotes
  };
}

export function loadChart(json: string): Chart {
  const parsed: unknown = JSON.parse(json);
  if (!isRecord(parsed)) {
    throw new Error('Invalid chart json');
  }

  const rawChart: Chart = {
    schemaVersion: Number(parsed.schemaVersion) as Chart['schemaVersion'],
    title: String(parsed.title ?? ''),
    bpm: Number(parsed.bpm),
    notes: Array.isArray(parsed.notes) ? parsed.notes.map(toNote) : []
  };

  let chart: Chart;
  if (rawChart.schemaVersion === 1) {
    chart = migrateV1ToV2(rawChart);
  } else if (rawChart.schemaVersion === 2) {
    chart = rawChart;
  } else {
    throw new Error('Unsupported schemaVersion');
  }

  assertValidChart(chart);
  return chart;
}

function sortNotes(notes: Note[]): Note[] {
  return [...notes].sort((a, b) => {
    const aTick = a.pos.measure * 16 + a.pos.tick;
    const bTick = b.pos.measure * 16 + b.pos.tick;
    if (aTick !== bTick) return aTick - bTick;
    if (a.laneId !== b.laneId) return a.laneId - b.laneId;
    if (a.color !== b.color) return a.color.localeCompare(b.color);
    return a.id.localeCompare(b.id);
  });
}

export function saveChart(chart: Chart): string {
  const persisted: Chart = {
    ...chart,
    schemaVersion: 2
  };
  assertValidChart(persisted);
  const stable = {
    schemaVersion: persisted.schemaVersion,
    title: persisted.title,
    bpm: persisted.bpm,
    notes: sortNotes(persisted.notes).map((n) => ({
      id: n.id,
      laneId: n.laneId,
      color: n.color,
      pos: {
        measure: n.pos.measure,
        tick: n.pos.tick
      }
    }))
  };
  return JSON.stringify(stable, null, 2);
}
