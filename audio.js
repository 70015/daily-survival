/**
 * Lightweight Web Audio API sound engine for Daily Survival.
 * Generates motorcycle engine purr, Indian horns, ambient traffic chirps,
 * jumps, landings, water splashes, crashes, near-miss chimes, warning stings,
 * boss voice blips, and mission completion fanfare with zero external files.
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
    this.lastAmbientAt = 0;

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
    const baseFreq = 46 + speedRatio * 54 + (throttle > 0 ? 11 : throttle < 0 ? -7 : 0) + (airborne ? 16 : 0);
    this.engineOsc.frequency.setTargetAtTime(baseFreq, now, 0.06);
    this.engineSubOsc.frequency.setTargetAtTime(baseFreq * 0.5, now, 0.06);
    this.engineFilter.frequency.setTargetAtTime(145 + speedRatio * 210 + (airborne ? 85 : 0), now, 0.07);
    const targetVol = airborne ? 0.032 : 0.045 + (throttle > 0 ? 0.014 : 0);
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
    osc.frequency.exponentialRampToValueAtTime(340, now + 0.14);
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
    osc.frequency.setValueAtTime(118, now);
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
    if (style !== 'ambient' && now - this.lastHornAt < 0.25) return;
    if (style === 'ambient' && now - this.lastAmbientAt < 3.0) return;
    if (style === 'ambient') this.lastAmbientAt = now;
    else this.lastHornAt = now;

    const patterns = {
      bike: [[0, 0.085, 420, 520], [0.12, 0.11, 420, 520]],
      auto: [[0, 0.1, 360, 445], [0.13, 0.09, 360, 445]],
      bus: [[0, 0.28, 225, 282]],
      truck: [[0, 0.18, 175, 220], [0.22, 0.22, 165, 208]],
      ambient: [[0, 0.11, 340, 415]],
    };
    const pattern = patterns[style] || patterns.bike;
    const vol = style === 'ambient' ? 0.02 : style === 'truck' || style === 'bus' ? 0.072 : 0.05;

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
      filter.frequency.value = style === 'truck' ? 420 : style === 'bus' ? 520 : style === 'ambient' ? 760 : 1050;
      filter.Q.value = 1.5;

      gain.gain.setValueAtTime(0.0001, now + offset);
      gain.gain.linearRampToValueAtTime(vol, now + offset + 0.015);
      gain.gain.setValueAtTime(vol * 0.9, now + offset + dur - 0.02);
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

  playNearMiss() {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(980, now + 0.12);
    gain.gain.setValueAtTime(0.06, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.16);
  }

  playWarning() {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [660, 880].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + i * 0.11;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.065, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.11);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.12);
    });
  }

  playSplash() {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const len = Math.floor(ctx.sampleRate * 0.25);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.09));
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buf;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(980, now);
    filter.frequency.exponentialRampToValueAtTime(420, now + 0.24);
    filter.Q.value = 0.8;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now);
  }

  playHit(type) {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    if (type === 'waterlog') {
      this.playSplash();
      return;
    }

    const isVehicle = type === 'bus' || type === 'auto' || type === 'truck' || type === 'car' || type === 'bike';
    const len = Math.floor(ctx.sampleRate * 0.26);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.06));
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buf;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(isVehicle ? 1600 : 780, now);
    filter.frequency.exponentialRampToValueAtTime(120, now + 0.26);

    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(isVehicle ? 0.28 : 0.22, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);

    noise.connect(filter);
    filter.connect(nGain);
    nGain.connect(ctx.destination);
    noise.start(now);

    const osc = ctx.createOscillator();
    const oGain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(isVehicle ? 155 : 135, now);
    osc.frequency.exponentialRampToValueAtTime(30, now + 0.21);
    oGain.gain.setValueAtTime(0.2, now);
    oGain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);

    osc.connect(oGain);
    oGain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.23);

    if (type === 'cow') {
      const moo = ctx.createOscillator();
      const mFilter = ctx.createBiquadFilter();
      const mGain = ctx.createGain();
      moo.type = 'sawtooth';
      moo.frequency.setValueAtTime(165, now + 0.04);
      moo.frequency.linearRampToValueAtTime(120, now + 0.38);
      mFilter.type = 'bandpass';
      mFilter.frequency.value = 340;
      mFilter.Q.value = 2.6;
      mGain.gain.setValueAtTime(0.001, now + 0.04);
      mGain.gain.linearRampToValueAtTime(0.09, now + 0.09);
      mGain.gain.exponentialRampToValueAtTime(0.001, now + 0.44);
      moo.connect(mFilter);
      mFilter.connect(mGain);
      mGain.connect(ctx.destination);
      moo.start(now + 0.04);
      moo.stop(now + 0.45);
    } else if (type === 'dog') {
      const bark = ctx.createOscillator();
      const bGain = ctx.createGain();
      bark.type = 'square';
      bark.frequency.setValueAtTime(540, now + 0.02);
      bark.frequency.exponentialRampToValueAtTime(240, now + 0.14);
      bGain.gain.setValueAtTime(0.075, now + 0.02);
      bGain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
      bark.connect(bGain);
      bGain.connect(ctx.destination);
      bark.start(now + 0.02);
      bark.stop(now + 0.16);
    }
  }

  playPickup() {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99].forEach((freq, i) => {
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

  playBossScold() {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [190, 230, 170, 215, 145];
    notes.forEach((f, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 500;
      const t = now + i * 0.095;
      osc.frequency.setValueAtTime(f, t);
      osc.frequency.linearRampToValueAtTime(f * 0.88, t + 0.075);
      gain.gain.setValueAtTime(0.05, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.085);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.09);
    });
  }

  playMissionComplete() {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Bright celebratory fanfare
    const melody = [
      [0.0, 0.13, 523.25],   // C5
      [0.13, 0.13, 659.25],  // E5
      [0.26, 0.13, 783.99],  // G5
      [0.40, 0.28, 1046.5],  // C6
      [0.72, 0.12, 783.99],  // G5
      [0.86, 0.42, 1046.5],  // C6
    ];
    for (const [offset, dur, freq] of melody) {
      const osc = ctx.createOscillator();
      const sub = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      sub.type = 'sine';
      osc.frequency.value = freq;
      sub.frequency.value = freq * 0.5;
      const t = now + offset;
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.11, t + 0.018);
      gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
      osc.connect(gain);
      sub.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      sub.start(t);
      osc.stop(t + dur + 0.02);
      sub.stop(t + dur + 0.02);
    }
  }

  playGameOver() {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [220, 175, 130].forEach((f, idx) => {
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
