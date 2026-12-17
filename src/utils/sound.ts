class SoundFX {
  private ctx: AudioContext | null = null;
  private muted = false;

  private ensureContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public setMuted(muted: boolean) {
    this.muted = muted;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    gainPeak = 0.08,
    delay = 0
  ) {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public select() {
    this.playTone(520, 0.07, 'triangle', 0.06);
  }

  public swap() {
    this.playTone(380, 0.08, 'sine', 0.05);
    this.playTone(480, 0.08, 'sine', 0.05, 0.04);
  }

  public invalid() {
    this.playTone(190, 0.14, 'sawtooth', 0.05);
    this.playTone(150, 0.16, 'sawtooth', 0.04, 0.07);
  }

  public match(cascade = 1) {
    const base = 440 * Math.pow(1.12, Math.min(cascade - 1, 6));
    this.playTone(base, 0.12, 'triangle', 0.08);
    this.playTone(base * 1.25, 0.14, 'sine', 0.07, 0.05);
  }

  public coinCredit() {
    this.playTone(660, 0.11, 'sine', 0.08);
    this.playTone(880, 0.14, 'triangle', 0.08, 0.08);
    this.playTone(1174, 0.22, 'sine', 0.09, 0.16);
  }

  public victory() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.playTone(n, 0.22, 'triangle', 0.09, idx * 0.09);
    });
  }
}

export const soundFX = new SoundFX();
