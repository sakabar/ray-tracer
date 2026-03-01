import type { PlayResult } from '../../usecase/play-session.js';

export function buildResultLines(result: PlayResult): string[] {
  return [
    `Title: ${result.title}`,
    `Score: ${result.score}/${result.maxScore}`,
    `Perfect/Great/Good/Bad/Miss: ${result.perfect}/${result.great}/${result.good}/${result.bad}/${result.miss}`,
    `MaxCombo: ${result.maxCombo}`,
    `Accuracy: ${result.accuracy.toFixed(2)}%`,
    `Aborted: ${result.aborted}`
  ];
}
