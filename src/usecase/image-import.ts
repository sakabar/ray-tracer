import type { Chart } from '../domain/chart.js';

export interface ChartDraft {
  title: string;
  bpm: number;
  notes: Chart['notes'];
}

export class NotImplementedError extends Error {
  public readonly code = 'NOT_IMPLEMENTED';

  constructor(message = 'Image import is not implemented in MVP') {
    super(message);
    this.name = 'NotImplementedError';
  }
}

export async function generateChartFromImage(input: Uint8Array): Promise<ChartDraft> {
  void input;
  throw new NotImplementedError();
}
