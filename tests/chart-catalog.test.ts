import { describe, expect, test } from 'vitest';

import { buildChartOptions, pickInitialChartPath } from '../src/app/chart-catalog.js';

function makeChartJson(title: string): string {
  return JSON.stringify({
    schemaVersion: 2,
    title,
    bpm: 120,
    notes: []
  });
}

describe('chart-catalog', () => {
  test('pickInitialChartPath prefers default.json when available', () => {
    const picked = pickInitialChartPath(['/charts/a.json', '/charts/default.json', '/charts/z.json']);
    expect(picked).toBe('/charts/default.json');
  });

  test('pickInitialChartPath falls back to lexicographically first path', () => {
    const picked = pickInitialChartPath(['/charts/z.json', '/charts/a.json']);
    expect(picked).toBe('/charts/a.json');
  });

  test('buildChartOptions uses title labels and disambiguates duplicates by filename', () => {
    const result = buildChartOptions([
      { path: '/charts/a/alpha.json', json: makeChartJson('Same') },
      { path: '/charts/b/beta.json', json: makeChartJson('Same') },
      { path: '/charts/unique.json', json: makeChartJson('Unique') }
    ]);

    expect(result.errors).toEqual([]);
    expect(result.options.map((x) => x.label)).toEqual(['Same (alpha.json)', 'Same (beta.json)', 'Unique']);
  });

  test('buildChartOptions skips invalid charts and reports errors', () => {
    const result = buildChartOptions([
      { path: '/charts/ok.json', json: makeChartJson('OK') },
      { path: '/charts/bad.json', json: '{"schemaVersion":999}' }
    ]);

    expect(result.options).toHaveLength(1);
    expect(result.options[0]?.path).toBe('/charts/ok.json');
    expect(result.errors).toHaveLength(1);
    expect(result.errors[0]).toContain('/charts/bad.json');
  });
});
