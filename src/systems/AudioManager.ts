import { GameSettings } from '../types/game';

type AudioChannel = 'master' | 'ambient' | 'music' | 'effects' | 'dialogue' | 'footsteps';

/**
 * Procedural Web Audio API sound engine with separate mixing channels,
 * ambient drones, haunted music box, Giant heavy footsteps, heartbeat tension,
 * locker doors, doll whispers, puzzle feedback, and ending chords.
 */
class AudioManagerImpl {
  private ctx: AudioContext | null = null;
  private channels: Record<AudioChannel, GainNode | null> = {
    master: null,
    ambient: null,
    music: null,
    effects: null,
    dialogue: null,
    footsteps: null,
  };
  private unlocked = false;
  private muted = false;
  private ambientStarted = false;
  private musicBoxTimer: number | null = null;
  private currentSettings = {
    masterVolume: 0.78,
    musicVolume: 0.55,
    effectsVolume: 0.85,
    ambientVolume: 0.65,
    muted: false,
  };

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();

      const master = this.ctx.createGain();
      master.connect(this.ctx.destination);
      this.channels.master = master;

      const subChannels: AudioChannel[] = ['ambient', 'music', 'effects', 'dialogue', 'footsteps'];
      for (const name of subChannels) {
        const gain = this.ctx.createGain();
        gain.connect(master);
        this.channels[name] = gain;
      }
      this.applyVolumes();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public unlock(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.unlocked = true;
    if (!this.ambientStarted) {
      this.startAmbientBed();
      this.startMusicBoxLoop();
    }
  }

  public syncSettings(
    settings: Pick<GameSettings, 'masterVolume' | 'musicVolume' | 'effectsVolume' | 'ambientVolume' | 'muted'>
  ): void {
    this.currentSettings = {
      masterVolume: settings.masterVolume,
      musicVolume: settings.musicVolume,
      effectsVolume: settings.effectsVolume,
      ambientVolume: settings.ambientVolume,
      muted: settings.muted,
    };
    this.muted = settings.muted;
    this.applyVolumes();
  }

  private applyVolumes(): void {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const { masterVolume, musicVolume, effectsVolume, ambientVolume, muted } = this.currentSettings;
    this.channels.master?.gain.setTargetAtTime(muted ? 0 : masterVolume, now, 0.05);
    this.channels.ambient?.gain.setTargetAtTime(ambientVolume, now, 0.15);
    this.channels.music?.gain.setTargetAtTime(musicVolume * 0.45, now, 0.25);
    this.channels.effects?.gain.setTargetAtTime(effectsVolume, now, 0.04);
    this.channels.footsteps?.gain.setTargetAtTime(effectsVolume * 0.72, now, 0.04);
    this.channels.dialogue?.gain.setTargetAtTime(effectsVolume, now, 0.05);
  }

  public fadeMusic(targetGain: number, durationSec = 1.2): void {
    if (!this.ctx || !this.channels.music) return;
    this.channels.music.gain.setTargetAtTime(
      targetGain * this.currentSettings.musicVolume,
      this.ctx.currentTime,
      Math.max(0.08, durationSec / 3)
    );
  }

  public setMuffled(muffled: boolean): void {
    if (!this.ctx || !this.channels.ambient) return;
    this.channels.ambient.gain.setTargetAtTime(
      muffled ? this.currentSettings.ambientVolume * 0.4 : this.currentSettings.ambientVolume,
      this.ctx.currentTime,
      0.2
    );
  }

