import { Application, Container, Graphics } from 'pixi.js';

export interface EditorScene {
  app: Application;
  root: Container;
  gridLayer: Graphics;
  noteLayer: Container;
  overlayLayer: Container;
}

export async function createEditorScene(): Promise<EditorScene> {
  const app = new Application();
  await app.init({
    width: 1280,
    height: 720,
    background: '#0b0f1a',
    antialias: true
  });

  const root = new Container();
  const gridLayer = new Graphics();
  const noteLayer = new Container();
  const overlayLayer = new Container();

  root.addChild(gridLayer);
  root.addChild(noteLayer);
  root.addChild(overlayLayer);
  app.stage.addChild(root);

  return {
    app,
    root,
    gridLayer,
    noteLayer,
    overlayLayer
  };
}
