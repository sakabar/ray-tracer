import { Graphics } from 'pixi.js';
import { LANE_COLUMN_COUNT } from './lane-layout.js';
import { EMPHASIZED_LANE_SEPARATOR_COLUMNS } from './lane-separators.js';

export function createLaneRenderer(width: number, height: number): Graphics {
  const g = new Graphics();
  const laneWidth = width / LANE_COLUMN_COUNT;

  for (let i = 0; i < LANE_COLUMN_COUNT; i += 1) {
    g.rect(i * laneWidth, 0, laneWidth - 1, height);
    g.fill({ color: i === 10 ? 0x2d2d2d : 0x1f1f1f, alpha: 0.8 });
  }

  for (const i of EMPHASIZED_LANE_SEPARATOR_COLUMNS) {
    const x = Math.floor((width * i) / LANE_COLUMN_COUNT);
    g.moveTo(x, 0);
    g.lineTo(x, height);
    g.stroke({ width: 3, color: 0xbec5d1, alpha: 0.85 });
  }

  g.moveTo(0, height - 120);
  g.lineTo(width, height - 120);
  g.stroke({ width: 2, color: 0xffffff, alpha: 0.9 });

  return g;
}
