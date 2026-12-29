// Web Audio API engine with live Master / BGM / SFX volume mixer + Custom Local OST & Auto-Ducking
class BAAudioEngine {
  constructor() {
    this.ctx = null;
    this.sfxEnabled = true;
    this.bgmPlaying = false;
    this.wantBgm = false;
    this.externalDucked = false;
    this.bgmTimer = null;
    this.step = 0;
    this.muted = false;
    this.masterVol = 0.8;
    this.sfxVol = 0.75;
    this.bgmVol = 0.6;
    this.htmlAudio = null;
    this.customTrackUrl = null;
    this.playlistUrl = null;
    this.currentAudioSrc = null;
    this.loopOne = false;
    this.onTrackEnded = null;
    this.onTimeUpdate = null;
  }

  setLoopOne(val) {
    this.loopOne = Boolean(val);
    if (this.htmlAudio && !this.customTrackUrl) {
      this.htmlAudio.loop = this.loopOne;
    }
  }

  _effectiveBgmVol() {
    if (this.muted || this.externalDucked) return 0;
    return Math.max(0, Math.min(1, this.masterVol * this.bgmVol));
  }

  setMixer({ muted, masterVol, sfxVol, bgmVol } = {}) {
    if (muted !== undefined) this.muted = Boolean(muted);
    if (masterVol !== undefined) this.masterVol = Math.max(0, Math.min(1, masterVol));
    if (sfxVol !== undefined) this.sfxVol = Math.max(0, Math.min(1, sfxVol));
    if (bgmVol !== undefined) this.bgmVol = Math.max(0, Math.min(1, bgmVol));
    if (this.htmlAudio) {
      this.htmlAudio.volume = this._effectiveBgmVol();
      this.htmlAudio.muted = this.muted;
    }
  }

  setExternalMediaPlaying(isPlaying) {
    const next = Boolean(isPlaying);
    if (this.externalDucked === next) return;
    this.externalDucked = next;
    if (this.htmlAudio) {
      if (next) {
        this.htmlAudio.pause();
      } else if (this.wantBgm && this.bgmPlaying && !this.muted) {
        this.htmlAudio.volume = this._effectiveBgmVol();
        this.htmlAudio.play().catch(() => {});
      }
    }
  }

  _ensureHtmlAudio(url, loop = false) {
    if (!this.htmlAudio) {
      const el = new Audio();
      el.preload = 'metadata';
      el.addEventListener('ended', () => {
        if (!el.loop && typeof this.onTrackEnded === 'function') {
          this.onTrackEnded();
        }
      });
      const emitTime = () => {
        if (typeof this.onTimeUpdate === 'function') {
          this.onTimeUpdate(el.currentTime || 0, Number.isFinite(el.duration) ? el.duration : 0);
        }
      };
      el.addEventListener('timeupdate', emitTime);
      el.addEventListener('loadedmetadata', emitTime);
      el.addEventListener('error', () => {
        if (this.bgmPlaying && !this.externalDucked && !this.muted) {
          this.startSynth();
        }
      });
      this.htmlAudio = el;
    }
    this.htmlAudio.loop = Boolean(loop);
    if (url && this.currentAudioSrc !== url) {
      this.currentAudioSrc = url;
      this.htmlAudio.src = url;
      this.htmlAudio.load();
    }
    this.htmlAudio.volume = this._effectiveBgmVol();
    this.htmlAudio.muted = this.muted;
    return this.htmlAudio;
  }

  setPlaylistTrack(url, { autoplay = false } = {}) {
    this.playlistUrl = url || null;
    if (this.customTrackUrl) return;
    if (!this.playlistUrl) return;
    const el = this._ensureHtmlAudio(this.playlistUrl, this.loopOne);
    try { el.currentTime = 0; } catch {}
    if (autoplay || (this.bgmPlaying && !this.externalDucked && !this.muted)) {
      this.stopSynth();
      this.bgmPlaying = true;
      this.wantBgm = true;
      el.volume = this._effectiveBgmVol();
      el.muted = this.muted;
      el.play().catch(() => {});
    }
  }

  setCustomTrackUrl(dataUrl) {
    this.customTrackUrl = dataUrl || null;
    if (this.customTrackUrl) {
      const el = this._ensureHtmlAudio(this.customTrackUrl, true);
      try { el.currentTime = 0; } catch {}
      if (this.bgmPlaying && !this.externalDucked && !this.muted) {
        this.stopSynth();
        el.play().catch(() => {});
      }
      return;
    }
    if (this.playlistUrl) {
      const el = this._ensureHtmlAudio(this.playlistUrl, this.loopOne);
      try { el.currentTime = 0; } catch {}
      if (this.bgmPlaying && !this.externalDucked && !this.muted) {
        this.stopSynth();
        el.play().catch(() => {});
      }
      return;
    }
    if (this.htmlAudio) {
      this.htmlAudio.pause();
      this.htmlAudio.src = '';
      this.currentAudioSrc = null;
    }
    if (this.bgmPlaying) {
      this.startSynth();
    }
  }

