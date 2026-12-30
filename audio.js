/**
 * Lightweight Web Audio API sound engine for Daily Survival.
 * Generates motorcycle purr, horn, jumps, landings, collisions, and pickups
 * with zero external audio files.
 */
class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.engineOsc = null;
    this.engineSubOsc = null;
    this.engineGain = null;
    this.engineFilter = null;
    this.running = false;
    this.lastHornAt = 0;

    try {
      const saved = localStorage.getItem('daily_survival_muted');
      if (saved === '1') this.muted = true;
    } catch (_) {
      // ignore storage failures
    }
  }

  ensureContext() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    this.ctx = new AudioCtx();
    return this.ctx;
  }

  unlock() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    if (!this.engineOsc) {
      this._setupEngine(ctx);
    }
  }

  _setupEngine(ctx) {
    // Low thumpy single-cylinder Indian commuter bike drone
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 180;
    filter.Q.value = 1.6;

    const gain = ctx.createGain();
    gain.gain.value = 0;

    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.value = 54;

    const sub = ctx.createOscillator();
    sub.type = 'triangle';
    sub.frequency.value = 27;

    osc.connect(filter);
    sub.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    osc.start();
    sub.start();

    this.engineOsc = osc;
    this.engineSubOsc = sub;
    this.engineGain = gain;
    this.engineFilter = filter;
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
    try {
      localStorage.setItem('daily_survival_muted', this.muted ? '1' : '0');
    } catch (_) {}
    if (this.engineGain && this.ctx) {
      this.engineGain.gain.setTargetAtTime(
        this.muted || !this.running ? 0 : 0.045,
        this.ctx.currentTime,
        0.08
      );
    }
  }

  toggleMute() {
    this.setMuted(!this.muted);
    return this.muted;
  }

  updateEngine(active, speedRatio, airborne, throttle) {
    this.running = active;
    if (!this.ctx || !this.engineGain || !this.engineOsc) return;
    const now = this.ctx.currentTime;
    if (!active || this.muted) {
      this.engineGain.gain.setTargetAtTime(0, now, 0.08);
      return;
    }
    const baseFreq = 46 + speedRatio * 48 + (throttle > 0 ? 10 : throttle < 0 ? -6 : 0) + (airborne ? 14 : 0);
    this.engineOsc.frequency.setTargetAtTime(baseFreq, now, 0.06);
    this.engineSubOsc.frequency.setTargetAtTime(baseFreq * 0.5, now, 0.06);
    this.engineFilter.frequency.setTargetAtTime(150 + speedRatio * 180 + (airborne ? 80 : 0), now, 0.07);
    const targetVol = airborne ? 0.032 : 0.046 + (throttle > 0 ? 0.012 : 0);
    this.engineGain.gain.setTargetAtTime(targetVol, now, 0.08);
  }

  playJump() {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(135, now);
    osc.frequency.exponentialRampToValueAtTime(320, now + 0.14);

    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.19);
  }

  playLand() {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(115, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.11);

    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.13);
  }

  playLaneShift() {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(175, now + 0.06);

    gain.gain.setValueAtTime(0.04, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.08);
  }

  playHorn(style = 'bike') {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    if (now - this.lastHornAt < 0.25) return;
    this.lastHornAt = now;

    const pattern = style === 'bus' ? [[0, 0.26, 235, 290]] : [[0, 0.085, 420, 520], [0.12, 0.11, 420, 520]];
    for (const [offset, dur, f1, f2] of pattern) {
      const o1 = ctx.createOscillator();
      const o2 = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      o1.type = 'sawtooth';
      o2.type = 'square';
      o1.frequency.value = f1;
      o2.frequency.value = f2;

      filter.type = 'bandpass';
      filter.frequency.value = style === 'bus' ? 520 : 1050;
      filter.Q.value = 1.4;

      gain.gain.setValueAtTime(0.0001, now + offset);
      gain.gain.linearRampToValueAtTime(style === 'bus' ? 0.08 : 0.055, now + offset + 0.015);
      gain.gain.setValueAtTime(style === 'bus' ? 0.075 : 0.05, now + offset + dur - 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + offset + dur);

      o1.connect(filter);
      o2.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);

      o1.start(now + offset);
      o2.start(now + offset);
      o1.stop(now + offset + dur + 0.02);
      o2.stop(now + offset + dur + 0.02);
    }
  }

  playHit(type) {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Noise crunch burst
    const len = Math.floor(ctx.sampleRate * 0.22);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.055));
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buf;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(type === 'bus' || type === 'auto' ? 1400 : 760, now);
    filter.frequency.exponentialRampToValueAtTime(140, now + 0.22);

    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.24, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);

    noise.connect(filter);
    filter.connect(nGain);
    nGain.connect(ctx.destination);
    noise.start(now);

    // Body thud
    const osc = ctx.createOscillator();
    const oGain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(34, now + 0.19);
    oGain.gain.setValueAtTime(0.18, now);
    oGain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);

    osc.connect(oGain);
    oGain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.21);

    // Cow moo sweep if hit a cow
    if (type === 'cow') {
      const moo = ctx.createOscillator();
      const mFilter = ctx.createBiquadFilter();
      const mGain = ctx.createGain();
      moo.type = 'sawtooth';
      moo.frequency.setValueAtTime(165, now + 0.04);
      moo.frequency.linearRampToValueAtTime(125, now + 0.36);
      mFilter.type = 'bandpass';
      mFilter.frequency.value = 340;
      mFilter.Q.value = 2.6;
      mGain.gain.setValueAtTime(0.001, now + 0.04);
      mGain.gain.linearRampToValueAtTime(0.09, now + 0.09);
      mGain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
      moo.connect(mFilter);
      mFilter.connect(mGain);
      mGain.connect(ctx.destination);
      moo.start(now + 0.04);
      moo.stop(now + 0.44);
    }
  }

  playPickup() {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const t = now + i * 0.055;
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.09, t + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.18);
    });
  }

  playGameOver() {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const freqs = [220, 175, 130];
    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + idx * 0.14;
      osc.frequency.setValueAtTime(f, t);
      osc.frequency.exponentialRampToValueAtTime(f * 0.85, t + 0.28);
      gain.gain.setValueAtTime(0.11, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.34);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.36);
    });
  }
}
