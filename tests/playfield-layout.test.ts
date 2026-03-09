import { describe, expect, test } from 'vitest';

describe('playfield layout', () => {
  test('uses 530px above the judgement line and 120px below it', async () => {
    const { getPlayfieldLayout } = await import('../src/ui/pixi/playfield-layout.js');

    expect(getPlayfieldLayout(720)).toEqual({
      topY: 70,
      judgeY: 600,
      laneHeight: 650,
      laneTravelHeight: 530,
      bottomPadding: 120
    });
  });
});
