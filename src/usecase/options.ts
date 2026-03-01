export interface PlayOptionsInput {
  preSpawnMs?: number;
  playSpeed?: number;
  visibleBottomPercent?: number;
}

export interface PlayOptions {
  preSpawnMs: number;
  playSpeed: number;
  visibleBottomPercent: number;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function normalizePlayOptions(input: PlayOptionsInput): PlayOptions {
  const preSpawnMs = clamp(Math.round(input.preSpawnMs ?? 800), 100, 10000);
  const playSpeed = clamp(Math.round(input.playSpeed ?? 100), 1, 200);
  const visibleBottomPercent = clamp(Math.round(input.visibleBottomPercent ?? 100), 1, 100);

  return {
    preSpawnMs,
    playSpeed,
    visibleBottomPercent
  };
}
