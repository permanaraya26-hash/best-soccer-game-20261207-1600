// audio.js — every sound is synthesised with WebAudio. No audio files, no network.
export class SoundBank {
  constructor() {
    this.ctx = null;
    this.enabled = true;
  }

  ensure() {
    if (!this.ctx) {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        this.ctx = new AC();
      } catch { this.ctx = null; }
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  }

  tone(freq, dur, type, vol, slideTo) {
    if (!this.ctx || !this.enabled) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    gain.gain.setValueAtTime(vol || 0.12, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  noise(dur, vol, lowpass) {
    if (!this.ctx || !this.enabled) return;
    const t = this.ctx.currentTime;
    const len = Math.floor(this.ctx.sampleRate * dur);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass || 1200;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol || 0.2, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(filter).connect(gain).connect(this.ctx.destination);
    src.start(t);
  }

  click() { this.tone(660, 0.06, 'square', 0.05); }
  kick(power) { this.tone(150 + power * 90, 0.09, 'triangle', 0.16, 60); this.noise(0.05, 0.06, 900); }
  pass() { this.tone(320, 0.07, 'triangle', 0.09, 180); }
  whistle(blasts) {
    for (let i = 0; i < blasts; i++) {
      setTimeout(() => this.tone(2350, 0.28, 'square', 0.07), i * 340);
    }
  }
  goalCheer() {
    this.noise(1.4, 0.28, 2400);
    this.tone(523, 0.5, 'sine', 0.08, 784);
    this.tone(659, 0.5, 'sine', 0.06, 988);
  }
  save() { this.noise(0.35, 0.16, 1600); this.tone(220, 0.15, 'triangle', 0.1, 110); }
}
