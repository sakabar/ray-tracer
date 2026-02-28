import type { Judgement } from './judgement.js';
import type { Chart } from '../domain/chart.js';

export const SCORE_MAP: Record<Judgement, number> = {
  Perfect: 1000,
  Great: 700,
  Good: 400,
  Bad: 100,
  Miss: 0
};

export function scoreOf(judgement: Judgement): number {
  return SCORE_MAP[judgement];
}

export function calculateMaxScore(chart: Chart): number {
  const unitCount = chart.notes.reduce((sum, note) => sum + (note.kind === 'hold' ? 2 : 1), 0);
  return unitCount * scoreOf('Perfect');
}
