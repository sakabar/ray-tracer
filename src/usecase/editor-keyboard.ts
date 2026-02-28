import type { LaneId, NoteColor } from '../domain/chart.js';
import { resolveLaneAction } from '../domain/input-map.js';

interface PaletteTemplateLike {
  laneId: LaneId;
  color: NoteColor;
}

function hasEditableTagName(target: unknown): boolean {
  if (!target || typeof target !== 'object') {
    return false;
  }
  const maybeTagName = (target as { tagName?: unknown }).tagName;
  if (typeof maybeTagName !== 'string') {
    return false;
  }
  const tag = maybeTagName.toLowerCase();
  return tag === 'input' || tag === 'textarea' || tag === 'select';
}

function hasContentEditable(target: unknown): boolean {
  if (!target || typeof target !== 'object') {
    return false;
  }
  const value = (target as { isContentEditable?: unknown }).isContentEditable;
  return value === true;
}

export function isTypingTarget(target: EventTarget | null): boolean {
  return hasEditableTagName(target) || hasContentEditable(target);
}

export function resolvePaletteTemplateIndexByKey(
  key: string,
  templates: readonly PaletteTemplateLike[]
): number | null {
  const action = resolveLaneAction(key);
  if (!action) {
    return null;
  }

  const index = templates.findIndex((template) => template.laneId === action.laneId && template.color === action.colorIntent);
  return index >= 0 ? index : null;
}
