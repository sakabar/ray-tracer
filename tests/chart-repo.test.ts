import { describe, expect, test } from 'vitest';

import { loadChart, saveChart } from '../src/infra/chart-repo.js';
import type { Chart } from '../src/domain/chart.js';

const validChartV2: Chart = {
  schemaVersion: 3,
  title: 'sample',
  bpm: 120,
  notes: [
    { id: 'n1', kind: 'tap', laneId: 0, color: 'white', pos: { measure: 0, tick: 0 } },
    { id: 'n2', kind: 'tap', laneId: 5, color: 'red', pos: { measure: 1, tick: 4 } },
    { id: 'n3', kind: 'tap', laneId: 10, color: 'space', pos: { measure: 2, tick: 8 } }
  ]
};

describe('chart-repo', () => {
  test('loads valid v2 chart json as schemaVersion=3', () => {
    const json = JSON.stringify(validChartV2);
    expect(loadChart(json)).toEqual(validChartV2);
  });

  test('migrates v1 to v3 lane model', () => {
    const v1 = {
      schemaVersion: 1,
      title: 'legacy',
      bpm: 120,
      notes: [
        { id: 'old-space', laneId: 5, color: 'space', pos: { measure: 0, tick: 0 } },
        { id: 'old-h', laneId: 6, color: 'white', pos: { measure: 0, tick: 4 } },
        { id: 'old-enter', laneId: 11, color: 'enter', pos: { measure: 0, tick: 8 } }
      ]
    };

    const migrated = loadChart(JSON.stringify(v1));
    expect(migrated.schemaVersion).toBe(3);
    expect(migrated.notes.find((n) => n.id === 'old-space')?.laneId).toBe(10);
    expect(migrated.notes.find((n) => n.id === 'old-h')?.laneId).toBe(5);
    expect(migrated.notes.find((n) => n.id === 'old-enter')?.laneId).toBe(11);
  });

  test('rejects unknown schemaVersion', () => {
    const json = JSON.stringify({ ...validChartV2, schemaVersion: 999 });
    expect(() => loadChart(json)).toThrow(/schemaVersion/);
  });

  test('saves as schemaVersion 3 with stable key order', () => {
    const serialized = saveChart(validChartV2);
    expect(serialized).toContain('"schemaVersion": 3');
    expect(serialized.indexOf('"schemaVersion"')).toBeLessThan(serialized.indexOf('"title"'));
    expect(serialized).toContain('"notes"');
    expect(serialized).toContain('"kind": "tap"');
  });
});
