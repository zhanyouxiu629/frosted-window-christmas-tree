type StrokePath = Array<[number, number]>;

interface SnowParticle {
  x: number;
  y: number;
  size: number;
  speedY: number;
  swayPhase: number;
  rot: number;
  rotSpeed: number;
  isCrystal: boolean;
  alpha: number;
}

interface TwinkleOrb {
  tierT: number;
  xRatio: number;
  phase: number;
  size: number;
}

interface RibbonSpark {
  t: number;
  offset: number;
  size: number;
  phase: number;
}

/**
 * Renders the hand-painted pale-green Christmas tree illustration (/tree-bg.jpg)
 * sized cleanly to fit the viewport on both desktop widescreen and mobile portrait,
 * layered with live animated star glow, twinkling bulbs, spiraling stardust, and snow.
 */
export class TreeScene {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private width = 0;
  private height = 0;
  private dpr = 1;

  private bgImage = new Image();
  private bgLoaded = false;

  private snow: SnowParticle[] = [];
  private orbs: TwinkleOrb[] = [];
  private sparks: RibbonSpark[] = [];

  constructor(canvas: HTMLCanvasElement, private onBgLoaded?: () => void) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;
    this.bgImage.src = '/tree-bg.jpg';
    this.bgImage.onload = () => {
      this.bgLoaded = true;
      this.onBgLoaded?.();
    };
    this.initParticles();
  }

  private initParticles(): void {
    for (let i = 0; i < 68; i++) {
      this.snow.push({
        x: Math.random(),
        y: Math.random(),
        size: i % 4 === 0 ? 8 + Math.random() * 10 : 2.2 + Math.random() * 4.5,
        speedY: 0.012 + Math.random() * 0.024,
        swayPhase: Math.random() * Math.PI * 2,
        rot: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 0.45,
        isCrystal: i % 4 === 0,
        alpha: 0.65 + Math.random() * 0.35,
      });
    }

    for (let i = 0; i < 34; i++) {
      this.orbs.push({
        tierT: 0.08 + Math.random() * 0.82,
        xRatio: (Math.random() - 0.5) * 1.4,
        phase: Math.random() * Math.PI * 2,
        size: 8 + Math.random() * 12,
      });
    }

    for (let i = 0; i < 45; i++) {
      this.sparks.push({
        t: Math.random(),
        offset: (Math.random() - 0.5) * 14,
        size: 1.4 + Math.random() * 2.5,
        phase: Math.random() * Math.PI * 2,
      });
    }
  }

  public resize(width: number, height: number): void {
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = width;
    this.height = height;
    this.canvas.width = Math.floor(width * this.dpr);
    this.canvas.height = Math.floor(height * this.dpr);
  }

  /**
   * Fits the 4:3 painted tree artwork cleanly inside a balanced centered stage
   * so the tree and left-side doodles stay harmoniously close on ultrawide monitors.
   */
  private getArtworkRect(): { dx: number; dy: number; dw: number; dh: number } {
    const imgAspect = 4 / 3;
    const isPortrait = this.width < this.height * 0.9;

    if (isPortrait) {
      // Scale tree to fit comfortably inside narrow portrait width, anchored toward bottom
      const dh = Math.min(this.height, this.width * 1.56);
      const dw = dh * imgAspect;
      const dx = this.width * 0.53 - dw * 0.725;
      const dy = this.height - dh;
      return { dx, dy, dw, dh };
    }

    // Center the 4:3 composition within a comfortable stage so tree & doodles aren't stranded
    const dh = Math.min(this.height, this.width * 0.7);
    const dw = dh * imgAspect;
    const maxStageRatio = this.height < 520 ? 1.82 : 1.48;
    const stageW = Math.min(this.width, dh * maxStageRatio);
    const stageLeft = (this.width - stageW) * 0.5;
    const dx = stageLeft + stageW - dw;
    const dy = (this.height - dh) * 0.5;
    return { dx, dy, dw, dh };
  }

  public getTreeLayout(): { cx: number; baseY: number; treeH: number; baseR: number } {
    const { dx, dy, dw, dh } = this.getArtworkRect();
    return {
      cx: dx + dw * 0.725,
      baseY: dy + dh * 0.855,
      treeH: dh * 0.73,
      baseR: dw * 0.2,
    };
  }

  public drawBackdropImage(ctx: CanvasRenderingContext2D): void {
    this.drawSeamlessBackdrop(ctx);

    if (this.bgLoaded) {
      const { dx, dy, dw, dh } = this.getArtworkRect();
      // On portrait, seamlessly mirror-extend the top starry sky upward across [0, dy]
      if (dy > 0) {
        const srcTopH = Math.floor(this.bgImage.height * 0.14);
        ctx.save();
        ctx.translate(0, dy + 2);
        ctx.scale(1, -1);
        ctx.drawImage(
          this.bgImage,
          0,
          0,
          this.bgImage.width,
          srcTopH,
          dx,
          0,
          dw,
          dy + 2
        );
        ctx.restore();
      }
      // Seamlessly mirror-extend the leftmost snow/pines across [0, dx] without duplicating the snowman
      if (dx > 0) {
        const srcExtendW = Math.floor(this.bgImage.width * 0.09);
        ctx.save();
        ctx.translate(dx + 2, 0);
        ctx.scale(-1, 1);
        ctx.drawImage(
          this.bgImage,
          0,
          0,
          srcExtendW,
          this.bgImage.height,
          0,
          dy,
          dx + 2,
          dh
        );
        ctx.restore();
      }
      // Seamlessly mirror-extend the right edge if stage is centered on ultrawide
      const rightEdge = dx + dw;
      if (rightEdge < this.width) {
        const srcRightW = Math.floor(this.bgImage.width * 0.08);
        const srcRightX = this.bgImage.width - srcRightW;
        const remainW = this.width - rightEdge + 2;
        ctx.save();
        ctx.translate(rightEdge + remainW, 0);
        ctx.scale(-1, 1);
        ctx.drawImage(
          this.bgImage,
          srcRightX,
          0,
          srcRightW,
          this.bgImage.height,
          0,
          dy,
          remainW,
          dh
        );
        ctx.restore();
      }
      ctx.drawImage(this.bgImage, dx, dy, dw, dh);
    }
  }

  public render(time: number, delta: number): void {
    const ctx = this.ctx;
    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    this.drawBackdropImage(ctx);
    this.drawLiveTreeAnimations(ctx, time);
    this.drawSnowflakes(ctx, time, delta);

    ctx.restore();
  }

  private traceSmoothPath(
    ctx: CanvasRenderingContext2D,
    path: StrokePath,
    ox: number,
    oy: number
  ): void {
    if (path.length === 0) return;
    ctx.beginPath();
    ctx.moveTo(path[0][0] + ox, path[0][1] + oy);
    for (let i = 1; i < path.length - 1; i++) {
      const mx = (path[i][0] + path[i + 1][0]) / 2 + ox;
      const my = (path[i][1] + path[i + 1][1]) / 2 + oy;
      ctx.quadraticCurveTo(path[i][0] + ox, path[i][1] + oy, mx, my);
    }
    const last = path[path.length - 1];
    ctx.lineTo(last[0] + ox, last[1] + oy);
  }

  private drawIcyPaths(
    ctx: CanvasRenderingContext2D,
    paths: StrokePath[],
    lineWidth: number
  ): void {
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // 1. Dark wet-glass groove shadow (looks like condensation wiped away by a finger)
    ctx.strokeStyle = 'rgba(10, 26, 58, 0.58)';
    ctx.lineWidth = lineWidth;
    for (const path of paths) {
      this.traceSmoothPath(ctx, path, 0, 0);
      ctx.stroke();
    }

    // 2. Crisp icy-white specular rim along the wet edge
    ctx.strokeStyle = 'rgba(224, 242, 254, 0.72)';
    ctx.lineWidth = 2.2;
    for (const path of paths) {
      this.traceSmoothPath(ctx, path, lineWidth * 0.28, lineWidth * 0.28);
      ctx.stroke();
    }
  }

  private drawIcyDrip(ctx: CanvasRenderingContext2D, x: number, y: number, len: number): void {
    ctx.strokeStyle = 'rgba(10, 26, 58, 0.55)';
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x, y + len);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(224, 242, 254, 0.65)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(x + 1, y);
    ctx.lineTo(x + 1, y + len);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(x, y + len + 2.5, 3.6, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(10, 26, 58, 0.62)';
    ctx.fill();

    ctx.beginPath();
    ctx.arc(x - 1, y + len + 1.5, 1.3, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(240, 249, 255, 0.92)';
    ctx.fill();
  }

  private drawIcySparkle(ctx: CanvasRenderingContext2D, x: number, y: number, r: number): void {
    this.drawIcyPaths(
      ctx,
      [
        [[x - r, y], [x + r, y]],
        [[x, y - r], [x, y + r]],
      ],
      3.4
    );
  }

  public drawSideDoodles(ctx: CanvasRenderingContext2D): void {
    ctx.save();
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.clearRect(0, 0, this.width, this.height);
    const isPortrait = this.width < this.height * 0.9;
    const stageW = isPortrait ? this.width : Math.min(this.width, this.height * 1.48);
    const stageLeft = isPortrait ? 0 : (this.width - stageW) * 0.5;
    const leftX = stageLeft + stageW * 0.055;
    const topY = isPortrait ? this.height * 0.06 : this.height * 0.09;
    const scale = isPortrait
      ? Math.min(this.width / 430, 0.92)
      : Math.min(this.height / 600, stageW / 920, 1.38);

    ctx.save();
    ctx.translate(leftX, topY);
    ctx.scale(scale, scale);

    ctx.save();
    ctx.rotate(-0.095);

    const xiao: StrokePath[] = [
      [[42, 16], [44, 36], [42, 56], [32, 50]],
      [[24, 28], [17, 40], [11, 49]],
      [[56, 26], [65, 38], [72, 46]],
    ];
    const wei: StrokePath[] = [
      [[106, 12], [94, 18], [84, 21]],
      [[82, 29], [100, 27], [116, 25]],
      [[99, 16], [99, 40], [98, 56]],
      [[98, 31], [88, 43], [81, 50]],
      [[99, 33], [109, 41], [113, 46]],
      [[134, 12], [126, 19]],
      [[121, 21], [146, 19], [144, 33], [123, 35], [121, 21]],
      [[123, 28], [144, 27]],
      [[133, 20], [133, 34]],
      [[129, 35], [123, 47], [115, 57]],
      [[135, 35], [135, 52], [145, 56], [154, 55], [154, 46]],
      [[146, 40], [142, 47], [148, 48], [150, 42]],
    ];
    const tian1: StrokePath[] = [
      [[62, 102], [82, 100], [102, 98]],
      [[56, 118], [83, 115], [108, 113]],
      [[83, 101], [81, 123], [71, 138], [58, 146]],
      [[83, 118], [96, 133], [110, 143]],
    ];
    const tian2: StrokePath[] = [
      [[124, 102], [144, 100], [162, 98]],
      [[118, 118], [144, 115], [168, 113]],
      [[144, 101], [142, 123], [132, 138], [120, 146]],
      [[144, 118], [156, 133], [170, 143]],
    ];
    const kai: StrokePath[] = [
      [[184, 102], [208, 100], [228, 98]],
      [[178, 119], [208, 116], [234, 114]],
      [[196, 102], [196, 127], [188, 142]],
      [[216, 101], [216, 144]],
    ];
    const heart: StrokePath[] = [
      [[264, 112], [256, 98], [242, 102], [244, 120], [264, 140], [284, 120], [286, 102], [272, 98], [264, 112]],
    ];
    const santaHat: StrokePath[] = [
      [[242, 198], [268, 164], [306, 152], [328, 162], [300, 184], [296, 206]],
      [[232, 202], [254, 196], [278, 198], [304, 206], [298, 220], [266, 216], [230, 216], [232, 202]],
      [[330, 163], [338, 159], [342, 167], [334, 172], [330, 163]],
    ];
    const merry: StrokePath[] = [
      [[6, 252], [14, 206], [30, 232], [48, 204], [52, 250]],
      [[68, 234], [90, 230], [86, 218], [70, 222], [68, 240], [86, 246]],
      [[104, 222], [104, 248]],
      [[104, 230], [116, 218], [124, 224]],
      [[136, 222], [136, 248]],
      [[136, 230], [148, 218], [156, 224]],
      [[168, 222], [180, 242]],
      [[194, 218], [178, 256], [164, 266]],
    ];
    const christmas: StrokePath[] = [
      [[54, 294], [32, 296], [22, 316], [32, 338], [56, 340]],
      [[72, 288], [72, 338]],
      [[72, 316], [86, 306], [98, 316], [98, 338]],
      [[114, 310], [114, 338]],
      [[114, 320], [126, 308], [134, 314]],
      [[148, 312], [148, 338]],
      [[148, 296], [144, 291], [140, 294], [148, 302], [156, 294], [152, 291], [148, 296]],
      [[184, 310], [166, 310], [166, 322], [184, 326], [182, 338], [164, 336]],
      [[202, 294], [202, 330], [214, 338]],
      [[190, 312], [214, 310]],
      [[228, 312], [228, 338]],
      [[228, 318], [238, 308], [246, 318], [246, 338]],
      [[246, 318], [256, 308], [264, 318], [264, 338]],
      [[298, 316], [284, 312], [278, 324], [284, 336], [298, 332]],
      [[298, 312], [300, 338]],
      [[340, 306], [318, 306], [318, 320], [340, 326], [338, 342], [316, 338]],
    ];

    this.drawIcyPaths(ctx, xiao, 9.0);
    this.drawIcyPaths(ctx, wei, 8.0);
    this.drawIcyPaths(ctx, tian1, 8.4);
    this.drawIcyPaths(ctx, tian2, 8.4);
    this.drawIcyPaths(ctx, kai, 8.4);
    this.drawIcyPaths(ctx, heart, 7.2);
    this.drawIcyPaths(ctx, santaHat, 6.2);
    this.drawIcyPaths(ctx, merry, 8.6);
    this.drawIcyPaths(ctx, christmas, 7.6);

    this.drawIcySparkle(ctx, 144, 206, 6.5);
    this.drawIcySparkle(ctx, 130, 298, 5.0);
    this.drawIcySparkle(ctx, 320, 294, 5.5);
    this.drawIcySparkle(ctx, 310, 334, 4.5);

    this.drawIcyDrip(ctx, 42, 56, 22);
    this.drawIcyDrip(ctx, 98, 56, 18);
    this.drawIcyDrip(ctx, 60, 146, 26);
    this.drawIcyDrip(ctx, 216, 144, 22);
    this.drawIcyDrip(ctx, 336, 170, 26);
    this.drawIcyDrip(ctx, 6, 252, 20);
    this.drawIcyDrip(ctx, 202, 336, 22);
    this.drawIcyDrip(ctx, 338, 342, 24);

    ctx.restore();

    const gy = isPortrait ? this.height * 0.65 / scale : 420;
    const gift: StrokePath[] = [
      [[24, gy + 18], [64, gy + 6], [108, gy + 16], [68, gy + 30], [24, gy + 18]],
      [[24, gy + 18], [24, gy + 28], [68, gy + 40], [108, gy + 26], [108, gy + 16]],
      [[68, gy + 30], [68, gy + 40]],
      [[28, gy + 29], [30, gy + 74], [68, gy + 86], [104, gy + 70], [104, gy + 27]],
      [[68, gy + 40], [68, gy + 86]],
      [[46, gy + 24], [46, gy + 79]],
      [[86, gy + 22], [86, gy + 78]],
      [[64, gy + 12], [44, gy - 8], [38, gy + 8], [64, gy + 12]],
      [[64, gy + 12], [84, gy - 10], [90, gy + 6], [64, gy + 12]],
      [[64, gy + 12], [52, gy + 22]],
      [[64, gy + 12], [76, gy + 22]],
    ];
    this.drawIcyPaths(ctx, gift, 5.2);

    ctx.restore();
    ctx.restore();
  }

  private drawSeamlessBackdrop(ctx: CanvasRenderingContext2D): void {
    const w = this.width;
    const h = this.height;

    const skyGrad = ctx.createLinearGradient(0, 0, 0, h);
    skyGrad.addColorStop(0, '#112a5c');
    skyGrad.addColorStop(0.55, '#19458f');
    skyGrad.addColorStop(0.75, '#102854');
    skyGrad.addColorStop(0.86, '#39629e');
    skyGrad.addColorStop(1, '#547eb8');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, w, h);
  }

  private drawLiveTreeAnimations(ctx: CanvasRenderingContext2D, time: number): void {
    const { cx, baseY, treeH, baseR } = this.getTreeLayout();
    const treeScale = Math.min(1, treeH / 520);

    // 1. Delicate twinkling golden fairy light overlays scaled proportionally to tree size
    for (const orb of this.orbs) {
      const by = baseY - orb.tierT * treeH * 0.86 - 10 * treeScale;
      const maxR = baseR * (1 - orb.tierT * 0.82);
      const bx = cx + orb.xRatio * maxR * 0.62;
      const twinkle = 0.25 + 0.75 * (0.5 + 0.5 * Math.sin(time * 2.8 + orb.phase));
      const rad = orb.size * treeScale * (0.65 + 0.35 * twinkle);

      const g = ctx.createRadialGradient(bx, by, 0, bx, by, rad);
      g.addColorStop(0, `rgba(255, 254, 240, ${0.46 * twinkle})`);
      g.addColorStop(0.4, `rgba(254, 240, 138, ${0.28 * twinkle})`);
      g.addColorStop(1, 'rgba(251, 191, 36, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(bx, by, rad, 0, Math.PI * 2);
      ctx.fill();
    }

    // 2. Traveling golden stardust spiraling gently around the painted ribbon
    const turns = 2.8;
    for (const sp of this.sparks) {
      const t = (sp.t + time * 0.035) % 1;
      const angle = t * turns * Math.PI * 2 - time * 0.65;
      if (Math.sin(angle) > -0.1) {
        const r = (baseR * (1 - t * 0.78) + 12 * treeScale) * Math.cos(angle);
        const y =
          baseY - 14 * treeScale - t * treeH * 0.82 - Math.sin(angle) * 14 * treeScale + sp.offset * treeScale;
        const x = cx + r;
        const twinkle = 0.35 + 0.65 * Math.sin(time * 4.5 + sp.phase);
        ctx.fillStyle = `rgba(254, 249, 195, ${twinkle * 0.65})`;
        ctx.beginPath();
        ctx.arc(x, y, sp.size * (0.7 + 0.3 * treeScale), 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 3. Soft pulsing golden star halo at the tree top
    const starY = baseY - treeH * 0.985;
    const pulse = 0.75 + 0.25 * Math.sin(time * 2.4);
    const haloR = 32 * treeScale * pulse;
    const halo = ctx.createRadialGradient(cx, starY, 0, cx, starY, haloR);
    halo.addColorStop(0, `rgba(254, 249, 195, ${0.42 * pulse})`);
    halo.addColorStop(0.45, `rgba(250, 204, 21, ${0.18 * pulse})`);
    halo.addColorStop(1, 'rgba(250, 204, 21, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(cx, starY, haloR, 0, Math.PI * 2);
    ctx.fill();
  }

  private drawSnowflakes(ctx: CanvasRenderingContext2D, time: number, delta: number): void {
    for (const s of this.snow) {
      s.y += s.speedY * delta;
      s.rot += s.rotSpeed * delta;
      if (s.y > 1.04) {
        s.y = -0.04;
        s.x = Math.random();
      }

      const sx = s.x * this.width + Math.sin(time * 0.9 + s.swayPhase) * 14;
      const sy = s.y * this.height;

      if (s.isCrystal) {
        this.drawCrystalFlake(ctx, sx, sy, s.size, s.rot, s.alpha);
      } else {
        const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, s.size);
        g.addColorStop(0, `rgba(255, 255, 255, ${s.alpha})`);
        g.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(sx, sy, s.size, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  private drawCrystalFlake(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    r: number,
    rot: number,
    alpha: number
  ): void {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.strokeStyle = `rgba(255, 255, 255, ${alpha})`;
    ctx.lineWidth = Math.max(1.1, r * 0.13);
    ctx.lineCap = 'round';

    for (let i = 0; i < 6; i++) {
      ctx.rotate(Math.PI / 3);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -r);
      ctx.moveTo(0, -r * 0.48);
      ctx.lineTo(-r * 0.26, -r * 0.72);
      ctx.moveTo(0, -r * 0.48);
      ctx.lineTo(r * 0.26, -r * 0.72);
      ctx.stroke();
    }
    ctx.restore();
  }
}
