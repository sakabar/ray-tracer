import { Container, Text } from 'pixi.js';

import type { PlayResult } from '../../usecase/play-session.js';
import { buildResultLines } from './result-lines.js';

export function createResultView(result: PlayResult): Container {
  const container = new Container();
  const lines = buildResultLines(result);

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
