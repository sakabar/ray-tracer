export type PlayKeyboardPhase = 'Ready' | 'Playing' | 'Result';

export type CtrlShortcutAction =
  | 'RestartFromBeginning'
  | 'IncreaseVisibleBottomPercent'
  | 'DecreaseVisibleBottomPercent'
  | 'IncreasePlaySpeedPercent'
  | 'DecreasePlaySpeedPercent';

interface KeyboardLikeEvent {
  key: string;
  ctrlKey: boolean;
}

const CTRL_SHORTCUT_MAP: Record<string, CtrlShortcutAction> = {
  r: 'RestartFromBeginning',
  k: 'IncreaseVisibleBottomPercent',
  j: 'DecreaseVisibleBottomPercent',
  l: 'IncreasePlaySpeedPercent',
  h: 'DecreasePlaySpeedPercent'
};

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function resolveCtrlShortcut(event: KeyboardLikeEvent, phase: PlayKeyboardPhase): CtrlShortcutAction | null {
  if (!event.ctrlKey) {
    return null;
  }
  if (phase === 'Playing') {
    return null;
  }
  const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
  return CTRL_SHORTCUT_MAP[key] ?? null;
}

export function shouldSuppressGameplayInput(event: Pick<KeyboardLikeEvent, 'ctrlKey'>): boolean {
  return event.ctrlKey;
}

export function clampPlaySpeed(value: number): number {
  return clamp(Math.round(value), 1, 200);
}

export function clampVisibleBottomPercent(value: number): number {
  return clamp(Math.round(value), 1, 100);
}
