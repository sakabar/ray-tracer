import type { LaneId } from '../../domain/chart.js';

export const LANE_COLUMN_COUNT = 11;

interface LaneRect {
  x: number;
  width: number;
}

function columnX(column: number, canvasWidth: number): number {
  return Math.floor((canvasWidth * column) / LANE_COLUMN_COUNT);
}

function columnWidth(column: number, canvasWidth: number): number {
  return columnX(column + 1, canvasWidth) - columnX(column, canvasWidth);
}

function laneToColumn(laneId: Exclude<LaneId, 10>): number {
  if (laneId >= 0 && laneId <= 9) {
    return laneId;
  }
  return 10;
}

export function getLaneRect(laneId: LaneId, canvasWidth: number): LaneRect {
  if (laneId === 10) {
    const gX = columnX(4, canvasWidth);
    const gW = columnWidth(4, canvasWidth);
    const hW = columnWidth(5, canvasWidth);
    return { x: gX, width: gW + hW };
  }

  const column = laneToColumn(laneId as Exclude<LaneId, 10>);
  return {
    x: columnX(column, canvasWidth),
    width: columnWidth(column, canvasWidth)
  };
}
