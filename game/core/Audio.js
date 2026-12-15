// Procedural audio. No external samples; everything is synthesised in the browser.

export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.noiseBuffer = null;
    this.muted = false;
    this.volume = 0.65;
    this.ambient = null;
    this.heartbeatTimer = 0;
    this.lastHeartbeat = 0;
  }

  async init() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') await this.ctx.resume();
      return;
    }
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;
    this.ctx = new AudioContextClass();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : this.volume;
    this.master.connect(this.ctx.destination);
    this.noiseBuffer = this.createNoiseBuffer(1.2);
    this.startAmbient();
  }

  async resume() {
    if (!this.ctx) await this.init();
    if (this.ctx && this.ctx.state === 'suspended') await this.ctx.resume();
  }

  // Called from the first user gesture so the browser unlocks the audio context.
  async unlock() {
    await this.resume();
  }

  setVolume(value) {
    this.volume = clamp(Number(value) || 0, 0, 1);
    if (this.master) this.master.gain.setTargetAtTime(this.muted ? 0 : this.volume, this.ctx.currentTime, 0.05);
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
    if (this.master) this.master.gain.setTargetAtTime(this.muted ? 0 : this.volume, this.ctx.currentTime, 0.05);
  }

  createNoiseBuffer(seconds) {
    const length = Math.floor(this.ctx.sampleRate * seconds);
    const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;
    return buffer;
  }

  startAmbient() {
    if (!this.ctx || this.ambient) return;
    const gain = this.ctx.createGain();
    gain.gain.value = 0.035;
    gain.connect(this.master);
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 220;
    filter.connect(gain);

    const oscA = this.ctx.createOscillator();
    const oscB = this.ctx.createOscillator();
    oscA.type = 'sine';
    oscB.type = 'triangle';
    oscA.frequency.value = 55;
    oscB.frequency.value = 82.5;
    oscA.connect(filter);
    oscB.connect(filter);
    oscA.start();
    oscB.start();
    this.ambient = { gain, oscA, oscB, filter };
  }

  stopAmbient() {
    if (!this.ambient) return;
    try {
      this.ambient.oscA.stop();
      this.ambient.oscB.stop();
      this.ambient.gain.disconnect();
    } catch {
      /* already stopped */
    }
    this.ambient = null;
  }

  noiseBurst({ duration = 0.25, frequency = 800, q = 1, gain = 0.2, type = 'bandpass' }) {
    if (!this.ctx || this.muted || !this.noiseBuffer) return;
    const source = this.ctx.createBufferSource();
    source.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = frequency;
    filter.Q.value = q;
    const envelope = this.ctx.createGain();
    const now = this.ctx.currentTime;
    envelope.gain.setValueAtTime(gain, now);
    envelope.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    source.connect(filter);
    filter.connect(envelope);
    envelope.connect(this.master);
    source.start(now);
    source.stop(now + duration);
  }

  oscillator({ type = 'sine', frequency = 220, endFrequency = frequency, duration = 0.2, gain = 0.15, delay = 0 }) {
    if (!this.ctx || this.muted || !this.master) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const envelope = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(frequency, now);
    if (endFrequency !== frequency) osc.frequency.exponentialRampToValueAtTime(Math.max(1, endFrequency), now + duration);
    envelope.gain.setValueAtTime(0.0001, now);
    envelope.gain.exponentialRampToValueAtTime(gain, now + 0.01);
    envelope.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(envelope);
    envelope.connect(this.master);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  footstep() {
    this.noiseBurst({ duration: 0.09, frequency: 520 + Math.random() * 180, q: 1.4, gain: 0.055 });
  }

  door() {
    this.oscillator({ type: 'sawtooth', frequency: 180, endFrequency: 95, duration: 0.55, gain: 0.045 });
    this.noiseBurst({ duration: 0.4, frequency: 420, q: 2, gain: 0.035 });
  }

  pickup() {
    this.oscillator({ type: 'triangle', frequency: 620, endFrequency: 980, duration: 0.09, gain: 0.07 });
  }

  drop() {
    this.noiseBurst({ duration: 0.16, frequency: 180, q: 1, gain: 0.08 });
  }

  hit() {
    this.oscillator({ type: 'sawtooth', frequency: 150, endFrequency: 55, duration: 0.35, gain: 0.16 });
    this.noiseBurst({ duration: 0.25, frequency: 90, q: 0.8, gain: 0.12 });
  }

  growl() {
    this.noiseBurst({ duration: 0.55, frequency: 120, q: 2.2, gain: 0.12 });
  }

  heartbeat() {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    this.oscillator({ type: 'sine', frequency: 58, endFrequency: 44, duration: 0.16, gain: 0.09 });
    this.oscillator({ type: 'sine', frequency: 52, endFrequency: 42, duration: 0.18, gain: 0.06, delay: 0.2 });
  }

  scare() {
    this.oscillator({ type: 'sawtooth', frequency: 180, endFrequency: 1400, duration: 0.6, gain: 0.08 });
    this.noiseBurst({ duration: 0.6, frequency: 2600, q: 0.7, gain: 0.06 });
  }

  drawer() {
    this.oscillator({ type: 'triangle', frequency: 420, endFrequency: 260, duration: 0.22, gain: 0.05 });
  }

  lid() {
    this.noiseBurst({ duration: 0.18, frequency: 700, q: 1.2, gain: 0.05 });
  }

  hide() {
    this.noiseBurst({ duration: 0.25, frequency: 260, q: 1.6, gain: 0.05 });
  }

  leave() {
    this.noiseBurst({ duration: 0.2, frequency: 380, q: 1.4, gain: 0.045 });
  }

  unlock() {
    this.oscillator({ type: 'square', frequency: 520, endFrequency: 780, duration: 0.18, gain: 0.05 });
    this.oscillator({ type: 'square', frequency: 780, endFrequency: 1180, duration: 0.18, gain: 0.04, delay: 0.16 });
  }

  denied() {
    this.oscillator({ type: 'square', frequency: 160, endFrequency: 90, duration: 0.35, gain: 0.08 });
  }

  bottle() {
    this.noiseBurst({ duration: 0.5, frequency: 1800, q: 0.6, gain: 0.09 });
    this.noiseBurst({ duration: 0.3, frequency: 900, q: 1, gain: 0.05, delay: 0.12 });
  }

  toggle(on) {
    this.oscillator({ type: 'square', frequency: on ? 880 : 440, duration: 0.08, gain: 0.05 });
  }

  lose() {
    this.oscillator({ type: 'sawtooth', frequency: 300, endFrequency: 60, duration: 2.2, gain: 0.1 });
  }

  win() {
    [523, 659, 784, 1047].forEach((frequency, index) => {
      this.oscillator({ type: 'triangle', frequency, duration: 0.35, gain: 0.07, delay: index * 0.16 });
    });
  }
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}