  private startAmbientBed(): void {
    const ctx = this.ctx;
    const dest = this.channels.ambient;
    if (!ctx || !dest || this.ambientStarted) return;
    this.ambientStarted = true;

    const osc1 = ctx.createOscillator();
    osc1.type = 'sine';
    osc1.frequency.value = 48;
    const g1 = ctx.createGain();
    g1.gain.value = 0.08;
    osc1.connect(g1);
    g1.connect(dest);
    osc1.start();

    const osc2 = ctx.createOscillator();
    osc2.type = 'triangle';
    osc2.frequency.value = 72.4;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 140;
    const g2 = ctx.createGain();
    g2.gain.value = 0.035;
    osc2.connect(lp);
    lp.connect(g2);
    g2.connect(dest);
    osc2.start();

    const bufSize = ctx.sampleRate * 3;
    const buffer = ctx.createBuffer(1, bufSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < bufSize; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.02 * white) / 1.02;
      data[i] = last * 1.4;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 260;
    filter.Q.value = 0.9;

    const nGain = ctx.createGain();
    nGain.gain.value = 0.055;
    noise.connect(filter);
    filter.connect(nGain);
    nGain.connect(dest);
    noise.start();
  }

  private startMusicBoxLoop(): void {
    if (this.musicBoxTimer !== null) return;
    const motif = [440, 523.25, 493.88, 392.0, 440, 659.25, 587.33, 493.88];
    let step = 0;

    const playNote = () => {
      if (!this.ctx || !this.channels.music || this.muted || this.ctx.state !== 'running') return;
      const freq = motif[step % motif.length];
      step++;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq * (step % 3 === 0 ? 0.994 : 1.0), now);

      const overtone = this.ctx.createOscillator();
      overtone.type = 'triangle';
      overtone.frequency.setValueAtTime(freq * 2.002, now);

      const env = this.ctx.createGain();
      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(0.085, now + 0.012);
      env.gain.exponentialRampToValueAtTime(0.0001, now + 2.4);

      const otGain = this.ctx.createGain();
      otGain.gain.value = 0.14;

      osc.connect(env);
      overtone.connect(otGain);
      otGain.connect(env);
      env.connect(this.channels.music);

      osc.start(now);
      overtone.start(now);
      osc.stop(now + 2.5);
      overtone.stop(now + 2.5);
    };

