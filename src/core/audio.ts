/**
 * Small procedural audio engine: everything you hear is synthesised at runtime,
 * so the build ships without audio files. Music is a warm four-chord loop with
 * a plucked melody; effects are short shaped noise and sine bursts.
 */

export type SfxName =
  | 'click'
  | 'hover'
  | 'place'
  | 'flip'
  | 'ready'
  | 'ding'
  | 'cash'
  | 'error'
  | 'happy'
  | 'sad'
  | 'levelup'
  | 'whoosh'
  | 'pour'
  | 'burn'
  | 'star'
  | 'serve'
  | 'unlock';

const midi = (n: number) => 440 * Math.pow(2, (n - 69) / 12);

export class AudioEngine {
  ctx: AudioContext | null = null;
  private master!: GainNode;
  private musicBus!: GainNode;
  private sfxBus!: GainNode;
  private noiseBuffer!: AudioBuffer;
  private sizzleGain: GainNode | null = null;
  private sizzleSources = 0;
  private musicTimer: number | null = null;
  private nextNoteTime = 0;
  private step = 0;
  private musicOn = false;
  private musicVolume = 0.5;
  private sfxVolume = 0.7;
  private muted = false;
  private intensity = 1;
  private readonly tempo = 84;
  private readonly progression = [
    [60, 64, 67, 71],
    [57, 60, 64, 67],
    [53, 57, 60, 64],
    [55, 59, 62, 65],
  ];
  private readonly melody = [0, 3, 7, 3, 5, 7, 10, 7, 0, 3, 7, 12, 10, 7, 5, 3];

  init(): void {
    if (this.ctx) return;
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return;
    this.ctx = new Ctor();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.9;
    this.master.connect(this.ctx.destination);
    this.musicBus = this.ctx.createGain();
    this.musicBus.gain.value = this.musicVolume;
    this.musicBus.connect(this.master);
    this.sfxBus = this.ctx.createGain();
    this.sfxBus.gain.value = this.sfxVolume;
    this.sfxBus.connect(this.master);

    const len = Math.floor(this.ctx.sampleRate * 1.2);
    this.noiseBuffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = this.noiseBuffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  }

  resume(): void {
    this.init();
    if (this.ctx && this.ctx.state === 'suspended') void this.ctx.resume();
  }

  setVolumes(music: number, sfx: number, muted: boolean): void {
    this.musicVolume = music;
    this.sfxVolume = sfx;
    this.muted = muted;
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    this.musicBus.gain.setTargetAtTime(muted ? 0 : music, now, 0.08);
    this.sfxBus.gain.setTargetAtTime(muted ? 0 : sfx, now, 0.08);
  }

  setIntensity(v: number): void {
    this.intensity = Math.max(0.6, Math.min(1.8, v));
  }

  startMusic(): void {
    this.init();
    if (!this.ctx || this.musicOn) return;
    this.musicOn = true;
    this.nextNoteTime = this.ctx.currentTime + 0.15;
    this.step = 0;
    this.musicTimer = window.setInterval(() => this.scheduler(), 60);
  }

  stopMusic(): void {
    this.musicOn = false;
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  private scheduler(): void {
    if (!this.ctx || !this.musicOn) return;
    const spb = 60 / (this.tempo * this.intensity);
    const stepDur = spb / 2;
    while (this.nextNoteTime < this.ctx.currentTime + 0.35) {
      this.scheduleStep(this.step, this.nextNoteTime, stepDur);
      this.nextNoteTime += stepDur;
      this.step = (this.step + 1) % 64;
    }
  }

  private scheduleStep(step: number, time: number, stepDur: number): void {
    if (!this.ctx) return;
    const bar = Math.floor(step / 16) % 4;
    const chord = this.progression[bar];
    const beat = step % 16;

    if (beat === 0 || beat === 8) {
      this.pad(chord, time, stepDur * 8);
      this.bass(midi(chord[0] - 24), time, stepDur * 3.4);
    }
    if (beat === 6) this.bass(midi(chord[0] - 12), time, stepDur * 1.6);
    if (beat === 10 && bar % 2 === 1) this.bass(midi(chord[2] - 24), time, stepDur * 1.4);

    if (beat % 2 === 0) {
      const n = this.melody[(step + bar * 3) % this.melody.length];
      if ((step + bar) % 7 !== 0) {
        this.pluck(midi(chord[0] + 12 + n), time, 0.5, 0.12);
      }
    }
    if (beat === 4 || beat === 12) this.shaker(time, 0.05);
    if (beat === 0) this.softKick(time);
  }

  private pad(chord: number[], time: number, dur: number): void {
    if (!this.ctx) return;
    for (const note of chord) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const filt = this.ctx.createBiquadFilter();
      filt.type = 'lowpass';
      filt.frequency.value = 1400;
      osc.type = 'triangle';
      osc.frequency.value = midi(note);
      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.linearRampToValueAtTime(0.055, time + 0.5);
      gain.gain.linearRampToValueAtTime(0.0001, time + dur);
      osc.connect(filt);
      filt.connect(gain);
      gain.connect(this.musicBus);
      osc.start(time);
      osc.stop(time + dur + 0.05);
    }
  }

  private pluck(freq: number, time: number, dur: number, vol: number): void {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(vol, time + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + dur);
    osc.connect(gain);
    gain.connect(this.musicBus);
    osc.start(time);
    osc.stop(time + dur + 0.02);
  }

  private bass(freq: number, time: number, dur: number): void {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(0.11, time + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + dur);
    osc.connect(gain);
    gain.connect(this.musicBus);
    osc.start(time);
    osc.stop(time + dur + 0.05);
  }

