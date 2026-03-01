export function buildMeasureBarlines(maxMeasure: number): number[] {
  const safeMax = Math.max(0, Math.floor(maxMeasure));
  const measures: number[] = [];
  for (let measure = 0; measure <= safeMax; measure += 1) {
    measures.push(measure);
  }
  return measures;
}

export function barlineYFromElapsed(
  scheduledTimeMs: number,
  elapsedMs: number,
  judgeY: number,
  scrollPxPerMs: number
): number {
  return judgeY - (scheduledTimeMs - elapsedMs) * scrollPxPerMs;
}
