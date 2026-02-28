import { Graphics } from 'pixi.js';

import type { NoteColor } from '../../domain/chart.js';

const COLOR_MAP: Record<NoteColor, number> = {
  white: 0xf5f5f5,
  red: 0xff5858,
  space: 0x58a6ff,
  enter: 0x66dd99
};

export function createNoteGraphic(color: NoteColor, x: number, y: number, width: number, height: number): Graphics {
  const g = new Graphics();
  g.roundRect(x, y, width, height, 4);
  g.fill(COLOR_MAP[color]);
  return g;
}
