export interface PlayOptionsInput {
  noteSpeed?: number;
  playSpeed?: number;
  visibleBottomPercent?: number;
}

export interface PlayOptions {
  noteSpeed: number;
  playSpeed: number;
  visibleBottomPercent: number;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function normalizePlayOptions(input: PlayOptionsInput): PlayOptions {
  const noteSpeed = clamp(Math.round(input.noteSpeed ?? 100), 1, 100);
  const playSpeed = clamp(Math.round(input.playSpeed ?? 100), 1, 200);
  const visibleBottomPercent = clamp(Math.round(input.visibleBottomPercent ?? 100), 1, 100);

  return {
    noteSpeed,
    playSpeed,
    visibleBottomPercent
  };
}
