(function (global) {
  'use strict';

  const SoundFX = {
    ctx: null,
    muted: false,

    ensure() {
      if (this.muted) return null;
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    },

    tone(freq, endFreq, duration, type = 'sine', vol = 0.08, delay = 0) {
      const ctx = this.ensure();
      if (!ctx) return;
      const now = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (endFreq !== freq) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
      }
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(vol, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    },

    playBuild() {
      this.tone(330, 520, 0.11, 'triangle', 0.09, 0);
      this.tone(520, 660, 0.12, 'sine', 0.07, 0.07);
    },

    playSpawn() {
      this.tone(440, 620, 0.09, 'sine', 0.07, 0);
      this.tone(620, 740, 0.08, 'triangle', 0.06, 0.05);
    },

    playHarvest() {
      this.tone(660, 880, 0.08, 'sine', 0.05, 0);
    },

    playHit() {
      this.tone(190, 95, 0.07, 'triangle', 0.05, 0);
    },

    playShoot() {
      this.tone(540, 290, 0.08, 'sine', 0.045, 0);
    },

    playUpgrade() {
      this.tone(440, 554, 0.09, 'triangle', 0.08, 0);
      this.tone(554, 659, 0.09, 'triangle', 0.08, 0.07);
      this.tone(659, 880, 0.15, 'sine', 0.09, 0.14);
    },

    playSkill() {
      this.tone(523, 784, 0.14, 'sine', 0.08, 0);
      this.tone(659, 987, 0.14, 'sine', 0.08, 0.07);
      this.tone(784, 1175, 0.22, 'triangle', 0.09, 0.14);
    },

    playError() {
      this.tone(220, 160, 0.12, 'sawtooth', 0.04, 0);
    },

    playWave() {
      this.tone(330, 294, 0.16, 'triangle', 0.08, 0);
      this.tone(294, 247, 0.22, 'triangle', 0.08, 0.16);
    },

    playWin() {
      const notes = [523, 659, 784, 1046];
      notes.forEach((n, idx) => this.tone(n, n, 0.18, 'triangle', 0.09, idx * 0.11));
    },

    playLose() {
      const notes = [392, 349, 311, 261];
      notes.forEach((n, idx) => this.tone(n, n * 0.92, 0.22, 'sawtooth', 0.05, idx * 0.14));
    }
  };

  global.SoundFX = SoundFX;
})(window);
