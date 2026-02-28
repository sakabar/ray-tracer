import type { Chart, Note, NoteColor } from '../domain/chart.js';
import type { LaneAction } from '../domain/input-map.js';
import { judgeDelta, type Judgement, type JudgementWindow, DEFAULT_JUDGEMENT_WINDOW, isAutoMiss } from './judgement.js';
import { normalizePlayOptions, type PlayOptionsInput } from './options.js';
import { calculateMaxScore, scoreOf } from './scoring.js';
import { measurePosToMs } from './timing.js';

interface RuntimeNote {
  note: Note;
  scheduledTimeMs: number;
  consumed: boolean;
}

export interface RuntimeNoteSnapshot {
  id: string;
  laneId: Note['laneId'];
  color: NoteColor;
  scheduledTimeMs: number;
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
  noteSpeed: number;
  visibleBottomPercent: number;
  aborted: boolean;
  playedAt: string;
}

export class PlaySession {
  private readonly chart: Chart;
  private readonly window: JudgementWindow;
  private readonly missWindowMs: number;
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
  private readonly noteSpeed: number;
  private readonly visibleBottomPercent: number;

  constructor(chart: Chart, options: PlayOptionsInput = {}, window: JudgementWindow = DEFAULT_JUDGEMENT_WINDOW) {
    this.chart = chart;
    this.window = window;
    const normalized = normalizePlayOptions(options);
    this.missWindowMs = normalized.missWindowMs;
    this.playSpeed = normalized.playSpeed;
    this.noteSpeed = normalized.noteSpeed;
    this.visibleBottomPercent = normalized.visibleBottomPercent;

    this.notes = chart.notes.map((note) => ({
      note,
      scheduledTimeMs: measurePosToMs(note.pos, chart.bpm, this.playSpeed),
      consumed: false
    }));
  }

  public handleInput(action: LaneAction, timeMs: number): HitResult[] {
    const matchedColor = this.intentToColor(action.colorIntent);
    const candidates = this.notes
      .filter((entry) => !entry.consumed)
      .filter((entry) => entry.note.laneId === action.laneId && entry.note.color === matchedColor)
      .map((entry) => {
        const deltaMs = timeMs - entry.scheduledTimeMs;
        return { entry, deltaMs, judgement: judgeDelta(deltaMs, this.window) };
      })
      .filter((item) => item.judgement !== 'Miss')
      .sort((a, b) => {
        const abs = Math.abs(a.deltaMs) - Math.abs(b.deltaMs);
        if (abs !== 0) return abs;
        return a.entry.scheduledTimeMs - b.entry.scheduledTimeMs;
      });

    const results: HitResult[] = [];

    for (const candidate of candidates) {
      candidate.entry.consumed = true;
      this.applyJudgement(candidate.judgement);
      results.push({
        noteId: candidate.entry.note.id,
        judgement: candidate.judgement,
        deltaMs: candidate.deltaMs
      });
    }

    return results;
  }

  public tick(nowMs: number): HitResult[] {
    const misses: HitResult[] = [];
    for (const entry of this.notes) {
      if (entry.consumed) {
        continue;
      }
      if (isAutoMiss(nowMs, entry.scheduledTimeMs, this.missWindowMs)) {
        entry.consumed = true;
        this.applyJudgement('Miss');
        misses.push({ noteId: entry.note.id, judgement: 'Miss', deltaMs: nowMs - entry.scheduledTimeMs });
      }
    }
    return misses;
  }

  public finish(input: { aborted: boolean; playedAt: string }): PlayResult {
    const totalNotes = this.chart.notes.length;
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
      noteSpeed: this.noteSpeed,
      visibleBottomPercent: this.visibleBottomPercent,
      aborted: input.aborted,
      playedAt: input.playedAt
    };
  }

  public getRemainingCount(): number {
    return this.notes.filter((note) => !note.consumed).length;
  }

  public getNotesSnapshot(): RuntimeNoteSnapshot[] {
    return this.notes.map((entry) => ({
      id: entry.note.id,
      laneId: entry.note.laneId,
      color: entry.note.color,
      scheduledTimeMs: entry.scheduledTimeMs,
      consumed: entry.consumed
    }));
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