  seekBgm(sec) {
    if (!this.htmlAudio || !Number.isFinite(sec)) return;
    const dur = this.getBgmDuration();
    const target = dur > 0 ? Math.max(0, Math.min(dur, sec)) : Math.max(0, sec);
    try { this.htmlAudio.currentTime = target; } catch {}
  }

  getBgmTime() {
    return this.htmlAudio ? (this.htmlAudio.currentTime || 0) : 0;
  }

  getBgmDuration() {
    return (this.htmlAudio && Number.isFinite(this.htmlAudio.duration) && this.htmlAudio.duration > 0)
      ? this.htmlAudio.duration
      : 0;
  }

  ensureCtx() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  tone({ freq = 880, endFreq = null, dur = 0.08, type = 'sine', vol = 0.06, delay = 0 }) {
    if (!this.sfxEnabled || this.muted || this.masterVol <= 0 || this.sfxVol <= 0) return;
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const peak = Math.max(0.0002, vol * this.masterVol * this.sfxVol);
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, now + dur);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(peak, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  click() {
    this.tone({ freq: 1175, endFreq: 1568, dur: 0.065, type: 'triangle', vol: 0.06 });
  }

  open() {
    this.tone({ freq: 659, dur: 0.07, type: 'sine', vol: 0.055 });
    this.tone({ freq: 988, dur: 0.11, type: 'triangle', vol: 0.05, delay: 0.045 });
  }

  back() {
    this.tone({ freq: 784, endFreq: 523, dur: 0.08, type: 'sine', vol: 0.05 });
  }

  cta() {
    this.tone({ freq: 523.25, dur: 0.08, type: 'triangle', vol: 0.055 });
    this.tone({ freq: 659.25, dur: 0.08, type: 'triangle', vol: 0.055, delay: 0.04 });
    this.tone({ freq: 1046.5, dur: 0.16, type: 'sine', vol: 0.065, delay: 0.08 });
  }

  shutter() {
    this.tone({ freq: 1800, endFreq: 420, dur: 0.05, type: 'square', vol: 0.04 });
    this.tone({ freq: 1200, endFreq: 300, dur: 0.06, type: 'triangle', vol: 0.045, delay: 0.055 });
  }

  toggleBgm() {
    this.bgmPlaying = !this.bgmPlaying;
    this.wantBgm = this.bgmPlaying;
    if (this.bgmPlaying) {
      this.startBgm();
    } else {
      this.stopBgm();
    }
    return this.bgmPlaying;
  }

  startBgm() {
    if (this.customTrackUrl) {
      this.stopSynth();
      this._ensureHtmlAudio(this.customTrackUrl, true);
      this.startCustomAudio();
      return;
    }
    if (this.playlistUrl) {
      this.stopSynth();
      this._ensureHtmlAudio(this.playlistUrl, this.loopOne);
      this.startCustomAudio();
      return;
    }
    this.startSynth();
  }

  startCustomAudio() {
    if (!this.htmlAudio) return;
    this.htmlAudio.volume = this._effectiveBgmVol();
    this.htmlAudio.muted = this.muted;
    if (!this.externalDucked && !this.muted) {
      this.htmlAudio.play().catch(() => {});
    }
  }

  startSynth() {
    this.ensureCtx();
    if (this.bgmTimer) clearInterval(this.bgmTimer);
    const progression = [
      [261.63, 392.00, 493.88, 659.25],
      [220.00, 329.63, 392.00, 523.25],
      [174.61, 261.63, 329.63, 440.00],
      [196.00, 293.66, 392.00, 493.88],
    ];
    const playStep = () => {
      if (!this.bgmPlaying || this.muted || this.externalDucked) return;
      const peak = 0.028 * this.masterVol * this.bgmVol;
      if (peak <= 0.0002) return;
      const ctx = this.ensureCtx();
      if (!ctx) return;
      const chord = progression[this.step % progression.length];
      this.step++;
      const now = ctx.currentTime;
      chord.forEach((f, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, now + idx * 0.06);
        gain.gain.setValueAtTime(0.0001, now + idx * 0.06);
        gain.gain.linearRampToValueAtTime(peak, now + idx * 0.06 + 0.08);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.06 + 1.85);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + idx * 0.06);
        osc.stop(now + idx * 0.06 + 1.9);
      });
    };
    playStep();
    this.bgmTimer = setInterval(playStep, 1950);
  }

  stopSynth() {
    if (this.bgmTimer) {
      clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }

  stopBgm() {
    this.stopSynth();
    if (this.htmlAudio) {
      this.htmlAudio.pause();
    }
  }
}

export const audio = new BAAudioEngine();
