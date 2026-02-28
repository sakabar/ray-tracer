import { Graphics } from 'pixi.js';

import type { NoteColor } from '../../domain/chart.js';
import { getNoteColorHex } from './note-colors.js';

export function createNoteGraphic(
  color: NoteColor,
  x: number,
  y: number,
  width: number,
  height: number,
  alpha = 1
): Graphics {
  const g = new Graphics();
  g.roundRect(x, y, width, height, 4);
  g.fill({ color: getNoteColorHex(color), alpha });
  return g;
}
