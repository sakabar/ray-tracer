import type { Chart } from '../domain/chart.js';

export interface EditorHistory {
  past: Chart[];
  present: Chart;
  future: Chart[];
}

export function createEditorHistory(initial: Chart): EditorHistory {
  return {
    past: [],
    present: initial,
    future: []
  };
}

export function commitEditorHistory(history: EditorHistory, next: Chart): EditorHistory {
  return {
    past: [...history.past, history.present],
    present: next,
    future: []
  };
}

export function undoEditorHistory(history: EditorHistory): EditorHistory {
  const previous = history.past.at(-1);
  if (!previous) {
    return history;
  }
  return {
    past: history.past.slice(0, -1),
    present: previous,
    future: [history.present, ...history.future]
  };
}

export function redoEditorHistory(history: EditorHistory): EditorHistory {
  const [next, ...rest] = history.future;
  if (!next) {
    return history;
  }
  return {
    past: [...history.past, history.present],
    present: next,
    future: rest
  };
}
