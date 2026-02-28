import type { NoteColor } from '../../domain/chart.js';

const COLOR_MAP: Record<NoteColor, number> = {
  white: 0xf5f5f5,
  red: 0xff5858,
  space: 0xffff00,
  enter: 0x66ccff
};

export function getNoteColorHex(color: NoteColor): number {
  return COLOR_MAP[color];
}
