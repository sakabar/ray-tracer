import { describe, expect, test } from 'vitest';

import type { Chart } from '../src/domain/chart.js';
import { PlaySession } from '../src/usecase/play-session.js';

const chart: Chart = {
  schemaVersion: 2,
  title: 'song',
  bpm: 120,
  notes: [
    { id: 'w1', laneId: 0, color: 'white', pos: { measure: 0, tick: 0 } },
    { id: 'r1', laneId: 0, color: 'red', pos: { measure: 0, tick: 0 } },
    { id: 's1', laneId: 10, color: 'space', pos: { measure: 0, tick: 4 } }
  ]
};

describe('PlaySession', () => {
  test('judges per lane and color', () => {
    const session = new PlaySession(chart, { missWindowMs: 140 });
    const white = session.handleInput({ laneId: 0, colorIntent: 'white' }, 0);
    expect(white).toHaveLength(1);
    expect(white[0].judgement).toBe('Perfect');

    const red = session.handleInput({ laneId: 0, colorIntent: 'red' }, 0);
    expect(red).toHaveLength(1);
    expect(red[0].judgement).toBe('Perfect');

    const wrongColor = session.handleInput({ laneId: 0, colorIntent: 'white' }, 0);
    expect(wrongColor).toEqual([]);
  });

  test('allows multiple note consumption in one input event', () => {
    const stacked: Chart = {
      ...chart,
      notes: [
        { id: 'a', laneId: 0, color: 'white', pos: { measure: 0, tick: 0 } },
        { id: 'b', laneId: 0, color: 'white', pos: { measure: 0, tick: 1 } }
      ]
    };
    const session = new PlaySession(stacked, { missWindowMs: 140 });
    const hits = session.handleInput({ laneId: 0, colorIntent: 'white' }, 70);
    expect(hits.length).toBe(2);
  });

  test('auto misses by missWindowMs', () => {
    const session = new PlaySession(chart, { missWindowMs: 140 });
    const misses = session.tick(1000);
    expect(misses.some((m) => m.judgement === 'Miss')).toBe(true);
  });

  test('builds result summary with aborted flag', () => {
    const session = new PlaySession(chart, { missWindowMs: 140 });
    session.tick(1000);
    const result = session.finish({ aborted: true, playedAt: '2026-02-28T00:00:00.000Z' });
    expect(result.aborted).toBe(true);
    expect(result.totalNotes).toBe(3);
    expect(result.maxScore).toBe(3000);
    expect(result.playedAt).toBe('2026-02-28T00:00:00.000Z');
  });
});
