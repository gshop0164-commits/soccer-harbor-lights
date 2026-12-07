// Harbor Lights — sound: rain hush, kicks, whistles, night crowd.
export class NightSounds {
  constructor() { this.ac = null; }

  wake() {
    if (!this.ac) {
      try { this.ac = new (window.AudioContext || window.webkitAudioContext)(); } catch { this.ac = null; }
    }
    if (this.ac && this.ac.state === 'suspended') this.ac.resume();
  }

  blip(freq, dur, type, vol, to) {
    if (!this.ac) return;
    const t = this.ac.currentTime;
    const o = this.ac.createOscillator();
    const g = this.ac.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, t);
    if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
    g.gain.setValueAtTime(vol || 0.2, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g).connect(this.ac.destination);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  thud() { this.blip(150, 0.12, 'triangle', 0.5, 55); }
  tap() { this.blip(230, 0.08, 'triangle', 0.25, 130); }
  peep(long) {
    this.blip(2350, long ? 0.7 : 0.25, 'square', 0.1);
    if (long) setTimeout(() => this.blip(2350, 0.5, 'square', 0.1), 250);
  }

  roar() {
    if (!this.ac) return;
    const dur = 1.6;
    const buf = this.ac.createBuffer(1, this.ac.sampleRate * dur, this.ac.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) * 0.55;
    const src = this.ac.createBufferSource();
    src.buffer = buf;
    const f = this.ac.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = 850;
    const g = this.ac.createGain();
    g.gain.value = 0.5;
    src.connect(f).connect(g).connect(this.ac.destination);
    src.start();
    this.blip(523, 0.5, 'sine', 0.07, 784);
  }
}
