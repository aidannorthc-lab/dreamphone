/**
 * Subtle procedural Web Audio API mechanical & tactile sound effects for PhoneCAD.
 * Zero external audio files — synthesized on demand with clean envelopes and mute support.
 */

export type ComponentSoundKind =
  | 'metal'
  | 'glass'
  | 'optics'
  | 'silicon'
  | 'battery'
  | 'glyph'
  | 'haptics'
  | 'io';

class SoundEngine {
  private ctx: AudioContext | null = null;
  private enabled = true;
  private lastTickTime = 0;

  /** Ultra-subtle mobile haptic pulse (gracefully no-ops on unsupported devices / desktop). */
  public vibrate(pattern: number | number[]): void {
    if (typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') return;
    try {
      navigator.vibrate(pattern);
    } catch {
      // Ignore vibration errors cleanly
    }
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  public setEnabled(next: boolean): void {
    this.enabled = next;
  }

  private getContext(): AudioContext | null {
    if (!this.enabled || typeof window === 'undefined') return null;
    try {
      if (!this.ctx) {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  /** Crisp precision mechanical detent for selecting a hardware component or colorway. */
  public playSelect(): void {
    this.playComponentSwap('io');
  }

  /**
   * Tactile, physically-inspired sound effect tailored to the hardware component type being swapped.
   */
  public playComponentSwap(kind: ComponentSoundKind): void {
    // Subtle physically-tuned micro-haptics for each component swap (even if muted!)
    const hapticMap: Record<ComponentSoundKind, number | number[]> = {
      metal: 7,
      glass: 5,
      optics: [6, 18, 8],
      silicon: 6,
      battery: 10,
      glyph: 5,
      haptics: [7, 22, 7],
      io: 5,
    };
    this.vibrate(hapticMap[kind] ?? 6);

    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    switch (kind) {
      case 'metal': {
        // Anodized CNC metallic chime + solid machined thock
        const body = ctx.createOscillator();
        const bodyGain = ctx.createGain();
        body.type = 'triangle';
        body.frequency.setValueAtTime(260, now);
        body.frequency.exponentialRampToValueAtTime(110, now + 0.048);
        bodyGain.gain.setValueAtTime(0.0001, now);
        bodyGain.gain.linearRampToValueAtTime(0.085, now + 0.003);
        bodyGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.055);
        body.connect(bodyGain);
        bodyGain.connect(ctx.destination);
        body.start(now);
        body.stop(now + 0.06);

        // Two metallic overtones (non-integer ratio for authentic alloy ring)
        [1820, 2740].forEach((freq, idx) => {
          const ring = ctx.createOscillator();
          const rGain = ctx.createGain();
          ring.type = 'sine';
          ring.frequency.setValueAtTime(freq, now);
          ring.frequency.exponentialRampToValueAtTime(freq * 0.96, now + 0.09);
          rGain.gain.setValueAtTime(0.0001, now);
          rGain.gain.linearRampToValueAtTime(idx === 0 ? 0.032 : 0.018, now + 0.002);
          rGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.095);
          ring.connect(rGain);
          rGain.connect(ctx.destination);
          ring.start(now);
          ring.stop(now + 0.105);
        });
        return;
      }

      case 'glass': {
        // Crisp crystal/sapphire glass tap + soft gasket cushion
        const ping = ctx.createOscillator();
        const pGain = ctx.createGain();
        ping.type = 'sine';
        ping.frequency.setValueAtTime(2380, now);
        ping.frequency.exponentialRampToValueAtTime(1920, now + 0.042);
        pGain.gain.setValueAtTime(0.0001, now);
        pGain.gain.linearRampToValueAtTime(0.044, now + 0.002);
        pGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.052);
        ping.connect(pGain);
        pGain.connect(ctx.destination);
        ping.start(now);
        ping.stop(now + 0.058);

        const cushion = ctx.createOscillator();
        const cGain = ctx.createGain();
        cushion.type = 'triangle';
        cushion.frequency.setValueAtTime(420, now);
        cushion.frequency.exponentialRampToValueAtTime(210, now + 0.03);
        cGain.gain.setValueAtTime(0.0001, now);
        cGain.gain.linearRampToValueAtTime(0.048, now + 0.003);
        cGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.035);
        cushion.connect(cGain);
        cGain.connect(ctx.destination);
        cushion.start(now);
        cushion.stop(now + 0.04);
        return;
      }

      case 'optics': {
        // Precision mechanical camera iris / bayonet lens lock double-click
        const bufLen = Math.floor(ctx.sampleRate * 0.022);
        const buf = ctx.createBuffer(1, bufLen, ctx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < bufLen; i++) {
          data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufLen * 0.22));
        }

        [0, 0.028].forEach((offset, idx) => {
          const src = ctx.createBufferSource();
          src.buffer = buf;
          const bp = ctx.createBiquadFilter();
          bp.type = 'bandpass';
          bp.frequency.value = idx === 0 ? 2800 : 1850;
          bp.Q.value = 2.4;
          const g = ctx.createGain();
          g.gain.setValueAtTime(idx === 0 ? 0.075 : 0.052, now + offset);
          g.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.022);
          src.connect(bp);
          bp.connect(g);
          g.connect(ctx.destination);
          src.start(now + offset);
        });

        const detent = ctx.createOscillator();
        const dGain = ctx.createGain();
        detent.type = 'triangle';
        detent.frequency.setValueAtTime(620, now + 0.026);
        detent.frequency.exponentialRampToValueAtTime(240, now + 0.056);
        dGain.gain.setValueAtTime(0.0001, now + 0.026);
        dGain.gain.linearRampToValueAtTime(0.055, now + 0.029);
        dGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.062);
        detent.connect(dGain);
        dGain.connect(ctx.destination);
        detent.start(now + 0.026);
        detent.stop(now + 0.068);
        return;
      }

      case 'silicon': {
        // Snappy ZIF socket click + crisp high-tech silicon harmonic chirp
        const snap = ctx.createOscillator();
        const sGain = ctx.createGain();
        snap.type = 'square';
        snap.frequency.setValueAtTime(980, now);
        snap.frequency.exponentialRampToValueAtTime(340, now + 0.016);
        sGain.gain.setValueAtTime(0.0001, now);
        sGain.gain.linearRampToValueAtTime(0.024, now + 0.002);
        sGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.02);
        snap.connect(sGain);
        sGain.connect(ctx.destination);
        snap.start(now);
        snap.stop(now + 0.024);

        [880, 1320].forEach((freq, idx) => {
          const tone = ctx.createOscillator();
          const tGain = ctx.createGain();
          const t0 = now + 0.012 + idx * 0.018;
          tone.type = 'sine';
          tone.frequency.setValueAtTime(freq, t0);
          tone.frequency.exponentialRampToValueAtTime(freq * 1.06, t0 + 0.045);
          tGain.gain.setValueAtTime(0.0001, t0);
          tGain.gain.linearRampToValueAtTime(0.028, t0 + 0.004);
          tGain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.052);
          tone.connect(tGain);
          tGain.connect(ctx.destination);
          tone.start(t0);
          tone.stop(t0 + 0.058);
        });
        return;
      }

      case 'battery': {
        // Deep weighty lithium pouch / MagSafe magnetic seat thump + latch click
        const thump = ctx.createOscillator();
        const tGain = ctx.createGain();
        thump.type = 'sine';
        thump.frequency.setValueAtTime(185, now);
        thump.frequency.exponentialRampToValueAtTime(64, now + 0.068);
        tGain.gain.setValueAtTime(0.0001, now);
        tGain.gain.linearRampToValueAtTime(0.11, now + 0.005);
        tGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.078);
        thump.connect(tGain);
        tGain.connect(ctx.destination);
        thump.start(now);
        thump.stop(now + 0.085);

        const latch = ctx.createOscillator();
        const lGain = ctx.createGain();
        latch.type = 'triangle';
        latch.frequency.setValueAtTime(1180, now + 0.018);
        latch.frequency.exponentialRampToValueAtTime(520, now + 0.036);
        lGain.gain.setValueAtTime(0.0001, now + 0.018);
        lGain.gain.linearRampToValueAtTime(0.032, now + 0.021);
        lGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.042);
        latch.connect(lGain);
        lGain.connect(ctx.destination);
        latch.start(now + 0.018);
        latch.stop(now + 0.048);
        return;
      }

      case 'glyph': {
        // Luminous crystalline LED hum shimmer
        [740, 1110, 1480].forEach((freq, idx) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          const start = now + idx * 0.014;
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, start);
          gain.gain.setValueAtTime(0.0001, start);
          gain.gain.linearRampToValueAtTime(0.022, start + 0.008);
          gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.11);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(start);
          osc.stop(start + 0.12);
        });
        return;
      }

      case 'haptics': {
        // Authentic X-Axis linear actuator double micro-tap pulse (~175Hz)
        [0, 0.036].forEach((offset, idx) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(idx === 0 ? 175 : 210, now + offset);
          gain.gain.setValueAtTime(0.0001, now + offset);
          gain.gain.linearRampToValueAtTime(0.095, now + offset + 0.003);
          gain.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.022);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now + offset);
          osc.stop(now + offset + 0.026);
        });
        return;
      }

      case 'io':
      default: {
        // Crisp precision tactile micro-switch click
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(380, now);
        osc.frequency.exponentialRampToValueAtTime(145, now + 0.038);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(0.068, now + 0.003);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.044);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.05);

        const hi = ctx.createOscillator();
        const hiGain = ctx.createGain();
        hi.type = 'sine';
        hi.frequency.setValueAtTime(1750, now);
        hi.frequency.exponentialRampToValueAtTime(820, now + 0.016);
        hiGain.gain.setValueAtTime(0.0001, now);
        hiGain.gain.linearRampToValueAtTime(0.03, now + 0.002);
        hiGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.02);
        hi.connect(hiGain);
        hiGain.connect(ctx.destination);
        hi.start(now);
        hi.stop(now + 0.024);
      }
    }
  }

  /** Soft airy tick when opening or closing a dropdown menu. */
  public playDropdown(opening: boolean): void {
    this.vibrate(4);
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(opening ? 520 : 420, now);
    osc.frequency.exponentialRampToValueAtTime(opening ? 680 : 300, now + 0.028);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.028, now + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.032);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.036);
  }

  /** Tactile switch click with distinct upward (ON) or downward (OFF) pitch contour. */
  public playToggle(on: boolean): void {
    this.vibrate(on ? 6 : 4);
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(on ? 420 : 520, now);
    osc.frequency.exponentialRampToValueAtTime(on ? 740 : 280, now + 0.045);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.052, now + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.052);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.058);
  }

  /** Ultra-soft throttled scroll-wheel detent for dragging sliders (battery, explode, radius). */
  public playSliderTick(): void {
    const nowMs = performance.now();
    if (nowMs - this.lastTickTime < 42) return;
    this.lastTickTime = nowMs;
    this.vibrate(3);

    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(920, now);
    osc.frequency.exponentialRampToValueAtTime(480, now + 0.014);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.018, now + 0.002);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.018);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.022);
  }

  /** Smooth harmonic shimmer when switching CAD/Studio, lighting presets, or camera views. */
  public playModeSwitch(): void {
    this.vibrate(6);
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    [440, 660].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const start = now + idx * 0.024;
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.08, start + 0.065);

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(0.032, start + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.075);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.082);
    });
  }

  /** Subtle realistic camera shutter double-click for PNG Snapshot export. */
  public playShutter(): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const bufferSize = Math.floor(ctx.sampleRate * 0.035);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.25));
    }

    [0, 0.048].forEach((offset, idx) => {
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = idx === 0 ? 2200 : 1500;
      filter.Q.value = 1.6;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(idx === 0 ? 0.06 : 0.04, now + offset);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.032);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      noise.start(now + offset);
    });
  }

  /** Subtle downward unwind cue on Undo / Reset. */
  public playUndo(): void {
    this.vibrate(5);
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(290, now + 0.065);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.036, now + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.072);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.078);
  }

  /** Tasteful 3-note crystalline harmonic chord when a Challenge is solved. */
  public playSuccess(): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    [523.25, 659.25, 783.99].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const start = now + idx * 0.065;
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(0.045, start + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.28);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.30);
    });
  }

  /** Crisp rising telemetry blip during the hardware benchmark scanner. */
  public playScanTick(progress = 0): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const baseFreq = 580 + Math.max(0, Math.min(1, progress)) * 520;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.12, now + 0.032);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.024, now + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.038);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.044);
  }

  /** Warm, resonant keynote chord when the Closest Real Phone match is revealed. */
  public playReveal(): void {
    this.vibrate([8, 28, 12]);
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    [392.0, 523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const start = now + idx * 0.055;
      osc.type = idx === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(idx === 4 ? 0.035 : 0.042, start + 0.016);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.48);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.52);
    });
  }

  /** Classic Zelda-style 8-note secret discovery chime when Hybrid CAD/Studio is unlocked! */
  public playSecretUnlock(): void {
    this.vibrate([12, 35, 12, 35, 24]);
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Iconic puzzle-solved motif: G5, F#5, D#5, A4, G#4, E5, G#5, C6
    const notes = [783.99, 739.99, 622.25, 440.0, 415.3, 659.25, 830.61, 1046.5];
    const step = 0.095;

    notes.forEach((freq, idx) => {
      const start = now + idx * step;
      const isFinal = idx === notes.length - 1;
      const dur = isFinal ? 0.58 : 0.14;

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(isFinal ? 0.085 : 0.07, start + 0.009);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + dur + 0.02);

      // Subtle crystalline octave harmonic shimmer
      const shimmer = ctx.createOscillator();
      const sGain = ctx.createGain();
      shimmer.type = 'sine';
      shimmer.frequency.setValueAtTime(freq * 2, start);
      sGain.gain.setValueAtTime(0.0001, start);
      sGain.gain.linearRampToValueAtTime(isFinal ? 0.032 : 0.02, start + 0.008);
      sGain.gain.exponentialRampToValueAtTime(0.0001, start + dur * 0.85);

      shimmer.connect(sGain);
      sGain.connect(ctx.destination);
      shimmer.start(start);
      shimmer.stop(start + dur);
    });
  }
}

export const soundEngine = new SoundEngine();
