import { readFileSync } from 'node:fs';

import { describe, expect, test } from 'vitest';

import { loadChart } from '../src/infra/chart-repo.js';

describe('default chart asset', () => {
  test('is loadable as schemaVersion=3 chart', () => {
    const json = readFileSync('charts/default.json', 'utf-8');
    const chart = loadChart(json);
    expect(chart.schemaVersion).toBe(3);
    expect(chart.title).toBe('Sample Chart');
    expect(chart.bpm).toBe(120);
    expect(chart.notes).toHaveLength(32);
  });
});
