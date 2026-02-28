export function computeViewportScrollStep(deltaY: number): number {
  const deltaTicks = Math.trunc(deltaY / 24);
  if (deltaTicks !== 0) {
    return -deltaTicks;
  }
  return deltaY >= 0 ? -1 : 1;
}

export function applyViewportScroll(viewportStartTick: number, step: number): number {
  return Math.max(0, viewportStartTick + step);
}
