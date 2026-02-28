import { describe, expect, test } from 'vitest';

import type { Chart } from '../src/domain/chart.js';
import { GameRuntime } from '../src/app/game-runtime.js';

const chart: Chart = {
  schemaVersion: 2,
  title: 'runtime',
  bpm: 120,
  notes: [{ id: 'n1', laneId: 0, color: 'white', pos: { measure: 0, tick: 0 } }]
};

describe('GameRuntime', () => {
  test('moves to result with aborted=true on Esc', () => {
    const runtime = new GameRuntime(chart);
    runtime.start(1000);

    runtime.handleKey('Escape', 1010);

    const result = runtime.getResult();
    expect(result?.aborted).toBe(true);
    expect(runtime.getState()).toBe('Result');
  });

  test('does not auto complete before lead-in end', () => {
    const runtime = new GameRuntime(chart, { missWindowMs: 140 });
    runtime.start(1000);

    runtime.update(2950);

    expect(runtime.getState()).toBe('Playing');
  });

  test('auto completes when lead-in elapsed and notes are consumed', () => {
    const runtime = new GameRuntime(chart, { missWindowMs: 140 });
    runtime.start(1000);

    runtime.update(3200);

    expect(runtime.getState()).toBe('Result');
    expect(runtime.getResult()?.miss).toBe(1);
  });
});
