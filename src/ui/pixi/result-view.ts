import { Container, Text } from 'pixi.js';

import type { PlayResult } from '../../usecase/play-session.js';

export function createResultView(result: PlayResult): Container {
  const container = new Container();
  const lines = [
    `Title: ${result.title}`,
    `Score: ${result.score}`,
    `Perfect/Great/Good/Bad/Miss: ${result.perfect}/${result.great}/${result.good}/${result.bad}/${result.miss}`,
    `MaxCombo: ${result.maxCombo}`,
    `Accuracy: ${result.accuracy.toFixed(2)}%`,
    `Aborted: ${result.aborted}`
  ];

  lines.forEach((line, index) => {
    const text = new Text({
      text: line,
      style: {
        fill: 0xffffff,
        fontSize: 18
      }
    });
    text.y = index * 24;
    container.addChild(text);
  });

  return container;
}