  private shaker(time: number, vol: number): void {
    if (!this.ctx) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filt = this.ctx.createBiquadFilter();
    filt.type = 'highpass';
    filt.frequency.value = 6000;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, time);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.09);
    src.connect(filt);
    filt.connect(gain);
    gain.connect(this.musicBus);
    src.start(time);
    src.stop(time + 0.12);
  }

  private softKick(time: number): void {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(110, time);
    osc.frequency.exponentialRampToValueAtTime(48, time + 0.16);
    gain.gain.setValueAtTime(0.13, time);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.2);
    osc.connect(gain);
    gain.connect(this.musicBus);
    osc.start(time);
    osc.stop(time + 0.22);
  }

  private tone(
    freq: number,
    dur: number,
    type: OscillatorType,
    vol: number,
    slideTo?: number,
    delay = 0,
  ): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(vol, t + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain);
    gain.connect(this.sfxBus);
    osc.start(t);
    osc.stop(t + dur + 0.03);
  }

  private noise(dur: number, filterType: BiquadFilterType, freq: number, vol: number, delay = 0): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + delay;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filt = this.ctx.createBiquadFilter();
    filt.type = filterType;
    filt.frequency.value = freq;
    filt.Q.value = 1.1;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(filt);
    filt.connect(gain);
    gain.connect(this.sfxBus);
    src.start(t);
    src.stop(t + dur + 0.02);
  }

  play(name: SfxName): void {
    if (!this.ctx || this.muted) return;
    if (this.ctx.state === 'suspended') void this.ctx.resume();
    switch (name) {
      case 'click':
        this.tone(660, 0.07, 'triangle', 0.14, 520);
        break;
      case 'hover':
        this.tone(880, 0.04, 'sine', 0.05);
        break;
      case 'place':
        this.tone(300, 0.12, 'sine', 0.18, 180);
        this.noise(0.16, 'bandpass', 2200, 0.09);
        break;
      case 'flip':
        this.tone(420, 0.1, 'triangle', 0.13, 640);
        this.noise(0.12, 'highpass', 3000, 0.07);
        break;
      case 'ready':
        this.tone(880, 0.1, 'triangle', 0.13);
        this.tone(1320, 0.12, 'triangle', 0.1, undefined, 0.07);
        break;
      case 'ding':
        this.tone(1568, 0.22, 'sine', 0.16);
        this.tone(2093, 0.18, 'sine', 0.08, undefined, 0.01);
        break;
      case 'cash':
        this.tone(1318, 0.09, 'square', 0.07);
        this.tone(1760, 0.12, 'square', 0.06, undefined, 0.06);
        this.noise(0.14, 'highpass', 5000, 0.05, 0.06);
        break;
      case 'error':
        this.tone(200, 0.18, 'sawtooth', 0.12, 120);
        this.tone(150, 0.2, 'square', 0.06, 90, 0.05);
        break;
      case 'happy':
        this.tone(784, 0.1, 'triangle', 0.12);
        this.tone(988, 0.1, 'triangle', 0.12, undefined, 0.08);
        this.tone(1318, 0.18, 'triangle', 0.12, undefined, 0.16);
        break;
      case 'sad':
        this.tone(392, 0.18, 'sine', 0.12, 300);
        this.tone(262, 0.28, 'sine', 0.1, 200, 0.12);
        break;
      case 'levelup':
        [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.24, 'triangle', 0.13, undefined, i * 0.09));
        break;
      case 'whoosh':
        this.noise(0.3, 'bandpass', 900, 0.1);
        break;
      case 'pour':
        this.noise(0.45, 'bandpass', 1600, 0.07);
        this.tone(520, 0.2, 'sine', 0.05, 700);
        break;
      case 'burn':
        this.noise(0.5, 'lowpass', 700, 0.13);
        this.tone(140, 0.4, 'sawtooth', 0.07, 70);
        break;
      case 'star':
        this.tone(1046, 0.14, 'triangle', 0.11);
        this.tone(1568, 0.2, 'triangle', 0.09, undefined, 0.06);
        break;
      case 'serve':
        this.tone(587, 0.1, 'triangle', 0.12);
        this.tone(880, 0.16, 'triangle', 0.1, undefined, 0.07);
        break;
      case 'unlock':
        [659, 880, 1174].forEach((f, i) => this.tone(f, 0.3, 'sine', 0.12, undefined, i * 0.12));
        break;
    }
  }

  /** Continuous sizzle used while food cooks; gain follows the number of active items. */
  setSizzle(active: boolean): void {
    this.init();
    if (!this.ctx) return;
    if (active) {
      this.sizzleSources += 1;
    } else {
      this.sizzleSources = Math.max(0, this.sizzleSources - 1);
    }
    if (!this.sizzleGain && this.sizzleSources > 0) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      src.loop = true;
      const filt = this.ctx.createBiquadFilter();
      filt.type = 'bandpass';
      filt.frequency.value = 3200;
      filt.Q.value = 0.8;
      const gain = this.ctx.createGain();
      gain.gain.value = 0;
      src.connect(filt);
      filt.connect(gain);
      gain.connect(this.sfxBus);
      src.start();
      this.sizzleGain = gain;
      (this as unknown as { sizzleSrc: AudioBufferSourceNode }).sizzleSrc = src;
    }
    if (this.sizzleGain && this.ctx) {
      const target = this.sizzleSources > 0 && !this.muted ? Math.min(0.09, 0.045 + this.sizzleSources * 0.015) : 0;
      this.sizzleGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.15);
    }
  }

  stopAllSizzle(): void {
    this.sizzleSources = 0;
    if (this.sizzleGain && this.ctx) {
      this.sizzleGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.1);
    }
  }
}

export const audio = new AudioEngine();
