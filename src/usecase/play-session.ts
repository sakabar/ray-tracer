import type { Chart, HoldNote, Note, NoteColor, TapNote } from '../domain/chart.js';
import type { LaneAction } from '../domain/input-map.js';
import { judgeDelta, type Judgement, type JudgementWindow, DEFAULT_JUDGEMENT_WINDOW, isAutoMiss } from './judgement.js';
import { normalizePlayOptions, type PlayOptionsInput } from './options.js';
import { calculateMaxScore, scoreOf } from './scoring.js';
import { measurePosToMs } from './timing.js';

interface RuntimeTapNote {
  kind: 'tap';
  note: TapNote;
  scheduledTimeMs: number;
  consumed: boolean;
}

interface RuntimeHoldNote {
  kind: 'hold';
  note: HoldNote;
  startTimeMs: number;
  endTimeMs: number;
  startConsumed: boolean;
  endConsumed: boolean;
  holding: boolean;
  failedVisual: boolean;
}

type RuntimeNote = RuntimeTapNote | RuntimeHoldNote;

export interface RuntimeNoteSnapshot {
  id: string;
  laneId: Note['laneId'];
  color: NoteColor;
  kind: Note['kind'];
  scheduledTimeMs: number;
  endScheduledTimeMs?: number;
  startConsumed?: boolean;
  endConsumed?: boolean;
  holding?: boolean;
  failedVisual?: boolean;
  consumed: boolean;
}

export interface HitResult {
  noteId: string;
  judgement: Judgement;
  deltaMs: number;
}

export interface PlayResult {
  title: string;
  bpm: number;
  totalNotes: number;
  perfect: number;
  great: number;
  good: number;
  bad: number;
  miss: number;
  score: number;
  maxScore: number;
  maxCombo: number;
  accuracy: number;
  playSpeed: number;
  preSpawnMs: number;
  visibleBottomPercent: number;
  aborted: boolean;
  playedAt: string;
}

export class PlaySession {
  private readonly chart: Chart;
  private readonly window: JudgementWindow;
  private readonly notes: RuntimeNote[];

  private perfect = 0;
  private great = 0;
  private good = 0;
  private bad = 0;
  private miss = 0;
  private score = 0;
  private combo = 0;
  private maxCombo = 0;

  private readonly playSpeed: number;
  private readonly preSpawnMs: number;
  private readonly visibleBottomPercent: number;

  constructor(chart: Chart, options: PlayOptionsInput = {}, window: JudgementWindow = DEFAULT_JUDGEMENT_WINDOW) {
    this.chart = chart;
    this.window = window;
    const normalized = normalizePlayOptions(options);
    this.playSpeed = normalized.playSpeed;
    this.preSpawnMs = normalized.preSpawnMs;
    this.visibleBottomPercent = normalized.visibleBottomPercent;

    this.notes = chart.notes.map((note) => {
      if (note.kind === 'hold') {
        return {
          kind: 'hold',
          note,
          startTimeMs: measurePosToMs(note.pos, chart.bpm, this.playSpeed),
          endTimeMs: measurePosToMs(note.endPos, chart.bpm, this.playSpeed),
          startConsumed: false,
          endConsumed: false,
          holding: false,
          failedVisual: false
        } satisfies RuntimeHoldNote;
      }
      return {
        kind: 'tap',
        note,
        scheduledTimeMs: measurePosToMs(note.pos, chart.bpm, this.playSpeed),
        consumed: false
      } satisfies RuntimeTapNote;
    });
  }

  public handleInput(action: LaneAction, timeMs: number): HitResult[] {
    return this.handleKeyDown(action, timeMs);
  }

  public handleKeyDown(action: LaneAction, timeMs: number): HitResult[] {
    const matchedColor = this.intentToColor(action.colorIntent);
    const candidates = this.notes
      .filter((entry) => entry.note.laneId === action.laneId && entry.note.color === matchedColor)
      .map((entry) => {
        if (entry.kind === 'tap') {
          if (entry.consumed) {
            return null;
          }
          const deltaMs = timeMs - entry.scheduledTimeMs;
          return {
            entry,
            deltaMs,
            phase: 'tap' as const,
            judgement: judgeDelta(deltaMs, this.window),
            scheduledTimeMs: entry.scheduledTimeMs
          };
        }
        if (entry.startConsumed) {
          return null;
        }
        const deltaMs = timeMs - entry.startTimeMs;
        return {
          entry,
          deltaMs,
          phase: 'start' as const,
          judgement: judgeDelta(deltaMs, this.window),
          scheduledTimeMs: entry.startTimeMs
        };
      })
      .filter((item): item is NonNullable<typeof item> => item !== null)
      .filter((item) => item.judgement !== 'Miss')
      .sort((a, b) => {
        const abs = Math.abs(a.deltaMs) - Math.abs(b.deltaMs);
        if (abs !== 0) return abs;
        return a.scheduledTimeMs - b.scheduledTimeMs;
      });

    const results: HitResult[] = [];

    for (const candidate of candidates) {
      if (candidate.phase === 'tap') {
        candidate.entry.consumed = true;
      } else {
        candidate.entry.startConsumed = true;
        candidate.entry.holding = true;
      }
      this.applyJudgement(candidate.judgement);
      results.push({
        noteId: candidate.entry.note.id,
        judgement: candidate.judgement,
        deltaMs: candidate.deltaMs
      });
    }

    return results;
  }

