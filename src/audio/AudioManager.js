// AudioManager: all cinematic audio is WebAudio-synthesized at runtime so the
// prototype ships with no copyrighted samples. Each cue is a function that
// schedules a short soundscape at audioCtx.currentTime.
export class AudioManager {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
    this._beds = new Set(); // long-running beds for stop-all
  }

  init() {
    if (this.ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.9;
    this.master.connect(this.ctx.destination);
  }

  async resume() {
    this.init();
    if (this.ctx.state === 'suspended') await this.ctx.resume();
  }

  setMuted(m) {
    this.muted = m;
    if (this.master) this.master.gain.setTargetAtTime(m ? 0.0 : 0.9, this.ctx.currentTime, 0.05);
  }

  _noiseBuffer(dur = 2) {
    const b = this.ctx.createBuffer(1, Math.floor(this.ctx.sampleRate * dur), this.ctx.sampleRate);
    const d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1);
    return b;
  }

  _env(gainNode, t0, { a = 0.01, h = 0.1, r = 0.4, peak = 1 }) {
    const g = gainNode.gain;
    g.cancelScheduledValues(t0);
    g.setValueAtTime(0.0001, t0);
    g.exponentialRampToValueAtTime(peak, t0 + a);
    g.exponentialRampToValueAtTime(peak * 0.7, t0 + a + h);
    g.exponentialRampToValueAtTime(0.0001, t0 + a + h + r);
  }

  cue(name) {
    if (!this.ctx) this.init();
    const t0 = this.ctx.currentTime;
    switch (name) {
      case 'rumble': this._rumbleBed(t0); break;
      case 'thunderFar': this._thunder(t0, 0.5); break;
      case 'thunderMid': this._thunder(t0, 0.9); break;
      case 'windSwell': this._windBed(t0); break;
      case 'dawnPad': this._pad(t0, [220, 330, 440, 660], 5.0, 0.35); break;
      case 'drone': this._pad(t0, [110, 138.6, 165, 196], 6.0, 0.4, 'sawtooth'); break;
      case 'whisper': this._whispers(t0); break;
      case 'impact': this._impact(t0, 1.0); break;
      case 'glassCrack': this._glass(t0); break;
      case 'bigImpact': this._impact(t0, 1.4); this._boom(t0); break;
      case 'revealSwell': this._pad(t0, [196, 293.6, 392, 587], 4.0, 0.5); this._shimmer(t0); break;
      case 'logoChime': this._chime(t0); break;
      case 'shimmer': this._shimmer(t0); break;
    }
  }

  stopAll() {
    for (const n of this._beds) { try { n.stop(); } catch {} }
    this._beds.clear();
  }

  _rumbleBed(t0) {
    const src = this.ctx.createBufferSource();
    src.buffer = this._noiseBuffer(6);
    src.loop = true;
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass'; lp.frequency.value = 80;
    const g = this.ctx.createGain(); g.gain.value = 0.0;
    g.gain.setTargetAtTime(0.4, t0, 1.2);
    src.connect(lp).connect(g).connect(this.master);
    src.start(t0);
    this._beds.add(src);
  }

  _windBed(t0) {
    const src = this.ctx.createBufferSource();
    src.buffer = this._noiseBuffer(8);
    src.loop = true;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass'; bp.frequency.value = 600; bp.Q.value = 0.8;
    const g = this.ctx.createGain(); g.gain.value = 0.0;
    g.gain.setTargetAtTime(0.14, t0 + 0.2, 1.5);
    src.connect(bp).connect(g).connect(this.master);
    src.start(t0);
    this._beds.add(src);
  }

  _thunder(t0, level) {
    const src = this.ctx.createBufferSource();
    src.buffer = this._noiseBuffer(2.2);
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass'; lp.frequency.value = 220;
    const g = this.ctx.createGain(); g.gain.value = 0.0001;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(level, t0 + 0.08);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + 2.0);
    src.connect(lp).connect(g).connect(this.master);
    src.start(t0); src.stop(t0 + 2.1);
  }

  _pad(t0, freqs, dur = 4, peak = 0.4, wave = 'sine') {
    const mix = this.ctx.createGain(); mix.gain.value = 0.0001;
    mix.connect(this.master);
    for (const f of freqs) {
      const o = this.ctx.createOscillator();
      o.type = wave; o.frequency.value = f;
      const g = this.ctx.createGain(); g.gain.value = 0.3;
      o.connect(g).connect(mix);
      o.start(t0); o.stop(t0 + dur + 0.5);
    }
    mix.gain.setValueAtTime(0.0001, t0);
    mix.gain.exponentialRampToValueAtTime(peak, t0 + 1.0);
    mix.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  }

  _whispers(t0) {
    const src = this.ctx.createBufferSource();
    src.buffer = this._noiseBuffer(3);
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass'; bp.frequency.value = 1600; bp.Q.value = 2.4;
    const g = this.ctx.createGain(); g.gain.value = 0.0001;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(0.18, t0 + 0.6);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + 3.0);
    src.connect(bp).connect(g).connect(this.master);
    src.start(t0); src.stop(t0 + 3.1);
  }

  _impact(t0, level) {
    const o = this.ctx.createOscillator();
    o.type = 'sine'; o.frequency.setValueAtTime(140, t0);
    o.frequency.exponentialRampToValueAtTime(30, t0 + 0.6);
    const g = this.ctx.createGain(); g.gain.value = 0.0001;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(level, t0 + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.8);
    o.connect(g).connect(this.master);
    o.start(t0); o.stop(t0 + 0.9);

    // Noise punch
    const n = this.ctx.createBufferSource();
    n.buffer = this._noiseBuffer(0.5);
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass'; lp.frequency.value = 400;
    const ng = this.ctx.createGain(); ng.gain.value = level;
    n.connect(lp).connect(ng).connect(this.master);
    ng.gain.setValueAtTime(level, t0);
    ng.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.5);
    n.start(t0); n.stop(t0 + 0.55);
  }

  _boom(t0) {
    const o = this.ctx.createOscillator();
    o.type = 'sine'; o.frequency.setValueAtTime(60, t0);
    o.frequency.exponentialRampToValueAtTime(20, t0 + 1.8);
    const g = this.ctx.createGain(); g.gain.value = 0.0001;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(0.9, t0 + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + 2.0);
    o.connect(g).connect(this.master);
    o.start(t0); o.stop(t0 + 2.1);
  }

  _glass(t0) {
    // high-frequency shards
    for (let i = 0; i < 5; i++) {
      const o = this.ctx.createOscillator();
      o.type = 'triangle'; o.frequency.value = 1800 + Math.random() * 2400;
      const g = this.ctx.createGain(); g.gain.value = 0.0001;
      g.gain.setValueAtTime(0.0001, t0 + i * 0.02);
      g.gain.exponentialRampToValueAtTime(0.25, t0 + i * 0.02 + 0.005);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + i * 0.02 + 0.25);
      o.connect(g).connect(this.master);
      o.start(t0 + i * 0.02); o.stop(t0 + i * 0.02 + 0.3);
    }
    const n = this.ctx.createBufferSource();
    n.buffer = this._noiseBuffer(0.4);
    const hp = this.ctx.createBiquadFilter();
    hp.type = 'highpass'; hp.frequency.value = 3200;
    const g2 = this.ctx.createGain(); g2.gain.value = 0.0001;
    g2.gain.setValueAtTime(0.0001, t0);
    g2.gain.exponentialRampToValueAtTime(0.25, t0 + 0.01);
    g2.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.3);
    n.connect(hp).connect(g2).connect(this.master);
    n.start(t0); n.stop(t0 + 0.35);
  }

  _shimmer(t0) {
    for (let i = 0; i < 4; i++) {
      const o = this.ctx.createOscillator();
      o.type = 'sine'; o.frequency.value = 880 * (i + 1);
      const g = this.ctx.createGain(); g.gain.value = 0.0001;
      g.gain.setValueAtTime(0.0001, t0 + i * 0.12);
      g.gain.exponentialRampToValueAtTime(0.06, t0 + i * 0.12 + 0.2);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + i * 0.12 + 2.2);
      o.connect(g).connect(this.master);
      o.start(t0 + i * 0.12); o.stop(t0 + i * 0.12 + 2.3);
    }
  }

  _chime(t0) {
    const notes = [392, 587.3, 783.9, 1174.6];
    notes.forEach((f, i) => {
      const o = this.ctx.createOscillator();
      o.type = 'sine'; o.frequency.value = f;
      const g = this.ctx.createGain(); g.gain.value = 0.0001;
      const ts = t0 + i * 0.16;
      g.gain.setValueAtTime(0.0001, ts);
      g.gain.exponentialRampToValueAtTime(0.22, ts + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, ts + 1.8);
      o.connect(g).connect(this.master);
      o.start(ts); o.stop(ts + 1.9);
    });
  }
}
