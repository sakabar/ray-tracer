import { assertValidChart, type Chart, type LaneId, type LegacyNote, type Note } from '../domain/chart.js';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function toLegacyNote(value: unknown): LegacyNote {
  if (!isRecord(value) || !isRecord(value.pos)) {
    throw new Error('Invalid note');
  }

  const note: LegacyNote = {
    id: String(value.id),
    laneId: Number(value.laneId) as Note['laneId'],
    color: String(value.color) as LegacyNote['color'],
    kind: value.kind === 'hold' ? 'hold' : 'tap',
    pos: {
      measure: Number(value.pos.measure),
      tick: Number(value.pos.tick)
    },
    ...(isRecord(value.endPos)
      ? {
          endPos: {
            measure: Number(value.endPos.measure),
            tick: Number(value.endPos.tick)
          }
        }
      : {})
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

function migrateToV3(chart: Chart): Chart {
  return {
    ...chart,
    schemaVersion: 3,
    notes: chart.notes.map((note) => {
      if (note.kind === 'hold') {
        return note;
      }
      return {
        ...note,
        kind: 'tap'
      };
    })
  };
}

export function loadChart(json: string): Chart {
  const parsed: unknown = JSON.parse(json);
  if (!isRecord(parsed)) {
    throw new Error('Invalid chart json');
  }

  const rawChart = {
    schemaVersion: Number(parsed.schemaVersion) as Chart['schemaVersion'],
    title: String(parsed.title ?? ''),
    bpm: Number(parsed.bpm),
    notes: Array.isArray(parsed.notes) ? parsed.notes.map(toLegacyNote) : []
  };

  let chart: Chart;
  if (rawChart.schemaVersion === 1) {
    chart = migrateToV3(migrateV1ToV2(rawChart as Chart));
  } else if (rawChart.schemaVersion === 2 || rawChart.schemaVersion === 3) {
    chart = migrateToV3(rawChart as Chart);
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
    schemaVersion: 3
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
      kind: n.kind ?? 'tap',
      pos: {
        measure: n.pos.measure,
        tick: n.pos.tick
      },
      ...(n.kind === 'hold'
        ? {
            endPos: {
              measure: n.endPos.measure,
              tick: n.endPos.tick
            }
          }
        : {})
    }))
  };
  return JSON.stringify(stable, null, 2);
}
