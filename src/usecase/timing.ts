import type { MeasurePos } from '../domain/chart.js';

const TICKS_PER_MEASURE = 16;

export function measurePosToMs(pos: MeasurePos, bpm: number, playSpeedPercent: number): number {
  const baseTickMs = (60000 / bpm) * 4 / TICKS_PER_MEASURE;
  const totalTicks = pos.measure * TICKS_PER_MEASURE + pos.tick;
  const baseMs = totalTicks * baseTickMs;
  return baseMs * (100 / playSpeedPercent);
}
