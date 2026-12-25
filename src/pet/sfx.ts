export type BgmTrack =
  | 'none'
  | 'menu'
  | 'kennel'
  | 'drains'
  | 'vault'
  | 'sanctum';

export type TransitionKind =
  | 'ladderDown'
  | 'ladderUp'
  | 'peekUp'
  | 'secret'
  | 'sanctum';

export interface AudioSettingsSync {
  volumeLevel: number;
  muted: boolean;
  bgmEnabled?: boolean;
  voiceEnabled?: boolean;
}

interface VowelFormant {
  f1: number;
  f2: number;
}

const VOWELS: Record<'a' | 'e' | 'i' | 'o' | 'u', VowelFormant> = {
  a: { f1: 730, f2: 1120 },
  e: { f1: 520, f2: 1840 },
  i: { f1: 310, f2: 2260 },
  o: { f1: 540, f2: 880 },
  u: { f1: 340, f2: 840 },
};

type VowelKey = keyof typeof VOWELS;

interface SyllableSpec {
  vowel: VowelKey;
  pitchMul: number;
  endPitchMul?: number;
  dur: number;
  gap: number;
  gain?: number;
}

interface TrackPattern {
  stepSec: number;
  leadType: OscillatorType;
  bassType: OscillatorType;
  filterHz: number;
  leadVol: number;
  bassVol: number;
  /** MIDI note numbers, null = rest */
  melody: (number | null)[];
  bass: (number | null)[];
  echo?: boolean;
}

const TRACKS: Record<Exclude<BgmTrack, 'none'>, TrackPattern> = {
  // 温暖绘本八音盒华尔兹（F 大调五声，主菜单）
  menu: {
    stepSec: 0.34,
    leadType: 'triangle',
    bassType: 'sine',
    filterHz: 2400,
    leadVol: 0.24,
    bassVol: 0.2,
    melody: [
      65, null, 69, 72, null, 74, 72, null, 69, 65, null, 67,
      69, null, 72, 77, null, 74, 72, null, 69, 67, null, null,
    ],
    bass: [
      41, null, null, 48, null, null, 45, null, null, 48, null, null,
      46, null, null, 53, null, null, 48, null, null, 48, null, null,
    ],
  },
  // 晴朗田园探索曲（C/G 大调五声，Kennel 地面层）
  kennel: {
    stepSec: 0.27,
    leadType: 'triangle',
    bassType: 'sine',
    filterHz: 2600,
    leadVol: 0.22,
    bassVol: 0.18,
    melody: [
      72, null, 74, 76, 79, null, 76, null,
      74, 72, 69, null, 67, null, 72, null,
      76, null, 79, 81, 79, null, 76, 74,
      72, null, 74, 76, 72, null, null, null,
    ],
    bass: [
      48, null, null, null, 55, null, null, null,
      53, null, null, null, 48, null, 55, null,
      57, null, null, null, 52, null, null, null,
      53, null, 55, null, 48, null, null, null,
    ],
  },
  // 地下暗渠水滴回响曲（D 多利亚调式，Drains 排水层）
  drains: {
    stepSec: 0.33,
    leadType: 'sine',
    bassType: 'triangle',
    filterHz: 1850,
    leadVol: 0.24,
    bassVol: 0.17,
    echo: true,
    melody: [
      62, null, null, 65, 69, null, 67, null,
      65, null, 64, null, 62, null, null, null,
      69, null, 72, null, 71, null, 69, 65,
      64, null, null, 62, null, null, null, null,
    ],
    bass: [
      38, null, null, null, 45, null, null, null,
      43, null, null, null, 38, null, null, null,
      41, null, null, null, 43, null, null, null,
      45, null, null, null, 38, null, null, null,
    ],
  },
  // 秘藏石室静谧钟声（A 小调，Vault 隐秘室）
  vault: {
    stepSec: 0.38,
    leadType: 'sine',
    bassType: 'sine',
    filterHz: 2000,
    leadVol: 0.22,
    bassVol: 0.18,
    echo: true,
    melody: [
      69, null, 72, null, 76, null, 75, null,
      72, null, null, 69, 64, null, null, null,
      69, null, 72, 76, 79, null, 76, null,
      74, null, 72, null, 69, null, null, null,
    ],
    bass: [
      45, null, null, null, 52, null, null, null,
      48, null, null, null, 45, null, null, null,
      41, null, null, null, 48, null, null, null,
      43, null, null, null, 45, null, null, null,
    ],
  },
  // 翡翠圣殿圣洁和声（F 利底亚调式，Sanctum 圣殿层）
  sanctum: {
    stepSec: 0.31,
    leadType: 'triangle',
    bassType: 'sine',
    filterHz: 2800,
    leadVol: 0.23,
    bassVol: 0.19,
    echo: true,
    melody: [
      77, null, 79, null, 81, 83, 84, null,
      81, null, 79, null, 77, null, null, null,
      72, null, 77, null, 79, 81, 79, null,
      76, null, 74, null, 72, null, null, null,
    ],
    bass: [
      53, null, null, null, 60, null, null, null,
      55, null, null, null, 53, null, null, null,
      57, null, null, null, 55, null, null, null,
      52, null, null, null, 53, null, null, null,
    ],
  },
};

