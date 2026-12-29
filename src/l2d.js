import * as PIXI from 'pixi.js';
import { Spine } from '@esotericsoftware/spine-pixi-v8';
import { getL2DAssetUrls, getL2DById, getL2DLines } from './l2d-catalog.js';

const STAGE_W = 2560;
const STAGE_H = 1440;

const TRACK_IDLE = 0;
const TRACK_M = 1;
const TRACK_A = 2;
const TRACK_BLINK = 3;
const TRACK_IDLE_R = 4;

const AUDIO_BASE = 'https://raw.githubusercontent.com/asdfdsa12/BA-Spine-Viewer-Asset/main/memorial/audio';

export class HoshinoLobbyL2D {
  constructor({ container, onStatus, onDialogue, initialId = 'Hoshino_swimsuit_home' }) {
    this.container = container;
    this.onStatus = onStatus || (() => {});
    this.onDialogue = onDialogue || (() => {});
    this.initialId = initialId || 'Hoshino_swimsuit_home';
    this.currentEntry = getL2DById(this.initialId);
    this.loadedRemoteUrls = null;
    this.loadSeq = 0;
    this.app = null;
    this.spine = null;
    this.animations = [];
    this.talkIdx = 0;
    this.talking = false;
    this.voiceMuted = false;
    this.voiceVolume = 0.55;
    this.currentAudio = null;
    this.gazeBone = null;
    this.gazeEnabled = true;
    this.gazeBaseX = 0;
    this.gazeBaseY = 0;
    this.gazeTargetX = 0;
    this.gazeTargetY = 0;
    this.gazeCurX = 0;
    this.gazeCurY = 0;
    this._gazeBound = false;
    this._pointerMoveHandler = null;
    this.blinkTimer = null;
    this.idleRTimer = null;
    this.destroyed = false;
    this.paused = false;
  }

  hasAnim(name) {
    return Boolean(this.spine?.state?.data?.skeletonData?.findAnimation(name));
  }

  async init(id) {
    const startId = id || this.initialId;
    const entry = getL2DById(startId);
    this.onStatus('loading', `Loading ${entry.name}...`, entry);
    try {
      const app = new PIXI.Application();
      await app.init({
        width: STAGE_W,
        height: STAGE_H,
        backgroundAlpha: 0,
        antialias: false,
        resolution: 1,
        powerPreference: 'low-power',
        preserveDrawingBuffer: false,
      });
      app.ticker.maxFPS = 30;
      if (this.destroyed) {
        app.destroy(true);
        return;
      }
      this.app = app;
      const canvas = app.canvas;
      canvas.id = 'l2d-canvas';
      this.container.innerHTML = '';
      this.container.appendChild(canvas);

      canvas.addEventListener('click', () => this.triggerTalk());
      this._bindGazeFollow(app);

      await this.loadCharacter(startId);
    } catch (err) {
      console.error('L2D init error:', err);
      this.onStatus('error', String(err?.message || err), entry);
    }
  }

