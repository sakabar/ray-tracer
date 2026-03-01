import type { Chart } from '../domain/chart.js';
import { resolveLaneAction } from '../domain/input-map.js';
import { PlaySession, type HitResult, type PlayResult } from '../usecase/play-session.js';
import type { PlayOptionsInput } from '../usecase/options.js';
import { transitionState, type GameState } from './game-state-machine.js';

const LEAD_IN_MS = 2000;

export interface KeyHandleResult {
  kind: 'abort' | 'ignored' | 'input';
  hits: HitResult[];
}

export class GameRuntime {
  private state: GameState = 'Idle';
  private readonly session: PlaySession;
  private result: PlayResult | null = null;
  private startAtMs = 0;

  constructor(chart: Chart, options: PlayOptionsInput = {}) {
    this.session = new PlaySession(chart, options);
  }

  public start(startAtMs: number): void {
    this.startAtMs = startAtMs;
    this.state = transitionState(this.state, 'StartLoading');
    this.state = transitionState(this.state, 'Loaded');
    this.state = transitionState(this.state, 'StartPlaying');
  }

  public update(nowMs: number): void {
    if (this.state !== 'Playing') {
      return;
    }

    const elapsed = nowMs - this.startAtMs - LEAD_IN_MS;
    this.session.tick(elapsed);
    if (this.session.getRemainingCount() === 0) {
      this.complete(nowMs, false);
    }
  }

  public handleKey(key: string, nowMs: number): KeyHandleResult {
    return this.handleKeyDown(key, nowMs);
  }

  public handleKeyDown(key: string, nowMs: number): KeyHandleResult {
    if (this.state !== 'Playing') {
      return { kind: 'ignored', hits: [] };
    }

    if (key === 'Escape') {
      this.complete(nowMs, true);
      return { kind: 'abort', hits: [] };
    }

    const action = resolveLaneAction(key);
    if (!action) {
      return { kind: 'ignored', hits: [] };
    }

    const elapsed = nowMs - this.startAtMs - LEAD_IN_MS;
    const hits = this.session.handleKeyDown(action, elapsed);
    if (this.session.getRemainingCount() === 0) {
      this.complete(nowMs, false);
    }
    return { kind: 'input', hits };
  }

  public handleKeyUp(key: string, nowMs: number): KeyHandleResult {
    if (this.state !== 'Playing') {
      return { kind: 'ignored', hits: [] };
    }
    const action = resolveLaneAction(key);
    if (!action) {
      return { kind: 'ignored', hits: [] };
    }

    const elapsed = nowMs - this.startAtMs - LEAD_IN_MS;
    const hits = this.session.handleKeyUp(action, elapsed);
    if (this.session.getRemainingCount() === 0) {
      this.complete(nowMs, false);
    }
    return { kind: 'input', hits };
  }

  public getState(): GameState {
    return this.state;
  }

  public getResult(): PlayResult | null {
    return this.result;
  }

  public getSession(): PlaySession {
    return this.session;
  }

  public getLeadInRemainingMs(nowMs: number): number {
    return Math.max(0, LEAD_IN_MS - (nowMs - this.startAtMs));
  }

  private complete(nowMs: number, aborted: boolean): void {
    this.state = transitionState(this.state, aborted ? 'Abort' : 'Complete');
    this.result = this.session.finish({
      aborted,
      playedAt: new Date(nowMs).toISOString()
    });
  }
}
