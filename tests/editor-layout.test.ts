import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';

describe('editor note palette layout', () => {
  test('matches canvas width model and lane columns', () => {
    const html = readFileSync('editor.html', 'utf-8');

    expect(html).toMatch(/#notePalette\s*\{[\s\S]*max-width:\s*1280px;/);
    expect(html).toMatch(/#notePalette\s*\{[\s\S]*width:\s*100%;/);
    expect(html).toMatch(/#notePalette\s*\{[\s\S]*margin:\s*0\s+auto;/);
    expect(html).toMatch(/#notePalette\s*\{[\s\S]*grid-template-columns:\s*repeat\(11,\s*1fr\);/);
    expect(html).toMatch(/#notePalette\s*\{[\s\S]*column-gap:\s*0;/);
    expect(html).toMatch(/#notePalette\s*\{[\s\S]*padding:\s*0;/);
  });
});
