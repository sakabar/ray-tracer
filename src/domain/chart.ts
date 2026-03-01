export type SchemaVersion = 1 | 2 | 3;
export type LaneId = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11;
export type NoteColor = 'white' | 'red' | 'space' | 'enter';

export interface MeasurePos {
  measure: number;
  tick: number;
}

interface BaseNote {
  id: string;
  laneId: LaneId;
  color: NoteColor;
  pos: MeasurePos;
}

export interface TapNote extends BaseNote {
  kind?: 'tap';
}

export interface HoldNote extends BaseNote {
  kind: 'hold';
  endPos: MeasurePos;
}

export type Note = TapNote | HoldNote;

export interface LegacyNote extends BaseNote {
  kind?: 'tap' | 'hold';
  endPos?: MeasurePos;
}

export interface Chart {
  schemaVersion: SchemaVersion;
  title: string;
  bpm: number;
  notes: Note[];
}

function toAbsoluteTick(pos: MeasurePos): number {
  return pos.measure * 16 + pos.tick;
}

function noteStartTick(note: Note): number {
  return toAbsoluteTick(note.pos);
}

function noteEndTick(note: Note): number {
  if (note.kind === 'hold') {
    return toAbsoluteTick(note.endPos);
  }
  return noteStartTick(note);
}

function rangesOverlap(startA: number, endA: number, startB: number, endB: number): boolean {
  return startA <= endB && startB <= endA;
}

export function assertValidChart(chart: Chart): void {
  if (chart.schemaVersion !== 1 && chart.schemaVersion !== 2 && chart.schemaVersion !== 3) {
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
    if (note.kind !== undefined && note.kind !== 'tap' && note.kind !== 'hold') {
      throw new Error('Unsupported note kind');
    }
    if (!Number.isInteger(note.pos.measure) || note.pos.measure < 0) {
      throw new Error('measure must be integer >= 0');
    }
    if (!Number.isInteger(note.pos.tick) || note.pos.tick < 0 || note.pos.tick > 15) {
      throw new Error('tick must be in range 0..15');
    }
    if (note.kind === 'hold') {
      if (!Number.isInteger(note.endPos.measure) || note.endPos.measure < 0) {
        throw new Error('endPos.measure must be integer >= 0');
      }
      if (!Number.isInteger(note.endPos.tick) || note.endPos.tick < 0 || note.endPos.tick > 15) {
        throw new Error('endPos.tick must be in range 0..15');
      }
      if (toAbsoluteTick(note.endPos) <= toAbsoluteTick(note.pos)) {
        throw new Error('hold endPos must be after pos');
      }
    }

    const dedupeKey = `${note.laneId}:${note.color}:${note.pos.measure}:${note.pos.tick}`;
    if (laneColorPosSet.has(dedupeKey)) {
      throw new Error('Duplicate note in same lane/color/measure/tick');
    }
    laneColorPosSet.add(dedupeKey);
  }

  for (let i = 0; i < chart.notes.length; i += 1) {
    const left = chart.notes[i];
    const leftStart = noteStartTick(left);
    const leftEnd = noteEndTick(left);

    for (let j = i + 1; j < chart.notes.length; j += 1) {
      const right = chart.notes[j];
      const rightStart = noteStartTick(right);
      const rightEnd = noteEndTick(right);

      if (left.laneId === right.laneId && rangesOverlap(leftStart, leftEnd, rightStart, rightEnd)) {
        throw new Error('Same-lane notes overlap during hold');
      }

      const leftSpaceRelated = left.laneId === 10 || left.laneId === 4 || left.laneId === 5;
      const rightSpaceRelated = right.laneId === 10 || right.laneId === 4 || right.laneId === 5;
      const hasSpaceLane = left.laneId === 10 || right.laneId === 10;
      const hasGhLane = left.laneId === 4 || left.laneId === 5 || right.laneId === 4 || right.laneId === 5;
      const hasHold = left.kind === 'hold' || right.kind === 'hold';
      if (
        hasHold &&
        leftSpaceRelated &&
        rightSpaceRelated &&
        hasSpaceLane &&
        hasGhLane &&
        rangesOverlap(leftStart, leftEnd, rightStart, rightEnd)
      ) {
        throw new Error('Space hold conflicts with G/H/T/Y timing');
      }
    }
  }
}
