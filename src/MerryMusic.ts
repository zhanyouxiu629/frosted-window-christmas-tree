/**
 * HTML5 <audio> player backed by an in-memory synthesized WAV of
 * "We Wish You a Merry Christmas" (celesta / music-box timbre).
 *
 * Uses muted-play unlock on first touchstart/pointerdown so iOS Safari
 * reliably unmutes and plays the song when the full tree is revealed,
 * without any external MP3 dependencies.
 */
export class MerryMusic {
  private audio: HTMLAudioElement;
  private unlocked = false;
  private active = false;
  private muted = false;

  // Melody: "We Wish You a Merry Christmas" (note Hz, duration in beats)
  private readonly melody: Array<[number, number]> = [
    [392.0, 1],
    [523.25, 1],
    [523.25, 0.5],
    [587.33, 0.5],
    [523.25, 0.5],
    [493.88, 0.5],
    [440.0, 1],
    [440.0, 1],
    [440.0, 1],
    [587.33, 1],
    [587.33, 0.5],
    [659.25, 0.5],
    [587.33, 0.5],
    [523.25, 0.5],
    [493.88, 1],
    [392.0, 1],
    [392.0, 1],
    [659.25, 1],
    [659.25, 0.5],
    [698.46, 0.5],
    [659.25, 0.5],
    [587.33, 0.5],
    [523.25, 1],
    [440.0, 1],
    [392.0, 0.5],
    [392.0, 0.5],
    [440.0, 1],
    [587.33, 1],
    [493.88, 1],
    [523.25, 2],
  ];

  constructor() {
    const wavUrl = this.buildMelodyWavUrl();
    this.audio = new Audio(wavUrl);
    this.audio.loop = true;
    this.audio.preload = 'auto';
    this.audio.setAttribute('playsinline', '');
    this.audio.setAttribute('webkit-playsinline', '');
  }

  public unlock(): void {
    if (this.unlocked) return;
    this.unlocked = true;
    if (!this.active) {
      this.audio.muted = true;
      this.audio.volume = 0.7;
      void this.audio.play().catch(() => {
        this.unlocked = false;
      });
    }
  }

  public play(): void {
    this.active = true;
    this.audio.muted = this.muted;
    this.audio.volume = 0.7;
    try {
      this.audio.currentTime = 0;
    } catch {
      // ignore if metadata not yet ready
    }
    void this.audio.play().catch(() => {
      // fallback if blocked
    });
  }

  public stop(): void {
    this.active = false;
    this.audio.muted = true;
  }

  public toggleMute(): boolean {
    this.muted = !this.muted;
    this.audio.muted = this.muted;
    if (!this.muted) {
      this.active = true;
      this.audio.volume = 0.7;
      void this.audio.play().catch(() => {});
    }
    return this.muted;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  private buildMelodyWavUrl(): string {
    const sampleRate = 22050;
    const beatSec = 0.42;
    const totalBeats = this.melody.reduce((sum, [, b]) => sum + b, 0);
    const totalSamples = Math.floor(totalBeats * beatSec * sampleRate);
    const samples = new Float32Array(totalSamples);

    let cursorBeat = 0;
    for (const [freq, beats] of this.melody) {
      const startSample = Math.floor(cursorBeat * beatSec * sampleRate);
      const noteSec = beats * beatSec + 0.28;
      const noteSamples = Math.floor(noteSec * sampleRate);
      for (let i = 0; i < noteSamples; i++) {
        const idx = startSample + i;
        if (idx >= totalSamples) break;
        const t = i / sampleRate;
        const attack = Math.min(1, t / 0.015);
        const decay = Math.exp(-t * 3.8);
        const fundamental = Math.sin(2 * Math.PI * freq * t);
        const overtone = 0.24 * Math.sin(2 * Math.PI * freq * 2 * t) * Math.exp(-t * 6.5);
        samples[idx] += (fundamental + overtone) * attack * decay * 0.42;
      }
      cursorBeat += beats;
    }

    const buffer = new ArrayBuffer(44 + totalSamples * 2);
    const view = new DataView(buffer);
    const writeStr = (offset: number, s: string) => {
      for (let i = 0; i < s.length; i++) view.setUint8(offset + i, s.charCodeAt(i));
    };

    writeStr(0, 'RIFF');
    view.setUint32(4, 36 + totalSamples * 2, true);
    writeStr(8, 'WAVE');
    writeStr(12, 'fmt ');
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, 1, true);
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, sampleRate * 2, true);
    view.setUint16(32, 2, true);
    view.setUint16(34, 16, true);
    writeStr(36, 'data');
    view.setUint32(40, totalSamples * 2, true);

    for (let i = 0; i < totalSamples; i++) {
      const clamped = Math.max(-1, Math.min(1, samples[i]));
      view.setInt16(44 + i * 2, clamped * 32767, true);
    }

    const blob = new Blob([buffer], { type: 'audio/wav' });
    return URL.createObjectURL(blob);
  }
}
