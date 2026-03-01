import { describe, expect, test } from 'vitest';

import {
  loadPlaySettings,
  savePlaySettings,
  PLAY_SETTINGS_STORAGE_KEY
} from '../src/app/play-settings-storage.js';

type StoredValue = string | null;

interface MockStorage {
  getItem(key: string): StoredValue;
  setItem(key: string, value: string): void;
}

function createMockStorage(initial: Record<string, string> = {}): MockStorage {
  const store = new Map<string, string>(Object.entries(initial));
  return {
    getItem(key: string): StoredValue {
      return store.has(key) ? store.get(key) ?? null : null;
    },
    setItem(key: string, value: string): void {
      store.set(key, value);
    }
  };
}

describe('play-settings-storage', () => {
  test('loadPlaySettings uses defaults when storage has no data', () => {
    const storage = createMockStorage();

    expect(loadPlaySettings(storage)).toEqual({
      chartPath: null,
      options: {
        preSpawnMs: 800,
        playSpeed: 100,
        visibleBottomPercent: 100
      }
    });
  });

  test('loadPlaySettings reads persisted values', () => {
    const storage = createMockStorage({
      [PLAY_SETTINGS_STORAGE_KEY]: JSON.stringify({
        chartPath: '/charts/custom.json',
        preSpawnMs: 950,
        playSpeed: 120,
        visibleBottomPercent: 88
      })
    });

    expect(loadPlaySettings(storage)).toEqual({
      chartPath: '/charts/custom.json',
      options: {
        preSpawnMs: 950,
        playSpeed: 120,
        visibleBottomPercent: 88
      }
    });
  });

  test('loadPlaySettings falls back to defaults when json is invalid', () => {
    const storage = createMockStorage({
      [PLAY_SETTINGS_STORAGE_KEY]: '{broken'
    });

    expect(loadPlaySettings(storage)).toEqual({
      chartPath: null,
      options: {
        preSpawnMs: 800,
        playSpeed: 100,
        visibleBottomPercent: 100
      }
    });
  });

  test('loadPlaySettings normalizes out-of-range values', () => {
    const storage = createMockStorage({
      [PLAY_SETTINGS_STORAGE_KEY]: JSON.stringify({
        chartPath: '/charts/custom.json',
        preSpawnMs: 0,
        playSpeed: 999,
        visibleBottomPercent: -1
      })
    });

    expect(loadPlaySettings(storage)).toEqual({
      chartPath: '/charts/custom.json',
      options: {
        preSpawnMs: 100,
        playSpeed: 200,
        visibleBottomPercent: 1
      }
    });
  });

  test('savePlaySettings writes single json payload', () => {
    const storage = createMockStorage();

    savePlaySettings(storage, {
      chartPath: '/charts/default.json',
      preSpawnMs: 900,
      playSpeed: 110,
      visibleBottomPercent: 77
    });

    expect(storage.getItem(PLAY_SETTINGS_STORAGE_KEY)).toBe(
      JSON.stringify({
        chartPath: '/charts/default.json',
        preSpawnMs: 900,
        playSpeed: 110,
        visibleBottomPercent: 77
      })
    );
  });
});