function midiToHz(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

class SoundEngine {
  private ctx: AudioContext | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private masterGain: GainNode | null = null;
  private bgmGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private voiceGain: GainNode | null = null;

  public muted = false;
  /** 0..9（三进制音量档位，默认 6） */
  public volumeLevel = 6;
  public bgmEnabled = true;
  public voiceEnabled = true;

  private currentTrack: BgmTrack = 'none';
  private bgmTimer: number | null = null;
  private bgmFadeTimer: number | null = null;
  private bgmStep = 0;
  private nextNoteTime = 0;
  private unlockBound = false;
  private stepNoiseBuf: AudioBuffer | null = null;
  private longNoiseBuf: AudioBuffer | null = null;

  private get masterLevel(): number {
    if (this.muted || this.volumeLevel <= 0) return 0;
    return this.volumeLevel / 9;
  }

  private ensureGraph(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      const ctx = new AudioCtx();
      this.ctx = ctx;

      this.compressor = ctx.createDynamicsCompressor();
      this.compressor.threshold.setValueAtTime(-14, ctx.currentTime);
      this.compressor.knee.setValueAtTime(18, ctx.currentTime);
      this.compressor.ratio.setValueAtTime(4, ctx.currentTime);
      this.compressor.attack.setValueAtTime(0.005, ctx.currentTime);
      this.compressor.release.setValueAtTime(0.12, ctx.currentTime);

      this.masterGain = ctx.createGain();
      this.bgmGain = ctx.createGain();
      this.sfxGain = ctx.createGain();
      this.voiceGain = ctx.createGain();

      this.bgmGain.connect(this.masterGain);
      this.sfxGain.connect(this.masterGain);
      this.voiceGain.connect(this.masterGain);
      this.masterGain.connect(this.compressor);
      this.compressor.connect(ctx.destination);

      this.applyGains(true);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx
        .resume()
        .then(() => {
          this.applyGains(true);
          if (
            this.currentTrack !== 'none' &&
            this.bgmEnabled &&
            !this.muted &&
            this.volumeLevel > 0
          ) {
            this.startBgmLoop();
          }
        })
        .catch(() => {});
    }
    return this.ctx;
  }

  private withPlayableContext(fn: (ctx: AudioContext) => void): void {
    if (this.muted || this.volumeLevel <= 0) return;
    const ctx = this.ensureGraph();
    if (!ctx) return;
    if (ctx.state === 'running') {
      fn(ctx);
    } else {
      ctx
        .resume()
        .then(() => {
          if (!this.muted && this.volumeLevel > 0 && ctx.state === 'running') {
            fn(ctx);
          }
        })
        .catch(() => {});
    }
  }

  private applyGains(immediate = false): void {
    if (!this.ctx || !this.masterGain || !this.bgmGain || !this.voiceGain || !this.sfxGain) {
      return;
    }
    const now = this.ctx.currentTime;
    const master = this.masterLevel;
    const bgm = this.bgmEnabled ? 1 : 0;
    const voice = this.voiceEnabled ? 1 : 0;

    if (immediate) {
      this.masterGain.gain.cancelScheduledValues(now);
      this.bgmGain.gain.cancelScheduledValues(now);
      this.voiceGain.gain.cancelScheduledValues(now);
      this.sfxGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setValueAtTime(master, now);
      this.bgmGain.gain.setValueAtTime(bgm, now);
      this.voiceGain.gain.setValueAtTime(voice, now);
      this.sfxGain.gain.setValueAtTime(1, now);
    } else {
      this.masterGain.gain.setTargetAtTime(master, now, 0.03);
      if (this.bgmFadeTimer === null) {
        this.bgmGain.gain.setTargetAtTime(bgm, now, 0.05);
      }
      this.voiceGain.gain.setTargetAtTime(voice, now, 0.03);
    }
  }

  /** 在首次用户交互时解锁 Web Audio 并启动已排队的背景音乐 */
  bindAutoUnlock(): void {
    if (this.unlockBound || typeof window === 'undefined') return;
    this.unlockBound = true;
    const events = ['pointerdown', 'mousedown', 'touchstart', 'click', 'keydown'] as const;
    const onGesture = () => {
      const ctx = this.ensureGraph();
      if (!ctx) return;
      const startIfReady = () => {
        if (
          ctx.state === 'running' &&
          this.currentTrack !== 'none' &&
          this.bgmEnabled &&
          !this.muted &&
          this.volumeLevel > 0
        ) {
          this.startBgmLoop();
        }
        if (ctx.state === 'running') {
          for (const ev of events) {
            window.removeEventListener(ev, onGesture, true);
          }
          this.unlockBound = false;
        }
      };
      if (ctx.state === 'running') {
        startIfReady();
      } else {
        ctx.resume().then(startIfReady).catch(() => {});
      }
    };
    for (const ev of events) {
      window.addEventListener(ev, onGesture, true);
    }
  }

  sync(
    volumeLevel: number,
    muted: boolean,
    bgmEnabled = this.bgmEnabled,
    voiceEnabled = this.voiceEnabled,
  ): void {
    this.volumeLevel = Math.max(0, Math.min(9, Math.round(volumeLevel)));
    this.muted = muted;
    this.bgmEnabled = bgmEnabled;
    this.voiceEnabled = voiceEnabled;
    this.applyGains(false);

    if (!this.muted && this.volumeLevel > 0 && this.bgmEnabled && this.currentTrack !== 'none') {
      if (this.ctx && this.ctx.state === 'running') {
        this.startBgmLoop();
      } else {
        this.bindAutoUnlock();
      }
    } else if (this.muted || this.volumeLevel <= 0 || !this.bgmEnabled) {
      this.stopBgmLoop();
    }
  }

  /* ==================== 1. 程序化背景音乐（BGM） ==================== */

  setBgmTrack(track: BgmTrack): void {
    if (this.bgmFadeTimer !== null) {
      window.clearTimeout(this.bgmFadeTimer);
      this.bgmFadeTimer = null;
    }
    if (this.ctx && this.bgmGain && this.ctx.state === 'running') {
      const now = this.ctx.currentTime;
      this.bgmGain.gain.cancelScheduledValues(now);
      this.bgmGain.gain.setValueAtTime(this.bgmEnabled ? 1 : 0, now);
    }
    if (this.currentTrack === track) {
      if (track !== 'none' && this.bgmEnabled && !this.muted && this.volumeLevel > 0) {
        if (this.ctx && this.ctx.state === 'running') {
          this.startBgmLoop();
        } else {
          this.bindAutoUnlock();
        }
      }
      return;
    }
    this.currentTrack = track;
    this.bgmStep = 0;

    if (track === 'none') {
      this.stopBgmLoop();
      return;
    }
    if (this.ctx && this.ctx.state === 'running' && !this.muted && this.volumeLevel > 0 && this.bgmEnabled) {
      this.nextNoteTime = this.ctx.currentTime + 0.06;
      this.startBgmLoop();
    } else {
      this.bindAutoUnlock();
    }
  }

  /** 切图前将当前背景音乐平滑淡出至静音 */
  fadeOutBgm(durationMs = 220): void {
    if (this.bgmFadeTimer !== null) {
      window.clearTimeout(this.bgmFadeTimer);
      this.bgmFadeTimer = null;
    }
    if (!this.ctx || !this.bgmGain || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const dur = Math.max(0.05, durationMs / 1000);
    this.bgmGain.gain.cancelScheduledValues(now);
    this.bgmGain.gain.setValueAtTime(this.bgmGain.gain.value, now);
    this.bgmGain.gain.linearRampToValueAtTime(0.0001, now + dur);
  }

  /** 切图完成时切换到目标楼层音乐并平滑淡入 */
  fadeInBgm(track: BgmTrack, durationMs = 420): void {
    if (this.bgmFadeTimer !== null) {
      window.clearTimeout(this.bgmFadeTimer);
      this.bgmFadeTimer = null;
    }
    const trackChanged = this.currentTrack !== track;
    this.currentTrack = track;
    if (trackChanged) {
      this.bgmStep = 0;
    }
    if (track === 'none') {
      this.stopBgmLoop();
      return;
    }
    if (
      this.ctx &&
      this.bgmGain &&
      this.ctx.state === 'running' &&
      !this.muted &&
      this.volumeLevel > 0 &&
      this.bgmEnabled
    ) {
      const now = this.ctx.currentTime;
      const dur = Math.max(0.08, durationMs / 1000);
      if (trackChanged) {
        this.nextNoteTime = now + 0.06;
      }
      this.startBgmLoop();
      this.bgmGain.gain.cancelScheduledValues(now);
      this.bgmGain.gain.setValueAtTime(0.0001, now);
      this.bgmGain.gain.linearRampToValueAtTime(1, now + dur);
    } else {
      this.bindAutoUnlock();
    }
  }

  private startBgmLoop(): void {
    if (this.bgmTimer !== null || this.currentTrack === 'none') return;
    const ctx = this.ctx;
    if (!ctx) return;
    this.nextNoteTime = Math.max(this.nextNoteTime, ctx.currentTime + 0.04);
    this.scheduleBgm();
    this.bgmTimer = window.setInterval(() => this.scheduleBgm(), 90);
  }

  private stopBgmLoop(): void {
    if (this.bgmTimer !== null) {
      window.clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }

  private scheduleBgm(): void {
    if (
      !this.ctx ||
      !this.bgmGain ||
      this.ctx.state !== 'running' ||
      this.currentTrack === 'none' ||
      this.muted ||
      this.volumeLevel <= 0 ||
      !this.bgmEnabled
    ) {
      return;
    }

    const pattern = TRACKS[this.currentTrack];
    const lookAhead = 0.25;
    const now = this.ctx.currentTime;

    if (this.nextNoteTime < now - 0.15) {
      this.nextNoteTime = now + 0.04;
    }

    while (this.nextNoteTime < now + lookAhead) {
      const idx = this.bgmStep % pattern.melody.length;
      const leadMidi = pattern.melody[idx];
      const bassMidi = pattern.bass[idx % pattern.bass.length];

      if (leadMidi !== null) {
        this.playBgmNote(
          midiToHz(leadMidi),
          this.nextNoteTime,
          pattern.stepSec * 1.55,
          pattern.leadType,
          pattern.leadVol,
          pattern.filterHz,
          pattern.echo,
        );
      }
      if (bassMidi !== null) {
        this.playBgmNote(
          midiToHz(bassMidi),
          this.nextNoteTime,
          pattern.stepSec * 2.5,
          pattern.bassType,
          pattern.bassVol,
          1000,
          false,
        );
      }

      this.nextNoteTime += pattern.stepSec;
      this.bgmStep = (this.bgmStep + 1) % pattern.melody.length;
    }
  }

  private playBgmNote(
    freq: number,
    startTime: number,
    dur: number,
    type: OscillatorType,
    volume: number,
    filterHz: number,
    echo = false,
  ): void {
    if (!this.ctx || !this.bgmGain) return;
    const ctx = this.ctx;

    const trigger = (t: number, vol: number, d: number) => {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(freq, t);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(filterHz, t);

      // 自然温暖的八音盒/竖琴包络：快速起音 -> 柔和延音 -> 平滑衰减
      const attack = Math.min(0.02, d * 0.12);
      const mid = t + d * 0.55;
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(vol, t + attack);
      gain.gain.linearRampToValueAtTime(vol * 0.45, mid);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + d);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.bgmGain!);

      osc.start(t);
      osc.stop(t + d + 0.02);
    };

    trigger(startTime, volume, dur);
    if (echo) {
      trigger(startTime + 0.22, volume * 0.36, dur * 0.9);
    }
  }

  /* ==================== 2. 绘本角色与事件配音（Voice Formant Synth） ==================== */

  private speakPhrase(
    baseHz: number,
    syllables: SyllableSpec[],
    timbre: 'warm' | 'gruff' | 'ethereal' = 'warm',
  ): void {
    if (!this.voiceEnabled) return;
    this.withPlayableContext((ctx) => {
      if (!this.voiceGain) return;

      let t = ctx.currentTime + 0.015;
      for (const syl of syllables) {
        const formant = VOWELS[syl.vowel];
        const fStart = baseHz * syl.pitchMul;
        const fEnd = baseHz * (syl.endPitchMul ?? syl.pitchMul * 0.96);
        const peak = syl.gain ?? (timbre === 'ethereal' ? 0.52 : 0.62);

        const osc = ctx.createOscillator();
        osc.type = timbre === 'ethereal' ? 'triangle' : 'sawtooth';
        osc.frequency.setValueAtTime(fStart, t);
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, fEnd), t + syl.dur);

        // 轻微颤音（声带自然感）
        const vib = ctx.createOscillator();
        const vibGain = ctx.createGain();
        vib.frequency.setValueAtTime(timbre === 'gruff' ? 5.2 : 6.5, t);
        vibGain.gain.setValueAtTime(timbre === 'ethereal' ? 4.0 : 2.6, t);
        vib.connect(vibGain);
        vibGain.connect(osc.frequency);

        // 双共振峰滤波器（F1 + F2 模拟元音口腔共鸣） + 低通胸腔基频补足响度
        const f1 = ctx.createBiquadFilter();
        f1.type = 'bandpass';
        f1.frequency.setValueAtTime(
          timbre === 'gruff' ? formant.f1 * 0.78 : formant.f1,
          t,
        );
        f1.Q.setValueAtTime(timbre === 'ethereal' ? 3.2 : 2.4, t);

        const f2 = ctx.createBiquadFilter();
        f2.type = 'bandpass';
        f2.frequency.setValueAtTime(
          timbre === 'gruff' ? formant.f2 * 0.8 : formant.f2,
          t,
        );
        f2.Q.setValueAtTime(timbre === 'ethereal' ? 3.8 : 2.8, t);

        const bodyFilter = ctx.createBiquadFilter();
        bodyFilter.type = 'lowpass';
        bodyFilter.frequency.setValueAtTime(timbre === 'gruff' ? 520 : 880, t);

        const bodyGain = ctx.createGain();
        bodyGain.gain.setValueAtTime(0.32, t);

        const env = ctx.createGain();
        env.gain.setValueAtTime(0.0001, t);
        env.gain.linearRampToValueAtTime(peak, t + Math.min(0.02, syl.dur * 0.22));
        env.gain.setValueAtTime(peak * 0.88, t + syl.dur * 0.68);
        env.gain.exponentialRampToValueAtTime(0.0001, t + syl.dur);

        osc.connect(f1);
        osc.connect(f2);
        osc.connect(bodyFilter);
        bodyFilter.connect(bodyGain);
        f1.connect(env);
        f2.connect(env);
        bodyGain.connect(env);
        env.connect(this.voiceGain);

        osc.start(t);
        vib.start(t);
        osc.stop(t + syl.dur + 0.02);
        vib.stop(t + syl.dur + 0.02);

        t += syl.dur + syl.gap;
      }
    });
  }

  /** 根据游戏事件/场景 ID 播放对应的角色或石碑配音 */
  playSceneVoice(sceneId: string): void {
    if (!this.voiceEnabled || this.muted || this.volumeLevel <= 0) return;

    switch (sceneId) {
      case 'WardenFront':
        this.speakPhrase(
          152,
          [
            { vowel: 'o', pitchMul: 1.0, endPitchMul: 0.94, dur: 0.11, gap: 0.04 },
            { vowel: 'a', pitchMul: 1.08, endPitchMul: 1.02, dur: 0.1, gap: 0.035 },
            { vowel: 'u', pitchMul: 0.95, endPitchMul: 0.88, dur: 0.11, gap: 0.04 },
            { vowel: 'e', pitchMul: 1.04, endPitchMul: 0.96, dur: 0.09, gap: 0.035 },
            { vowel: 'o', pitchMul: 0.92, endPitchMul: 0.78, dur: 0.16, gap: 0.02 },
          ],
          'gruff',
        );
        break;

      case 'WardenBack':
        this.speakPhrase(
          168,
          [
            { vowel: 'o', pitchMul: 1.12, endPitchMul: 1.42, dur: 0.1, gap: 0.06 },
            { vowel: 'u', pitchMul: 1.02, endPitchMul: 0.92, dur: 0.09, gap: 0.035 },
            { vowel: 'a', pitchMul: 0.95, endPitchMul: 0.84, dur: 0.14, gap: 0.02 },
          ],
          'gruff',
        );
        break;

      case 'Add':
        this.speakPhrase(
          330,
          [
            { vowel: 'a', pitchMul: 1.0, endPitchMul: 1.06, dur: 0.11, gap: 0.03 },
            { vowel: 'e', pitchMul: 1.25, endPitchMul: 1.3, dur: 0.12, gap: 0.03 },
            { vowel: 'i', pitchMul: 1.5, endPitchMul: 1.54, dur: 0.18, gap: 0.02 },
          ],
          'ethereal',
        );
        break;

      case 'Subtract':
        this.speakPhrase(
          392,
          [
            { vowel: 'i', pitchMul: 1.25, endPitchMul: 1.18, dur: 0.11, gap: 0.03 },
            { vowel: 'o', pitchMul: 1.0, endPitchMul: 0.94, dur: 0.12, gap: 0.03 },
            { vowel: 'u', pitchMul: 0.84, endPitchMul: 0.75, dur: 0.18, gap: 0.02 },
          ],
          'ethereal',
        );
        break;

      case 'Multiply':
        this.speakPhrase(
          349,
          [
            { vowel: 'e', pitchMul: 1.0, endPitchMul: 1.05, dur: 0.08, gap: 0.025 },
            { vowel: 'i', pitchMul: 1.5, endPitchMul: 1.56, dur: 0.09, gap: 0.025 },
            { vowel: 'a', pitchMul: 1.25, endPitchMul: 1.3, dur: 0.08, gap: 0.025 },
            { vowel: 'i', pitchMul: 1.75, endPitchMul: 1.82, dur: 0.16, gap: 0.02 },
          ],
          'ethereal',
        );
        break;

      case 'Divide':
        this.speakPhrase(
          370,
          [
            { vowel: 'o', pitchMul: 1.33, endPitchMul: 1.28, dur: 0.1, gap: 0.03 },
            { vowel: 'e', pitchMul: 1.0, endPitchMul: 0.98, dur: 0.1, gap: 0.03 },
            { vowel: 'a', pitchMul: 1.18, endPitchMul: 1.12, dur: 0.1, gap: 0.03 },
            { vowel: 'u', pitchMul: 0.89, endPitchMul: 0.86, dur: 0.16, gap: 0.02 },
          ],
          'ethereal',
        );
        break;

      case 'GreenKey':
      case 'Cache':
        this.speakPhrase(
          320,
          [
            { vowel: 'a', pitchMul: 1.0, endPitchMul: 1.18, dur: 0.085, gap: 0.025 },
            { vowel: 'i', pitchMul: 1.28, endPitchMul: 1.48, dur: 0.14, gap: 0.02 },
          ],
          'warm',
        );
        break;

      case 'locked':
        this.speakPhrase(
          275,
          [
            { vowel: 'u', pitchMul: 0.96, endPitchMul: 0.88, dur: 0.09, gap: 0.03 },
            { vowel: 'o', pitchMul: 0.92, endPitchMul: 1.18, dur: 0.13, gap: 0.02 },
          ],
          'warm',
        );
        break;

      case 'open':
        this.speakPhrase(
          305,
          [
            { vowel: 'o', pitchMul: 1.0, endPitchMul: 1.14, dur: 0.08, gap: 0.02 },
            { vowel: 'a', pitchMul: 1.22, endPitchMul: 1.34, dur: 0.13, gap: 0.02 },
          ],
          'warm',
        );
        break;

      case 'failure':
        this.speakPhrase(
          260,
          [
            { vowel: 'o', pitchMul: 1.0, endPitchMul: 0.84, dur: 0.11, gap: 0.03 },
            { vowel: 'u', pitchMul: 0.82, endPitchMul: 0.68, dur: 0.15, gap: 0.02 },
          ],
          'warm',
        );
        break;

      case 'loaded':
      case 'greeting':
        this.speakPhrase(
          310,
          [
            { vowel: 'e', pitchMul: 1.0, endPitchMul: 1.12, dur: 0.085, gap: 0.025 },
            { vowel: 'a', pitchMul: 1.18, endPitchMul: 1.32, dur: 0.12, gap: 0.02 },
          ],
          'warm',
        );
        break;

      default:
        this.speakPhrase(
          295,
          [
            { vowel: 'e', pitchMul: 1.02, endPitchMul: 1.12, dur: 0.08, gap: 0.025 },
            { vowel: 'o', pitchMul: 1.1, endPitchMul: 1.02, dur: 0.1, gap: 0.02 },
          ],
          'warm',
        );
        break;
    }
  }

  /* ==================== 3. 界面与探索音效（SFX） ==================== */

  private getNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.stepNoiseBuf && this.stepNoiseBuf.sampleRate === ctx.sampleRate) {
      return this.stepNoiseBuf;
    }
    const len = Math.floor(ctx.sampleRate * 0.055);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    }
    this.stepNoiseBuf = buf;
    return buf;
  }

  private getLongNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.longNoiseBuf && this.longNoiseBuf.sampleRate === ctx.sampleRate) {
      return this.longNoiseBuf;
    }
    const len = Math.floor(ctx.sampleRate * 1.15);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    let last = 0;
    // 褐噪 + 白噪混合，呈现厚重粗粝的石材摩擦质感
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.08 * white) / 1.08;
      data[i] = Math.max(-1, Math.min(1, last * 2.4 + white * 0.35));
    }
    this.longNoiseBuf = buf;
    return buf;
  }

  /** 按楼层材质区分的轻柔脚步声 */
  playStep(floor: number, alternate = false): void {
    this.withPlayableContext((ctx) => {
      if (!this.sfxGain) return;
      const now = ctx.currentTime;

      const src = ctx.createBufferSource();
      src.buffer = this.getNoiseBuffer(ctx);

      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      if (floor === 1) {
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(alternate ? 1250 : 1080, now);
        filter.Q.setValueAtTime(2.2, now);
        gain.gain.setValueAtTime(0.22, now);
      } else if (floor >= 2) {
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(alternate ? 880 : 760, now);
        filter.Q.setValueAtTime(1.8, now);
        gain.gain.setValueAtTime(0.18, now);
      } else {
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(alternate ? 580 : 490, now);
        gain.gain.setValueAtTime(0.2, now);
      }

      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.05);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.sfxGain);
      src.start(now);
      src.stop(now + 0.055);
    });
  }

  /** 按场景区分的 RPG 地图切换音效（梯子上下 / 探头顶到井盖 / 密室石门 / 翡翠圣殿） */
  playTransition(kind: TransitionKind = 'sanctum'): void {
    this.withPlayableContext((ctx) => {
      if (!this.sfxGain) return;
      const now = ctx.currentTime;

      const woodStep = (t: number, freq: number, vol = 0.24) => {
        // 木质梯级敲击声（短促三角波 + 带通木纹噪声）
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, t);
        osc.frequency.exponentialRampToValueAtTime(freq * 0.58, t + 0.055);
        gain.gain.setValueAtTime(0.0001, t);
        gain.gain.linearRampToValueAtTime(vol, t + 0.006);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.068);
        osc.connect(gain);
        gain.connect(this.sfxGain!);
        osc.start(t);
        osc.stop(t + 0.075);

        const n = ctx.createBufferSource();
        n.buffer = this.getNoiseBuffer(ctx);
        const f = ctx.createBiquadFilter();
        f.type = 'bandpass';
        f.frequency.setValueAtTime(freq * 2.1, t);
        f.Q.setValueAtTime(2.6, t);
        const ng = ctx.createGain();
        ng.gain.setValueAtTime(vol * 0.45, t);
        ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.045);
        n.connect(f);
        f.connect(ng);
        ng.connect(this.sfxGain!);
        n.start(t);
        n.stop(t + 0.05);
      };

      if (kind === 'ladderDown') {
        // 三声由高到低的木梯踩踏 + 潮湿暗渠水汽尾音
        woodStep(now, 470, 0.22);
        woodStep(now + 0.072, 390, 0.23);
        woodStep(now + 0.144, 315, 0.24);

        const splash = ctx.createBufferSource();
        splash.buffer = this.getNoiseBuffer(ctx);
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(1250, now + 0.17);
        bp.frequency.exponentialRampToValueAtTime(680, now + 0.23);
        bp.Q.setValueAtTime(3.2, now + 0.17);
        const sg = ctx.createGain();
        sg.gain.setValueAtTime(0.14, now + 0.17);
        sg.gain.exponentialRampToValueAtTime(0.0001, now + 0.23);
        splash.connect(bp);
        bp.connect(sg);
        sg.connect(this.sfxGain);
        splash.start(now + 0.17);
        splash.stop(now + 0.235);
        return;
      }

      if (kind === 'ladderUp') {
        // 三声由低到高的轻快上梯声
        woodStep(now, 330, 0.22);
        woodStep(now + 0.068, 415, 0.23);
        woodStep(now + 0.136, 520, 0.24);
        return;
      }

      if (kind === 'peekUp') {
        // 两声上梯 + 一声轻闷的铁栅格碰响（被井盖挡住）
        woodStep(now, 350, 0.21);
        woodStep(now + 0.068, 430, 0.21);

        const clink = ctx.createOscillator();
        const clink2 = ctx.createOscillator();
        const bp = ctx.createBiquadFilter();
        const cg = ctx.createGain();
        clink.type = 'triangle';
        clink2.type = 'square';
        clink.frequency.setValueAtTime(620, now + 0.145);
        clink.frequency.exponentialRampToValueAtTime(490, now + 0.23);
        clink2.frequency.setValueAtTime(935, now + 0.145);
        clink2.frequency.exponentialRampToValueAtTime(780, now + 0.23);
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(840, now + 0.145);
        bp.Q.setValueAtTime(4.2, now + 0.145);
        cg.gain.setValueAtTime(0.0001, now + 0.145);
        cg.gain.linearRampToValueAtTime(0.16, now + 0.152);
        cg.gain.exponentialRampToValueAtTime(0.0001, now + 0.25);
        clink.connect(bp);
        clink2.connect(bp);
        bp.connect(cg);
        cg.connect(this.sfxGain);
        clink.start(now + 0.145);
        clink2.start(now + 0.145);
        clink.stop(now + 0.26);
        clink2.stop(now + 0.26);
        return;
      }

      if (kind === 'secret') {
        // 厚重石门 1 秒缓缓升起：持续低频石磨轰鸣 + 次低频石壁共鸣 + 升顶落锁沉重闷响
        const rumble = ctx.createBufferSource();
        rumble.buffer = this.getLongNoiseBuffer(ctx);
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(250, now);
        lp.frequency.exponentialRampToValueAtTime(110, now + 0.95);
        lp.Q.setValueAtTime(1.7, now);

        const rg = ctx.createGain();
        rg.gain.setValueAtTime(0.0001, now);
        rg.gain.linearRampToValueAtTime(0.56, now + 0.1);
        rg.gain.setValueAtTime(0.48, now + 0.78);
        rg.gain.exponentialRampToValueAtTime(0.0001, now + 1.02);

        rumble.connect(lp);
        lp.connect(rg);
        rg.connect(this.sfxGain);
        rumble.start(now);
        rumble.stop(now + 1.06);

        // 巨石升起的低频机身共鸣
        const sub = ctx.createOscillator();
        const subG = ctx.createGain();
        sub.type = 'triangle';
        sub.frequency.setValueAtTime(88, now);
        sub.frequency.exponentialRampToValueAtTime(52, now + 0.92);
        subG.gain.setValueAtTime(0.0001, now);
        subG.gain.linearRampToValueAtTime(0.28, now + 0.08);
        subG.gain.setValueAtTime(0.22, now + 0.75);
        subG.gain.exponentialRampToValueAtTime(0.0001, now + 0.98);
        sub.connect(subG);
        subG.connect(this.sfxGain);
        sub.start(now);
        sub.stop(now + 1.02);

        // 石门升到顶卡位时的厚重闷响（"咚"）
        const thud = ctx.createOscillator();
        const thudG = ctx.createGain();
        thud.type = 'sine';
        thud.frequency.setValueAtTime(76, now + 0.88);
        thud.frequency.exponentialRampToValueAtTime(34, now + 1.05);
        thudG.gain.setValueAtTime(0.0001, now + 0.88);
        thudG.gain.linearRampToValueAtTime(0.45, now + 0.895);
        thudG.gain.exponentialRampToValueAtTime(0.0001, now + 1.08);
        thud.connect(thudG);
        thudG.connect(this.sfxGain);
        thud.start(now + 0.88);
        thud.stop(now + 1.1);
        return;
      }

      // sanctum: 温润竖琴五度双音（穿过翡翠走廊/圣殿入口）
      for (const [offset, freq, vol] of [
        [0, 523.25, 0.17],
        [0.065, 783.99, 0.19],
        [0.15, 783.99, 0.07],
      ] as const) {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + offset);
        g.gain.setValueAtTime(0.0001, now + offset);
        g.gain.linearRampToValueAtTime(vol, now + offset + 0.012);
        g.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.26);
        osc.connect(g);
        g.connect(this.sfxGain);
        osc.start(now + offset);
        osc.stop(now + offset + 0.28);
      }
    });
  }

  /** 兼容旧调用的默认跨图过渡音效 */
  playPortal(): void {
    this.playTransition('sanctum');
  }

  playHover(index = 0): void {
    this.withPlayableContext((ctx) => {
      if (!this.sfxGain) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const baseFreq = 520 + (index % 8) * 38;
      osc.frequency.setValueAtTime(baseFreq, now);
      osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.18, now + 0.045);
      gain.gain.setValueAtTime(0.16, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.065);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.07);
    });
  }

  playPlace(): void {
    this.withPlayableContext((ctx) => {
      if (!this.sfxGain) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(160, now);
      osc.frequency.exponentialRampToValueAtTime(52, now + 0.14);
      gain.gain.setValueAtTime(0.36, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.17);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.18);

      const osc2 = ctx.createOscillator();
      const gain2 = ctx.createGain();
      osc2.type = 'triangle';
      osc2.frequency.setValueAtTime(420, now);
      osc2.frequency.exponentialRampToValueAtTime(180, now + 0.06);
      gain2.gain.setValueAtTime(0.18, now);
      gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
      osc2.connect(gain2);
      gain2.connect(this.sfxGain);
      osc2.start(now);
      osc2.stop(now + 0.085);
    });
  }

  playEvent(): void {
    this.withPlayableContext((ctx) => {
      if (!this.sfxGain) return;
      const now = ctx.currentTime;
      [440, 554.37, 659.25, 880].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + i * 0.045);
        gain.gain.setValueAtTime(0.22, now + i * 0.045);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.32 + i * 0.045);
        osc.connect(gain);
        gain.connect(this.sfxGain!);
        osc.start(now + i * 0.045);
        osc.stop(now + 0.34 + i * 0.045);
      });
    });
  }

  playClick(): void {
    this.withPlayableContext((ctx) => {
      if (!this.sfxGain) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(340, now);
      osc.frequency.exponentialRampToValueAtTime(140, now + 0.05);
      gain.gain.setValueAtTime(0.26, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.065);
    });
  }

  playErase(): void {
    this.withPlayableContext((ctx) => {
      if (!this.sfxGain) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(190, now);
      osc.frequency.exponentialRampToValueAtTime(92, now + 0.12);
      gain.gain.setValueAtTime(0.2, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.15);
    });
  }
}

export const sfx = new SoundEngine();
