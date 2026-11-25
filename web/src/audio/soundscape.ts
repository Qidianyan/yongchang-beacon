import type { AudioEvent } from '../core/types';

// Chinese Pentatonic Scale (D Gong / 宫商角徵羽: D4, E4, F#4? No, pure D-E-G-A-B-D5-E5!)
const PENTATONIC_HZ = [293.66, 329.63, 392.0, 440.0, 493.88, 587.33, 659.25];

export class Soundscape {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private surfGain: GainNode | null = null;
  private muted = false;
  private unlocked = false;
  private musicTimer = 0;
  private noteStep = 0;

  public unlock(): void {
    if (this.unlocked) {
      if (this.ctx && this.ctx.state === 'suspended' && !this.muted) {
        void this.ctx.resume();
      }
      return;
    }

    const AudioCtor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtor) return;

    try {
      const ctx = new AudioCtor();
      const master = ctx.createGain();
      master.gain.value = this.muted ? 0 : 0.48;
      master.connect(ctx.destination);

      this.ctx = ctx;
      this.masterGain = master;
      this.unlocked = true;
      this.startAmbientSurf();
    } catch {
      // Headless environments without audio output stay silent safely
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.48, this.ctx.currentTime, 0.05);
    }
  }

  public toggleMute(): boolean {
    this.setMuted(!this.muted);
    return this.muted;
  }

  public suspend(): void {
    if (this.ctx && this.ctx.state === 'running') {
      void this.ctx.suspend();
    }
  }

  public tickMusic(dt: number, intensity: number, storm: boolean): void {
    if (!this.ctx || !this.masterGain || this.muted || this.ctx.state !== 'running') return;

    if (this.surfGain) {
      const targetSurf = storm ? 0.16 : 0.085;
      this.surfGain.gain.setTargetAtTime(targetSurf, this.ctx.currentTime, 0.2);
    }

    this.musicTimer -= dt;
    if (this.musicTimer <= 0) {
      const motif = [0, 2, 3, 5, 4, 2, 1, 3];
      const idx = motif[this.noteStep % motif.length];
      const freq = PENTATONIC_HZ[idx] * (intensity > 0.65 && this.noteStep % 4 === 0 ? 0.5 : 1);
      this.playGuqinNote(freq, 1.85, 0.09 + intensity * 0.04);
      this.noteStep += 1;
      this.musicTimer = Math.max(1.25, 2.35 - intensity * 0.75);
    }
  }

  public handleEvent(ev: AudioEvent): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    switch (ev.type) {
      case 'gate_toggle':
        this.playSluiceRumble();
        break;
      case 'beam_mode':
        this.playGuqinNote(587.33, 0.35, 0.12);
        break;
      case 'crossbow_fire':
        this.playCrossbowTwang();
        break;
      case 'enemy_hit':
        this.playPercussiveHit(185, 0.18, 0.22);
        break;
      case 'enemy_sunk':
        this.playPercussiveHit(110, 0.42, 0.3);
        this.playGuqinNote(440, 0.6, 0.12);
        break;
      case 'friendly_saved':
        this.playGuqinNote(440, 0.75, 0.16);
        this.playGuqinNote(587.33, 1.0, 0.16, 0.14);
        break;
      case 'friendly_harmed':
      case 'fortress_hit':
        this.playLowGong(92, 0.75, 0.32);
        break;
      case 'beacon_ignite':
        this.playWarDrum();
        this.playFireFlare();
        break;
      case 'bell_ring':
        this.playBronzeBell();
        break;
      case 'decoy_unmasked':
        this.playBronzeBell(660, 0.55);
        break;
      case 'victory':
        this.playGuqinNote(293.66, 1.1, 0.18, 0);
        this.playGuqinNote(392.0, 1.1, 0.18, 0.18);
        this.playGuqinNote(440.0, 1.2, 0.18, 0.36);
        this.playGuqinNote(587.33, 1.8, 0.22, 0.54);
        break;
      case 'defeat':
        this.playLowGong(110, 1.3, 0.28);
        this.playGuqinNote(293.66, 1.2, 0.14, 0.25);
        break;
    }
  }

  private startAmbientSurf(): void {
    if (!this.ctx || !this.masterGain) return;
    const sampleRate = this.ctx.sampleRate;
    const len = sampleRate * 3;
    const buffer = this.ctx.createBuffer(1, len, sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.03 * white) / 1.03;
      data[i] = last * 3.1;
    }

    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 340;

    const lfo = this.ctx.createOscillator();
    lfo.frequency.value = 0.14;
    const lfoGain = this.ctx.createGain();
    lfoGain.gain.value = 140;
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);
    lfo.start();

    const gain = this.ctx.createGain();
    gain.gain.value = 0.085;
    this.surfGain = gain;

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    src.start();
  }

  private playGuqinNote(freq: number, duration: number, volume: number, delaySec = 0): void {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime + delaySec;

    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    osc1.type = 'triangle';
    osc2.type = 'sine';
    osc1.frequency.setValueAtTime(freq, now);
    osc2.frequency.setValueAtTime(freq * 2, now);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(freq * 3.5, now);
    filter.frequency.exponentialRampToValueAtTime(Math.max(180, freq * 1.1), now + duration);

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(volume, now + 0.015);
    env.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    const overtoneGain = this.ctx.createGain();
    overtoneGain.gain.value = 0.28;

    osc1.connect(filter);
    osc2.connect(overtoneGain);
    overtoneGain.connect(filter);
    filter.connect(env);
    env.connect(this.masterGain);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + duration + 0.04);
    osc2.stop(now + duration + 0.04);
  }

  private playBronzeBell(baseFreq = 415, duration = 1.6): void {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const partials = [1, 2.02, 2.76, 4.18];
    partials.forEach((ratio, i) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(baseFreq * ratio, now);

      const env = this.ctx.createGain();
      const peak = 0.22 / (i + 1);
      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(peak, now + 0.008);
      env.gain.exponentialRampToValueAtTime(0.0001, now + duration / (1 + i * 0.35));

      osc.connect(env);
      env.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + duration + 0.05);
    });
  }

  private playCrossbowTwang(): void {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(340, now);
    osc.frequency.exponentialRampToValueAtTime(105, now + 0.14);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(950, now);

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.24, now);
    env.gain.exponentialRampToValueAtTime(0.001, now + 0.16);

    osc.connect(filter);
    filter.connect(env);
    env.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.18);
  }

  private playSluiceRumble(): void {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(118, now);
    osc.frequency.exponentialRampToValueAtTime(54, now + 0.28);

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.28, now);
    env.gain.exponentialRampToValueAtTime(0.001, now + 0.3);

    osc.connect(env);
    env.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.32);
  }

  private playWarDrum(): void {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    for (let hit = 0; hit < 2; hit++) {
      const start = now + hit * 0.22;
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(132, start);
      osc.frequency.exponentialRampToValueAtTime(46, start + 0.42);

      const env = this.ctx.createGain();
      env.gain.setValueAtTime(0.42, start);
      env.gain.exponentialRampToValueAtTime(0.001, start + 0.48);

      osc.connect(env);
      env.connect(this.masterGain);
      osc.start(start);
      osc.stop(start + 0.5);
    }
  }

  private playFireFlare(): void {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const len = Math.floor(this.ctx.sampleRate * 0.7);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(620, now);
    filter.frequency.linearRampToValueAtTime(1400, now + 0.45);

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.24, now);
    env.gain.exponentialRampToValueAtTime(0.001, now + 0.68);

    src.connect(filter);
    filter.connect(env);
    env.connect(this.masterGain);
    src.start(now);
  }

  private playPercussiveHit(freq: number, dur: number, vol: number): void {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(44, now + dur);

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(vol, now);
    env.gain.exponentialRampToValueAtTime(0.001, now + dur);

    osc.connect(env);
    env.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  private playLowGong(freq: number, dur: number, vol: number): void {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.72, now + dur);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(420, now);

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(vol, now);
    env.gain.exponentialRampToValueAtTime(0.001, now + dur);

    osc.connect(filter);
    filter.connect(env);
    env.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + dur + 0.05);
  }
}