    this.musicBoxTimer = window.setInterval(playNote, 2400);
  }

  public playTone(freq: number, duration = 0.45, type: OscillatorType = 'sine', gainVal = 0.14): void {
    const ctx = this.ensureContext();
    const dest = this.channels.effects;
    if (!ctx || !dest) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(gainVal, now + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(g);
    g.connect(dest);
    osc.start(now);
    osc.stop(now + duration + 0.04);
  }

  public playUiHover(): void {
    if (!this.unlocked) return;
    this.playTone(580, 0.045, 'sine', 0.035);
  }

  public playUiClick(): void {
    const ctx = this.ensureContext();
    const dest = this.channels.effects;
    if (!ctx || !dest) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(340, now);
    osc.frequency.exponentialRampToValueAtTime(160, now + 0.07);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.11, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.08);
    osc.connect(g);
    g.connect(dest);
    osc.start(now);
    osc.stop(now + 0.09);
  }

  public playFootstep(running = false, crouching = false): void {
    const ctx = this.ctx;
    const dest = this.channels.footsteps;
    if (!ctx || !dest || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    const bufLen = Math.floor(ctx.sampleRate * 0.09);
    const buffer = ctx.createBuffer(1, bufLen, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufLen; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufLen * 0.25));
    }
    const src = ctx.createBufferSource();
    src.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = running ? 560 : crouching ? 250 : 390;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(running ? 0.22 : crouching ? 0.07 : 0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(dest);
    src.start(now);
  }

  /** Heavy booming footsteps for THE GIANT attenuated by distance */
  public playGiantStep(distance: number): void {
    const ctx = this.ctx;
    const dest = this.channels.effects;
    if (!ctx || !dest || ctx.state !== 'running') return;
    const atten = Math.max(0, 1 - distance / 18);
    if (atten < 0.04) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(88, now);
    osc.frequency.exponentialRampToValueAtTime(28, now + 0.22);
    const g = ctx.createGain();
    g.gain.setValueAtTime(atten * 0.34, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.26);
    osc.connect(g);
    g.connect(dest);
    osc.start(now);
    osc.stop(now + 0.28);
  }

  public playHeartbeat(intensity: number): void {
    if (intensity < 0.25) return;
    const ctx = this.ctx;
    const dest = this.channels.effects;
    if (!ctx || !dest || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    const beats = [0, 0.22];
    beats.forEach((offset, idx) => {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(idx === 0 ? 58 : 49, now + offset);
      osc.frequency.exponentialRampToValueAtTime(28, now + offset + 0.14);
      const g = ctx.createGain();
      g.gain.setValueAtTime(intensity * (idx === 0 ? 0.24 : 0.16), now + offset);
      g.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.18);
      osc.connect(g);
      g.connect(dest);
      osc.start(now + offset);
      osc.stop(now + offset + 0.2);
    });
  }

  public playHorrorSting(): void {
    const ctx = this.ensureContext();
    const dest = this.channels.effects;
    if (!ctx || !dest) return;
    const now = ctx.currentTime;
    [92.5, 98.0, 146.8].forEach((f) => {
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(f, now);
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(420, now);
      lp.frequency.exponentialRampToValueAtTime(120, now + 1.8);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.08, now + 0.08);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 1.9);
      osc.connect(lp);
      lp.connect(g);
      g.connect(dest);
      osc.start(now);
      osc.stop(now + 2.0);
    });
  }

  public playDollChime(): void {
    this.playTone(659.25, 0.25, 'sine', 0.08);
    window.setTimeout(() => this.playTone(880, 0.35, 'triangle', 0.07), 90);
  }

  public playPuzzleSolved(): void {
    [440, 554.37, 659.25, 880].forEach((f, i) => {
      window.setTimeout(() => this.playTone(f, 0.42, 'sine', 0.11), i * 85);
    });
  }

  public playPuzzleError(): void {
    this.playTone(150, 0.22, 'sawtooth', 0.08);
    window.setTimeout(() => this.playTone(125, 0.28, 'sawtooth', 0.08), 110);
  }

  public playLocker(entering: boolean): void {
    this.playTone(entering ? 240 : 320, 0.16, 'square', 0.06);
    window.setTimeout(() => this.playTone(entering ? 110 : 180, 0.22, 'triangle', 0.09), 65);
  }

  public playFlashlightClick(on: boolean): void {
    const ctx = this.ensureContext();
    const dest = this.channels.effects;
    if (!ctx || !dest) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'square';
    osc.frequency.setValueAtTime(on ? 1400 : 1050, now);
    osc.frequency.exponentialRampToValueAtTime(on ? 620 : 420, now + 0.028);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.09, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.032);
    osc.connect(g);
    g.connect(dest);
    osc.start(now);
    osc.stop(now + 0.035);
  }

  public playDoorOpen(opening: boolean): void {
    const ctx = this.ensureContext();
    const dest = this.channels.effects;
    if (!ctx || !dest) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(opening ? 140 : 195, now);
    osc.frequency.linearRampToValueAtTime(opening ? 225 : 115, now + 0.28);
    osc.frequency.linearRampToValueAtTime(opening ? 170 : 95, now + 0.45);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 380;
    bp.Q.value = 5;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.08, now + 0.08);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.5);
    osc.connect(bp);
    bp.connect(g);
    g.connect(dest);
    osc.start(now);
    osc.stop(now + 0.55);
  }

  public playDoorLocked(): void {
    const ctx = this.ensureContext();
    const dest = this.channels.effects;
    if (!ctx || !dest) return;
    const now = ctx.currentTime;
    for (let i = 0; i < 2; i++) {
      const t = now + i * 0.1;
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(160 - i * 25, t);
      osc.frequency.exponentialRampToValueAtTime(75, t + 0.06);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.18, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.07);
      osc.connect(g);
      g.connect(dest);
      osc.start(t);
      osc.stop(t + 0.08);
    }
  }

  public playPickup(): void {
    const ctx = this.ensureContext();
    const dest = this.channels.effects;
    if (!ctx || !dest) return;
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99].forEach((f, idx) => {
      const t = now + idx * 0.065;
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, t);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.11, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.35);
      osc.connect(g);
      g.connect(dest);
      osc.start(t);
      osc.stop(t + 0.36);
    });
  }

  public playSwitchClick(): void {
    this.playTone(820, 0.04, 'square', 0.075);
  }

  public playPaperRustle(): void {
    const ctx = this.ensureContext();
    const dest = this.channels.effects;
    if (!ctx || !dest) return;
    const now = ctx.currentTime;
    const bufLen = Math.floor(ctx.sampleRate * 0.16);
    const buffer = ctx.createBuffer(1, bufLen, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufLen; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.sin((i / bufLen) * Math.PI);
    }
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 1800;
    const g = ctx.createGain();
    g.gain.value = 0.08;
    src.connect(hp);
    hp.connect(g);
    g.connect(dest);
    src.start(now);
  }

  public playIntroSting(): void {
    const ctx = this.ensureContext();
    const dest = this.channels.music;
    if (!ctx || !dest) return;
    const now = ctx.currentTime;
    [110, 130.81, 164.81, 207.65].forEach((f) => {
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(f, now);
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(220, now);
      lp.frequency.linearRampToValueAtTime(520, now + 2.5);
      lp.frequency.exponentialRampToValueAtTime(160, now + 6.5);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.045, now + 1.8);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 6.8);
      osc.connect(lp);
      lp.connect(g);
      g.connect(dest);
      osc.start(now);
      osc.stop(now + 7.0);
    });
  }

  public playEndingChord(kind: 'escape' | 'truth' | 'secret'): void {
    const notes =
      kind === 'secret'
        ? [261.63, 329.63, 392.0, 523.25]
        : kind === 'truth'
          ? [220, 261.63, 329.63, 440]
          : [196, 233.08, 293.66];
    notes.forEach((f, idx) => {
      window.setTimeout(() => this.playTone(f, 2.8, 'triangle', 0.08), idx * 140);
    });
  }

  /** Sudden loud horror jumpscare screech + sub slam + white noise burst */
  public playJumpscareScreech(heavy = false): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    const dest = this.channels.effects;
    if (!ctx || !dest) return;
    const now = ctx.currentTime;

    // 1. Sub bass impact slam
    const sub = ctx.createOscillator();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(heavy ? 120 : 95, now);
    sub.frequency.exponentialRampToValueAtTime(24, now + (heavy ? 0.8 : 0.5));
    const subGain = ctx.createGain();
    subGain.gain.setValueAtTime(heavy ? 0.65 : 0.45, now);
    subGain.gain.exponentialRampToValueAtTime(0.0001, now + (heavy ? 0.85 : 0.55));
    sub.connect(subGain);
    subGain.connect(dest);
    sub.start(now);
    sub.stop(now + 0.9);

    // 2. Dissonant shrieking saw chord
    const freqs = heavy ? [466.16, 493.88, 698.46, 987.77] : [392.0, 415.3, 622.25];
    freqs.forEach((f, i) => {
      const osc = ctx.createOscillator();
      osc.type = i % 2 === 0 ? 'sawtooth' : 'square';
      osc.frequency.setValueAtTime(f, now);
      osc.frequency.exponentialRampToValueAtTime(f * (i % 2 === 0 ? 0.62 : 1.18), now + 0.68);
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1400, now);
      bp.Q.value = 1.6;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(heavy ? 0.14 : 0.1, now + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, now + (heavy ? 0.95 : 0.65));
      osc.connect(bp);
      bp.connect(g);
      g.connect(dest);
      osc.start(now);
      osc.stop(now + 1.0);
    });

    // 3. Burst static hiss
    const bufLen = Math.floor(ctx.sampleRate * 0.45);
    const buffer = ctx.createBuffer(1, bufLen, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufLen; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufLen * 0.35));
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 1100;
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(heavy ? 0.28 : 0.18, now);
    nGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.45);
    noise.connect(hp);
    hp.connect(nGain);
    nGain.connect(dest);
    noise.start(now);
  }

  public playChallengeSuccess(): void {
    this.playTone(523.25, 0.25, 'sine', 0.1);
    window.setTimeout(() => this.playTone(659.25, 0.32, 'sine', 0.11), 90);
    window.setTimeout(() => this.playTone(783.99, 0.42, 'triangle', 0.12), 180);
  }

  /** Heavy electrical power-down blackout boom when a Suzy challenge fails */
  public playPowerOutage(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    const dest = this.channels.effects;
    if (!ctx || !dest) return;
    const now = ctx.currentTime;

    // 1. Breaker metallic clunk
    const clunk = ctx.createOscillator();
    clunk.type = 'square';
    clunk.frequency.setValueAtTime(190, now);
    clunk.frequency.exponentialRampToValueAtTime(42, now + 0.12);
    const cg = ctx.createGain();
    cg.gain.setValueAtTime(0.32, now);
    cg.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
    clunk.connect(cg);
    cg.connect(dest);
    clunk.start(now);
    clunk.stop(now + 0.15);

    // 2. Long descending power-down hum
    const hum = ctx.createOscillator();
    hum.type = 'sawtooth';
    hum.frequency.setValueAtTime(165, now);
    hum.frequency.exponentialRampToValueAtTime(24, now + 1.65);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(520, now);
    lp.frequency.exponentialRampToValueAtTime(90, now + 1.65);
    const hg = ctx.createGain();
    hg.gain.setValueAtTime(0.22, now);
    hg.gain.exponentialRampToValueAtTime(0.0001, now + 1.75);
    hum.connect(lp);
    lp.connect(hg);
    hg.connect(dest);
    hum.start(now);
    hum.stop(now + 1.8);

    // 3. Eerie low breathing noise fade in darkness
    const bufLen = Math.floor(ctx.sampleRate * 1.9);
    const buffer = ctx.createBuffer(1, bufLen, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufLen; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.sin((i / bufLen) * Math.PI);
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 340;
    bp.Q.value = 1.4;
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.08, now);
    ng.gain.exponentialRampToValueAtTime(0.0001, now + 1.9);
    noise.connect(bp);
    bp.connect(ng);
    ng.connect(dest);
    noise.start(now);
  }

  /** Speaks eerie Uzbek lines using browser SpeechSynthesis when available */
  public speakUzbek(text: string, options?: { pitch?: number; rate?: number; urgent?: boolean }): void {
    if (this.muted || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      const synth = window.speechSynthesis;
      if (options?.urgent) synth.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = 'uz-UZ';
      const voices = synth.getVoices();
      const preferred =
        voices.find((v) => v.lang.toLowerCase().startsWith('uz')) ||
        voices.find((v) => v.lang.toLowerCase().startsWith('tr')) ||
        voices.find((v) => v.lang.toLowerCase().startsWith('ru')) ||
        voices[0];
      if (preferred) utter.voice = preferred;
      utter.pitch = options?.pitch ?? 0.62;
      utter.rate = options?.rate ?? 0.9;
      utter.volume = Math.max(0.2, Math.min(1, this.currentSettings.masterVolume * this.currentSettings.effectsVolume));
      synth.speak(utter);
    } catch {
      // Speech synthesis may be blocked in headless frames
    }
  }

  public dispose(): void {
    if (this.musicBoxTimer !== null) {
      window.clearInterval(this.musicBoxTimer);
      this.musicBoxTimer = null;
    }
    try {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    } catch {
      // ignore
    }
    this.ctx?.close().catch(() => {});
    this.ctx = null;
    this.ambientStarted = false;
  }
}

export const AudioManager = new AudioManagerImpl();
