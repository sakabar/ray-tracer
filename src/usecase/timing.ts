import type { MeasurePos } from '../domain/chart.js';

const TICKS_PER_MEASURE = 16;

export function measurePosToMs(pos: MeasurePos, bpm: number, playSpeedPercent: number): number {
  const measuresPerMinute = (bpm / 4) * (playSpeedPercent / 100);
  const measureMs = 60000 / measuresPerMinute;
  const baseTickMs = measureMs / TICKS_PER_MEASURE;
  const totalTicks = pos.measure * TICKS_PER_MEASURE + pos.tick;
  return totalTicks * baseTickMs;
}

export function computeScrollPxPerMs(
  travelHeightPx: number,
  preSpawnMs: number,
  visibleBottomPercent: number
): number {
  const visiblePreSpawnMs = computeVisibleMs(preSpawnMs, visibleBottomPercent);
  return travelHeightPx / visiblePreSpawnMs;
}

export function computeVisibleMs(preSpawnMs: number, visibleBottomPercent: number): number {
  return preSpawnMs * (visibleBottomPercent / 100);
}

export function computeGreenValue(visibleMs: number): number {
  return (visibleMs * 600) / 1000;
}
