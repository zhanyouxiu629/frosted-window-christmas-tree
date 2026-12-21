import './style.css';
import { TreeScene } from './TreeScene';
import { FrostWindow } from './FrostWindow';
import { MerryMusic } from './MerryMusic';

function bootstrap() {
  const sceneCanvas = document.getElementById('scene-canvas') as HTMLCanvasElement;
  const frostCanvas = document.getElementById('frost-canvas') as HTMLCanvasElement;
  const doodleLayer = document.getElementById('doodle-layer') as HTMLDivElement;
  const hintPill = document.getElementById('hint-pill')!;
  const resetBtn = document.getElementById('reset-btn')!;
  const musicBtn = document.getElementById('music-btn')!;

  const merryMusic = new MerryMusic();
  window.addEventListener('touchstart', () => merryMusic.unlock(), { passive: true });
  window.addEventListener('pointerdown', () => merryMusic.unlock(), { passive: true });

  let frostWindow: FrostWindow;
  const treeScene = new TreeScene(sceneCanvas, () => {
    frostWindow?.resetFrost();
  });
  frostWindow = new FrostWindow(
    frostCanvas,
    () => treeScene.getTreeLayout(),
    (ctx) => treeScene.drawBackdropImage(ctx),
    () => {
      merryMusic.unlock();
      hintPill.classList.add('hidden');
    },
    () => {
      frostCanvas.classList.add('revealed');
      doodleLayer.classList.add('visible');
      merryMusic.play();
    }
  );

  const handleResize = () => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    treeScene.resize(w, h);
    frostWindow.resize(w, h);

    const isPortrait = w < h * 0.9;
    const maxStageRatio = h < 520 ? 1.82 : 1.48;
    const stageW = isPortrait ? w : Math.min(w, h * maxStageRatio);
    const stageLeft = isPortrait ? 0 : (w - stageW) * 0.5;
    const left = isPortrait ? w * 0.07 : stageLeft + stageW * 0.165;
    const top = isPortrait ? h * 0.055 : h * 0.21;
    const scale = isPortrait ? Math.min(w / 540, 0.74) : Math.min(h / 720, stageW / 1280, 1.0);

    doodleLayer.style.setProperty('--doodle-left', `${left}px`);
    doodleLayer.style.setProperty('--doodle-top', `${top}px`);
    doodleLayer.style.setProperty('--doodle-scale', `${scale}`);
  };

  handleResize();
  window.addEventListener('resize', handleResize);

  musicBtn.addEventListener('click', () => {
    const muted = merryMusic.toggleMute();
    musicBtn.textContent = muted ? '🔇' : '🔊';
  });

  resetBtn.addEventListener('click', () => {
    merryMusic.stop();
    frostCanvas.classList.remove('revealed');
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