  async loadCharacter(id) {
    if (!this.app || this.destroyed) return false;
    const seq = ++this.loadSeq;
    const entry = getL2DById(id);
    const candidates = getL2DAssetUrls(entry);

    this.onStatus('loading', `Loading ${entry.name}...`, entry);

    let loadedPair = null;
    let lastErr = null;

    for (const cand of candidates) {
      try {
        await PIXI.Assets.load([cand.skel, cand.atlas]);
        loadedPair = cand;
        break;
      } catch (err) {
        lastErr = err;
        console.warn(`L2D fetch failed (${entry.id}): ${cand.skel}`, err);
      }
      if (this.destroyed || seq !== this.loadSeq) return false;
    }

    if (this.destroyed || seq !== this.loadSeq) return false;

    if (!loadedPair) {
      console.error(`All L2D sources failed for ${entry.id}:`, lastErr);
      if (!entry.local) {
        this.onStatus('error', `Gagal memuat ${entry.name}, kembali ke Hoshino (Summer)`, entry);
        return await this.loadCharacter('Hoshino_swimsuit_home');
      }
      this.onStatus('error', String(lastErr?.message || lastErr || 'Gagal memuat L2D lokal'), entry);
      return false;
    }

    // Tear down previous Spine cleanly before mounting the new one
    clearTimeout(this.blinkTimer);
    clearTimeout(this.idleRTimer);
    this.talking = false;
    this.talkIdx = 0;
    this.gazeBone = null;
    this.gazeCurX = 0;
    this.gazeCurY = 0;

    if (this.currentAudio) {
      this.currentAudio.pause();
      this.currentAudio.src = '';
      this.currentAudio = null;
    }

    const oldSpine = this.spine;
    const prevRemoteUrls = this.loadedRemoteUrls;
    this.spine = null;

    if (oldSpine) {
      try {
        this.app.stage.removeChild(oldSpine);
        oldSpine.destroy({ children: true });
      } catch {}
    }

    if (prevRemoteUrls && prevRemoteUrls[0] !== loadedPair.skel) {
      PIXI.Assets.unload(prevRemoteUrls).catch(() => {});
    }

    let spine;
    try {
      spine = Spine.from({
        skeleton: loadedPair.skel,
        atlas: loadedPair.atlas,
        scale: 1,
      });
    } catch (err) {
      console.error(`Spine.from failed for ${entry.id}:`, err);
      this.loadedRemoteUrls = null;
      if (!entry.local) {
        this.onStatus('error', `Gagal memproses ${entry.name}, kembali ke Hoshino (Summer)`, entry);
        return await this.loadCharacter('Hoshino_swimsuit_home');
      }
      this.onStatus('error', String(err?.message || err), entry);
      return false;
    }

    this.spine = spine;
    this.currentEntry = entry;
    this.loadedRemoteUrls = entry.local ? null : [loadedPair.skel, loadedPair.atlas];
    this.app.stage.addChild(spine);

    const anims = spine.state.data.skeletonData.animations.map((a) => a.name);
    this.animations = anims;

    const idleName = anims.includes('Idle_01')
      ? 'Idle_01'
      : anims.find((n) => /idle/i.test(n)) || anims[0];

    // Initialize tracks like official Blue Archive SpineClip assets
    if (idleName) {
      spine.state.setAnimation(TRACK_IDLE, idleName, true);
    }
    if (this.hasAnim('Dummy')) {
      spine.state.setAnimation(TRACK_M, 'Dummy', true);
      spine.state.setAnimation(TRACK_A, 'Dummy', true);
      spine.state.setAnimation(TRACK_BLINK, 'Dummy', true);
      spine.state.setAnimation(TRACK_IDLE_R, 'Dummy', true);
    }

    // Continuous ambient *_R layers (matching BA-Spine-Viewer behavior)
    let rTrack = 10;
    for (const a of anims) {
      if (a.endsWith('_R') && !a.startsWith('Idle') && !a.startsWith('Ear') && a !== 'Dev/Dev_Idle_01_R') {
        try {
          spine.state.setAnimation(rTrack, a, true);
          rTrack++;
        } catch {}
      }
    }

    spine.state.timeScale = 1;
    spine.autoUpdate = true;

    // Advance one frame to compute real idle pose bounds
    spine.state.update(0.016);
    spine.state.apply(spine.skeleton);
    spine.skeleton.updateWorldTransform(2);

    // Model-specific fix for Hina_home blown-out light overlays
    if (entry.id === 'Hina_home' && spine.skeleton?.slots) {
      for (const slot of spine.skeleton.slots) {
        if (slot.data?.attachmentName && slot.data.attachmentName.includes('Light')) {
          try {
            slot.setAttachment(null);
          } catch {}
        }
      }
    }

    // Soften additive glow layers slightly so sunlight feels warm & authentic (not blown out)
    const maxGlowAlpha = entry.id === 'Hoshino_swimsuit_home' ? 0.55 : 0.45;
    if (spine.skeleton?.slots) {
      for (const slot of spine.skeleton.slots) {
        if (slot.data?.blendMode === 1 && slot.attachment?.color) {
          const aname = slot.attachment.name || '';
          if (!/eye/i.test(aname)) {
            slot.attachment.color.a = Math.min(slot.attachment.color.a, maxGlowAlpha);
          }
        }
      }
    }

    // Canonical placement: lock exact framing for Hoshino (Summer), cover-fit safely for others
    spine.scale.set(1);
    spine.x = STAGE_W / 2;
    spine.y = STAGE_H;
    const b = spine.getLocalBounds();

    if (entry.id === 'Hoshino_swimsuit_home') {
      spine.scale.set(0.92);
      spine.x = STAGE_W / 2;
      spine.y = STAGE_H + 12;
    } else {
      let s = 0.92;
      const minCover = (b.width > 100 && b.height > 100)
        ? Math.max(STAGE_W / b.width, STAGE_H / b.height)
        : 0.92;
      if (b.width * s < STAGE_W || b.height * s < STAGE_H) {
        s = Math.min(1.6, Math.max(s, minCover * 1.02));
      }
      spine.scale.set(s);

      const isBottomCenter = b.y < -STAGE_H * 0.45 && (b.y + b.height) > -260;
      if (isBottomCenter && b.width * s >= STAGE_W && b.height * s >= STAGE_H) {
        let sx = STAGE_W / 2;
        let sy = STAGE_H + 12;
        const left = sx + b.x * s;
        const right = sx + (b.x + b.width) * s;
        const top = sy + b.y * s;
        const bottom = sy + (b.y + b.height) * s;
        if (left > 0) sx -= left;
        else if (right < STAGE_W) sx += STAGE_W - right;
        if (top > 0) sy -= top;
        else if (bottom < STAGE_H) sy += STAGE_H - bottom;
        spine.x = sx;
        spine.y = sy;
      } else {
        spine.x = STAGE_W / 2 - (b.x + b.width / 2) * s;
        spine.y = STAGE_H / 2 - (b.y + b.height / 2) * s;
      }
    }

    console.log('L2D FIT:', { id: entry.id, scale: spine.scale.x, sx: spine.x, sy: spine.y, bounds: b, anims: anims.length });

    // Detect Touch_Eye bone for subtle gaze follow (EyeIK)
    const eyeBone = spine.skeleton.findBone('Touch_Eye') || spine.skeleton.findBone('Touch_Eye_Key');
    if (eyeBone) {
      this.gazeBone = eyeBone;
      this.gazeBaseX = eyeBone.x;
      this.gazeBaseY = eyeBone.y;
    }

    // Listen to real Spine Talk events for JP voice lines
    spine.state.addListener({
      event: (_evtEntry, event) => {
        if (event?.data?.name === 'Talk' && event.stringValue) {
          this.playVoice(event.stringValue.toLowerCase());
        }
      },
      complete: (compEntry) => {
        if (compEntry.trackIndex === TRACK_M && this.talking) {
          this.talking = false;
        }
      },
    });

    this._scheduleBlink();
    this._scheduleIdleRandom();

    window.__HOSHINO_L2D__ = {
      id: entry.id,
      name: entry.name,
      anims,
      bounds: { x: b.x, y: b.y, w: b.width, h: b.height },
      scale: spine.scale.x,
    };

    this.onStatus('ready', entry.name, entry);
    return true;
  }

