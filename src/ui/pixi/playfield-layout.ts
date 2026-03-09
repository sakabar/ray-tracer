export const PLAYFIELD_TRAVEL_HEIGHT_PX = 530;
export const PLAYFIELD_BOTTOM_PADDING_PX = 120;

export interface PlayfieldLayout {
  topY: number;
  judgeY: number;
  laneHeight: number;
  laneTravelHeight: number;
  bottomPadding: number;
}

export function getPlayfieldLayout(canvasHeight: number): PlayfieldLayout {
  const laneHeight = PLAYFIELD_TRAVEL_HEIGHT_PX + PLAYFIELD_BOTTOM_PADDING_PX;
  const topY = canvasHeight - laneHeight;

  return {
    topY,
    judgeY: topY + PLAYFIELD_TRAVEL_HEIGHT_PX,
    laneHeight,
    laneTravelHeight: PLAYFIELD_TRAVEL_HEIGHT_PX,
    bottomPadding: PLAYFIELD_BOTTOM_PADDING_PX
  };
}
