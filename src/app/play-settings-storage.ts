import { normalizePlayOptions } from '../usecase/options.js';

export const PLAY_SETTINGS_STORAGE_KEY = 'raytracer.playSettings.v1';

export interface PlaySettingsStored {
  chartPath?: string;
  preSpawnMs?: number;
  playSpeed?: number;
  visibleBottomPercent?: number;
}

export interface PlaySettingsResolved {
  chartPath: string | null;
  options: {
    preSpawnMs: number;
    playSpeed: number;
    visibleBottomPercent: number;
  };
}

type PlaySettingsReader = Pick<Storage, 'getItem'>;
type PlaySettingsWriter = Pick<Storage, 'setItem'>;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

export function loadPlaySettings(storage?: PlaySettingsReader | null): PlaySettingsResolved {
  const defaults = normalizePlayOptions({});
  if (!storage) {
    return {
      chartPath: null,
      options: defaults
    };
  }

  try {
    const raw = storage.getItem(PLAY_SETTINGS_STORAGE_KEY);
    if (!raw) {
      return {
        chartPath: null,
        options: defaults
      };
    }

    const parsed: unknown = JSON.parse(raw);
    if (!isRecord(parsed)) {
      return {
        chartPath: null,
        options: defaults
      };
    }

    const chartPath = typeof parsed.chartPath === 'string' ? parsed.chartPath : null;
    const options = normalizePlayOptions({
      preSpawnMs: typeof parsed.preSpawnMs === 'number' ? parsed.preSpawnMs : undefined,
      playSpeed: typeof parsed.playSpeed === 'number' ? parsed.playSpeed : undefined,
      visibleBottomPercent: typeof parsed.visibleBottomPercent === 'number' ? parsed.visibleBottomPercent : undefined
    });

    return {
      chartPath,
      options
    };
  } catch {
    return {
      chartPath: null,
      options: defaults
    };
  }
}

export function savePlaySettings(storage: PlaySettingsWriter | null | undefined, value: PlaySettingsStored): void {
  if (!storage) {
    return;
  }

  try {
    storage.setItem(PLAY_SETTINGS_STORAGE_KEY, JSON.stringify(value));
  } catch {
    // no-op to keep play screen functional even when storage is unavailable
  }
}