  _bindGazeFollow(app) {
    if (this._gazeBound) return;
    this._gazeBound = true;
    this._pointerMoveHandler = (e) => {
      const nx = (e.clientX / window.innerWidth - 0.5) * 2;
      const ny = (e.clientY / window.innerHeight - 0.5) * 2;
      this.gazeTargetX = Math.max(-42, Math.min(60, nx * 46));
      this.gazeTargetY = Math.max(-44, Math.min(54, -ny * 36));
    };
    window.addEventListener('pointermove', this._pointerMoveHandler, { passive: true });

    app.ticker.add(() => {
      if (this.paused || !this.gazeEnabled || !this.gazeBone || this.talking) return;
      this.gazeCurX += (this.gazeTargetX - this.gazeCurX) * 0.08;
      this.gazeCurY += (this.gazeTargetY - this.gazeCurY) * 0.08;
      this.gazeBone.x = this.gazeBaseX + this.gazeCurX;
      this.gazeBone.y = this.gazeBaseY + this.gazeCurY;
    });
  }

  setGazeEnabled(enabled) {
    this.gazeEnabled = Boolean(enabled);
    if (!this.gazeEnabled && this.gazeBone) {
      this.gazeBone.x = this.gazeBaseX;
      this.gazeBone.y = this.gazeBaseY;
      this.gazeCurX = 0;
      this.gazeCurY = 0;
    }
  }

  setPaused(paused) {
    const next = Boolean(paused);
    if (this.paused === next) return;
    this.paused = next;
    if (!this.app?.ticker) return;
    if (next) this.app.ticker.stop();
    else this.app.ticker.start();
  }

  _scheduleBlink() {
    if (this.destroyed || !this.hasAnim('Eye_Close_01')) return;
    const wait = 5500 + Math.random() * 6500;
    this.blinkTimer = setTimeout(() => {
      if (!this.destroyed && !this.paused && this.spine?.state && !this.talking) {
        try {
          const entry = this.spine.state.setAnimation(TRACK_BLINK, 'Eye_Close_01', false);
          entry.mixDuration = 0.08;
          if (this.hasAnim('Dummy')) {
            const d = this.spine.state.addAnimation(TRACK_BLINK, 'Dummy', true, 0);
            d.mixDuration = 0.1;
          }
        } catch {}
      }
      this._scheduleBlink();
    }, wait);
  }

