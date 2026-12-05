// Zero-dependency Web Audio synthesizer for crisp tabletop board game SFX

class SoundEngine {
  private ctx: AudioContext | null = null;
  private enabled = true;

  public setEnabled(enabled: boolean) {
    this.enabled = enabled;
  }

  private getContext(): AudioContext | null {
    if (!this.enabled || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'triangle',
    volume = 0.2,
    delay = 0,
    endFreq?: number
  ) {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public playDiceRoll() {
    // Tactile wooden dice rattle taps
    const freqs = [360, 480, 320, 520, 410, 600];
    freqs.forEach((f, idx) => {
      this.playTone(f, 0.045, 'triangle', 0.14, idx * 0.065);
    });
  }

  public playStep(stepIndex = 0) {
    // Crisp ascending wooden pawn hop
    this.playTone(360 + stepIndex * 38, 0.075, 'triangle', 0.18, 0, 480 + stepIndex * 38);
  }

  public playBoost() {
    this.playTone(523.25, 0.1, 'triangle', 0.2, 0);
    this.playTone(659.25, 0.1, 'triangle', 0.2, 0.08);
    this.playTone(880, 0.24, 'triangle', 0.22, 0.16);
  }

  public playSlideBack() {
    this.playTone(440, 0.35, 'sawtooth', 0.14, 0, 175);
  }

  public playReveal() {
    this.playTone(320, 0.08, 'triangle', 0.16, 0, 520);
  }

  public playStart() {
    this.playTone(440, 0.1, 'triangle', 0.18, 0);
    this.playTone(659.25, 0.18, 'triangle', 0.2, 0.09);
  }

  public playTick(urgent = false) {
    if (urgent) {
      this.playTone(880, 0.07, 'square', 0.1, 0);
    } else {
      this.playTone(540, 0.04, 'triangle', 0.06, 0);
    }
  }

  public playGuessed() {
    this.playTone(523.25, 0.12, 'triangle', 0.22, 0);
    this.playTone(783.99, 0.22, 'triangle', 0.24, 0.1);
  }

  public playBonus() {
    this.playTone(523.25, 0.1, 'triangle', 0.2, 0);
    this.playTone(659.25, 0.1, 'triangle', 0.2, 0.08);
    this.playTone(783.99, 0.12, 'triangle', 0.22, 0.16);
    this.playTone(1046.5, 0.3, 'triangle', 0.25, 0.24);
  }

  public playFoul() {
    this.playTone(155, 0.45, 'sawtooth', 0.22, 0, 142);
    this.playTone(163, 0.45, 'sawtooth', 0.18, 0, 148);
  }

  public playTimeUp() {
    this.playTone(392, 0.18, 'sawtooth', 0.14, 0);
    this.playTone(293.66, 0.36, 'sawtooth', 0.16, 0.17, 260);
  }

  public playVictory() {
    const notes = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5];
    const delays = [0, 0.1, 0.2, 0.32, 0.48, 0.6];
    const durations = [0.12, 0.12, 0.14, 0.16, 0.12, 0.45];
    notes.forEach((n, idx) => {
      this.playTone(n, durations[idx], 'triangle', 0.22, delays[idx]);
    });
  }
}

export const sound = new SoundEngine();
