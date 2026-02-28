import { Graphics } from 'pixi.js';

import type { NoteColor } from '../../domain/chart.js';
import { getNoteColorHex } from './note-colors.js';

export function createNoteGraphic(color: NoteColor, x: number, y: number, width: number, height: number): Graphics {
  const g = new Graphics();
  g.roundRect(x, y, width, height, 4);
  g.fill(getNoteColorHex(color));
  return g;
}
