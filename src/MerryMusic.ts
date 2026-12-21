/**
 * Web Audio API music-box / celesta player for "We Wish You a Merry Christmas".
 * Unlocks AudioContext on the user's first touch/wipe so iOS Safari plays
 * automatically when the full Christmas tree scene is revealed.
 */
export class MerryMusic {
  private ctx: AudioContext | null = null;
  private isPlaying = false;
  private muted = false;
  private timerId: number | null = null;
  private stepIdx = 0;

  // Melody: "We Wish You a Merry Christmas" (note Hz, duration in beats)
  private readonly melody: Array<[number, number]> = [
    [392.0, 1], // G4 - We
    [523.25, 1], // C5 - wish
    [523.25, 0.5], // C5 - you
    [587.33, 0.5], // D5 - a
    [523.25, 0.5], // C5 - Mer-
    [493.88, 0.5], // B4 - ry
    [440.0, 1], // A4 - Christ-
    [440.0, 1], // A4 - mas
    [440.0, 1], // A4 - We
    [587.33, 1], // D5 - wish
    [587.33, 0.5], // D5 - you
    [659.25, 0.5], // E5 - a
    [587.33, 0.5], // D5 - Mer-
    [523.25, 0.5], // C5 - ry
    [493.88, 1], // B4 - Christ-
    [392.0, 1], // G4 - mas
    [392.0, 1], // G4 - We
    [659.25, 1], // E5 - wish
    [659.25, 0.5], // E5 - you
    [698.46, 0.5], // F5 - a
    [659.25, 0.5], // E5 - Mer-
    [587.33, 0.5], // D5 - ry
    [523.25, 1], // C5 - Christ-
    [440.0, 1], // A4 - mas
    [392.0, 0.5], // G4 - And
    [392.0, 0.5], // G4 - a
    [440.0, 1], // A4 - Hap-
    [587.33, 1], // D5 - py
    [493.88, 1], // B4 - New
    [523.25, 2], // C5 - Year!
  ];

  public unlock(): void {
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (!this.ctx) return;
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    // iOS Safari requires playing a silent node synchronously inside a user gesture to unlock Web Audio
    try {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.0001, this.ctx.currentTime);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(0);
      osc.stop(this.ctx.currentTime + 0.02);
    } catch {
      // ignore if already unlocked
    }
  }

  public play(): void {
    this.unlock();
    if (this.isPlaying || this.muted || !this.ctx) return;
    this.isPlaying = true;
    this.stepIdx = 0;
    this.scheduleNext();
  }

  public stop(): void {
    this.isPlaying = false;
    if (this.timerId !== null) {
      window.clearTimeout(this.timerId);
      this.timerId = null;
    }
  }

  public toggleMute(): boolean {
    this.muted = !this.muted;
    if (this.muted) {
      this.stop();
    } else if (this.ctx) {
      this.play();
    }
    return this.muted;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  private scheduleNext(): void {
    if (!this.isPlaying || this.muted || !this.ctx) return;

    const [freq, beats] = this.melody[this.stepIdx];
    this.playBellNote(freq, beats * 0.42);
    this.stepIdx = (this.stepIdx + 1) % this.melody.length;

    const ms = beats * 420;
    this.timerId = window.setTimeout(() => this.scheduleNext(), ms);
  }

  private playBellNote(freq: number, duration: number): void {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(freq, now);

    // Subtle music-box overtone
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(freq * 2, now);

    const overtoneGain = this.ctx.createGain();
    overtoneGain.gain.setValueAtTime(0.08, now);
    overtoneGain.gain.exponentialRampToValueAtTime(0.001, now + duration * 0.7);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.14, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration + 0.25);

    osc1.connect(gain);
    osc2.connect(overtoneGain);
    overtoneGain.connect(gain);
    gain.connect(this.ctx.destination);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + duration + 0.3);
    osc2.stop(now + duration + 0.3);
  }
}
