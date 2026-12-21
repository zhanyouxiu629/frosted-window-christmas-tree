interface WaterDrop {
  x: number;
  y: number;
  vy: number;
  r: number;
  life: number;
}

/**
 * Interactive steamy/frosted window glass layer.
 * Starts 100% covered in blurred icy-blue condensation; wiping with finger/mouse
 * clears the mist to reveal the hidden doodles ("小魏 天天开♡", Santa hat,
 * "Merry Christmas", gift box) and the animated pale-green Christmas tree underneath.
 */
export class FrostWindow {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private width = 0;
  private height = 0;
  private dpr = 1;

  private isDrawing = false;
  private lastX = 0;
  private lastY = 0;
  private drops: WaterDrop[] = [];
  private treeCells: Array<{ x: number; y: number; wiped: boolean }> = [];
  private wipedCellCount = 0;
  private treeRevealed = false;

  constructor(
    canvas: HTMLCanvasElement,
    private getTreeLayout: () => { cx: number; baseY: number; treeH: number; baseR: number },
    private drawBlurredBackdrop: (ctx: CanvasRenderingContext2D) => void,
    private onUserWipe?: () => void,
    private onTreeReveal?: () => void
  ) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;
    this.bindEvents();
  }

  public resize(width: number, height: number): void {
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = width;
    this.height = height;
    this.canvas.width = Math.floor(width * this.dpr);
    this.canvas.height = Math.floor(height * this.dpr);
    this.resetFrost();
  }

  public resetFrost(): void {
    this.initTreeCoverageGrid();
    this.treeRevealed = false;
    const ctx = this.ctx;
    ctx.save();
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    // 1. Optical frosted-glass blur of the winter scene behind the mist
    ctx.globalCompositeOperation = 'source-over';
    ctx.clearRect(0, 0, this.width, this.height);
    ctx.save();
    ctx.filter = 'blur(8px)';
    this.drawBlurredBackdrop(ctx);
    ctx.restore();

    // 2. Light, airy, extra-transparent icy-blue frosted condensation tint
    const grad = ctx.createLinearGradient(0, 0, this.width, this.height);
    grad.addColorStop(0, 'rgba(135, 185, 240, 0.30)');
    grad.addColorStop(0.55, 'rgba(115, 168, 228, 0.28)');
    grad.addColorStop(1, 'rgba(102, 152, 214, 0.32)');
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, this.width, this.height);

    // 3. Fine frosted ice grain
    for (let i = 0; i < 2400; i++) {
      const fx = Math.random() * this.width;
      const fy = Math.random() * this.height;
      const fr = 0.7 + Math.random() * 1.4;
      ctx.fillStyle =
        i % 2 === 0 ? 'rgba(224, 242, 254, 0.12)' : 'rgba(186, 230, 253, 0.08)';
      ctx.fillRect(fx, fy, fr, fr);
    }

    // 4. Subtle frosted snowflake imprints on the misty glass
    this.drawFrostFlake(ctx, this.width * 0.16, this.height * 0.34, 38, 0.13);
    this.drawFrostFlake(ctx, this.width * 0.32, this.height * 0.65, 30, 0.11);
    this.drawFrostFlake(ctx, this.width * 0.72, this.height * 0.28, 34, 0.11);
    this.drawFrostFlake(ctx, this.width * 0.09, this.height * 0.72, 24, 0.1);
    ctx.restore();

    this.drops = [];
  }

  private drawFrostFlake(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    r: number,
    alpha: number
  ): void {
    ctx.save();
    ctx.translate(x, y);
    ctx.strokeStyle = `rgba(224, 242, 254, ${alpha})`;
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';
    for (let i = 0; i < 6; i++) {
      ctx.rotate(Math.PI / 3);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -r);
      ctx.moveTo(0, -r * 0.5);
      ctx.lineTo(-r * 0.25, -r * 0.75);
      ctx.moveTo(0, -r * 0.5);
      ctx.lineTo(r * 0.25, -r * 0.75);
      ctx.stroke();
    }
    ctx.restore();
  }

  private initTreeCoverageGrid(): void {
    const { cx, baseY, treeH, baseR } = this.getTreeLayout();
    const cells: Array<{ x: number; y: number; wiped: boolean }> = [];
    const rows = 9;
    for (let r = 0; r < rows; r++) {
      const t = r / (rows - 1); // 0 = top, 1 = bottom
      const y = baseY - treeH * (0.95 - t * 0.88);
      const halfW = baseR * (0.12 + t * 0.72);
      const cols = Math.max(2, Math.round(2 + t * 6));
      for (let c = 0; c < cols; c++) {
        const u = cols === 1 ? 0 : (c / (cols - 1)) * 2 - 1;
        cells.push({ x: cx + u * halfW, y, wiped: false });
      }
    }
    this.treeCells = cells;
    this.wipedCellCount = 0;
  }

  public wipeAt(x: number, y: number, radius = 52): void {
    if (!this.treeRevealed && this.treeCells.length > 0) {
      const hitR = radius * 0.92;
      for (const cell of this.treeCells) {
        if (!cell.wiped && Math.hypot(x - cell.x, y - cell.y) <= hitR) {
          cell.wiped = true;
          this.wipedCellCount += 1;
        }
      }
      // Show side doodles only after the full tree (>= 72% of its silhouette) is revealed
      if (this.wipedCellCount / this.treeCells.length >= 0.72) {
        this.treeRevealed = true;
        this.onTreeReveal?.();
      }
    }

    const ctx = this.ctx;
    ctx.save();
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.globalCompositeOperation = 'destination-out';

    const g = ctx.createRadialGradient(x, y, radius * 0.62, x, y, radius);
    g.addColorStop(0, 'rgba(0, 0, 0, 1)');
    g.addColorStop(0.82, 'rgba(0, 0, 0, 0.92)');
    g.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  public update(delta: number): void {
    if (this.drops.length === 0) return;

    const ctx = this.ctx;
    ctx.save();
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    for (let i = this.drops.length - 1; i >= 0; i--) {
      const d = this.drops[i];
      d.y += d.vy * delta;
      d.life -= delta;

      ctx.globalCompositeOperation = 'destination-out';
      ctx.fillStyle = 'rgba(0, 0, 0, 0.85)';
      ctx.beginPath();
      ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
      ctx.fill();

      if (d.life <= 0 || d.y > this.height) {
        this.drops.splice(i, 1);
      }
    }
    ctx.restore();
  }

  private bindEvents(): void {
    this.canvas.addEventListener('pointerdown', (e) => {
      this.isDrawing = true;
      this.lastX = e.clientX;
      this.lastY = e.clientY;
      this.wipeAt(e.clientX, e.clientY, 54);
      this.onUserWipe?.();
    });

    window.addEventListener('pointermove', (e) => {
      if (!this.isDrawing) return;
      const dx = e.clientX - this.lastX;
      const dy = e.clientY - this.lastY;
      const dist = Math.hypot(dx, dy);
      const steps = Math.max(1, Math.floor(dist / 10));
      for (let i = 1; i <= steps; i++) {
        const t = i / steps;
        this.wipeAt(this.lastX + dx * t, this.lastY + dy * t, 52);
      }
      if (Math.random() < 0.16 && this.drops.length < 24) {
        this.drops.push({
          x: e.clientX + (Math.random() - 0.5) * 18,
          y: e.clientY,
          vy: 16 + Math.random() * 20,
          r: 2 + Math.random() * 2,
          life: 2.2 + Math.random() * 2.5,
        });
      }
      this.lastX = e.clientX;
      this.lastY = e.clientY;
    });

    window.addEventListener('pointerup', () => {
      this.isDrawing = false;
    });
  }
}
