export class Sound {
  start() {
    if (this.ctx) return;
    const c = this.ctx = new AudioContext();
    this.master = c.createDynamicsCompressor(); this.master.connect(c.destination);
    const node = (n, dest) => { n.connect(dest); return n; };
    const gain = (dest, v = 0) => { const g = node(c.createGain(), dest); g.gain.value = v; return g; };
    const osc = (type, dest) => { const o = node(c.createOscillator(), dest); o.type = type; o.start(); return o; };
    this.engine = gain(this.master);
    this.tone = node(c.createBiquadFilter(), this.engine);
    const shape = node(c.createWaveShaper(), this.tone);
    shape.curve = Float32Array.from({ length: 256 }, (_, i) => Math.tanh((i / 128 - 1) * 2.5));
    this.rumble = gain(shape, 0.7); // amplitude pulses at half the firing rate
    this.lfo = osc('sine', gain(this.rumble.gain, 0.3));
    this.osc = [['sawtooth', 1, 0.5], ['triangle', 0.5, 0.8], ['sawtooth', 1.01, 0.3], ['sine', 2, 0.2]]
      .map(([type, mul, v]) => ({ o: osc(type, gain(this.rumble, v)), mul }));
    this.buf = c.createBuffer(1, c.sampleRate, c.sampleRate);
    this.buf.getChannelData(0).forEach((_, i, a) => a[i] = Math.random() * 2 - 1);
    const src = c.createBufferSource(); src.buffer = this.buf; src.loop = true; src.start();
    const noise = (freq, q) => { const g = gain(this.master), f = node(c.createBiquadFilter(), g); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q; src.connect(f); return g; };
    this.screech = noise(1100, 4); this.wind = noise(300, 0.4); this.rain = noise(5000, 0.3);
    this.horn = gain(this.master);
    for (const hz of [370, 466]) osc('square', this.horn).frequency.value = hz;
  }
  crash(force) {
    if (!this.ctx) return;
    const c = this.ctx, t = c.currentTime, src = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    src.buffer = this.buf; f.frequency.value = 900;
    g.gain.setValueAtTime(Math.min(force / 10, 0.9), t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
    src.connect(f); f.connect(g); g.connect(this.master); src.start(t); src.stop(t + 0.5);
  }
  update(s) {
    if (!this.ctx) return;
    const set = (p, v, k = 0.06) => p.setTargetAtTime(v, this.ctx.currentTime, k);
    const hz = s.rpm / 45 * s.rate;
    for (const { o, mul } of this.osc) set(o.frequency, hz * mul);
    set(this.lfo.frequency, hz / 4);
    set(this.tone.frequency, 300 + s.rpm * 0.15 + s.throttle * 1200);
    set(this.engine.gain, s.on ? 0.12 + 0.12 * s.throttle : 0);
    set(this.screech.gain, s.sliding && s.speed > 8 ? 0.09 : 0, 0.1);
    set(this.wind.gain, Math.min(s.speed / 160, 0.3));
    set(this.rain.gain, s.rain ? 0.08 : 0);
    set(this.horn.gain, s.horn ? 0.1 : 0);
  }
  mute(v) { if (this.ctx) v ? this.ctx.suspend() : this.ctx.resume(); }
}
