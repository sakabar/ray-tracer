export type GameState = 'Idle' | 'Loading' | 'Ready' | 'Playing' | 'Result';

export type GameEvent =
  | 'StartLoading'
  | 'Loaded'
  | 'StartPlaying'
  | 'Complete'
  | 'Abort'
  | 'Reset';

const TRANSITIONS: Record<GameState, Partial<Record<GameEvent, GameState>>> = {
  Idle: {
    StartLoading: 'Loading'
  },
  Loading: {
    Loaded: 'Ready'
  },
  Ready: {
    StartPlaying: 'Playing'
  },
  Playing: {
    Complete: 'Result',
    Abort: 'Result'
  },
  Result: {
    Reset: 'Idle'
  }
};

export function transitionState(state: GameState, event: GameEvent): GameState {
  return TRANSITIONS[state][event] ?? state;
}
