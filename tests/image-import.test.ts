import { describe, expect, test } from 'vitest';

import { generateChartFromImage, NotImplementedError } from '../src/usecase/image-import.js';

describe('image-import', () => {
  test('throws NotImplementedError for MVP', async () => {
    await expect(generateChartFromImage(new Uint8Array([1, 2, 3]))).rejects.toBeInstanceOf(NotImplementedError);
  });
});
