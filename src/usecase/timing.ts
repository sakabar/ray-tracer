import type { MeasurePos } from '../domain/chart.js';

const TICKS_PER_MEASURE = 16;

export function measurePosToMs(pos: MeasurePos, bpm: number, playSpeedPercent: number, noteSpeedPercent: number): number {
  const measuresPerMinute = bpm * (playSpeedPercent / 100) * (noteSpeedPercent / 100);
  const measureMs = 60000 / measuresPerMinute;
  const baseTickMs = measureMs / TICKS_PER_MEASURE;
  const totalTicks = pos.measure * TICKS_PER_MEASURE + pos.tick;
  return totalTicks * baseTickMs;
}
