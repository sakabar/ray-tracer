import { describe, expect, test } from 'vitest';

import type { Chart } from '../src/domain/chart.js';
import { assertValidChart } from '../src/domain/chart.js';
import { PlaySession } from '../src/usecase/play-session.js';

function createChart(notes: Chart['notes']): Chart {
  return {
    schemaVersion: 3,
    title: 'hold',
    bpm: 120,
    notes
  };
}

describe('hold note chart constraints', () => {
  test('rejects notes during hold in same lane', () => {
    const chart = createChart([
      {
        id: 'h1',
        kind: 'hold',
        laneId: 0,
        color: 'white',
        pos: { measure: 0, tick: 0 },
        endPos: { measure: 0, tick: 8 }
      },
      {
        id: 't1',
        kind: 'tap',
        laneId: 0,
        color: 'white',
        pos: { measure: 0, tick: 4 }
      }
    ]);

    expect(() => assertValidChart(chart)).toThrow(/hold/i);
  });

  test('rejects overlapping space hold and gh lane notes', () => {
    const chart = createChart([
      {
        id: 'h-space',
        kind: 'hold',
        laneId: 10,
        color: 'space',
        pos: { measure: 0, tick: 0 },
        endPos: { measure: 0, tick: 8 }
      },
      {
        id: 'g-note',
        kind: 'tap',
        laneId: 4,
        color: 'white',
        pos: { measure: 0, tick: 4 }
      }
    ]);

    expect(() => assertValidChart(chart)).toThrow(/space/i);
  });
});

describe('PlaySession hold notes', () => {
  test('scores start and end separately for hold note', () => {
    const session = new PlaySession(
      createChart([
        {
          id: 'h1',
          kind: 'hold',
          laneId: 0,
          color: 'white',
          pos: { measure: 0, tick: 0 },
          endPos: { measure: 0, tick: 4 }
        }
      ])
    );

    const downHits = session.handleKeyDown({ laneId: 0, colorIntent: 'white' }, 0);
    expect(downHits).toHaveLength(1);
    expect(downHits[0]?.judgement).toBe('Perfect');

    const upHits = session.handleKeyUp({ laneId: 0, colorIntent: 'white' }, 500);
    expect(upHits).toHaveLength(1);
    expect(upHits[0]?.judgement).toBe('Perfect');

    const result = session.finish({ aborted: false, playedAt: '2026-02-28T00:00:00.000Z' });
    expect(result.maxCombo).toBe(2);
    expect(result.score).toBe(2000);
    expect(result.totalNotes).toBe(2);
    expect(result.maxScore).toBe(2000);
  });

  test('treats early keyup as miss while holding', () => {
    const session = new PlaySession(
      createChart([
        {
          id: 'h1',
          kind: 'hold',
          laneId: 0,
          color: 'white',
          pos: { measure: 0, tick: 0 },
          endPos: { measure: 1, tick: 0 }
        }
      ])
    );

    const downHits = session.handleKeyDown({ laneId: 0, colorIntent: 'white' }, 0);
    expect(downHits[0]?.judgement).toBe('Perfect');

    const upHits = session.handleKeyUp({ laneId: 0, colorIntent: 'white' }, 10);
    expect(upHits).toHaveLength(1);
    expect(upHits[0]?.judgement).toBe('Miss');
  });

  test('marks failedVisual on early release miss', () => {
    const session = new PlaySession(
      createChart([
        {
          id: 'h1',
          kind: 'hold',
          laneId: 0,
          color: 'white',
          pos: { measure: 0, tick: 0 },
          endPos: { measure: 1, tick: 0 }
        }
      ])
    );
    session.handleKeyDown({ laneId: 0, colorIntent: 'white' }, 0);
    session.handleKeyUp({ laneId: 0, colorIntent: 'white' }, 10);

    const snapshot = session.getNotesSnapshot().find((n) => n.id === 'h1');
    expect(snapshot?.kind).toBe('hold');
    expect(snapshot?.failedVisual).toBe(true);
    expect(snapshot?.consumed).toBe(true);
  });

  test('marks failedVisual on start auto miss', () => {
    const session = new PlaySession(
      createChart([
        {
          id: 'h1',
          kind: 'hold',
          laneId: 0,
          color: 'white',
          pos: { measure: 0, tick: 0 },
          endPos: { measure: 0, tick: 8 }
        }
      ])
    );
    session.tick(1000);

    const snapshot = session.getNotesSnapshot().find((n) => n.id === 'h1');
    expect(snapshot?.kind).toBe('hold');
    expect(snapshot?.failedVisual).toBe(true);
    expect(snapshot?.consumed).toBe(true);
  });
});
