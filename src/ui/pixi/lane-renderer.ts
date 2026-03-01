import { Graphics } from 'pixi.js';
import type { LaneId } from '../../domain/chart.js';
import { getColumnBoundaryX, getLaneRect, LANE_COLUMN_COUNT } from './lane-layout.js';
import { EMPHASIZED_LANE_SEPARATOR_COLUMNS } from './lane-separators.js';

export function createLaneRenderer(width: number, height: number): Graphics {
  const g = new Graphics();
  const displayLaneIds: LaneId[] = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 11];

  for (const laneId of displayLaneIds) {
    const rect = getLaneRect(laneId, width);
    g.rect(rect.x, 0, rect.width - 1, height);
    g.fill({ color: laneId === 11 ? 0x2d2d2d : 0x1f1f1f, alpha: 0.8 });
  }

  for (let i = 0; i <= LANE_COLUMN_COUNT; i += 1) {
    const x = getColumnBoundaryX(i, width);
    g.moveTo(x, 0);
    g.lineTo(x, height);
    g.stroke({ width: 1, color: 0x3d4452, alpha: 0.65 });
  }

  for (const i of EMPHASIZED_LANE_SEPARATOR_COLUMNS) {
    const x = getColumnBoundaryX(i, width);
    g.moveTo(x, 0);
    g.lineTo(x, height);
    g.stroke({ width: 3, color: 0xbec5d1, alpha: 0.85 });
  }

  g.moveTo(0, height - 120);
  g.lineTo(width, height - 120);
  g.stroke({ width: 2, color: 0xffffff, alpha: 0.9 });

  return g;
}