  public handleKeyUp(action: LaneAction, timeMs: number): HitResult[] {
    const matchedColor = this.intentToColor(action.colorIntent);
    const candidates = this.notes
      .filter((entry): entry is RuntimeHoldNote => entry.kind === 'hold')
      .filter((entry) => entry.holding && !entry.endConsumed)
      .filter((entry) => entry.note.laneId === action.laneId && entry.note.color === matchedColor)
      .map((entry) => {
        const deltaMs = timeMs - entry.endTimeMs;
        return {
          entry,
          deltaMs,
          judgement: judgeDelta(deltaMs, this.window)
        };
      })
      .sort((a, b) => Math.abs(a.deltaMs) - Math.abs(b.deltaMs));

    const results: HitResult[] = [];
    for (const candidate of candidates) {
      candidate.entry.holding = false;
      candidate.entry.endConsumed = true;
      const judgement = candidate.judgement;
      if (judgement === 'Miss') {
        candidate.entry.failedVisual = true;
      }
      this.applyJudgement(judgement);
      results.push({
        noteId: candidate.entry.note.id,
        judgement,
        deltaMs: candidate.deltaMs
      });
    }
    return results;
  }

  public tick(nowMs: number): HitResult[] {
    const misses: HitResult[] = [];
    for (const entry of this.notes) {
      if (entry.kind === 'tap') {
        if (entry.consumed) {
          continue;
        }
        if (isAutoMiss(nowMs, entry.scheduledTimeMs, this.window)) {
          entry.consumed = true;
          this.applyJudgement('Miss');
          misses.push({ noteId: entry.note.id, judgement: 'Miss', deltaMs: nowMs - entry.scheduledTimeMs });
        }
        continue;
      }

      if (!entry.startConsumed && isAutoMiss(nowMs, entry.startTimeMs, this.window)) {
        entry.startConsumed = true;
        entry.endConsumed = true;
        entry.holding = false;
        entry.failedVisual = true;
        this.applyJudgement('Miss');
        misses.push({ noteId: entry.note.id, judgement: 'Miss', deltaMs: nowMs - entry.startTimeMs });
        continue;
      }

      if (entry.holding && !entry.endConsumed && isAutoMiss(nowMs, entry.endTimeMs, this.window)) {
        entry.holding = false;
        entry.endConsumed = true;
        entry.failedVisual = true;
        this.applyJudgement('Miss');
        misses.push({ noteId: entry.note.id, judgement: 'Miss', deltaMs: nowMs - entry.endTimeMs });
      }
    }
    return misses;
  }

  public finish(input: { aborted: boolean; playedAt: string }): PlayResult {
    const totalNotes = this.chart.notes.reduce((sum, note) => sum + (note.kind === 'hold' ? 2 : 1), 0);
    const weighted = this.score;
    const maxPossible = calculateMaxScore(this.chart);
    const accuracy = maxPossible === 0 ? 0 : (weighted / maxPossible) * 100;

    return {
      title: this.chart.title,
      bpm: this.chart.bpm,
      totalNotes,
      perfect: this.perfect,
      great: this.great,
      good: this.good,
      bad: this.bad,
      miss: this.miss,
      score: this.score,
      maxScore: maxPossible,
      maxCombo: this.maxCombo,
      accuracy,
      playSpeed: this.playSpeed,
      preSpawnMs: this.preSpawnMs,
      visibleBottomPercent: this.visibleBottomPercent,
      aborted: input.aborted,
      playedAt: input.playedAt
    };
  }

  public getRemainingCount(): number {
    return this.notes.reduce((sum, note) => {
      if (note.kind === 'tap') {
        return sum + (note.consumed ? 0 : 1);
      }
      return sum + (note.startConsumed ? 0 : 1) + (note.endConsumed ? 0 : 1);
    }, 0);
  }

  public getNotesSnapshot(): RuntimeNoteSnapshot[] {
    return this.notes.map((entry) => {
      if (entry.kind === 'tap') {
        return {
          id: entry.note.id,
          laneId: entry.note.laneId,
          color: entry.note.color,
          kind: 'tap',
          scheduledTimeMs: entry.scheduledTimeMs,
          consumed: entry.consumed
        };
      }
      return {
        id: entry.note.id,
        laneId: entry.note.laneId,
        color: entry.note.color,
        kind: 'hold',
        scheduledTimeMs: entry.startTimeMs,
        endScheduledTimeMs: entry.endTimeMs,
        startConsumed: entry.startConsumed,
        endConsumed: entry.endConsumed,
        holding: entry.holding,
        failedVisual: entry.failedVisual,
        consumed: entry.startConsumed && entry.endConsumed
      };
    });
  }

  private intentToColor(intent: LaneAction['colorIntent']): NoteColor {
    return intent;
  }

  private applyJudgement(judgement: Judgement): void {
    this.score += scoreOf(judgement);
    if (judgement === 'Perfect') this.perfect += 1;
    if (judgement === 'Great') this.great += 1;
    if (judgement === 'Good') this.good += 1;
    if (judgement === 'Bad') this.bad += 1;
    if (judgement === 'Miss') this.miss += 1;

    if (judgement === 'Miss') {
      this.combo = 0;
    } else {
      this.combo += 1;
      this.maxCombo = Math.max(this.maxCombo, this.combo);
    }
  }
}
