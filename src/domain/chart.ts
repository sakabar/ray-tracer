export type SchemaVersion = 1 | 2;
export type LaneId = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11;
export type NoteColor = 'white' | 'red' | 'space' | 'enter';

export interface MeasurePos {
  measure: number;
  tick: number;
}

export interface Note {
  id: string;
  laneId: LaneId;
  color: NoteColor;
  pos: MeasurePos;
}

export interface Chart {
  schemaVersion: SchemaVersion;
  title: string;
  bpm: number;
  notes: Note[];
}

export function assertValidChart(chart: Chart): void {
  if (chart.schemaVersion !== 1 && chart.schemaVersion !== 2) {
    throw new Error('Unsupported schemaVersion');
  }
  if (!Number.isFinite(chart.bpm) || chart.bpm <= 0) {
    throw new Error('bpm must be > 0');
  }

  const idSet = new Set<string>();
  const laneColorPosSet = new Set<string>();

  for (const note of chart.notes) {
    if (idSet.has(note.id)) {
      throw new Error('Duplicate note.id');
    }
    idSet.add(note.id);

    if (!Number.isInteger(note.laneId) || note.laneId < 0 || note.laneId > 11) {
      throw new Error('laneId out of range');
    }
    if (!Number.isInteger(note.pos.measure) || note.pos.measure < 0) {
      throw new Error('measure must be integer >= 0');
    }
    if (!Number.isInteger(note.pos.tick) || note.pos.tick < 0 || note.pos.tick > 15) {
      throw new Error('tick must be in range 0..15');
    }

    const dedupeKey = `${note.laneId}:${note.color}:${note.pos.measure}:${note.pos.tick}`;
    if (laneColorPosSet.has(dedupeKey)) {
      throw new Error('Duplicate note in same lane/color/measure/tick');
    }
    laneColorPosSet.add(dedupeKey);
  }
}