  _scheduleIdleRandom() {
    if (this.destroyed || !this.hasAnim('Idle_01_R')) return;
    const wait = 24000 + Math.random() * 26000;
    this.idleRTimer = setTimeout(() => {
      if (!this.destroyed && !this.paused && this.spine?.state && !this.talking) {
        try {
          const entry = this.spine.state.setAnimation(TRACK_IDLE_R, 'Idle_01_R', false);
          entry.mixDuration = 0.3;
          if (this.hasAnim('Dummy')) {
            const d = this.spine.state.addAnimation(TRACK_IDLE_R, 'Dummy', true, 0);
            d.mixDuration = 0.3;
          }
        } catch {}
      }
      this._scheduleIdleRandom();
    }, wait);
  }

  setVoiceMuted(muted) {
    this.voiceMuted = Boolean(muted);
    if (this.voiceMuted && this.currentAudio) {
      this.currentAudio.pause();
      this.currentAudio = null;
    }
  }

  setVoiceVolume(v) {
    this.voiceVolume = Math.max(0, Math.min(1, v));
    if (this.currentAudio) this.currentAudio.volume = this.voiceVolume;
  }

  capturePNG() {
    if (!this.app) return null;
    try {
      const c = this.app.renderer?.extract?.canvas?.(this.app.stage);
      if (c && typeof c.toDataURL === 'function') return c.toDataURL('image/png');
      return this.app.canvas?.toDataURL?.('image/png') || null;
    } catch {
      return null;
    }
  }

  playVoice(fileName) {
    if (this.voiceMuted || this.voiceVolume <= 0 || !fileName) return;
    if (this.currentAudio) {
      this.currentAudio.pause();
      this.currentAudio.src = '';
    }
    const match = fileName.match(/^(.+?)(?=_memoriallobby|_)/i);
    const folder = match ? match[1] : fileName.split('_')[0];
    const url = `${AUDIO_BASE}/${folder}/${fileName}.ogg`;
    const snd = new Audio(url);
    snd.volume = this.voiceVolume;
    snd.play().catch(() => {});
    this.currentAudio = snd;
  }

  triggerTalk() {
    if (!this.spine?.state) return;
    const pairs = [];
    for (let i = 1; i <= 6; i++) {
      const m = `Talk_0${i}_M`;
      const a = `Talk_0${i}_A`;
      if (this.hasAnim(m) || this.hasAnim(a)) pairs.push({ m, a });
    }
    if (this.hasAnim('Pat_01_M') || this.hasAnim('Pat_01_A')) {
      pairs.push({ m: 'Pat_01_M', a: 'Pat_01_A' });
    }
    if (!pairs.length) {
      const anyTalk = this.animations.find((n) => /^Talk_/i.test(n) && n.endsWith('_M'))
        || this.animations.find((n) => /^Talk_/i.test(n));
      if (anyTalk) {
        pairs.push({ m: anyTalk, a: anyTalk.replace(/_M$/, '_A') });
      }
    }

    if (pairs.length) {
      const pair = pairs[this.talkIdx % pairs.length];
      this.talkIdx++;
      this.talking = true;
      if (this.hasAnim(pair.m)) {
        const em = this.spine.state.setAnimation(TRACK_M, pair.m, false);
        em.mixDuration = 0.25;
        if (this.hasAnim('Dummy')) {
          const dm = this.spine.state.addAnimation(TRACK_M, 'Dummy', true, 0);
          dm.mixDuration = 0.3;
        }
      }
      if (pair.a !== pair.m && this.hasAnim(pair.a)) {
        const ea = this.spine.state.setAnimation(TRACK_A, pair.a, false);
        ea.mixDuration = 0.25;
        if (this.hasAnim('Dummy')) {
          const da = this.spine.state.addAnimation(TRACK_A, 'Dummy', true, 0);
          da.mixDuration = 0.3;
        }
      }
    } else {
      this.talkIdx++;
    }

    const lines = getL2DLines(this.currentEntry);
    const line = lines[(this.talkIdx - 1 + lines.length) % lines.length];
    this.onDialogue(line);
  }

  destroy() {
    this.destroyed = true;
    clearTimeout(this.blinkTimer);
    clearTimeout(this.idleRTimer);
    if (this._pointerMoveHandler) {
      window.removeEventListener('pointermove', this._pointerMoveHandler);
      this._pointerMoveHandler = null;
    }
    if (this.currentAudio) {
      this.currentAudio.pause();
      this.currentAudio = null;
    }
    if (this.loadedRemoteUrls) {
      PIXI.Assets.unload(this.loadedRemoteUrls).catch(() => {});
      this.loadedRemoteUrls = null;
    }
    if (this.app) {
      try { this.app.destroy(true, { children: true }); } catch {}
      this.app = null;
    }
  }
}
