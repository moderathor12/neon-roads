/**
 * Lightweight procedural Web Audio synthesizer for NEON ROADS.
 * Generates:
 * - Warm electric/cruiser engine hum driven by speed
 * - Soft wind ambience driven by speed
 * - Peaceful ambient synth chord pad
 */
class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private engineGain: GainNode | null = null;
  private engineOsc1: OscillatorNode | null = null;
  private engineOsc2: OscillatorNode | null = null;
  private engineFilter: BiquadFilterNode | null = null;
  private windGain: GainNode | null = null;
  private windFilter: BiquadFilterNode | null = null;
  private musicGain: GainNode | null = null;
  private chordTimer: number | null = null;
  private chordIndex = 0;
  private started = false;

  private readonly chords = [
    [130.81, 196.0, 246.94, 293.66], // Cmaj9
    [110.0, 164.81, 196.0, 246.94],  // Am9
    [87.31, 130.81, 164.81, 196.0],  // Fmaj9
    [98.0, 146.83, 196.0, 246.94],   // G6
  ];

  public unlock(): void {
    if (this.started) {
      if (this.ctx && this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return;
    }

    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    this.ctx = ctx;

    const masterGain = ctx.createGain();
    masterGain.gain.value = 0.0001;
    masterGain.connect(ctx.destination);
    this.masterGain = masterGain;

    // 1. Engine hum (dual detuned oscillators through warm lowpass)
    const engineFilter = ctx.createBiquadFilter();
    engineFilter.type = 'lowpass';
    engineFilter.frequency.value = 180;
    engineFilter.Q.value = 1.4;

    const engineGain = ctx.createGain();
    engineGain.gain.value = 0;

    const osc1 = ctx.createOscillator();
    osc1.type = 'triangle';
    osc1.frequency.value = 55;

    const osc2 = ctx.createOscillator();
    osc2.type = 'sawtooth';
    osc2.frequency.value = 110.5;

    const osc2Sub = ctx.createGain();
    osc2Sub.gain.value = 0.16;

    osc1.connect(engineFilter);
    osc2.connect(osc2Sub);
    osc2Sub.connect(engineFilter);
    engineFilter.connect(engineGain);
    engineGain.connect(masterGain);

    osc1.start();
    osc2.start();

    this.engineFilter = engineFilter;
    this.engineGain = engineGain;
    this.engineOsc1 = osc1;
    this.engineOsc2 = osc2;

    // 2. Soft wind ambience (filtered noise buffer)
    const bufferSize = ctx.sampleRate * 2;
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      // Soft pink/brownish noise
      data[i] = (lastOut + 0.03 * white) / 1.03;
      lastOut = data[i];
      data[i] *= 2.5;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuffer;
    noise.loop = true;

    const windFilter = ctx.createBiquadFilter();
    windFilter.type = 'bandpass';
    windFilter.frequency.value = 340;
    windFilter.Q.value = 0.8;

    const windGain = ctx.createGain();
    windGain.gain.value = 0;

    noise.connect(windFilter);
    windFilter.connect(windGain);
    windGain.connect(masterGain);
    noise.start();

    this.windFilter = windFilter;
    this.windGain = windGain;

    // 3. Peaceful ambient music pad
    const musicGain = ctx.createGain();
    musicGain.gain.value = 0;
    musicGain.connect(masterGain);
    this.musicGain = musicGain;

    this.playNextChord();
    this.chordTimer = window.setInterval(() => this.playNextChord(), 6500);

    this.started = true;
  }

  private playNextChord(): void {
    if (!this.ctx || !this.musicGain) return;
    const now = this.ctx.currentTime;
    const freqs = this.chords[this.chordIndex % this.chords.length];
    this.chordIndex++;

    for (const f of freqs) {
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = f;

      const noteGain = this.ctx.createGain();
      noteGain.gain.setValueAtTime(0.0001, now);
      noteGain.gain.linearRampToValueAtTime(0.06, now + 2.1);
      noteGain.gain.linearRampToValueAtTime(0.045, now + 4.8);
      noteGain.gain.exponentialRampToValueAtTime(0.0001, now + 7.2);

      osc.connect(noteGain);
      noteGain.connect(this.musicGain);

      osc.start(now);
      osc.stop(now + 7.4);
    }
  }

  public update(params: {
    active: boolean;
    speedKmh: number;
    muted: boolean;
    masterVolume: number;
    engineVolume: number;
    ambientVolume: number;
    musicVolume: number;
  }): void {
    if (!this.started || !this.ctx || !this.masterGain || !this.engineGain || !this.windGain || !this.musicGain) {
      return;
    }

    const now = this.ctx.currentTime;
    const targetMaster = params.muted ? 0.0001 : Math.max(0.0001, params.masterVolume);
    this.masterGain.gain.setTargetAtTime(targetMaster, now, 0.12);

    const speedRatio = Math.min(1.5, Math.max(0, params.speedKmh / 140));
    const activeGain = params.active ? 1 : 0.25;

    // Engine pitch & volume
    if (this.engineOsc1 && this.engineOsc2 && this.engineFilter) {
      this.engineOsc1.frequency.setTargetAtTime(48 + speedRatio * 74, now, 0.08);
      this.engineOsc2.frequency.setTargetAtTime(96 + speedRatio * 148, now, 0.08);
      this.engineFilter.frequency.setTargetAtTime(160 + speedRatio * 340, now, 0.1);
    }
    this.engineGain.gain.setTargetAtTime(
      params.active ? params.engineVolume * (0.1 + speedRatio * 0.16) : 0,
      now,
      0.15,
    );

    // Wind ambience
    if (this.windFilter) {
      this.windFilter.frequency.setTargetAtTime(260 + speedRatio * 480, now, 0.2);
    }
    this.windGain.gain.setTargetAtTime(
      params.ambientVolume * (0.04 + speedRatio * 0.14) * activeGain,
      now,
      0.2,
    );

    // Music pad
    this.musicGain.gain.setTargetAtTime(params.musicVolume * 0.48, now, 0.35);
  }

  public dispose(): void {
    if (this.chordTimer !== null) {
      window.clearInterval(this.chordTimer);
      this.chordTimer = null;
    }
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
    this.started = false;
  }
}

export const soundEngine = new SoundEngine();
