/**
 * 程序化 Web Audio 音效合成器 —— 还原《小丑牌》清脆纸牌拨动与《炉石传说》木质桌台撞击手感
 */
class SoundEngine {
  private ctx: AudioContext | null = null;
  public muted = false;
  /** 0..9（三进制音量档位，默认 6） */
  public volumeLevel = 6;

  private vol(base: number): number {
    if (this.muted || this.volumeLevel <= 0) return 0.0001;
    return Math.max(0.0001, base * (this.volumeLevel / 9));
  }

  private ensure(): AudioContext | null {
    if (this.muted || this.volumeLevel <= 0) return null;
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  // 小丑牌式清脆悬停音（随手牌索引微升音高）
  playHover(index = 0): void {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    const baseFreq = 520 + (index % 8) * 38;
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.18, now + 0.04);
    gain.gain.setValueAtTime(this.vol(0.045), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.06);
  }

  // 抓起卡牌的纸张摩擦轻响
  playPickup(): void {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(280, now);
    osc.frequency.exponentialRampToValueAtTime(640, now + 0.07);
    gain.gain.setValueAtTime(this.vol(0.07), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.09);
  }

  // 炉石式木桌拍落重音（征召落场）
  playPlace(): void {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    // 低频木质共鸣
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(160, now);
    osc.frequency.exponentialRampToValueAtTime(52, now + 0.14);
    gain.gain.setValueAtTime(this.vol(0.24), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.17);

    // 清脆纸片拍击泛音
    const osc2 = ctx.createOscillator();
    const gain2 = ctx.createGain();
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(420, now);
    osc2.frequency.exponentialRampToValueAtTime(180, now + 0.06);
    gain2.gain.setValueAtTime(this.vol(0.09), now);
    gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
    osc2.connect(gain2);
    gain2.connect(ctx.destination);
    osc2.start(now);
    osc2.stop(now + 0.08);
  }

  // 攻击撞击（克制双倍有金属和弦爆响，被克制有闷响）
  playAttack(relation: 'strong' | 'weak' | 'neutral' = 'neutral'): void {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;

    if (relation === 'weak') {
      // 0伤害：沉闷木块弹开声
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(190, now);
      osc.frequency.exponentialRampToValueAtTime(95, now + 0.12);
      gain.gain.setValueAtTime(this.vol(0.07), now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.15);
      return;
    }

    // 重击低音
    const bass = ctx.createOscillator();
    const bGain = ctx.createGain();
    bass.type = 'sawtooth';
    bass.frequency.setValueAtTime(relation === 'strong' ? 220 : 150, now);
    bass.frequency.exponentialRampToValueAtTime(38, now + 0.18);
    bGain.gain.setValueAtTime(relation === 'strong' ? 0.24 : 0.16, now);
    bGain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    bass.connect(bGain);
    bGain.connect(ctx.destination);
    bass.start(now);
    bass.stop(now + 0.22);

    // 克制 2× 叠加绘本铜铃和弦
    if (relation === 'strong') {
      [587.33, 880, 1174.66].forEach((freq, i) => {
        const c = ctx.createOscillator();
        const g = ctx.createGain();
        c.type = 'triangle';
        c.frequency.setValueAtTime(freq, now + i * 0.03);
        g.gain.setValueAtTime(0.1, now + i * 0.03);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.32 + i * 0.03);
        c.connect(g);
        g.connect(ctx.destination);
        c.start(now + i * 0.03);
        c.stop(now + 0.36 + i * 0.03);
      });
    }
  }

  // 事件发动：温暖八音盒滑音
  playEvent(): void {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    [440, 554.37, 659.25, 880].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.045);
      gain.gain.setValueAtTime(0.08, now + i * 0.045);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28 + i * 0.045);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.045);
      osc.stop(now + 0.3 + i * 0.045);
    });
  }

  // 按钮/翻页机械咔嗒声
  playClick(): void {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(340, now);
    osc.frequency.exponentialRampToValueAtTime(140, now + 0.045);
    gain.gain.setValueAtTime(this.vol(0.11), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.055);
  }

  // 掷骰子清脆滚动声
  playDice(): void {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    for (let i = 0; i < 5; i++) {
      const t = now + i * 0.06;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(300 + Math.random() * 400, t);
      gain.gain.setValueAtTime(0.05, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.04);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.045);
    }
  }

  // 胜负号角
  playFanfare(win: boolean): void {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = win ? [392, 493.88, 587.33, 783.99] : [329.63, 293.66, 261.63, 220];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + i * 0.12);
      gain.gain.setValueAtTime(this.vol(0.12), now + i * 0.12);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.12 + 0.45);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.12);
      osc.stop(now + i * 0.12 + 0.5);
    });
  }
}

export const sfx = new SoundEngine();
