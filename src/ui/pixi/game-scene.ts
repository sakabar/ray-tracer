import { Application, Container } from 'pixi.js';

import { createLaneRenderer } from './lane-renderer.js';

export interface GameScene {
  app: Application;
  root: Container;
  noteLayer: Container;
  resultLayer: Container;
}

export async function createGameScene(): Promise<GameScene> {
  const app = new Application();
  await app.init({
    width: 1280,
    height: 720,
    background: '#0b0f1a',
    antialias: true
  });

  const root = new Container();
  const noteLayer = new Container();
  const resultLayer = new Container();
  const lanes = createLaneRenderer(app.canvas.width, app.canvas.height);
  root.addChild(lanes);
  root.addChild(noteLayer);
  root.addChild(resultLayer);
  app.stage.addChild(root);

  return { app, root, noteLayer, resultLayer };
}
