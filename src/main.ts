import './style.css';
import { TreeScene } from './TreeScene';
import { FrostWindow } from './FrostWindow';

/**
 * Renders "小魏" and "天天开♡" onto a dedicated 2D canvas with 14-point
 * marshmallow cloud-puff stamping so Chinese matches Rubik Bubbles on every
 * device (including iOS Safari where CSS SVG filters on HTML text fail).
 */
function renderMarshmallowChinese(canvas: HTMLCanvasElement): void {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = 480;
  const h = 240;
  canvas.width = w * dpr;
  canvas.height = h * dpr;

  const ctx = canvas.getContext('2d')!;
  ctx.save();
  ctx.scale(dpr, dpr);
  ctx.clearRect(0, 0, w, h);

  const chars: Array<{ ch: string; x: number; y: number; rot: number; size?: number }> = [
    { ch: '小', x: 46, y: 74, rot: -0.11 },
    { ch: '魏', x: 134, y: 82, rot: 0.09 },
    { ch: '天', x: 100, y: 178, rot: -0.07 },
    { ch: '天', x: 186, y: 186, rot: 0.12 },
    { ch: '开', x: 272, y: 178, rot: -0.1 },
    { ch: '♡', x: 356, y: 184, rot: 0.1, size: 68 },
  ];

  const drawChar = (c: (typeof chars)[number]) => {
    const fontSize = c.size ?? 82;
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.rotate(c.rot);
    ctx.font = `700 ${fontSize}px "ZCOOL KuaiLe", "PingFang SC", cursive`;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'center';

    // 1. Soft blue 3D drop shadow
    ctx.fillStyle = 'rgba(18, 48, 98, 0.52)';
    ctx.fillText(c.ch, 0, 5);

    // 2. Marshmallow cloud-puff scalloped perimeter (14 radial stamps)
    ctx.shadowColor = 'rgba(191, 219, 254, 0.65)';
    ctx.shadowBlur = 10;
    ctx.fillStyle = 'rgba(248, 252, 255, 0.96)';
    const puffR = 2.6;
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      const r = puffR + (i % 2 === 0 ? 1.1 : 0);
      ctx.fillText(c.ch, Math.cos(a) * r, Math.sin(a) * r);
    }

    // 3. Crisp bright marshmallow core
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#ffffff';
    ctx.fillText(c.ch, 0, 0);
    ctx.restore();
  };

  for (const c of chars) {
    drawChar(c);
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
      renderMarshmallowChinese(cnCanvas);
      doodleLayer.classList.add('visible');
    }
  );

  // Render marshmallow Chinese once webfonts finish loading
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

    // Align the side doodle layer to the same centered stage as the tree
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
