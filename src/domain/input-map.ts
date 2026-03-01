import type { LaneId, NoteColor } from './chart.js';

export interface LaneAction {
  laneId: LaneId;
  colorIntent: NoteColor;
}

const WHITE_MAP: Record<string, LaneId> = {
  a: 0,
  s: 1,
  d: 2,
  f: 3,
  g: 4,
  h: 5,
  j: 6,
  k: 7,
  l: 8,
  ';': 9
};

const RED_MAP: Record<string, LaneId> = {
  q: 0,
  w: 1,
  e: 2,
  r: 3,
  t: 4,
  y: 5,
  u: 6,
  i: 7,
  o: 8,
  p: 9
};

export function resolveLaneAction(key: string): LaneAction | null {
  const raw = key.length === 1 ? key.toLowerCase() : key;
  if (raw in WHITE_MAP) {
    return { laneId: WHITE_MAP[raw], colorIntent: 'white' };
  }
  if (raw in RED_MAP) {
    return { laneId: RED_MAP[raw], colorIntent: 'red' };
  }
  if (raw === ' ') {
    return { laneId: 10, colorIntent: 'space' };
  }
  if (raw === 'Enter') {
    return { laneId: 11, colorIntent: 'enter' };
  }
  return null;
}
