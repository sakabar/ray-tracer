export type Judgement = 'Perfect' | 'Great' | 'Good' | 'Bad' | 'Miss';

export interface JudgementWindow {
  perfectMs: number;
  greatMs: number;
  goodMs: number;
  badMs: number;
}

export const DEFAULT_JUDGEMENT_WINDOW: JudgementWindow = {
  perfectMs: 30,
  greatMs: 60,
  goodMs: 100,
  badMs: 140
};

export function judgeDelta(deltaMs: number, window: JudgementWindow = DEFAULT_JUDGEMENT_WINDOW): Judgement {
  const abs = Math.abs(deltaMs);
  if (abs <= window.perfectMs) {
    return 'Perfect';
  }
  if (abs <= window.greatMs) {
    return 'Great';
  }
  if (abs <= window.goodMs) {
    return 'Good';
  }
  if (abs <= window.badMs) {
    return 'Bad';
  }
  return 'Miss';
}

export function isAutoMiss(
  nowMs: number,
  scheduledTimeMs: number,
  window: JudgementWindow = DEFAULT_JUDGEMENT_WINDOW
): boolean {
  return nowMs > scheduledTimeMs + window.badMs;
}
