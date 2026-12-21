import './style.css';
import { TreeScene } from './TreeScene';
import { FrostWindow } from './FrostWindow';

function bootstrap() {
  const sceneCanvas = document.getElementById('scene-canvas') as HTMLCanvasElement;
  const frostCanvas = document.getElementById('frost-canvas') as HTMLCanvasElement;
  const doodleLayer = document.getElementById('doodle-layer') as HTMLDivElement;
  const hintPill = document.getElementById('hint-pill')!;
  const resetBtn = document.getElementById('reset-btn')!;

  let frostWindow: FrostWindow;
  const treeScene = new TreeScene(sceneCanvas, () => {
    frostWindow?.resetFrost();
  });
  frostWindow = new FrostWindow(
    frostCanvas,
    () => treeScene.getTreeLayout(),
    (ctx) => treeScene.drawBackdropImage(ctx),
    () => {
      hintPill.classList.add('hidden');
    },
    () => {
      doodleLayer.classList.add('visible');
    }
  );

  const handleResize = () => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    treeScene.resize(w, h);
    frostWindow.resize(w, h);

    // Align the side doodle layer to the same centered stage as the tree
    const isPortrait = w < h * 0.9;
    const maxStageRatio = h < 520 ? 1.82 : 1.48;
    const stageW = isPortrait ? w : Math.min(w, h * maxStageRatio);
    const stageLeft = isPortrait ? 0 : (w - stageW) * 0.5;
    const left = stageLeft + stageW * 0.05;
    const top = isPortrait ? h * 0.06 : h * 0.08;
    const scale = isPortrait ? Math.min(w / 520, 0.7) : Math.min(h / 740, stageW / 1200, 1.0);

    doodleLayer.style.setProperty('--doodle-left', `${left}px`);
    doodleLayer.style.setProperty('--doodle-top', `${top}px`);
    doodleLayer.style.setProperty('--doodle-scale', `${scale}`);
  };

  handleResize();
  window.addEventListener('resize', handleResize);

  resetBtn.addEventListener('click', () => {
    doodleLayer.classList.remove('visible');
    frostWindow.resetFrost();
    hintPill.classList.remove('hidden');
  });

  let lastTime = performance.now();
  const loop = (now: number) => {
    requestAnimationFrame(loop);
    const delta = Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;
    const elapsed = now / 1000;

    treeScene.render(elapsed, delta);
    frostWindow.update(delta);
  };

  requestAnimationFrame(loop);
}

bootstrap();
