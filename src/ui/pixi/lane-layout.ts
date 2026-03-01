import type { LaneId } from '../../domain/chart.js';

export const LANE_COLUMN_COUNT = 11;
export const BASE_LANE_WIDTH_PX = 50;
export const ENTER_LANE_WIDTH_PX = 100;
export const TOTAL_LANE_WIDTH_PX = BASE_LANE_WIDTH_PX * 10 + ENTER_LANE_WIDTH_PX;

interface LaneRect {
  x: number;
  width: number;
}

function columnWidth(column: number): number {
  return column === LANE_COLUMN_COUNT - 1 ? ENTER_LANE_WIDTH_PX : BASE_LANE_WIDTH_PX;
}

export function getLaneBandOffsetX(canvasWidth: number): number {
  return Math.floor((canvasWidth - TOTAL_LANE_WIDTH_PX) / 2);
}

export function getColumnBoundaryX(column: number, canvasWidth: number): number {
  const offset = getLaneBandOffsetX(canvasWidth);
  if (column <= 0) {
    return offset;
  }
  if (column >= LANE_COLUMN_COUNT) {
    return offset + TOTAL_LANE_WIDTH_PX;
  }

  if (column <= 10) {
    return offset + column * BASE_LANE_WIDTH_PX;
  }
  return offset + TOTAL_LANE_WIDTH_PX;
}

function laneToColumn(laneId: Exclude<LaneId, 10>): number {
  if (laneId >= 0 && laneId <= 9) {
    return laneId;
  }
  return 10;
}

export function getLaneRect(laneId: LaneId, canvasWidth: number): LaneRect {
  if (laneId === 10) {
    const gX = getColumnBoundaryX(4, canvasWidth);
    const gW = columnWidth(4);
    const hW = columnWidth(5);
    return { x: gX, width: gW + hW };
  }

  const column = laneToColumn(laneId as Exclude<LaneId, 10>);
  return {
    x: getColumnBoundaryX(column, canvasWidth),
    width: columnWidth(column)
  };
}
