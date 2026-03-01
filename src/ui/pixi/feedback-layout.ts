export const FIXED_FEEDBACK_POSITION = {
  x: 640,
  y: 252
} as const;

export const FEEDBACK_OFFSET_Y = 34;

const FAST_COLOR = 0x3b82f6;
const SLOW_COLOR = 0xef4444;

export function formatTimingOffset(deltaMs: number): { text: string; color: number } {
  const abs = Math.round(Math.abs(deltaMs));
  if (deltaMs <= 0) {
    return { text: `Fast ${abs} ms`, color: FAST_COLOR };
  }
  return { text: `Slow ${abs} ms`, color: SLOW_COLOR };
}
