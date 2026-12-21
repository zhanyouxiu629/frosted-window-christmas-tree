import './style.css';
import { TreeScene } from './TreeScene';
import { FrostWindow } from './FrostWindow';
import { MerryMusic } from './MerryMusic';

/**
 * Renders "小魏" and "天天开♡" with crisp, legible inner strokes and delicate
 * scalloped bubble-cloud edges matching Rubik Bubbles across all browsers.
 */
function renderMarshmallowChinese(canvas: HTMLCanvasElement): void {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = 480;
  const h = 240;
  canvas.width = w * dpr;
  canvas.height = h * dpr;

  // 1. Render base text on 1x offscreen mask to sample edge pixels
  const maskCanvas = document.createElement('canvas');
  maskCanvas.width = w;
  maskCanvas.height = h;
  const mctx = maskCanvas.getContext('2d')!;

  const chars: Array<{ ch: string; x: number; y: number; rot: number; size?: number }> = [
    { ch: '小', x: 48, y: 74, rot: -0.11 },
    { ch: '魏', x: 142, y: 80, rot: 0.08, size: 88 },
    { ch: '天', x: 102, y: 178, rot: -0.07 },
    { ch: '天', x: 188, y: 186, rot: 0.12 },
    { ch: '开', x: 274, y: 178, rot: -0.1 },
    { ch: '♡', x: 358, y: 184, rot: 0.1, size: 68 },
  ];

  for (const c of chars) {
    const fontSize = c.size ?? 82;
    mctx.save();
    mctx.translate(c.x, c.y);
    mctx.rotate(c.rot);
    // Use regular 400 weight (ZCOOL KuaiLe has no 700; faux-bold clogs inner strokes of 魏)
    mctx.font = `400 ${fontSize}px "ZCOOL KuaiLe", "PingFang SC", cursive`;
    mctx.textBaseline = 'middle';
    mctx.textAlign = 'center';
    mctx.fillStyle = '#ffffff';
    mctx.fillText(c.ch, 0, 0);
    mctx.restore();
  }

  // 2. Sample perimeter edge pixels with delicate bubble lobes so 魏 stays open and legible
  const imgData = mctx.getImageData(0, 0, w, h).data;
  const puffs: Array<{ x: number; y: number; r: number }> = [];
  const step = 3;
  for (let y = 2; y < h - 2; y += step) {
    for (let x = 2; x < w - 2; x += step) {
      const a = imgData[(y * w + x) * 4 + 3];
      if (a > 128) {
        const up = imgData[((y - 2) * w + x) * 4 + 3];
        const dn = imgData[((y + 2) * w + x) * 4 + 3];
        const lf = imgData[(y * w + (x - 2)) * 4 + 3];
        const rt = imgData[(y * w + (x + 2)) * 4 + 3];
        if (up < 100 || dn < 100 || lf < 100 || rt < 100) {
          const hash = Math.abs(Math.sin(x * 12.9898 + y * 78.233) * 43758.5453) % 1;
          puffs.push({
            x: x + (hash - 0.5) * 1.1,
            y: y + (((hash * 7) % 1) - 0.5) * 1.1,
            r: 0.9 + hash * 1.1,
          });
        }
      }
    }
  }

  // 3. Draw shadow layer + solid interior + fine scalloped bubble perimeter
  const ctx = canvas.getContext('2d')!;
  ctx.save();
  ctx.scale(dpr, dpr);
  ctx.clearRect(0, 0, w, h);

  ctx.fillStyle = 'rgba(18, 48, 98, 0.52)';
  ctx.drawImage(maskCanvas, 0, 4);
  for (const p of puffs) {
    ctx.beginPath();
    ctx.arc(p.x, p.y + 4, p.r, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.shadowColor = 'rgba(191, 219, 254, 0.55)';
  ctx.shadowBlur = 10;
  ctx.fillStyle = 'rgba(248, 252, 255, 0.98)';
  ctx.drawImage(maskCanvas, 0, 0);
  ctx.shadowBlur = 0;
  for (const p of puffs) {
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function bootstrap() {
  const sceneCanvas = document.getElementById('scene-canvas') as HTMLCanvasElement;
  const frostCanvas = document.getElementById('frost-canvas') as HTMLCanvasElement;
  const doodleLayer = document.getElementById('doodle-layer') as HTMLDivElement;
  const cnCanvas = document.getElementById('cn-doodle-canvas') as HTMLCanvasElement;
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
      renderMarshmallowChinese(cnCanvas);
      // Reveal the entire winter aurora + snowman + tree scene and start the Christmas song
      frostCanvas.classList.add('revealed');
      doodleLayer.classList.add('visible');
      merryMusic.play();
    }
  );

  if (document.fonts?.ready) {
    document.fonts.ready.then(() => renderMarshmallowChinese(cnCanvas));
  } else {
    renderMarshmallowChinese(cnCanvas);
  }

  const handleResize = () => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    treeScene.resize(w, h);
    frostWindow.resize(w, h);

    const isPortrait = w < h * 0.9;
    const maxStageRatio = h < 520 ? 1.82 : 1.48;
    const stageW = isPortrait ? w : Math.min(w, h * maxStageRatio);
    const stageLeft = isPortrait ? 0 : (w - stageW) * 0.5;
    const left = stageLeft + stageW * 0.05;
    const top = isPortrait ? h * 0.06 : h * 0.08;
    const scale = isPortrait ? Math.min(w / 540, 0.76) : Math.min(h / 720, stageW / 1160, 1.06);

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
