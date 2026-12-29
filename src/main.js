import {
  DEFAULT_DOCK,
  APP_COLOR_PRESETS,
  APP_ICON_PRESETS,
  AUDIO_DEVICES,
  MOCK_PROCESSES,
  QUICK_TILES,
  QUICK_TILES_P2,
  START_PINNED_APPS,
  START_RECENT_SEARCHES,
  DEFAULT_RUNNING_APPS,
  TRAY_APPS,
  PLAYLIST,
} from './data.js';
import { audio } from './audio.js';
import { HoshinoLobbyL2D } from './l2d.js';
import {
  L2D_CATALOG,
  L2D_FILTERS,
  getL2DById,
  getL2DIconUrl,
  getL2DShortName,
} from './l2d-catalog.js';
import {
  initL2DCache,
  installL2DFetchCache,
  isL2DCached,
  getL2DCacheSummary,
  setAutoCacheEnabled,
  cacheCharacterNow,
  removeCharacterCache,
} from './l2d-cache.js';
import {
  isTauri,
  isDockView,
  onTauriEvent,
  getExeIcon,
  getCachedExeIcon,
  pickExeFile,
  launchExe,
  listRunningWindows,
  focusWindow,
  toggleWindow,
  closeWindow,
  killProcess,
  getSystemStats,
  getNetMode,
  getAudioState,
  setMasterVolume,
  setMasterMute,
  getMediaSession,
  mediaControl,
  listStartApps,
  loadConfig,
  saveConfig,
  getRunAtStartup,
  setRunAtStartup,
  getHardwareBrightness,
  setHardwareBrightness,
  listQuickFiles,
  listBackgroundApps,
  pickAudioFile,
  readAudioDataUrl,
  exportJsonFile,
  importJsonFile,
  openSystemAction,
  hideToTray,
  showDesktopLobby,
  openLobbyModal,
  syncDockState,
  sendLobbyBottom,
  setAutoHideDock,
} from './tauri-bridge.js';

const dockOnly = isTauri() && isDockView();
if (dockOnly) {
  document.documentElement.classList.add('dock-only');
  document.body.classList.add('dock-only');
} else if (isTauri()) {
  document.body.classList.add('tauri-desktop-host');
}

const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => [...document.querySelectorAll(sel)];

const loadJSON = (key, fallback) => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
};
const saveJSON = (key, val) => {
  try { localStorage.setItem(key, JSON.stringify(val)); } catch {}
};
const deepClone = (v) => JSON.parse(JSON.stringify(v));

const ICON_SVG = {
  folder: '<path d="M3 6.5A2.5 2.5 0 0 1 5.5 4h4l1.8 2.2H18.5A2.5 2.5 0 0 1 21 8.7v8.8a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 17.5v-11z" fill="currentColor"/>',
  globe: '<circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="2.1"/><ellipse cx="12" cy="12" rx="3.8" ry="8.5" fill="none" stroke="currentColor" stroke-width="2"/><line x1="3.5" y1="12" x2="20.5" y2="12" stroke="currentColor" stroke-width="2"/>',
  chrome: '<circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="2.1"/><circle cx="12" cy="12" r="3.4" fill="currentColor"/><line x1="12" y1="8.6" x2="20" y2="8.6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><line x1="9.1" y1="13.7" x2="5.1" y2="6.8" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><line x1="14.9" y1="13.7" x2="10.9" y2="20.3" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  code: '<polyline points="8,7 3,12 8,17" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/><polyline points="16,7 21,12 16,17" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/><line x1="13.5" y1="5" x2="10.5" y2="19" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>',
  terminal: '<polyline points="5,8 10,12 5,16" fill="none" stroke="#89D5FD" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/><line x1="12" y1="16" x2="19" y2="16" stroke="#FFE433" stroke-width="2.4" stroke-linecap="round"/>',
  discord: '<path d="M18.9 6.2a14 14 0 0 0-3.4-1l-.2.4a10 10 0 0 1 2.7 1.3 12 12 0 0 0-10 0 10 10 0 0 1 2.7-1.3l-.2-.4a14 14 0 0 0-3.4 1C4.9 9.5 4.3 12.7 4.6 15.9a14 14 0 0 0 4.2 2.1l.9-1.4a8 8 0 0 1-1.3-.6l.3-.2a9.8 9.8 0 0 0 6.6 0l.3.2c-.4.2-.8.4-1.3.6l.9 1.4a14 14 0 0 0 4.2-2.1c.4-3.7-.6-6.9-2.5-9.7zM9.6 13.8c-.7 0-1.3-.7-1.3-1.5s.6-1.5 1.3-1.5 1.3.7 1.3 1.5-.6 1.5-1.3 1.5zm4.8 0c-.7 0-1.3-.7-1.3-1.5s.6-1.5 1.3-1.5 1.3.7 1.3 1.5-.6 1.5-1.3 1.5z" fill="currentColor"/>',
  steam: '<circle cx="15" cy="9" r="3.4" fill="none" stroke="currentColor" stroke-width="2"/><line x1="6.5" y1="15.5" x2="12.5" y2="11.2" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/><circle cx="6.5" cy="15.5" r="2.2" fill="currentColor"/>',
  music: '<path d="M9 18V5l10-2v13" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="6.5" cy="18" r="2.5" fill="currentColor"/><circle cx="16.5" cy="16" r="2.5" fill="currentColor"/>',
  spotify: '<circle cx="12" cy="12" r="9.2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M7.6 9.9c2.9-.8 6.1-.6 8.8.6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" fill="none"/><path d="M8.4 13c2.3-.6 5-.4 7.2.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" fill="none"/><path d="M9.1 15.8c1.8-.4 3.8-.2 5.4.5" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" fill="none"/>',
  settings: '<circle cx="12" cy="12" r="3.1" fill="none" stroke="currentColor" stroke-width="2.1"/><path d="M19.4 15a1.6 1.6 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.6 1.6 0 0 0-1.8-.3 1.6 1.6 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.6 1.6 0 0 0-1-1.5 1.6 1.6 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.6 1.6 0 0 0 .3-1.8 1.6 1.6 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.6 1.6 0 0 0 1.5-1 1.6 1.6 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.6 1.6 0 0 0 1.8.3H9a1.6 1.6 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.6 1.6 0 0 0 1 1.5 1.6 1.6 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.6 1.6 0 0 0-.3 1.8V9a1.6 1.6 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.6 1.6 0 0 0-1.5 1z" fill="none" stroke="currentColor" stroke-width="1.6"/>',
  antigravity: '<path d="M12 3c.9 5 4.2 8.2 9 9-4.8.8-8.1 4-9 9-.9-5-4.2-8.2-9-9 4.8-.8 8.1-4 9-9z" fill="#89D5FD"/>',
  snip: '<path d="M7 9V7.8A1 1 0 0 1 8 6.8h1.5M14.5 6.8H16a1 1 0 0 1 1 1V9M17 14.5V16a1 1 0 0 1-1 1h-1.5M9.5 17H8a1 1 0 0 1-1-1v-1.5" stroke="currentColor" stroke-width="2" stroke-linecap="round" fill="none"/><circle cx="12" cy="12" r="2.7" fill="currentColor"/>',
  star: '<polygon points="12,3.2 14.6,8.7 20.6,9.5 16.2,13.6 17.3,19.6 12,16.7 6.7,19.6 7.8,13.6 3.4,9.5 9.4,8.7" fill="currentColor"/>',
  app: '<rect x="5" y="5" width="14" height="14" rx="3.5" fill="none" stroke="currentColor" stroke-width="2.2"/><circle cx="12" cy="12" r="2.5" fill="currentColor"/>',
};

const COLOR_CSS = Object.fromEntries(APP_COLOR_PRESETS.map((c) => [c.id, c.css]));
const makeSvg = (iconId, size = 25) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24">${ICON_SVG[iconId] || ICON_SVG.app}</svg>`;
const getNativeIcon = (app) => (app && app.native_icon) || (app && app.nativeIcon) || (app && getCachedExeIcon(app.path)) || null;
const makeVisual = (app, size = 25) => {
  const src = getNativeIcon(app);
  if (src) return `<img class="native-app-icon" src="${src}" alt="" draggable="false" />`;
  return makeSvg(app && app.icon, size);
};

let pendingDockIcon = null;
let pendingFolderIcon = null;
let nativeProcs = null;
let nativeStartApps = null;
let mediaSessionActive = false;
let nativeMediaPlaying = false;
let netAutoDetected = false;

let fxOn = true;
let hudHidden = false;
let winMode = false;
let toastTimer = null;
let bubbleTimer = null;

// Blue Archive OST Offline Playlist State (auto-yields to Spotify / SMTC)
const savedOstIdx = Number(localStorage.getItem('ba_ost_idx') || 0);
let trackIdx = Number.isFinite(savedOstIdx) ? Math.max(0, Math.min(PLAYLIST.length - 1, Math.floor(savedOstIdx))) : 0;
let trackSec = 0;

// Profile & Switchable Badge State
let profileName = localStorage.getItem('ba_profile_name') || 'Sensei';
let profileLevel = Number(localStorage.getItem('ba_profile_level') || 90);
let badgeMode = localStorage.getItem('ba_badge_mode') || 'level';
let liveCpu = 24;
let liveTemp = 48;
let liveRam = 8.4;
let liveGpu = 12;

// Dynamic Dock & Folder State (migrate legacy msedge.exe browser entry → Chrome)
let dockItems = loadJSON('ba_dock_v1', deepClone(DEFAULT_DOCK));
if (Array.isArray(dockItems)) {
  let migrated = false;
  dockItems = dockItems.map((item) => {
    if (item && item.id === 'browser' && item.path === 'msedge.exe') {
      migrated = true;
      return { ...item, label: 'Chrome', path: 'chrome.exe', icon: 'chrome' };
    }
    return item;
  });
  if (migrated) saveJSON('ba_dock_v1', dockItems);

  // One-time v2 migration: ensure universal Tools folder apps (Spotify & Discord) exist
  if (localStorage.getItem('ba_dock_migrated_v2') !== '1') {
    let changed = false;
    const ensureItem = (folder, entry) => {
      if (!Array.isArray(folder.items)) folder.items = [];
      const exists = folder.items.some((x) => {
        const lp = (x.path || '').toLowerCase();
        const ll = (x.label || '').toLowerCase();
        return lp.includes(entry.path.toLowerCase().replace('.exe', '')) || ll === entry.label.toLowerCase();
      });
      if (!exists) {
        folder.items.push(entry);
        changed = true;
      }
    };

    let tools = dockItems.find((x) => x && x.type === 'folder' && (x.id === 'tools' || (x.label || '').toLowerCase() === 'tools'));
    if (!tools) {
      tools = { id: 'tools', type: 'folder', label: 'Tools', items: [] };
      dockItems.push(tools);
      changed = true;
    }
    ensureItem(tools, { id: 'spotify', type: 'app', label: 'Spotify', path: 'Spotify.exe', icon: 'spotify', color: 'emerald' });
    ensureItem(tools, { id: 'discord_tool', type: 'app', label: 'Discord', path: 'Discord.exe', icon: 'discord', color: 'indigo' });

    if (changed) saveJSON('ba_dock_v1', dockItems);
    localStorage.setItem('ba_dock_migrated_v2', '1');
  }
}
let openFolderId = null;
let fPickColor = 'blue';
let fPickIcon = 'app';
let dPickColor = 'pink';
let dPickIcon = 'music';

// Audio Mixer & Quick Settings State
let mixer = loadJSON('ba_mixer', { muted: false, master: 80, bgm: 60, sfx: 75, voice: 55, device: 'speakers' });
let quickSettings = loadJSON('ba_quick_settings', {
  wifi: true,
  bluetooth: true,
  airplane: false,
  captions: false,
  nightlight: false,
  brightness: 100,
  hotspot: false,
  nearby: false,
  projectMode: 'PC only',
  powerMode: 'Balanced',
});
let qsPage = 1;
let runningApps = loadJSON('ba_running_v1', deepClone(DEFAULT_RUNNING_APPS));
if (!Array.isArray(runningApps)) runningApps = deepClone(DEFAULT_RUNNING_APPS);

function showToast(msg) {
  const el = $('#baToast');
  $('#baToastText').textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2300);
}

function showBubble(text, speakerName = null) {
  const el = $('#speechBubble');
  const sp = $('#speechSpeaker');
  const tx = $('#speechText');
  if (sp) sp.textContent = speakerName || getL2DShortName(getL2DById(activeL2DId));
  if (tx) tx.textContent = text;
  else el.textContent = text;
  el.classList.add('open');
  clearTimeout(bubbleTimer);
  bubbleTimer = setTimeout(() => el.classList.remove('open'), 4400);
}

// On-demand BA Click Ripple FX (0% idle CPU/GPU; skipped in dock-only window)
if (!dockOnly) (() => {
  const canvas = $('#particleCanvas');
  const ctx = canvas.getContext('2d');
  let w = 0, h = 0;
  const ripples = [];
  let rafId = 0;
  const resize = () => { w = canvas.width = window.innerWidth; h = canvas.height = window.innerHeight; };
  resize();
  window.addEventListener('resize', resize);
  const loop = (t) => {
    ctx.clearRect(0, 0, w, h);
    if (fxOn && ripples.length) {
      for (let i = ripples.length - 1; i >= 0; i--) {
        const rp = ripples[i];
        const age = (t - rp.born) / 420;
        if (age >= 1) { ripples.splice(i, 1); continue; }
        const ease = 1 - Math.pow(1 - age, 3);
        const alpha = (1 - age) * 0.78;
        ctx.save();
        ctx.strokeStyle = `rgba(137, 213, 253, ${alpha.toFixed(3)})`;
        ctx.lineWidth = 2.2 * (1 - age * 0.5);
        ctx.beginPath();
        ctx.arc(rp.x, rp.y, 7 + ease * 26, 0, Math.PI * 2);
        ctx.stroke();
        ctx.translate(rp.x, rp.y);
        ctx.rotate(Math.PI / 4 + ease * 0.45);
        const ds = 6 + ease * 14;
        ctx.strokeStyle = `rgba(255, 255, 255, ${(alpha * 0.9).toFixed(3)})`;
        ctx.lineWidth = 1.5;
        ctx.strokeRect(-ds / 2, -ds / 2, ds, ds);
        ctx.restore();
      }
    }
    if (ripples.length > 0 && fxOn) {
      rafId = requestAnimationFrame(loop);
    } else {
      rafId = 0;
      ctx.clearRect(0, 0, w, h);
    }
  };
  window.addEventListener('pointerdown', (e) => {
    if (!fxOn) return;
    ripples.push({ x: e.clientX, y: e.clientY, born: performance.now() });
    if (!rafId) rafId = requestAnimationFrame(loop);
  }, { passive: true });
})();

// Active Memorial Lobby (L2D) State
let activeL2DId = localStorage.getItem('ba_l2d_id') || 'Hoshino_swimsuit_home';
let l2dFavorites = loadJSON('ba_l2d_favs_v1', ['Hoshino_swimsuit_home']);
if (!Array.isArray(l2dFavorites)) l2dFavorites = ['Hoshino_swimsuit_home'];
let gazeOn = localStorage.getItem('ba_gaze_on') !== '0';
let gameModeOn = localStorage.getItem('ba_game_mode') !== '0';
let l2dRotateMin = Number(localStorage.getItem('ba_l2d_rotate_min') || 0);
let l2dRotateTimer = null;
let l2dFilter = 'all';
let l2dSearch = '';
let l2dLoadingId = null;
let l2dCachingId = null;
let lowBatteryWarned = false;
let hwBrightnessSupported = false;
let hwBrightTimer = null;
let momoNotes = loadJSON('ba_momo_notes_v1', [
  { id: 'n1', text: 'Cek tugas & kerjaan hari ini di Schale', done: false },
]);
if (!Array.isArray(momoNotes)) momoNotes = [];
let customBgmList = loadJSON('ba_custom_bgm_v1', []);
if (!Array.isArray(customBgmList)) customBgmList = [];
let customBgmIdx = Number(localStorage.getItem('ba_custom_bgm_idx') || -1);
let calViewYear = new Date().getFullYear();
let calViewMonth = new Date().getMonth();
let filesScope = 'desktop';
let filesCache = [];
let rctxTargetApp = null;

function getTimeGreeting(entry, name) {
  const hr = new Date().getHours();
  const short = getL2DShortName(entry);
  if (hr >= 0 && hr < 5) return `Masih begadang jam segini, ${name}? ${short} temani sebentar, lalu istirahat ya.`;
  if (hr >= 5 && hr < 11) return `Selamat pagi, ${name}! ${entry.greeting || `Semangat hari ini bareng ${short}~`}`;
  if (hr >= 11 && hr < 15) return `Selamat siang, ${name}! Jangan lupa makan siang ya.`;
  if (hr >= 15 && hr < 19) return `Sore, ${name}~ kerjaan hari ini hampir beres?`;
  return `Selamat malam, ${name}. Santai sebentar di lobby bareng ${short} yuk.`;
}

// Install offline L2D fetch interceptor BEFORE initializing PixiJS/Spine
if (!dockOnly) {
  installL2DFetchCache();
}

// Boot PixiJS 8 + Spine 4.2 L2D (skipped in dock-only window)
const l2d = dockOnly
  ? { setVoiceMuted() {}, setVoiceVolume() {}, setPaused() {}, setGazeEnabled() {}, capturePNG() { return null; }, async loadCharacter() { return false; } }
  : new HoshinoLobbyL2D({
      container: $('#l2dStage'),
      initialId: activeL2DId,
      onStatus: (state, msg, entry) => {
        const loader = $('#l2dLoading');
        const resolved = entry || getL2DById(activeL2DId);
        if (state === 'loading') {
          l2dLoadingId = resolved.id;
          $('#l2dLoadingText').textContent = msg || `Loading ${resolved.name}...`;
          loader.classList.remove('hide');
          renderL2DGrid();
        } else if (state === 'ready') {
          l2dLoadingId = null;
          activeL2DId = resolved.id;
          localStorage.setItem('ba_l2d_id', activeL2DId);
          document.title = `SCHALE — ${resolved.name} Lobby`;
          $('#l2dStage')?.setAttribute('aria-label', `${resolved.name} Live2D`);
          loader.classList.add('hide');
          renderActiveL2DCard();
          renderL2DGrid();
          updateL2DCacheLabel();
          const greet = getTimeGreeting(resolved, profileName);
          setTimeout(() => showBubble(greet, getL2DShortName(resolved)), 450);
        } else if (state === 'error') {
          l2dLoadingId = null;
          if (msg) showToast(msg);
          if (resolved.local) {
            $('#l2dLoadingText').textContent = `Gagal load L2D: ${msg}`;
          }
          renderL2DGrid();
        }
      },
      onDialogue: (line) => showBubble(line),
    });
if (!dockOnly) {
  l2d.setGazeEnabled(gazeOn);
  initL2DCache().then(() => updateL2DCacheLabel());
  l2d.init(activeL2DId);
}

// Apply Audio Mixer
function applyMixer(syncNative = false) {
  audio.setMixer({ muted: mixer.muted, masterVol: mixer.master / 100, bgmVol: mixer.bgm / 100, sfxVol: mixer.sfx / 100 });
  l2d.setVoiceMuted(mixer.muted);
  l2d.setVoiceVolume((mixer.master / 100) * (mixer.voice / 100));
  if (syncNative && isTauri()) {
    setMasterVolume(mixer.master);
    setMasterMute(mixer.muted);
  }
  $('#muteAllSwitch').classList.toggle('on', mixer.muted);
  $('#setVoice').classList.toggle('on', !mixer.muted && mixer.voice > 0);
  $('#volMaster').value = mixer.master;
  $('#volBgm').value = mixer.bgm;
  $('#volSfx').value = mixer.sfx;
  $('#volVoice').value = mixer.voice;
  $('#volMasterTxt').textContent = `${mixer.master}%`;
  $('#volBgmTxt').textContent = `${mixer.bgm}%`;
  $('#volSfxTxt').textContent = `${mixer.sfx}%`;
  $('#volVoiceTxt').textContent = `${mixer.voice}%`;
  saveJSON('ba_mixer', mixer);
}

// Render top-left Profile & Badge Card
function renderBadgeCard() {
  const now = new Date();
  $('#profileNameText').textContent = profileName || 'Sensei';
  const lbl = $('#badgeLabel');
  const val = $('#badgeValue');
  const bar = $('#badgeBar');
  const sub = $('#badgeSub');

  if (badgeMode === 'calendar') {
    const months = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
    const days = ['MINGGU', 'SENIN', 'SELASA', 'RABU', 'KAMIS', 'JUMAT', 'SABTU'];
    const dayPct = Math.round(((now.getHours() * 60 + now.getMinutes()) / 1440) * 100);
    lbl.textContent = months[now.getMonth()];
    val.textContent = String(now.getDate()).padStart(2, '0');
    bar.style.width = `${dayPct}%`;
    bar.style.background = '#89D5FD';
    sub.textContent = `${days[now.getDay()]} • ${dayPct}%`;
    sub.style.color = '#89D5FD';
  } else if (badgeMode === 'temp') {
    const color = liveTemp < 60 ? '#89D5FD' : liveTemp <= 75 ? '#FFE433' : '#FF7597';
    lbl.textContent = 'CPU°';
    val.textContent = String(liveTemp);
    bar.style.width = `${Math.min(100, liveTemp)}%`;
    bar.style.background = color;
    sub.textContent = liveTemp < 60 ? 'COOL' : liveTemp <= 75 ? 'WARM' : 'HOT';
    sub.style.color = color;
  } else if (badgeMode === 'weather') {
    const w = liveWeather || { temp: '25°C', desc: 'Cerah', city: 'ID' };
    lbl.textContent = '°C';
    val.textContent = String(w.temp).replace(/[^\d-]/g, '') || '25';
    bar.style.width = '100%';
    bar.style.background = '#89D5FD';
    sub.textContent = `${String(w.desc).toUpperCase()} • ${w.city || 'ID'}`;
    sub.style.color = '#89D5FD';
  } else {
    lbl.textContent = 'Lv.';
    val.textContent = String(Math.max(1, Math.min(999, profileLevel || 90)));
    bar.style.width = '100%';
    bar.style.background = '#FFE433';
    sub.textContent = 'MAX';
    sub.style.color = '#FFE433';
  }
  $$('#badgeModeGrid .mode-pill').forEach((p) => p.classList.toggle('active', p.dataset.mode === badgeMode));
  $('#customLevelRow').style.display = badgeMode === 'level' ? 'flex' : 'none';
}

// Weather & Network Status State (Dock Right)
const WEATHER_PRESETS = [
  { temp: '25°C', desc: 'Cerah', icon: 'sun' },
  { temp: '27°C', desc: 'Berawan', icon: 'cloud' },
  { temp: '23°C', desc: 'Hujan', icon: 'rain' },
];
const WEATHER_ICON_SVG = {
  sun: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="4.8" fill="#FFB81C"/><g stroke="#FF9900" stroke-width="2" stroke-linecap="round"><line x1="12" y1="2.5" x2="12" y2="5"/><line x1="12" y1="19" x2="12" y2="21.5"/><line x1="2.5" y1="12" x2="5" y2="12"/><line x1="19" y1="12" x2="21.5" y2="12"/><line x1="5.3" y1="5.3" x2="7.1" y2="7.1"/><line x1="16.9" y1="16.9" x2="18.7" y2="18.7"/><line x1="18.7" y1="5.3" x2="16.9" y2="7.1"/><line x1="7.1" y1="16.9" x2="5.3" y2="18.7"/></g></svg>',
  cloud: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none"><circle cx="9.2" cy="9.5" r="3.6" fill="#FFB81C"/><path d="M7.5 18h9.2a3.3 3.3 0 0 0 .4-6.58A4.6 4.6 0 0 0 8.3 10.7a3.6 3.6 0 0 0-.8 7.3z" fill="#7FB8E6"/></svg>',
  rain: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none"><path d="M6.8 14.8h10a3.1 3.1 0 0 0 .4-6.18A4.5 4.5 0 0 0 8.4 8a3.4 3.4 0 0 0-1.6 6.8z" fill="#6395BD"/><line x1="9" y1="17.2" x2="7.8" y2="20.4" stroke="#2BB6FA" stroke-width="1.9" stroke-linecap="round"/><line x1="13" y1="17.2" x2="11.8" y2="20.4" stroke="#2BB6FA" stroke-width="1.9" stroke-linecap="round"/><line x1="17" y1="17.2" x2="15.8" y2="20.4" stroke="#2BB6FA" stroke-width="1.9" stroke-linecap="round"/></svg>',
};
const NET_ICON_SVG = {
  lan: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2.5" y="5" width="11.5" height="9" rx="1.5"/><line x1="5.5" y1="18" x2="11" y2="18"/><line x1="8.2" y1="14" x2="8.2" y2="18"/><rect x="17" y="4.5" width="4.5" height="6" rx="1"/><line x1="19.25" y1="10.5" x2="19.25" y2="18"/></svg>',
  wifi: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"><path d="M2.5 9.2a14 14 0 0 1 19 0" opacity="0.72"/><path d="M5.5 12.8a9.5 9.5 0 0 1 13 0"/><path d="M8.8 16.2a5 5 0 0 1 6.4 0"/><circle cx="12" cy="19.5" r="1.4" fill="currentColor" stroke="none"/></svg>',
  offline: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="8.5"/><line x1="6" y1="18" x2="18" y2="6"/></svg>',
};
let weatherIdx = Math.max(0, Math.min(WEATHER_PRESETS.length - 1, Number(localStorage.getItem('ba_weather_idx') || 0)));
let liveWeather = loadJSON('ba_live_weather', null);
let netMode = localStorage.getItem('ba_net_mode') || 'lan';
let startPinned = loadJSON('ba_start_pinned_v1', deepClone(START_PINNED_APPS));
if (!Array.isArray(startPinned)) startPinned = deepClone(START_PINNED_APPS);
let configSaveTimer = null;

function persistConfigToDisk() {
  if (!isTauri() || dockOnly) return;
  clearTimeout(configSaveTimer);
  configSaveTimer = setTimeout(() => {
    saveConfig({
      profileName,
      profileLevel,
      badgeMode,
      l2dId: activeL2DId,
      l2dFavorites,
      gazeOn,
      gameModeOn,
      l2dRotateMin,
      momoNotes,
      customBgmList,
      dockItems,
      startPinned,
      autoHideDock,
      mixer,
      quickSettings,
    });
  }, 500);
}

function wmoToWeather(code) {
  if (code === 0) return { desc: 'Cerah', icon: 'sun' };
  if ([1, 2, 3, 45, 48].includes(code)) return { desc: 'Berawan', icon: 'cloud' };
  return { desc: 'Hujan', icon: 'rain' };
}

async function fetchLiveWeather(force = false) {
  if (!navigator.onLine) return;
  if (!force && liveWeather && Date.now() - (liveWeather.ts || 0) < 30 * 60 * 1000) return;
  try {
    let lat = -6.2088;
    let lon = 106.8456;
    let city = 'ID';
    try {
      const geoRes = await fetch('https://get.geojs.io/v1/ip/geo.json');
      if (geoRes.ok) {
        const geo = await geoRes.json();
        if (geo && geo.latitude && geo.longitude) {
          lat = Number(geo.latitude);
          lon = Number(geo.longitude);
          city = (geo.city || geo.country_code || 'ID').slice(0, 12);
        }
      }
    } catch {}
    const wRes = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current_weather=true`);
    if (!wRes.ok) return;
    const data = await wRes.json();
    const cw = data && data.current_weather;
    if (!cw) return;
    const mapped = wmoToWeather(Number(cw.weathercode));
    liveWeather = {
      temp: `${Math.round(Number(cw.temperature))}°C`,
      desc: mapped.desc,
      icon: mapped.icon,
      city,
      ts: Date.now(),
    };
    saveJSON('ba_live_weather', liveWeather);
    renderDockWeather();
    if (badgeMode === 'weather') renderBadgeCard();
    if (isTauri() && !dockOnly) syncDockState();
  } catch {}
}

function renderDockWeather() {
  const w = liveWeather || WEATHER_PRESETS[weatherIdx] || WEATHER_PRESETS[0];
  const iconEl = $('#dockWeatherIcon');
  const tempEl = $('#dockWeatherTemp');
  const descEl = $('#dockWeatherDesc');
  const btn = $('#dockWeatherBtn');
  if (iconEl) iconEl.innerHTML = WEATHER_ICON_SVG[w.icon] || WEATHER_ICON_SVG.sun;
  if (tempEl) tempEl.textContent = w.temp;
  if (descEl) descEl.textContent = w.desc;
  if (btn && liveWeather) btn.title = `Cuaca ${liveWeather.city || ''}: ${w.temp} ${w.desc} (Klik untuk refresh)`;
}

function renderDockNet() {
  const btn = $('#dockNetBtn');
  const iconEl = $('#dockNetIcon');
  if (!btn || !iconEl) return;
  let state = 'offline';
  let label = 'Offline';
  if (!navigator.onLine || quickSettings.airplane) {
    state = 'offline';
    label = quickSettings.airplane ? 'Airplane mode' : 'Tidak ada internet';
  } else if (netMode === 'lan') {
    state = 'lan';
    label = 'LAN (Ethernet)';
  } else if (quickSettings.wifi) {
    state = 'wifi';
    label = 'Wi-Fi';
  } else {
    state = 'offline';
    label = 'Wi-Fi Off';
  }
  iconEl.innerHTML = NET_ICON_SVG[state];
  btn.classList.toggle('offline', state === 'offline');
  btn.title = `Internet: ${label} (Klik: ganti LAN / Wi-Fi)`;
  btn.dataset.netState = state;
}

// Live 24h Clock & Date (DD/MM/YYYY)
function updateClock() {
  const now = new Date();
  $('#dockClock').textContent = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  const dateEl = $('#dockDate');
  if (dateEl) {
    dateEl.textContent = `${String(now.getDate()).padStart(2, '0')}/${String(now.getMonth() + 1).padStart(2, '0')}/${now.getFullYear()}`;
  }
  if (badgeMode === 'calendar') renderBadgeCard();
}
updateClock();
setInterval(updateClock, 10000);

$('#dockWeatherBtn')?.addEventListener('click', async () => {
  audio.click();
  if (isTauri()) {
    showToast('Memperbarui cuaca...');
    await fetchLiveWeather(true);
    if (liveWeather) showToast(`Cuaca ${liveWeather.city || ''}: ${liveWeather.temp} ${liveWeather.desc}`);
    return;
  }
  liveWeather = null;
  weatherIdx = (weatherIdx + 1) % WEATHER_PRESETS.length;
  localStorage.setItem('ba_weather_idx', String(weatherIdx));
  renderDockWeather();
  const w = WEATHER_PRESETS[weatherIdx];
  showToast(`Cuaca (demo): ${w.temp} ${w.desc}`);
});

$('#dockNetBtn')?.addEventListener('click', () => {
  audio.click();
  if (isTauri()) {
    openSystemAction('wifi');
    return;
  }
  if (netMode === 'lan') {
    netMode = 'wifi';
    quickSettings.airplane = false;
    quickSettings.wifi = true;
    saveJSON('ba_quick_settings', quickSettings);
    showToast('Internet: Wi-Fi (demo — deteksi otomatis di .exe)');
  } else {
    netMode = 'lan';
    quickSettings.airplane = false;
    saveJSON('ba_quick_settings', quickSettings);
    showToast('Internet: LAN (Ethernet) (demo — deteksi otomatis di .exe)');
  }
  localStorage.setItem('ba_net_mode', netMode);
  renderDockNet();
  if ($('#modal-workspace').style.display === 'flex') renderWorkspace();
});

window.addEventListener('online', renderDockNet);
window.addEventListener('offline', renderDockNet);

// Live telemetry + Task Manager (Real Win32/sysinfo in Tauri, demo in browser)
function renderProcesses() {
  const body = $('#procTableBody');
  if (!body) return;
  body.innerHTML = '';
  const note = $('#tmFooterNote');
  if (note && isTauri()) note.textContent = 'Data proses live dari Windows (sysinfo)';
  if (Array.isArray(nativeProcs) && nativeProcs.length) {
    nativeProcs.forEach((p) => {
      const tr = document.createElement('tr');
      tr.innerHTML = `<td><strong></strong></td><td style="color:var(--ba-muted);">${p.desc}</td><td class="mono">${Number(p.cpu || 0).toFixed(1)}%</td><td class="mono">${p.ram} MB</td><td class="mono"><button type="button" class="proc-end-btn">End</button></td>`;
      tr.querySelector('strong').textContent = p.name;
      tr.querySelector('.proc-end-btn').addEventListener('click', async () => {
        audio.back();
        const ok = await killProcess(p.pid);
        showToast(ok ? `Menghentikan: ${p.name}` : `Gagal menghentikan: ${p.name}`);
        setTimeout(tickTelemetry, 450);
      });
      body.appendChild(tr);
    });
    return;
  }
  MOCK_PROCESSES.forEach((p) => {
    const cpu = Math.max(0.2, p.cpu + (Math.random() - 0.5) * 1.4).toFixed(1);
    const ram = Math.max(40, Math.round(p.ram + (Math.random() - 0.5) * 28));
    const tr = document.createElement('tr');
    tr.innerHTML = `<td><strong>${p.name}</strong></td><td style="color:var(--ba-muted);">${p.desc}</td><td class="mono">${cpu}%</td><td class="mono">${ram} MB</td><td class="mono"><span style="color:var(--ba-muted);font-size:9.5px;">—</span></td>`;
    body.appendChild(tr);
  });
}

async function tickTelemetry() {
  if (isTauri()) {
    if (dockOnly) return;
    const taskMgrOpen = $('#modal-taskmgr').style.display === 'flex';
    const stats = await getSystemStats(taskMgrOpen);
    if (!stats) return;
    liveCpu = stats.cpu;
    liveRam = stats.ram_used_gb;
    const totalRam = stats.ram_total_gb || 16;
    const ramPct = Math.min(100, Math.round((liveRam / totalRam) * 100));
    liveTemp = Math.max(38, Math.min(88, 40 + Math.round(liveCpu * 0.45)));
    if (taskMgrOpen && Array.isArray(stats.processes)) nativeProcs = stats.processes;
    $('#valCpu').textContent = `${liveCpu}/100`;
    $('#valRam').textContent = `${liveRam.toFixed(1)} / ${totalRam}G`;
    $('#valBat').textContent = `${stats.battery_pct}%`;
    $('#tpCpuText').textContent = `${liveCpu}%`;
    $('#tpCpuBar').style.width = `${liveCpu}%`;
    $('#tpRamText').textContent = `${liveRam.toFixed(1)} / ${totalRam} GB`;
    $('#tpRamBar').style.width = `${ramPct}%`;
    $('#tpBatText').textContent = `${stats.battery_pct}% ${stats.ac_online ? 'AC' : 'BAT'}`;
    $('#tpBatBar').style.width = `${stats.battery_pct}%`;
    $('#tmCpuNum').textContent = `${liveCpu}%`;
    $('#tmCpuBar').style.width = `${liveCpu}%`;
    $('#tmRamNum').textContent = `${liveRam.toFixed(1)}G`;
    $('#tmRamBar').style.width = `${ramPct}%`;
    $('#tmGpuNum').textContent = `${stats.ac_online ? 'AC' : 'BAT'}`;
    $('#tmGpuBar').style.width = `${stats.battery_pct}%`;
    if (stats.net_mode && stats.net_mode !== netMode) {
      netMode = stats.net_mode;
      renderDockNet();
    }
    netAutoDetected = true;
    const shouldPause = gameModeOn
      ? Boolean(stats.fullscreen_active || stats.desktop_covered || document.hidden)
      : Boolean(stats.desktop_covered || document.hidden);
    l2d.setPaused(shouldPause);
    if (!stats.ac_online && stats.battery_pct <= 20 && !lowBatteryWarned) {
      lowBatteryWarned = true;
      showBubble(`Baterai tinggal ${stats.battery_pct}% nih, Sensei! Jangan lupa colok charger ya.`);
    } else if (stats.ac_online || stats.battery_pct > 25) {
      lowBatteryWarned = false;
    }
    if (badgeMode === 'temp') renderBadgeCard();
    if (taskMgrOpen) renderProcesses();
    return;
  }

  liveCpu = Math.max(8, Math.min(44, 18 + Math.round((Math.random() - 0.45) * 16)));
  liveTemp = Math.max(40, Math.min(68, 44 + Math.round(liveCpu * 0.45)));
  liveRam = Number((8.1 + Math.random() * 1.1).toFixed(1));
  liveGpu = Math.max(6, Math.min(34, 11 + Math.round((Math.random() - 0.45) * 10)));
  const ramPct = Math.round((liveRam / 16) * 100);
  $('#valCpu').textContent = `${liveCpu}/100`;
  $('#valRam').textContent = `${liveRam.toFixed(1)} / 16G`;
  $('#tpCpuText').textContent = `${liveCpu}%`;
  $('#tpCpuBar').style.width = `${liveCpu}%`;
  $('#tpRamText').textContent = `${liveRam.toFixed(1)} / 16 GB`;
  $('#tpRamBar').style.width = `${ramPct}%`;
  $('#tmCpuNum').textContent = `${liveCpu}%`;
  $('#tmCpuBar').style.width = `${liveCpu}%`;
  $('#tmRamNum').textContent = `${liveRam.toFixed(1)}G`;
  $('#tmRamBar').style.width = `${ramPct}%`;
  $('#tmGpuNum').textContent = `${liveGpu}%`;
  $('#tmGpuBar').style.width = `${liveGpu}%`;
  if (badgeMode === 'temp') renderBadgeCard();
  if ($('#modal-taskmgr').style.display === 'flex') renderProcesses();
}
if (!dockOnly) {
  setInterval(tickTelemetry, isTauri() ? 3000 : 3800);
}
if (!dockOnly) {
  document.addEventListener('visibilitychange', () => l2d.setPaused(document.hidden));
}

// Modals Manager
const backdrop = $('#modalBackdrop');
function openModal(id) {
  audio.open();
  $$('.ba-modal').forEach((m) => { m.style.display = 'none'; });
  const target = $(`#modal-${id}`);
  if (target) { target.style.display = 'flex'; backdrop.classList.add('open'); }
}
function closeModal() { audio.back(); backdrop.classList.remove('open'); }
backdrop.addEventListener('click', (e) => { if (e.target === backdrop) closeModal(); });
$$('[data-close-modal]').forEach((btn) => btn.addEventListener('click', closeModal));

// Telemetry popover
const pop = $('#telemetryPopover');
$$('[data-popover="telemetry"]').forEach((el) => {
  el.addEventListener('click', (e) => { e.stopPropagation(); audio.click(); pop.classList.toggle('open'); });
});
$('#closeTelemetry').addEventListener('click', () => { audio.back(); pop.classList.remove('open'); });
document.addEventListener('click', (e) => {
  if (!pop.contains(e.target) && !e.target.closest('[data-popover="telemetry"]')) pop.classList.remove('open');
});

// ============================================================
// SPOTIFY / SMTC STYLE BGM PLAYER
// ============================================================
const fmtTime = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
let bgmShuffle = localStorage.getItem('ba_ost_shuffle') === '1';
let bgmLoopOne = localStorage.getItem('ba_ost_loop') === '1';
let bgmFavorites = loadJSON('ba_ost_favs_v1', []);
if (!Array.isArray(bgmFavorites)) bgmFavorites = [];
let musicFilter = 'all';
let preferOfflineBgm = false;
let lastMediaSession = null;

function syncMusicToggleButtons() {
  $('#shuffleBgmBtn')?.classList.toggle('active', bgmShuffle);
  $('#musicModalShuffleBtn')?.classList.toggle('active', bgmShuffle);
  $('#loopBgmBtn')?.classList.toggle('active', bgmLoopOne);
  const pill = $('#musicCountPill');
  if (pill) pill.textContent = `${PLAYLIST.length} OST`;
  const badge = $('#musicModalCountBadge');
  if (badge) badge.textContent = `${PLAYLIST.length} LAGU`;
}

function nextPlaylistIndex(step = 1) {
  if (bgmShuffle && PLAYLIST.length > 1) {
    let pick = trackIdx;
    for (let i = 0; i < 6 && pick === trackIdx; i++) {
      pick = Math.floor(Math.random() * PLAYLIST.length);
    }
    return pick;
  }
  return ((trackIdx + step) % PLAYLIST.length + PLAYLIST.length) % PLAYLIST.length;
}

function toggleBgmShuffle() {
  audio.click();
  bgmShuffle = !bgmShuffle;
  localStorage.setItem('ba_ost_shuffle', bgmShuffle ? '1' : '0');
  syncMusicToggleButtons();
  showToast(bgmShuffle ? 'Shuffle OST: ON' : 'Shuffle OST: OFF');
}

function toggleBgmLoopOne() {
  audio.click();
  bgmLoopOne = !bgmLoopOne;
  localStorage.setItem('ba_ost_loop', bgmLoopOne ? '1' : '0');
  audio.setLoopOne(bgmLoopOne);
  syncMusicToggleButtons();
  showToast(bgmLoopOne ? 'Loop 1 Lagu: ON' : 'Loop 1 Lagu: OFF');
}

function toggleMusicFavorite(trackId) {
  audio.click();
  const exists = bgmFavorites.includes(trackId);
  if (exists) bgmFavorites = bgmFavorites.filter((id) => id !== trackId);
  else bgmFavorites.push(trackId);
  saveJSON('ba_ost_favs_v1', bgmFavorites);
  renderMusicModal();
}

function updateMusicNowCard() {
  const t = PLAYLIST[trackIdx];
  if (!t) return;
  const thumb = $('#musicNowThumb');
  const kicker = $('#musicNowKicker');
  const title = $('#musicNowTitle');
  const artist = $('#musicNowArtist');
  const playBtn = $('#musicModalPlayBtn');
  if (mediaSessionActive && lastMediaSession && lastMediaSession.title) {
    const isSpotify = String(lastMediaSession.source_app || '').toLowerCase().includes('spotify');
    if (thumb) {
      thumb.style.background = lastMediaSession.cover_data_url
        ? `url("${lastMediaSession.cover_data_url}") center / cover no-repeat`
        : `url("${t.coverImg}") center / cover no-repeat`;
    }
    if (kicker) kicker.textContent = isSpotify ? (nativeMediaPlaying ? 'SPOTIFY AKTIF • LIVE' : 'SPOTIFY • DIJEDA') : 'MEDIA WINDOWS AKTIF';
    if (title) title.textContent = lastMediaSession.title;
    if (artist) artist.textContent = lastMediaSession.artist || lastMediaSession.source_app || 'Spotify';
    if (playBtn) playBtn.textContent = nativeMediaPlaying ? 'Pause' : 'Play';
    return;
  }
  if (thumb) thumb.style.background = t.coverImg ? `url("${t.coverImg}") center / cover no-repeat` : t.cover;
  if (kicker) kicker.textContent = audio.bgmPlaying ? 'SEDANG DIPUTAR • OFFLINE OST' : 'OFFLINE OST • SIAP DIPUTAR';
  if (title) title.textContent = t.title;
  if (artist) artist.textContent = t.artist;
  if (playBtn) playBtn.textContent = audio.bgmPlaying ? 'Pause' : 'Play';
}

function renderMusicModal() {
  updateMusicNowCard();
  syncMusicToggleButtons();
  const wrap = $('#musicTrackList');
  if (!wrap) return;
  const rawQ = ($('#musicSearchInput')?.value || '').trim().toLowerCase();
  const clearBtn = $('#musicSearchClear');
  if (clearBtn) clearBtn.classList.toggle('visible', rawQ.length > 0);

  $$('#musicFilterBar .l2d-filter-pill').forEach((p) => {
    p.classList.toggle('active', p.dataset.mfilter === musicFilter);
  });

  const tokens = rawQ ? rawQ.split(/\s+/).filter(Boolean) : [];
  const filtered = PLAYLIST.map((t, idx) => ({ t, idx })).filter(({ t }) => {
    if (musicFilter === 'favorites' && !bgmFavorites.includes(t.id)) return false;
    if (musicFilter !== 'all' && musicFilter !== 'favorites') {
      if (!(t.artist || '').toLowerCase().includes(musicFilter.toLowerCase())) return false;
    }
    if (tokens.length) {
      const hay = `${String(t.num || '').padStart(3, '0')} ${t.title} ${t.artist}`.toLowerCase();
      if (!tokens.every((tk) => hay.includes(tk))) return false;
    }
    return true;
  });

  const badge = $('#musicModalCountBadge');
  if (badge) badge.textContent = `${filtered.length} / ${PLAYLIST.length}`;

  wrap.innerHTML = '';
  if (!filtered.length) {
    wrap.innerHTML = '<div style="text-align:center;color:var(--ba-muted);font-size:12px;padding:24px 12px;">Tidak ada lagu yang cocok.</div>';
    return;
  }

  filtered.forEach(({ t, idx }) => {
    const isActive = idx === trackIdx && !mediaSessionActive;
    const isFav = bgmFavorites.includes(t.id);
    const row = document.createElement('div');
    row.className = `music-track-row${isActive ? ' active' : ''}`;
    const leadHtml = isActive && audio.bgmPlaying
      ? '<span class="music-row-eq" aria-hidden="true"><i></i><i></i><i></i></span>'
      : `<span class="music-row-num">${String(t.num || idx + 1).padStart(2, '0')}</span>`;
    row.innerHTML = `
      ${leadHtml}
      <span class="music-row-meta">
        <span class="music-row-title"></span>
        <span class="music-row-artist"></span>
      </span>
      <span class="music-row-dur">${fmtTime(t.duration)}</span>
      <button type="button" class="music-fav-btn${isFav ? ' active' : ''}" title="${isFav ? 'Hapus dari Favorit' : 'Tambah ke Favorit'}">${isFav ? '★' : '☆'}</button>
    `;
    row.querySelector('.music-row-title').textContent = t.title;
    row.querySelector('.music-row-artist').textContent = t.artist;
    row.addEventListener('click', (e) => {
      if (e.target.closest('.music-fav-btn')) return;
      audio.click();
      preferOfflineBgm = true;
      mediaSessionActive = false;
      audio.setExternalMediaPlaying(false);
      selectPlaylistTrack(idx, { autoplay: true });
      $('#setBgm')?.classList.add('on');
      setPlayIcon(true);
      renderMusicModal();
      showToast(`Memutar OST: ${t.title}`);
    });
    row.querySelector('.music-fav-btn').addEventListener('click', (e) => {
      e.stopPropagation();
      toggleMusicFavorite(t.id);
    });
    wrap.appendChild(row);
  });
}

function openMusicModal() {
  audio.click();
  renderMusicModal();
  openModal('music');
  setTimeout(() => {
    const active = $('#musicTrackList .music-track-row.active');
    if (active) active.scrollIntoView({ block: 'center' });
    $('#musicSearchInput')?.focus();
  }, 60);
}

function syncBgmProgressUI(cur, dur) {
  const t = PLAYLIST[trackIdx];
  const safeDur = dur > 0 ? dur : (t ? t.duration : 1);
  const safeCur = Math.max(0, Math.min(safeDur, cur || 0));
  $('#trackCurTime').textContent = fmtTime(safeCur);
  $('#trackDurTime').textContent = fmtTime(safeDur);
  $('#trackProgress').style.width = `${Math.min(100, (safeCur / safeDur) * 100)}%`;
}
function renderTrack() {
  const t = PLAYLIST[trackIdx];
  $('#trackTitle').textContent = t.title;
  $('#trackArtist').textContent = t.artist;
  const coverEl = $('#trackCover');
  coverEl.style.background = t.coverImg ? `url("${t.coverImg}") center / cover no-repeat` : t.cover;
  const backdropEl = $('#trackBackdrop');
  if (backdropEl) backdropEl.style.background = t.cover;
  const tag = $('#musicSourceTag');
  if (tag && !mediaSessionActive) {
    const label = audio.customTrackUrl ? 'CUSTOM' : (t.source || 'BA OST');
    tag.textContent = label;
    tag.classList.remove('is-spotify');
  }
  const realDur = audio.customTrackUrl ? 0 : audio.getBgmDuration();
  const realCur = audio.customTrackUrl ? 0 : audio.getBgmTime();
  syncBgmProgressUI(realDur > 0 ? realCur : trackSec, realDur > 0 ? realDur : t.duration);
  if ($('#modal-music')?.style.display === 'flex') updateMusicNowCard();
}
function selectPlaylistTrack(idx, { autoplay = false } = {}) {
  trackIdx = ((idx % PLAYLIST.length) + PLAYLIST.length) % PLAYLIST.length;
  localStorage.setItem('ba_ost_idx', String(trackIdx));
  trackSec = 0;
  const t = PLAYLIST[trackIdx];
  audio.setPlaylistTrack(t.src, { autoplay });
  renderTrack();
}
function setPlayIcon(playing) {
  const isPlaying = Boolean(playing);
  $('#musicBanner')?.classList.toggle('is-playing', isPlaying);
  $('#playIcon').innerHTML = isPlaying
    ? '<rect x="5" y="4" width="5" height="16" rx="1"/><rect x="14" y="4" width="5" height="16" rx="1"/>'
    : '<polygon points="6,4 20,12 6,20"/>';
  const tag = $('#musicSourceTag');
  if (tag && !mediaSessionActive) {
    const t = PLAYLIST[trackIdx];
    const label = audio.customTrackUrl ? 'CUSTOM' : (t && t.source ? t.source : 'BA OST');
    tag.textContent = label;
    tag.classList.remove('is-spotify');
  }
  if ($('#modal-music')?.style.display === 'flex') updateMusicNowCard();
}
function toggleBgm() {
  if (isTauri() && mediaSessionActive) {
    mediaControl('play_pause');
    nativeMediaPlaying = !nativeMediaPlaying;
    setPlayIcon(nativeMediaPlaying);
    return;
  }
  const playing = audio.toggleBgm();
  if (playing) preferOfflineBgm = true;
  $('#setBgm').classList.toggle('on', playing);
  setPlayIcon(playing);
}
audio.setLoopOne(bgmLoopOne);
audio.onTrackEnded = () => {
  if (mediaSessionActive || audio.customTrackUrl || bgmLoopOne) return;
  selectPlaylistTrack(nextPlaylistIndex(1), { autoplay: true });
  if ($('#modal-music')?.style.display === 'flex') renderMusicModal();
};
audio.onTimeUpdate = (cur, dur) => {
  if (mediaSessionActive || audio.customTrackUrl) return;
  trackSec = cur;
  syncBgmProgressUI(cur, dur);
};
$('#playTrack').addEventListener('click', toggleBgm);
$('#musicModalPlayBtn')?.addEventListener('click', () => {
  toggleBgm();
  renderMusicModal();
});
$('#trackCover')?.addEventListener('click', toggleBgm);
$('#trackCover')?.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault();
    toggleBgm();
  }
});
$('#selectMusicBtn')?.addEventListener('click', openMusicModal);
$('#musicSourceTag')?.addEventListener('click', (e) => {
  e.stopPropagation();
  openMusicModal();
});
$('#musicSourceTag')?.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault();
    openMusicModal();
  }
});
$('#shuffleBgmBtn')?.addEventListener('click', toggleBgmShuffle);
$('#musicModalShuffleBtn')?.addEventListener('click', toggleBgmShuffle);
$('#loopBgmBtn')?.addEventListener('click', toggleBgmLoopOne);
$('#musicSearchInput')?.addEventListener('input', renderMusicModal);
$('#musicSearchClear')?.addEventListener('click', () => {
  audio.click();
  if ($('#musicSearchInput')) {
    $('#musicSearchInput').value = '';
    renderMusicModal();
    $('#musicSearchInput').focus();
  }
});
$$('#musicFilterBar .l2d-filter-pill').forEach((btn) => {
  btn.addEventListener('click', () => {
    audio.click();
    musicFilter = btn.dataset.mfilter || 'all';
    renderMusicModal();
  });
});
$('#prevTrack').addEventListener('click', () => {
  audio.click();
  if (isTauri() && mediaSessionActive) {
    mediaControl('prev');
    return;
  }
  preferOfflineBgm = true;
  selectPlaylistTrack(nextPlaylistIndex(-1), { autoplay: audio.bgmPlaying });
});
$('#nextTrack').addEventListener('click', () => {
  audio.click();
  if (isTauri() && mediaSessionActive) {
    mediaControl('next');
    return;
  }
  preferOfflineBgm = true;
  selectPlaylistTrack(nextPlaylistIndex(1), { autoplay: audio.bgmPlaying });
});
$('#trackScrub').addEventListener('click', (e) => {
  if (isTauri() && mediaSessionActive) return;
  const rect = e.currentTarget.getBoundingClientRect();
  const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
  const dur = audio.getBgmDuration() || PLAYLIST[trackIdx].duration;
  const targetSec = ratio * dur;
  trackSec = targetSec;
  audio.seekBgm(targetSec);
  syncBgmProgressUI(targetSec, dur);
});
async function pollMediaSession() {
  if (!isTauri()) return;
  const m = await getMediaSession();
  lastMediaSession = m && m.title ? m : null;
  if (!m || !m.title) {
    const wasActive = mediaSessionActive;
    mediaSessionActive = false;
    preferOfflineBgm = false;
    audio.setExternalMediaPlaying(false);
    if (wasActive) {
      renderTrack();
      setPlayIcon(audio.bgmPlaying);
    }
    return;
  }
  if (m.playing) {
    preferOfflineBgm = false;
  } else if (preferOfflineBgm && audio.bgmPlaying) {
    // User explicitly chose offline BA OST while Spotify is paused in the background.
    mediaSessionActive = false;
    audio.setExternalMediaPlaying(false);
    return;
  }
  mediaSessionActive = true;
  nativeMediaPlaying = Boolean(m.playing);
  audio.setExternalMediaPlaying(nativeMediaPlaying);
  $('#trackTitle').textContent = m.title;
  $('#trackArtist').textContent = m.artist || m.source_app || 'Spotify';
  const tag = $('#musicSourceTag');
  const srcLower = String(m.source_app || '').toLowerCase();
  const isSpotify = srcLower.includes('spotify');
  if (tag) {
    tag.textContent = isSpotify ? 'SPOTIFY' : 'MEDIA';
    tag.classList.toggle('is-spotify', isSpotify);
  }
  const coverBg = m.cover_data_url
    ? `url("${m.cover_data_url}") center / cover no-repeat`
    : (PLAYLIST[0].coverImg ? `url("${PLAYLIST[0].coverImg}") center / cover no-repeat` : PLAYLIST[0].cover);
  $('#trackCover').style.background = coverBg;
  const backdropEl = $('#trackBackdrop');
  if (backdropEl) backdropEl.style.background = m.cover_data_url ? coverBg : PLAYLIST[0].cover;
  $('#trackCurTime').textContent = fmtTime(m.position_sec || 0);
  $('#trackDurTime').textContent = fmtTime(m.duration_sec || 0);
  const pct = m.duration_sec > 0 ? Math.min(100, ((m.position_sec || 0) / m.duration_sec) * 100) : 0;
  $('#trackProgress').style.width = `${pct}%`;
  setPlayIcon(nativeMediaPlaying);
}
if (isTauri() && !dockOnly) setInterval(pollMediaSession, 2500);
if (!dockOnly) audio.setPlaylistTrack(PLAYLIST[trackIdx].src, { autoplay: false });
syncMusicToggleButtons();
renderTrack();

// ============================================================
// DYNAMIC DOCK: CUSTOM .EXE APPS + SMART FOLDERS
// ============================================================
function renderSwatches(containerId, current, onPick) {
  const wrap = $(`#${containerId}`);
  wrap.innerHTML = '';
  APP_COLOR_PRESETS.forEach((c) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = `swatch-btn ${c.id === current ? 'active' : ''}`;
    b.style.background = c.css;
    b.title = c.label;
    b.addEventListener('click', () => { audio.click(); onPick(c.id); renderSwatches(containerId, c.id, onPick); });
    wrap.appendChild(b);
  });
}

function renderIconPicker(containerId, current, onPick) {
  const wrap = $(`#${containerId}`);
  wrap.innerHTML = '';
  APP_ICON_PRESETS.forEach((ic) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = `icon-pick-btn ${ic.id === current ? 'active' : ''}`;
    b.title = ic.label;
    b.setAttribute('aria-label', ic.label);
    b.innerHTML = makeSvg(ic.id, 14);
    b.addEventListener('click', () => { audio.click(); onPick(ic.id); renderIconPicker(containerId, ic.id, onPick); });
    wrap.appendChild(b);
  });
}

function updateDockAddPreview() {
  const tile = $('#dPreviewTile');
  const nameEl = $('#dPreviewName');
  const pathEl = $('#dPreviewPath');
  if (!tile || !nameEl || !pathEl) return;
  const label = ($('#dAppName')?.value || '').trim();
  const path = ($('#dAppPath')?.value || '').trim();
  if (pendingDockIcon) {
    tile.className = 'app-tile has-native-icon';
    tile.innerHTML = `<img class="native-app-icon" src="${pendingDockIcon}" alt="" />`;
  } else {
    tile.className = `app-tile ${dPickColor || 'blue'}`;
    tile.innerHTML = makeSvg(dPickIcon || 'app', 22);
  }
  nameEl.textContent = label || 'Nama Aplikasi';
  pathEl.textContent = path || 'C:\\Path\\To\\App.exe';
}

function updateFolderAddPreview() {
  const nameEl = $('#dFolderPreviewName');
  if (!nameEl) return;
  const label = ($('#dFolderName')?.value || '').trim();
  nameEl.textContent = label || 'Nama Folder';
}

async function launchApp(app) {
  audio.click();
  if (isTauri()) {
    const ok = await launchExe(app.path || app.label);
    if (ok) {
      showToast(`Membuka: ${app.label}`);
      sendLobbyBottom();
      setTimeout(pollRunningWindows, 600);
    } else {
      showToast(`Gagal membuka: ${app.path}`);
    }
    return;
  }
  const existing = runningApps.find((r) => r.id === app.id);
  if (existing) {
    runningApps.forEach((r) => { r.focused = r.id === app.id; });
    if (existing.unread) delete existing.unread;
    showToast(`Fokus: ${existing.label} (${existing.path})`);
  } else {
    runningApps.forEach((r) => { r.focused = false; });
    runningApps.push({
      id: app.id,
      label: app.label,
      path: app.path || `${app.id}.exe`,
      icon: app.icon || 'app',
      color: app.color || 'blue',
      focused: true,
    });
    showToast(`Launch .exe (demo): ${app.label} → ${app.path || app.id}`);
  }
  saveJSON('ba_running_v1', runningApps);
  renderRunningDock();
}

async function pollRunningWindows() {
  if (!isTauri()) return;
  const wins = await listRunningWindows();
  if (Array.isArray(wins)) {
    runningApps = wins;
    renderRunningDock();
  }
}

let lastRunningSig = '';
function renderRunningDock() {
  const wrap = $('#dockRunning');
  if (!wrap) return;
  const visible = runningApps.slice(0, 14);
  const sig = visible
    .map((a) => `${a.id}|${a.hwnd || 0}|${a.focused ? 1 : 0}|${a.unread || ''}|${getNativeIcon(a) ? 1 : 0}`)
    .join(';');
  if (sig === lastRunningSig) return;
  lastRunningSig = sig;
  wrap.innerHTML = '';
  visible.forEach((app) => {
    const hasNative = Boolean(getNativeIcon(app));
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `running-item ${app.focused ? 'focused' : ''}`;
    btn.dataset.runId = app.id;
    btn.title = `${app.title || app.label} — klik fokus/minimize, klik kanan pin ke dock`;
    btn.innerHTML = `
      <span class="running-tile app-tile ${hasNative ? 'has-native-icon' : (app.color || 'blue')}" style="margin-top:0;">${makeVisual(app, 20)}</span>
      <span class="running-pill"></span>
      ${app.unread ? `<span class="running-badge">${app.unread}</span>` : ''}
      <span class="running-close" role="button" aria-label="Close ${app.label}">&times;</span>
    `;
    btn.addEventListener('click', async (e) => {
      if (e.target.closest('.running-close')) {
        e.stopPropagation();
        audio.back();
        if (isTauri() && app.hwnd) {
          closeWindow(app.hwnd);
          setTimeout(pollRunningWindows, 350);
          showToast(`Ditutup: ${app.label}`);
          return;
        }
        runningApps = runningApps.filter((r) => r.id !== app.id);
        saveJSON('ba_running_v1', runningApps);
        renderRunningDock();
        showToast(`Ditutup: ${app.label}`);
        return;
      }
      audio.click();
      if (isTauri() && app.hwnd) {
        const st = await toggleWindow(app.hwnd);
        showToast(st === 'minimized' ? `Minimize: ${app.label}` : `Fokus: ${app.label}`);
        setTimeout(pollRunningWindows, 220);
        return;
      }
      const willFocus = !app.focused;
      runningApps.forEach((r) => { r.focused = r.id === app.id ? willFocus : false; });
      if (willFocus && app.unread) delete app.unread;
      saveJSON('ba_running_v1', runningApps);
      renderRunningDock();
      showToast(willFocus ? `Fokus: ${app.label}` : `Minimize: ${app.label}`);
    });
    btn.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      e.stopPropagation();
      audio.click();
      openRunningContextMenu(app, btn);
    });
    wrap.appendChild(btn);
  });
  if (visible.length) {
    const sep = document.createElement('span');
    sep.className = 'dock-run-sep';
    sep.setAttribute('aria-hidden', 'true');
    wrap.appendChild(sep);
  }
}

async function resolveAllNativeIcons() {
  if (!isTauri()) return;
  const targets = [];
  dockItems.forEach((item) => {
    if (item.type === 'app' && item.path) targets.push(item.path);
    else if (item.type === 'folder' && Array.isArray(item.items)) {
      item.items.forEach((sub) => { if (sub.path) targets.push(sub.path); });
    }
  });
  START_PINNED_APPS.forEach((a) => { if (a.path) targets.push(a.path); });
  const unique = [...new Set(targets)];
  let changed = false;
  await Promise.all(unique.map(async (p) => {
    if (getCachedExeIcon(p)) return;
    const url = await getExeIcon(p);
    if (url) changed = true;
  }));
  if (changed) {
    renderDock();
    if ($('#modal-folder').style.display === 'flex') renderFolderModal();
    if ($('#modal-start').style.display === 'flex') renderStartMenu($('#startSearchInput').value);
  }
}

function renderDock() {
  const row = $('#dockRow');
  row.innerHTML = '';
  dockItems.forEach((item) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'dock-app';
    if (item.type === 'folder') {
      const minis = (item.items || []).slice(0, 4).map((sub) => {
        const hasNative = Boolean(getNativeIcon(sub));
        return `<span class="folder-mini ${hasNative ? 'has-native-icon' : ''}" style="${hasNative ? '' : `background:${COLOR_CSS[sub.color] || COLOR_CSS.blue};`}">${makeVisual(sub, 11)}</span>`;
      }).join('');
      btn.innerHTML = `<span class="folder-tile">${minis}</span><span class="dock-name"></span>`;
      btn.querySelector('.dock-name').textContent = item.label;
      btn.title = `${item.label} (${(item.items || []).length} apps)`;
      btn.addEventListener('click', () => {
        if (dockOnly) { openLobbyModal('folder', item.id); return; }
        openFolderId = item.id;
        setFolderPanelMode(null);
        renderFolderModal();
        openModal('folder');
      });
    } else {
      const hasNative = Boolean(getNativeIcon(item));
      btn.innerHTML = `<span class="app-tile ${hasNative ? 'has-native-icon' : (item.color || 'blue')}">${makeVisual(item, 25)}</span><span class="dock-name"></span>`;
      btn.querySelector('.dock-name').textContent = item.label;
      btn.title = item.path;
      btn.addEventListener('click', () => launchApp(item));
    }
    row.appendChild(btn);
  });

  // Subtle Add (+) button
  const addBtn = document.createElement('button');
  addBtn.type = 'button';
  addBtn.className = 'dock-app';
  addBtn.id = 'addDockBtn';
  addBtn.title = 'Tambah .exe atau Buat Folder';
  addBtn.innerHTML = `<span class="add-tile"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg></span><span class="dock-name">Add</span>`;
  addBtn.addEventListener('click', () => {
    if (dockOnly) { openLobbyModal('add-dock'); return; }
    renderDockManage();
    renderSwatches('dColorPicker', dPickColor, (v) => { dPickColor = v; updateDockAddPreview(); });
    renderIconPicker('dIconPicker', dPickIcon, (v) => { dPickIcon = v; updateDockAddPreview(); });
    updateDockAddPreview();
    updateFolderAddPreview();
    openModal('add-dock');
  });
  row.appendChild(addBtn);
  saveJSON('ba_dock_v1', dockItems);
  if (isTauri() && !dockOnly) {
    syncDockState();
    persistConfigToDisk();
  }
}

let folderPanelMode = null; // null | 'add' | 'edit'
function setFolderPanelMode(mode) {
  folderPanelMode = mode === 'add' || mode === 'edit' ? mode : null;
  const addPanel = $('#folderAddPanel');
  const editPanel = $('#folderEditPanel');
  const addBtn = $('#folderToggleAddBtn');
  const editBtn = $('#folderToggleEditBtn');
  const modal = $('#modal-folder');
  if (addPanel) addPanel.style.display = folderPanelMode === 'add' ? 'block' : 'none';
  if (editPanel) editPanel.style.display = folderPanelMode === 'edit' ? 'block' : 'none';
  if (addBtn) addBtn.classList.toggle('active', folderPanelMode === 'add');
  if (editBtn) editBtn.classList.toggle('active', folderPanelMode === 'edit');
  if (modal) modal.classList.toggle('is-editing', folderPanelMode === 'edit');
  if (folderPanelMode === 'add') setTimeout(() => $('#fAppName')?.focus(), 40);
  if (folderPanelMode === 'edit') setTimeout(() => $('#folderRenameInput')?.focus(), 40);
}

$('#folderToggleAddBtn')?.addEventListener('click', () => {
  audio.click();
  setFolderPanelMode(folderPanelMode === 'add' ? null : 'add');
});
$('#folderToggleEditBtn')?.addEventListener('click', () => {
  audio.click();
  setFolderPanelMode(folderPanelMode === 'edit' ? null : 'edit');
});

function renderFolderModal() {
  const folder = dockItems.find((x) => x.id === openFolderId && x.type === 'folder');
  if (!folder) return;
  $('#folderModalTitle').textContent = folder.label;
  const badge = $('#folderCountBadge');
  if (badge) badge.textContent = `${folder.items.length} ${folder.items.length === 1 ? 'APP' : 'APPS'}`;
  const renameInput = $('#folderRenameInput');
  if (renameInput) renameInput.value = folder.label;
  const grid = $('#folderAppsGrid');
  grid.innerHTML = '';
  if (!folder.items.length) {
    const empty = document.createElement('div');
    empty.className = 'folder-empty-state';
    empty.innerHTML = `
      <span class="folder-empty-icon"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg></span>
      <span>Folder masih kosong</span>
      <button type="button" class="ba-btn ba-btn-cyan" id="folderEmptyAddBtn" style="height:30px;padding:0 13px;font-size:11px;">+ Tambah .exe</button>
    `;
    empty.querySelector('#folderEmptyAddBtn')?.addEventListener('click', () => {
      audio.click();
      setFolderPanelMode('add');
    });
    grid.appendChild(empty);
  } else {
    folder.items.forEach((app) => {
      const card = document.createElement('div');
      card.className = 'folder-app-card';
      card.style.cursor = 'pointer';
      card.title = `${app.label} — ${app.path}`;
      const hasNative = Boolean(getNativeIcon(app));
      card.innerHTML = `
        <button type="button" class="folder-app-del" title="Hapus">&times;</button>
        <span class="app-tile ${hasNative ? 'has-native-icon' : (app.color || 'blue')}">${makeVisual(app, 26)}</span>
        <span class="folder-app-name"></span>
      `;
      card.querySelector('.folder-app-name').textContent = app.label;
      card.addEventListener('click', (e) => {
        if (e.target.closest('.folder-app-del')) return;
        launchApp(app);
      });
      card.querySelector('.folder-app-del').addEventListener('click', (e) => {
        e.stopPropagation();
        audio.back();
        folder.items = folder.items.filter((x) => x.id !== app.id);
        renderFolderModal();
        renderDock();
      });
      grid.appendChild(card);
    });
  }
  renderSwatches('fColorPicker', fPickColor, (v) => { fPickColor = v; });
  renderIconPicker('fIconPicker', fPickIcon, (v) => { fPickIcon = v; });
}

$('#fBrowseExeBtn')?.addEventListener('click', async () => {
  if (!isTauri()) {
    showToast('Browse file native tersedia di versi .exe');
    return;
  }
  const picked = await pickExeFile();
  if (!picked) return;
  if (!$('#fAppName').value.trim()) $('#fAppName').value = picked.label;
  $('#fAppPath').value = picked.path;
  pendingFolderIcon = picked.nativeIcon;
  showToast(`Icon asli terdeteksi: ${picked.label}`);
});

$('#dBrowseExeBtn')?.addEventListener('click', async () => {
  if (!isTauri()) {
    showToast('Browse file native tersedia di versi .exe');
    return;
  }
  const picked = await pickExeFile();
  if (!picked) return;
  if (!$('#dAppName').value.trim()) $('#dAppName').value = picked.label;
  $('#dAppPath').value = picked.path;
  pendingDockIcon = picked.nativeIcon;
  updateDockAddPreview();
  showToast(`Icon asli terdeteksi: ${picked.label}`);
});

$('#dAppName')?.addEventListener('input', updateDockAddPreview);
$('#dAppPath')?.addEventListener('input', () => {
  pendingDockIcon = null;
  updateDockAddPreview();
});
$('#dFolderName')?.addEventListener('input', updateFolderAddPreview);

$('#folderAddForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const folder = dockItems.find((x) => x.id === openFolderId && x.type === 'folder');
  if (!folder) return;
  const label = $('#fAppName').value.trim();
  const path = $('#fAppPath').value.trim();
  if (!label || !path) return;
  audio.cta();
  if (isTauri() && !pendingFolderIcon) {
    pendingFolderIcon = await getExeIcon(path);
  }
  folder.items.push({ id: `app_${Date.now()}`, type: 'app', label, path, icon: fPickIcon, color: fPickColor });
  pendingFolderIcon = null;
  $('#fAppName').value = '';
  $('#fAppPath').value = '';
  setFolderPanelMode(null);
  renderFolderModal();
  renderDock();
  showToast(`Ditambahkan ke ${folder.label}: ${label}`);
});

$('#folderRenameForm')?.addEventListener('submit', (e) => {
  e.preventDefault();
  const folder = dockItems.find((x) => x.id === openFolderId && x.type === 'folder');
  const next = $('#folderRenameInput')?.value.trim();
  if (!folder || !next) return;
  audio.cta();
  folder.label = next;
  setFolderPanelMode(null);
  renderFolderModal();
  renderDock();
  showToast(`Folder diubah: ${next}`);
});

$('#deleteFolderBtn').addEventListener('click', () => {
  const folder = dockItems.find((x) => x.id === openFolderId && x.type === 'folder');
  if (!folder) return;
  audio.back();
  dockItems = dockItems.filter((x) => x.id !== openFolderId);
  renderDock();
  closeModal();
  showToast(`Folder "${folder.label}" dihapus`);
});

// Add-Dock Modal Tabs
$$('[data-dtab]').forEach((tab) => {
  tab.addEventListener('click', () => {
    audio.click();
    const k = tab.dataset.dtab;
    $$('[data-dtab]').forEach((t) => t.classList.toggle('active', t === tab));
    $('#dockAddAppForm').style.display = k === 'app' ? 'flex' : 'none';
    $('#dockAddFolderForm').style.display = k === 'folder' ? 'flex' : 'none';
    $('#dockManagePane').style.display = k === 'manage' ? 'block' : 'none';
    if (k === 'manage') renderDockManage();
  });
});

$('#dockAddAppForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const label = $('#dAppName').value.trim();
  const path = $('#dAppPath').value.trim();
  if (!label || !path) return;
  audio.cta();
  if (isTauri() && !pendingDockIcon) {
    pendingDockIcon = await getExeIcon(path);
  }
  dockItems.push({ id: `app_${Date.now()}`, type: 'app', label, path, icon: dPickIcon, color: dPickColor });
  pendingDockIcon = null;
  $('#dAppName').value = '';
  $('#dAppPath').value = '';
  updateDockAddPreview();
  renderDock();
  closeModal();
  showToast(`Ditambahkan ke Dock: ${label}`);
});

$('#dockAddFolderForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const label = $('#dFolderName').value.trim();
  if (!label) return;
  audio.cta();
  dockItems.push({ id: `fld_${Date.now()}`, type: 'folder', label, items: [] });
  $('#dFolderName').value = '';
  updateFolderAddPreview();
  renderDock();
  closeModal();
  showToast(`Folder dibuat: ${label}`);
});

function renderDockManage() {
  const list = $('#dockManageList');
  list.innerHTML = '';
  dockItems.forEach((item, idx) => {
    const row = document.createElement('div');
    row.className = 'list-item';
    let iconHtml = '';
    if (item.type === 'folder') {
      iconHtml = `<span class="manage-item-icon app-tile folder-badge"><svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><path d="M3 6.5A2.5 2.5 0 0 1 5.5 4H9l2 2h7.5A2.5 2.5 0 0 1 21 8.5v9a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 17.5v-11z"/></svg></span>`;
    } else {
      const hasNative = Boolean(getNativeIcon(item));
      iconHtml = `<span class="manage-item-icon app-tile ${hasNative ? 'has-native-icon' : (item.color || 'blue')}">${makeVisual(item, 15)}</span>`;
    }
    row.innerHTML = `
      <button type="button" class="dock-move-btn" data-dir="-1" title="Geser naik" ${idx === 0 ? 'disabled' : ''}>↑</button>
      <button type="button" class="dock-move-btn" data-dir="1" title="Geser turun" ${idx === dockItems.length - 1 ? 'disabled' : ''}>↓</button>
      ${iconHtml}
      <span class="list-item-text"></span>
      <span class="list-item-tag">${item.type === 'folder' ? `FOLDER (${item.items.length})` : item.path}</span>
      <button type="button" class="dock-del-btn" style="color:#DC2626;font-size:15px;font-weight:800;padding:0 4px;">&times;</button>
    `;
    row.querySelector('.list-item-text').textContent = item.label;
    row.querySelectorAll('.dock-move-btn').forEach((mv) => {
      mv.addEventListener('click', () => {
        const dir = Number(mv.dataset.dir);
        const targetIdx = idx + dir;
        if (targetIdx < 0 || targetIdx >= dockItems.length) return;
        audio.click();
        const tmp = dockItems[idx];
        dockItems[idx] = dockItems[targetIdx];
        dockItems[targetIdx] = tmp;
        renderDock();
        renderDockManage();
      });
    });
    row.querySelector('.dock-del-btn').addEventListener('click', () => {
      audio.back();
      dockItems = dockItems.filter((x) => x.id !== item.id);
      renderDock();
      renderDockManage();
    });
    list.appendChild(row);
  });
}

$('#resetDockBtn').addEventListener('click', () => {
  audio.back();
  dockItems = deepClone(DEFAULT_DOCK);
  renderDock();
  renderDockManage();
  showToast('Dock dikembalikan ke default');
});

// Direct Native SnippingTool.exe button (Right-click: download PNG of live Hoshino canvas)
$('#snipBtn').addEventListener('click', () => {
  audio.shutter();
  if (isTauri()) {
    openSystemAction('snip');
    showToast('Membuka Windows Snipping Tool...');
    return;
  }
  const flash = $('#snipFlash');
  flash.classList.add('active');
  setTimeout(() => flash.classList.remove('active'), 70);
  showToast('Memanggil SnippingTool.exe (Windows Snipping Tool di versi .exe)');
});
$('#snipBtn').addEventListener('contextmenu', (e) => {
  e.preventDefault();
  const url = l2d.capturePNG();
  if (!url) return;
  audio.shutter();
  const cur = getL2DById(activeL2DId);
  const slug = String(cur.name || 'lobby').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const a = document.createElement('a');
  a.href = url;
  a.download = `${slug}-lobby-${Date.now()}.png`;
  a.click();
  showToast(`Snapshot PNG ${cur.name} tersimpan!`);
});

// Profile & Badge Modal
$('#profileBtn').addEventListener('click', () => {
  $('#profileNameInput').value = profileName;
  $('#profileLevelInput').value = String(profileLevel);
  renderBadgeCard();
  openModal('profile');
});
$('#profileNameInput').addEventListener('input', (e) => {
  profileName = e.target.value.trim() || 'Sensei';
  localStorage.setItem('ba_profile_name', profileName);
  renderBadgeCard();
});
$('#profileLevelInput').addEventListener('input', (e) => {
  const n = Math.max(1, Math.min(999, Number(e.target.value) || 1));
  profileLevel = n;
  localStorage.setItem('ba_profile_level', String(n));
  renderBadgeCard();
});
$$('#badgeModeGrid .mode-pill').forEach((pill) => {
  pill.addEventListener('click', () => {
    audio.click();
    badgeMode = pill.dataset.mode;
    localStorage.setItem('ba_badge_mode', badgeMode);
    renderBadgeCard();
  });
});

// Audio & Mixer Modal
function renderDevices() {
  const wrap = $('#audioDeviceList');
  wrap.innerHTML = '';
  AUDIO_DEVICES.forEach((d) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `device-item ${mixer.device === d.id ? 'active' : ''}`;
    btn.innerHTML = `<span>${d.name}</span><span class="list-item-tag">${mixer.device === d.id ? 'ACTIVE' : d.kind}</span>`;
    btn.addEventListener('click', () => {
      audio.click();
      mixer.device = d.id;
      saveJSON('ba_mixer', mixer);
      renderDevices();
      showToast(`Output: ${d.name}`);
    });
    wrap.appendChild(btn);
  });
}
$('#audioBtn').addEventListener('click', async () => {
  if (isTauri()) {
    const st = await getAudioState();
    if (st) {
      mixer.master = st.master;
      mixer.muted = st.muted;
    }
    const nativeWrap = $('#audioNativeActions');
    const demoWrap = $('#audioDemoDevices');
    if (nativeWrap) nativeWrap.style.display = 'block';
    if (demoWrap) demoWrap.style.display = 'none';
  }
  applyMixer(false);
  renderDevices();
  openModal('audio');
});
$('#openWinSoundBtn')?.addEventListener('click', () => {
  audio.click();
  openSystemAction('sound');
});
$('#openWinMixerBtn')?.addEventListener('click', () => {
  audio.click();
  openSystemAction('sound_mixer');
});
$('#muteAllSwitch').addEventListener('click', () => { mixer.muted = !mixer.muted; applyMixer(true); if (!mixer.muted) audio.click(); });
$('#volMaster').addEventListener('input', (e) => { mixer.master = Number(e.target.value); applyMixer(true); });
$('#volBgm').addEventListener('input', (e) => { mixer.bgm = Number(e.target.value); applyMixer(false); });
$('#volSfx').addEventListener('input', (e) => { mixer.sfx = Number(e.target.value); applyMixer(false); });
$('#volVoice').addEventListener('input', (e) => { mixer.voice = Number(e.target.value); applyMixer(false); });

// Task Manager Modal
$('#taskMgrBtn').addEventListener('click', () => {
  renderProcesses();
  openModal('taskmgr');
  if (isTauri()) tickTelemetry();
});
$('#openNativeTaskMgr').addEventListener('click', () => {
  audio.click();
  if (isTauri()) { openSystemAction('taskmgr'); showToast('Membuka taskmgr.exe...'); return; }
  showToast('Demo: di versi .exe langsung menjalankan taskmgr.exe');
});

// Clean Mode Eye Toggle
$('#hideUiBtn').addEventListener('click', () => {
  audio.click();
  hudHidden = !hudHidden;
  document.body.classList.toggle('hud-hidden', hudHidden);
  $('#eyeFloatIcon').src = hudHidden ? '/ui/max.png' : '/ui/min.png';
});

// Workspace: Windows Quick Controls & Background Tray
const QS_ICON_SVG = {
  wifi: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"><path d="M5 12.6a10 10 0 0 1 14 0"/><path d="M8.5 16.1a5 5 0 0 1 7 0"/><circle cx="12" cy="19.5" r="1.3" fill="currentColor" stroke="none"/><path d="M2 9.2a14.5 14.5 0 0 1 20 0" opacity="0.72"/></svg>',
  bluetooth: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><polyline points="7,7 17,17 12,21 12,3 17,7 7,17"/></svg>',
  airplane: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z"/></svg>',
  accessibility: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"><circle cx="12" cy="5.5" r="2"/><path d="M5 9.5h14"/><path d="M12 9.5v5.5"/><path d="m8.5 20 3.5-5 3.5 5"/></svg>',
  captions: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2.5"/><line x1="7" y1="12" x2="11" y2="12"/><line x1="13" y1="12" x2="17" y2="12"/><line x1="7" y1="15.5" x2="15" y2="15.5"/></svg>',
  nightlight: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4.2"/><line x1="12" y1="3" x2="12" y2="5.2"/><line x1="12" y1="18.8" x2="12" y2="21"/><line x1="3" y1="12" x2="5.2" y2="12"/><line x1="18.8" y1="12" x2="21" y2="12"/><line x1="5.6" y1="5.6" x2="7.2" y2="7.2"/><line x1="16.8" y1="16.8" x2="18.4" y2="18.4"/></svg>',
  hotspot: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="2" fill="currentColor" stroke="none"/><path d="M8.5 8.5a5 5 0 0 0 0 7"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M5.5 5.5a9.2 9.2 0 0 0 0 13"/><path d="M18.5 5.5a9.2 9.2 0 0 1 0 13"/></svg>',
  nearby: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12v6a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-6"/><polyline points="15,8 12,4 9,8"/><line x1="12" y1="4" x2="12" y2="15"/></svg>',
  cast: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 16a3 3 0 0 1 3 3"/><path d="M3 12.5a6.5 6.5 0 0 1 6.5 6.5"/></svg>',
  project: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2.5" y="5" width="12" height="9" rx="1.5"/><rect x="10.5" y="10" width="11" height="8" rx="1.5" fill="none"/><line x1="6" y1="17" x2="11" y2="17"/></svg>',
  power: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="7" width="16" height="10" rx="2"/><line x1="21" y1="10.5" x2="21" y2="13.5"/><line x1="6.5" y1="10" x2="6.5" y2="14"/></svg>',
};

const TRAY_ICON_SVG = {
  antigravity: '<svg width="20" height="20" viewBox="0 0 24 24"><path d="M12 2.5c.8 5.2 4.3 8.7 9.5 9.5-5.2.8-8.7 4.3-9.5 9.5-.8-5.2-4.3-8.7-9.5-9.5 5.2-.8 8.7-4.3 9.5-9.5z" fill="#2D8CFF"/></svg>',
  discord: '<svg width="20" height="20" viewBox="0 0 24 24"><rect width="24" height="24" rx="6" fill="#5865F2"/><path d="M17.4 7.7a11.3 11.3 0 0 0-2.7-.8l-.2.3a8.2 8.2 0 0 1 2.2 1 9.6 9.6 0 0 0-8 0 8.2 8.2 0 0 1 2.2-1l-.2-.3a11.3 11.3 0 0 0-2.7.8C6.2 10.3 5.7 12.9 6 15.5a11.3 11.3 0 0 0 3.3 1.7l.7-1.1a6.4 6.4 0 0 1-1-.5l.2-.2a7.9 7.9 0 0 0 5.4 0l.2.2c-.3.2-.7.3-1 .5l.7 1.1a11.3 11.3 0 0 0 3.3-1.7c.3-3-.5-5.5-2-7.8zm-7.5 6.1c-.6 0-1-.5-1-1.2s.5-1.2 1-1.2 1 .5 1 1.2-.5 1.2-1 1.2zm3.8 0c-.6 0-1-.5-1-1.2s.5-1.2 1-1.2 1 .5 1 1.2-.5 1.2-1 1.2z" fill="#FFFFFF" transform="scale(0.95) translate(0.6 0.5)"/></svg>',
  spotify: '<svg width="20" height="20" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10.5" fill="#1DB954"/><path d="M7.3 9.7c3.1-.9 6.6-.7 9.5.7" stroke="#FFFFFF" stroke-width="1.8" stroke-linecap="round" fill="none"/><path d="M8.1 12.8c2.6-.7 5.5-.5 7.9.6" stroke="#FFFFFF" stroke-width="1.6" stroke-linecap="round" fill="none"/><path d="M8.9 15.7c2-.5 4.2-.3 6 .5" stroke="#FFFFFF" stroke-width="1.4" stroke-linecap="round" fill="none"/></svg>',
  nvidia: '<svg width="20" height="20" viewBox="0 0 24 24"><rect x="2" y="2" width="20" height="20" rx="5" fill="#1E2420"/><path d="M5.5 12c1.8-3.2 4.6-4.7 8-4.5 2 .1 3.7.9 5 2.2-1.8.8-3.5 1.7-5 3.1-1.2 1.1-2.6 1.7-4.1 1.5-1.5-.2-2.8-1-3.9-2.3z" fill="#76B900"/><path d="M8.6 14.8c1.9 1.6 4.7 1.9 7.2.7 1.1-.5 2-1.3 2.7-2.2-1.1 2.7-3.6 4.6-6.7 4.7-2.4.1-4.6-.9-6.1-2.5l2.9-.7z" fill="#76B900" opacity="0.82"/></svg>',
  security: '<svg width="20" height="20" viewBox="0 0 24 24"><path d="M12 2.8 4.5 6v5.4c0 4.8 3.2 8.8 7.5 10.1 4.3-1.3 7.5-5.3 7.5-10.1V6L12 2.8z" fill="#2396F3"/><path d="M12 4.2v15.8c3.4-1.2 6-4.6 6-8.6V6.9L12 4.2z" fill="#0D6FD1" opacity="0.55"/></svg>',
};

function applyScreenFx() {
  const warm = $('#warmTint');
  const dim = $('#brightnessDim');
  if (warm) warm.style.opacity = quickSettings.nightlight ? '1' : '0';
  const b = Math.max(30, Math.min(100, Number(quickSettings.brightness) || 100));
  if (dim) dim.style.opacity = hwBrightnessSupported ? '0' : String(((100 - b) / 100) * 0.65);
  const slider = $('#qsBrightness');
  const valTxt = $('#qsBrightnessVal');
  if (slider) {
    slider.value = String(b);
    const pct = Math.round(((b - 30) / 70) * 100);
    slider.style.background = `linear-gradient(90deg, #2BB6FA 0%, #0E84E3 ${pct}%, #DCE8F4 ${pct}%, #DCE8F4 100%)`;
  }
  if (valTxt) valTxt.textContent = `${b}%`;
}

const PROJECT_MODES = ['PC only', 'Duplicate', 'Extend', 'Second screen'];
const POWER_MODES = ['Balanced', 'Best power', 'Best performance'];

function renderWorkspace() {
  const p1Btn = $('#qsPage1');
  const p2Btn = $('#qsPage2');
  if (p1Btn) p1Btn.classList.toggle('active', qsPage === 1);
  if (p2Btn) p2Btn.classList.toggle('active', qsPage === 2);

  const tiles = qsPage === 1 ? QUICK_TILES : QUICK_TILES_P2;
  const grid = $('#qsTileGrid');
  if (grid) {
    grid.innerHTML = '';
    tiles.forEach((tile) => {
      const isAction = tile.id === 'accessibility' || tile.id === 'cast';
      const isCycle = tile.id === 'project' || tile.id === 'power';
      const isOn = isCycle
        ? (tile.id === 'project' ? quickSettings.projectMode !== 'PC only' : quickSettings.powerMode !== 'Balanced')
        : (!isAction && Boolean(quickSettings[tile.id]));

      let subText = isOn ? tile.subOn : tile.subOff;
      if (tile.id === 'project') subText = quickSettings.projectMode || 'PC only';
      if (tile.id === 'power') subText = quickSettings.powerMode || 'Balanced';

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `qs-tile ${isOn ? 'active' : ''}`;
      btn.dataset.tile = tile.id;
      btn.innerHTML = `
        <span class="qs-tile-icon">${QS_ICON_SVG[tile.id] || ''}</span>
        <span class="qs-tile-name">${tile.label}</span>
        <span class="qs-tile-sub">${subText}</span>
      `;
      btn.addEventListener('click', () => {
        audio.click();
        if (tile.id === 'accessibility') {
          if (isTauri()) openSystemAction('accessibility');
          else showToast('Demo: membuka Windows Accessibility (ms-settings:easeofaccess)');
          return;
        }
        if (tile.id === 'cast') {
          if (isTauri()) openSystemAction('win_k');
          else showToast('Demo: membuka Windows Cast (Win + K)');
          return;
        }
        if (tile.id === 'project') {
          if (isTauri()) { openSystemAction('win_p'); return; }
          const idx = PROJECT_MODES.indexOf(quickSettings.projectMode || 'PC only');
          quickSettings.projectMode = PROJECT_MODES[(idx + 1) % PROJECT_MODES.length];
          saveJSON('ba_quick_settings', quickSettings);
          renderWorkspace();
          showToast(`Project: ${quickSettings.projectMode} (Win + P)`);
          return;
        }
        if (tile.id === 'power') {
          if (isTauri()) { openSystemAction('power_settings'); return; }
          const idx = POWER_MODES.indexOf(quickSettings.powerMode || 'Balanced');
          quickSettings.powerMode = POWER_MODES[(idx + 1) % POWER_MODES.length];
          saveJSON('ba_quick_settings', quickSettings);
          renderWorkspace();
          showToast(`Power mode: ${quickSettings.powerMode}`);
          return;
        }
        if (isTauri() && (tile.id === 'wifi' || tile.id === 'bluetooth' || tile.id === 'airplane' || tile.id === 'hotspot' || tile.id === 'nearby')) {
          openSystemAction(tile.id);
        }
        const next = !quickSettings[tile.id];
        quickSettings[tile.id] = next;
        if (tile.id === 'airplane' && next) {
          quickSettings.wifi = false;
          quickSettings.bluetooth = false;
        } else if ((tile.id === 'wifi' || tile.id === 'bluetooth') && next) {
          quickSettings.airplane = false;
        }
        saveJSON('ba_quick_settings', quickSettings);
        applyScreenFx();
        renderDockNet();
        if (isTauri() && !dockOnly) {
          syncDockState();
          persistConfigToDisk();
        }
        renderWorkspace();
        showToast(`${tile.label}: ${next ? 'ON' : 'OFF'}`);
      });
      grid.appendChild(btn);
    });
  }

  const tray = $('#trayStrip');
  if (tray) {
    tray.innerHTML = '';
    const countTxt = $('#trayCountText');
    if (isTauri()) {
      if (countTxt) countTxt.textContent = 'MEMUAT...';
      listBackgroundApps().then((apps) => {
        if (!Array.isArray(apps) || !apps.length) return;
        tray.innerHTML = '';
        if (countTxt) countTxt.textContent = `${apps.length} AKTIF`;
        apps.forEach((app) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'tray-app-btn';
          btn.title = `${app.name} (${app.ram_mb} MB) — klik kanan untuk akhiri`;
          const iconHtml = app.native_icon
            ? `<img class="native-app-icon" src="${app.native_icon}" alt="" style="width:20px;height:20px;" />`
            : `<span style="font-size:10px;font-weight:900;color:var(--ba-navy);">${app.name.slice(0, 2).toUpperCase()}</span>`;
          btn.innerHTML = `
            <span class="tray-icon-wrap">${iconHtml}</span>
            <span class="tray-app-name"></span>
          `;
          btn.querySelector('.tray-app-name').textContent = app.name;
          btn.addEventListener('click', () => {
            audio.click();
            showToast(`${app.name} • ${app.ram_mb} MB RAM`);
          });
          btn.addEventListener('contextmenu', async (e) => {
            e.preventDefault();
            audio.back();
            const ok = await killProcess(app.pid);
            showToast(ok ? `Menghentikan: ${app.name}` : `Gagal menghentikan: ${app.name}`);
            if (ok) setTimeout(renderWorkspace, 450);
          });
          tray.appendChild(btn);
        });
      });
      return;
    }
    if (countTxt) countTxt.textContent = `${TRAY_APPS.length} AKTIF`;
    TRAY_APPS.forEach((app) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'tray-app-btn';
      btn.title = `${app.name} — ${app.status}`;
      btn.innerHTML = `
        <span class="tray-icon-wrap">
          ${TRAY_ICON_SVG[app.id] || ''}
          ${app.unread ? '<span class="tray-dot-red" aria-label="Unread"></span>' : ''}
          ${app.warn ? '<span class="tray-warn-badge" aria-label="Warning">!</span>' : ''}
        </span>
        <span class="tray-app-name">${app.name}</span>
      `;
      btn.addEventListener('click', () => {
        audio.click();
        showToast(`Tray app: ${app.name} (${app.status})`);
      });
      tray.appendChild(btn);
    });
  }
}

$('#qsPage1').addEventListener('click', () => { audio.click(); qsPage = 1; renderWorkspace(); });
$('#qsPage2').addEventListener('click', () => { audio.click(); qsPage = 2; renderWorkspace(); });

$('#qsBrightness').addEventListener('input', (e) => {
  const b = Number(e.target.value);
  quickSettings.brightness = b;
  saveJSON('ba_quick_settings', quickSettings);
  applyScreenFx();
  if (isTauri()) {
    clearTimeout(hwBrightTimer);
    hwBrightTimer = setTimeout(async () => {
      const ok = await setHardwareBrightness(b);
      if (ok && !hwBrightnessSupported) {
        hwBrightnessSupported = true;
        applyScreenFx();
      }
    }, 120);
  }
});
$('#qsFilesBtn')?.addEventListener('click', () => {
  openSchaleFiles('desktop');
});
$('#qsNotifBtn')?.addEventListener('click', () => {
  audio.click();
  if (isTauri()) { openSystemAction('win_n'); return; }
  showToast('Notification Center (Win + N tersedia di versi .exe)');
});
$('#qsWinABtn').addEventListener('click', () => {
  audio.click();
  if (isTauri()) { openSystemAction('win_a'); return; }
  showToast('Demo: membuka Windows 11 Action Center (Win + A)');
});
$('#qsSettingsBtn').addEventListener('click', () => {
  audio.click();
  if (isTauri()) { openSystemAction('settings'); return; }
  showToast('Demo: membuka Windows Settings (ms-settings:)');
});
$('#qsBackWinBtn')?.addEventListener('click', () => {
  audio.back();
  closeModal();
  if (isTauri()) { hideToTray(); return; }
  setWinMode(true);
});

$('#workspaceBtn').addEventListener('click', () => {
  if (dockOnly) { openLobbyModal('workspace'); return; }
  audio.cta();
  const curtain = $('#shittimCurtain');
  curtain.classList.add('active');
  setTimeout(() => { renderWorkspace(); openModal('workspace'); }, 220);
  setTimeout(() => curtain.classList.remove('active'), 460);
});

// Options & Memorial Lobby (L2D) Switcher
function bindIconFallback(imgEl, id) {
  imgEl.src = getL2DIconUrl(id, false);
  imgEl.onerror = () => {
    if (!imgEl.dataset.fallback) {
      imgEl.dataset.fallback = '1';
      imgEl.src = getL2DIconUrl(id, true);
    } else {
      imgEl.style.display = 'none';
    }
  };
}

function renderActiveL2DCard() {
  const entry = getL2DById(activeL2DId);
  const nameEl = $('#activeL2DName');
  const metaEl = $('#activeL2DMeta');
  const thumbEl = $('#activeL2DThumb');
  const countBadge = $('#l2dCountBadge');
  if (countBadge) countBadge.textContent = String(L2D_CATALOG.length);
  if (nameEl) nameEl.textContent = entry.name;
  if (metaEl) metaEl.textContent = `${entry.school} • ${entry.variant}${entry.local ? ' • Offline' : ' • Stream'}`;
  if (thumbEl) {
    thumbEl.style.display = 'block';
    delete thumbEl.dataset.fallback;
    bindIconFallback(thumbEl, entry.id);
  }
}

function renderL2DFilters() {
  const bar = $('#l2dFilterBar');
  if (!bar) return;
  bar.innerHTML = '';
  L2D_FILTERS.forEach((f) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `l2d-filter-pill ${l2dFilter === f.id ? 'active' : ''}`;
    btn.innerHTML = `<span>${f.label}</span>`;
    btn.addEventListener('click', () => {
      audio.click();
      l2dFilter = f.id;
      renderL2DFilters();
      renderL2DGrid();
    });
    bar.appendChild(btn);
  });
}

function matchesL2DFilter(entry) {
  if (l2dFilter === 'all') return true;
  if (l2dFilter === 'favorites') return l2dFavorites.includes(entry.id);
  if (l2dFilter === 'Swimsuit' || l2dFilter === 'Dress' || l2dFilter === 'Bunny') return entry.variant === l2dFilter;
  if (l2dFilter === 'Other') return !['Abydos', 'Trinity', 'Gehenna', 'Millennium', 'Hyakkiyako', 'Red Winter'].includes(entry.school);
  return entry.school === l2dFilter;
}

function toggleL2DFavorite(id) {
  const entry = getL2DById(id);
  const idx = l2dFavorites.indexOf(id);
  if (idx >= 0) {
    l2dFavorites.splice(idx, 1);
    showToast(`Dihapus dari Favorit: ${entry.name}`);
  } else {
    l2dFavorites.push(id);
    showToast(`Ditambah ke Favorit: ${entry.name}`);
  }
  saveJSON('ba_l2d_favs_v1', l2dFavorites);
  persistConfigToDisk();
  renderL2DGrid();
}

function pickRandomL2D() {
  const favPool = l2dFavorites
    .map((id) => L2D_CATALOG.find((e) => e.id === id))
    .filter((e) => e && e.id !== activeL2DId);
  const pool = favPool.length > 0
    ? favPool
    : L2D_CATALOG.filter((e) => e.id !== activeL2DId);
  if (!pool.length) return;
  const pick = pool[Math.floor(Math.random() * pool.length)];
  selectL2D(pick.id);
}

function renderL2DGrid() {
  const grid = $('#l2dGrid');
  const countEl = $('#l2dFilterCount');
  if (!grid) return;
  const q = l2dSearch.trim().toLowerCase();
  const list = L2D_CATALOG.filter((entry) => {
    if (!matchesL2DFilter(entry)) return false;
    if (!q) return true;
    return entry.name.toLowerCase().includes(q)
      || entry.school.toLowerCase().includes(q)
      || entry.variant.toLowerCase().includes(q)
      || entry.id.toLowerCase().includes(q);
  });
  if (countEl) countEl.textContent = String(list.length);
  grid.innerHTML = '';
  if (!list.length) {
    grid.innerHTML = '<div style="grid-column:1/-1;text-align:center;color:var(--ba-muted);font-size:12px;padding:24px 8px;">Tidak ada karakter yang cocok.</div>';
    return;
  }
  const frag = document.createDocumentFragment();
  list.forEach((entry) => {
    const isActive = entry.id === activeL2DId;
    const isLoading = entry.id === l2dLoadingId;
    const isFav = l2dFavorites.includes(entry.id);
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `l2d-card${isActive ? ' active' : ''}${isLoading ? ' loading' : ''}`;
    btn.dataset.l2dId = entry.id;
    const badgeHtml = isActive
      ? '<span class="l2d-card-badge active">AKTIF</span>'
      : ((entry.local || isL2DCached(entry.id)) ? '<span class="l2d-card-badge offline">OFFLINE</span>' : '');
    const cached = !entry.local && isL2DCached(entry.id);
    const caching = l2dCachingId === entry.id;
    const cacheBtnHtml = entry.local
      ? ''
      : `<span class="l2d-cache-btn${cached ? ' saved' : ''}${caching ? ' busy' : ''}" role="button" aria-label="Offline ${entry.name}" title="${cached ? 'Hapus cache offline' : 'Simpan offline permanen'}">${caching ? '…' : (cached ? '✓' : '↓')}</span>`;
    btn.innerHTML = `
      <div class="l2d-card-thumb">
        <img alt="" loading="lazy" decoding="async" />
        <span class="l2d-fav-btn${isFav ? ' fav' : ''}" role="button" aria-label="Favorit ${entry.name}" title="${isFav ? 'Hapus favorit' : 'Tambah favorit'}">${isFav ? '★' : '☆'}</span>
        ${cacheBtnHtml}
        ${badgeHtml}
      </div>
      <div class="l2d-card-info">
        <div class="l2d-card-name"></div>
        <div class="l2d-card-sub"></div>
      </div>
    `;
    bindIconFallback(btn.querySelector('img'), entry.id);
    btn.querySelector('.l2d-card-name').textContent = entry.name;
    btn.querySelector('.l2d-card-sub').textContent = `${entry.school} • ${entry.variant}`;
    btn.addEventListener('click', async (e) => {
      if (e.target.closest('.l2d-fav-btn')) {
        e.stopPropagation();
        audio.click();
        toggleL2DFavorite(entry.id);
        return;
      }
      if (e.target.closest('.l2d-cache-btn')) {
        e.stopPropagation();
        audio.click();
        if (isL2DCached(entry.id)) {
          await removeCharacterCache(entry.id);
          updateL2DCacheLabel();
          renderL2DGrid();
          showToast(`Cache offline dihapus: ${entry.name}`);
        } else {
          l2dCachingId = entry.id;
          renderL2DGrid();
          showToast(`Mengunduh ${entry.name} untuk offline...`);
          const ok = await cacheCharacterNow(entry);
          l2dCachingId = null;
          updateL2DCacheLabel();
          renderL2DGrid();
          showToast(ok ? `${entry.name} siap offline!` : `Gagal cache ${entry.name}`);
        }
        return;
      }
      selectL2D(entry.id);
    });
    frag.appendChild(btn);
  });
  grid.appendChild(frag);
}

function switchSettingsTab(tab) {
  const isL2D = tab === 'l2d';
  $$('#settingsTabs .modal-tab').forEach((t) => t.classList.toggle('active', t.dataset.stab === tab));
  $('#settingsGeneralPane').style.display = isL2D ? 'none' : 'block';
  $('#settingsL2DPane').style.display = isL2D ? 'block' : 'none';
  if (isL2D) {
    renderL2DFilters();
    renderL2DGrid();
    setTimeout(() => $('#l2dSearchInput')?.focus(), 60);
  }
}

async function selectL2D(id) {
  const entry = getL2DById(id);
  audio.cta();
  activeL2DId = entry.id;
  localStorage.setItem('ba_l2d_id', activeL2DId);
  persistConfigToDisk();
  renderActiveL2DCard();
  renderL2DGrid();
  closeModal();
  showToast(`Memuat ${entry.name}...`);
  await l2d.loadCharacter(entry.id);
}

$$('#settingsTabs .modal-tab').forEach((t) => {
  t.addEventListener('click', () => {
    audio.click();
    switchSettingsTab(t.dataset.stab);
  });
});
$('#openL2DTabBtn')?.addEventListener('click', () => {
  audio.click();
  switchSettingsTab('l2d');
});
$('#l2dRandomBtn')?.addEventListener('click', () => {
  pickRandomL2D();
});
$('#quickL2DBtn')?.addEventListener('click', () => {
  renderActiveL2DCard();
  l2dSearch = '';
  const l2dInput = $('#l2dSearchInput');
  if (l2dInput) l2dInput.value = '';
  switchSettingsTab('l2d');
  openModal('settings');
});
$('#quickL2DBtn')?.addEventListener('contextmenu', (e) => {
  e.preventDefault();
  pickRandomL2D();
});
$('#l2dSearchInput')?.addEventListener('input', (e) => {
  l2dSearch = e.target.value;
  renderL2DGrid();
});

$('#settingsBtn').addEventListener('click', async () => {
  if (isTauri()) {
    const st = await getRunAtStartup();
    $('#setStartup')?.classList.toggle('on', st);
  }
  renderActiveL2DCard();
  l2dSearch = '';
  const l2dInput = $('#l2dSearchInput');
  if (l2dInput) l2dInput.value = '';
  switchSettingsTab('general');
  openModal('settings');
});
$('#setStartup')?.addEventListener('click', async () => {
  if (!isTauri()) {
    showToast('Auto-start Windows hanya tersedia di versi .exe');
    return;
  }
  const el = $('#setStartup');
  const next = !el.classList.contains('on');
  const ok = await setRunAtStartup(next);
  if (ok) {
    el.classList.toggle('on', next);
    audio.click();
    showToast(next ? 'Auto-start Windows: ON' : 'Auto-start Windows: OFF');
  } else {
    showToast('Gagal mengubah registry Startup');
  }
});
$('#setSfx').addEventListener('click', () => { audio.sfxEnabled = !audio.sfxEnabled; $('#setSfx').classList.toggle('on', audio.sfxEnabled); if (audio.sfxEnabled) audio.click(); });
$('#setBgm').addEventListener('click', toggleBgm);
$('#setVoice').addEventListener('click', () => { mixer.muted = !mixer.muted; applyMixer(); });
if (localStorage.getItem('ba_dock_mode_v3') !== '1') {
  localStorage.setItem('ba_auto_hide_dock', '0');
  localStorage.setItem('ba_dock_mode_v3', '1');
}
let autoHideDock = localStorage.getItem('ba_auto_hide_dock') === '1';
let powerConfirmAction = null;
let powerConfirmTimer = null;

$('#setFx').addEventListener('click', () => { fxOn = !fxOn; $('#setFx').classList.toggle('on', fxOn); audio.click(); });

function updateL2DCacheLabel() {
  const el = $('#l2dCacheSummary');
  if (!el) return;
  const sum = getL2DCacheSummary();
  const sizeTxt = sum.totalMb > 0 ? ` • ${sum.totalMb} MB` : '';
  el.textContent = `${sum.count} karakter di-cache offline${sizeTxt}`;
}

function scheduleL2DRotate() {
  clearInterval(l2dRotateTimer);
  l2dRotateTimer = null;
  if (!dockOnly && l2dRotateMin > 0) {
    l2dRotateTimer = setInterval(() => {
      if (!l2d.paused && !document.hidden) pickRandomL2D();
    }, l2dRotateMin * 60 * 1000);
  }
}

const setAutoCacheBtn = $('#setAutoCache');
if (setAutoCacheBtn) {
  const acOn = getL2DCacheSummary().autoCache;
  setAutoCacheBtn.classList.toggle('on', acOn);
  setAutoCacheBtn.addEventListener('click', () => {
    const next = !setAutoCacheBtn.classList.contains('on');
    setAutoCacheBtn.classList.toggle('on', next);
    setAutoCacheEnabled(next);
    audio.click();
    showToast(next ? 'Auto-Cache L2D Offline: ON' : 'Auto-Cache L2D Offline: OFF');
  });
}

const setAutoRotateSel = $('#setAutoRotate');
if (setAutoRotateSel) {
  setAutoRotateSel.value = String(l2dRotateMin);
  setAutoRotateSel.addEventListener('change', () => {
    l2dRotateMin = Number(setAutoRotateSel.value) || 0;
    localStorage.setItem('ba_l2d_rotate_min', String(l2dRotateMin));
    scheduleL2DRotate();
    persistConfigToDisk();
    audio.click();
    showToast(l2dRotateMin > 0 ? `Auto-Rotate L2D: tiap ${l2dRotateMin} menit` : 'Auto-Rotate L2D: Mati');
  });
}

const setGameModeBtn = $('#setGameMode');
if (setGameModeBtn) {
  setGameModeBtn.classList.toggle('on', gameModeOn);
  setGameModeBtn.addEventListener('click', () => {
    gameModeOn = !gameModeOn;
    localStorage.setItem('ba_game_mode', gameModeOn ? '1' : '0');
    setGameModeBtn.classList.toggle('on', gameModeOn);
    persistConfigToDisk();
    audio.click();
    showToast(gameModeOn ? 'Smart Game Mode: ON' : 'Smart Game Mode: OFF');
  });
}

// Custom Local BGM (MP3/OGG/WAV)
function renderCustomBgmList() {
  const wrap = $('#customBgmList');
  if (!wrap) return;
  wrap.innerHTML = '';
  if (!customBgmList.length) {
    wrap.innerHTML = '<div style="font-size:10.5px;color:var(--ba-muted);">Belum ada OST lokal (pakai synth ambient default).</div>';
    return;
  }
  customBgmList.forEach((tr, idx) => {
    const row = document.createElement('div');
    row.className = `custom-bgm-item${idx === customBgmIdx ? ' active' : ''}`;
    row.innerHTML = `<span title="${tr.path}"></span><button type="button" class="dock-move-btn" data-bgm="play" title="Putar">▶</button><button type="button" class="dock-move-btn" data-bgm="del" style="color:#DC2626;" title="Hapus">&times;</button>`;
    row.querySelector('span').textContent = tr.label;
    row.querySelector('[data-bgm="play"]').addEventListener('click', async () => {
      audio.click();
      customBgmIdx = idx;
      localStorage.setItem('ba_custom_bgm_idx', String(idx));
      if (isTauri()) {
        const url = await readAudioDataUrl(tr.path);
        if (url) {
          audio.setCustomTrackUrl(url);
          if (!audio.bgmPlaying) { audio.toggleBgm(); $('#setBgm').classList.add('on'); setPlayIcon(true); }
          showToast(`Memutar OST: ${tr.label}`);
        } else {
          showToast(`Gagal membaca file: ${tr.label}`);
        }
      } else {
        showToast('Audio lokal aktif di versi .exe');
      }
      renderCustomBgmList();
    });
    row.querySelector('[data-bgm="del"]').addEventListener('click', () => {
      audio.back();
      customBgmList.splice(idx, 1);
      if (customBgmIdx === idx) { customBgmIdx = -1; audio.setCustomTrackUrl(null); }
      else if (customBgmIdx > idx) customBgmIdx--;
      saveJSON('ba_custom_bgm_v1', customBgmList);
      localStorage.setItem('ba_custom_bgm_idx', String(customBgmIdx));
      persistConfigToDisk();
      renderCustomBgmList();
    });
    wrap.appendChild(row);
  });
}

$('#addCustomBgmBtn')?.addEventListener('click', async () => {
  if (!isTauri()) {
    showToast('Pilih file OST lokal tersedia di versi .exe');
    return;
  }
  const picked = await pickAudioFile();
  if (!picked) return;
  customBgmList.push(picked);
  customBgmIdx = customBgmList.length - 1;
  saveJSON('ba_custom_bgm_v1', customBgmList);
  localStorage.setItem('ba_custom_bgm_idx', String(customBgmIdx));
  persistConfigToDisk();
  renderCustomBgmList();
  const url = await readAudioDataUrl(picked.path);
  if (url) {
    audio.setCustomTrackUrl(url);
    if (!audio.bgmPlaying) { audio.toggleBgm(); $('#setBgm').classList.add('on'); setPlayIcon(true); }
    showToast(`OST ditambahkan & diputar: ${picked.label}`);
  }
});

// Export / Import Backup Konfigurasi
$('#exportConfigBtn')?.addEventListener('click', async () => {
  audio.click();
  const payload = {
    version: 2,
    exportedAt: new Date().toISOString(),
    profileName,
    profileLevel,
    badgeMode,
    l2dId: activeL2DId,
    l2dFavorites,
    gazeOn,
    gameModeOn,
    l2dRotateMin,
    momoNotes,
    dockItems,
    startPinned,
    autoHideDock,
    mixer,
    quickSettings,
  };
  const ok = await exportJsonFile('ba-lobby-backup.json', payload);
  showToast(ok ? 'Backup konfigurasi tersimpan!' : 'Export dibatalkan');
});
$('#importConfigBtn')?.addEventListener('click', async () => {
  audio.click();
  const data = await importJsonFile();
  if (!data || typeof data !== 'object') {
    showToast('Import dibatalkan atau file tidak valid');
    return;
  }
  if (typeof data.profileName === 'string') { profileName = data.profileName; localStorage.setItem('ba_profile_name', profileName); }
  if (Number(data.profileLevel) > 0) { profileLevel = Number(data.profileLevel); localStorage.setItem('ba_profile_level', String(profileLevel)); }
  if (typeof data.badgeMode === 'string') { badgeMode = data.badgeMode; localStorage.setItem('ba_badge_mode', badgeMode); }
  if (Array.isArray(data.dockItems)) { dockItems = data.dockItems; saveJSON('ba_dock_v1', dockItems); }
  if (Array.isArray(data.startPinned)) { startPinned = data.startPinned; saveJSON('ba_start_pinned_v1', startPinned); }
  if (Array.isArray(data.l2dFavorites)) { l2dFavorites = data.l2dFavorites; saveJSON('ba_l2d_favs_v1', l2dFavorites); }
  if (Array.isArray(data.momoNotes)) { momoNotes = data.momoNotes; saveJSON('ba_momo_notes_v1', momoNotes); }
  if (typeof data.gazeOn === 'boolean') { gazeOn = data.gazeOn; localStorage.setItem('ba_gaze_on', gazeOn ? '1' : '0'); l2d.setGazeEnabled(gazeOn); $('#setGaze')?.classList.toggle('on', gazeOn); }
  if (typeof data.gameModeOn === 'boolean') { gameModeOn = data.gameModeOn; localStorage.setItem('ba_game_mode', gameModeOn ? '1' : '0'); $('#setGameMode')?.classList.toggle('on', gameModeOn); }
  if (Number.isFinite(Number(data.l2dRotateMin))) { l2dRotateMin = Number(data.l2dRotateMin); localStorage.setItem('ba_l2d_rotate_min', String(l2dRotateMin)); if (setAutoRotateSel) setAutoRotateSel.value = String(l2dRotateMin); scheduleL2DRotate(); }
  if (data.mixer) { mixer = { ...mixer, ...data.mixer }; applyMixer(false); }
  if (data.quickSettings) { quickSettings = { ...quickSettings, ...data.quickSettings }; saveJSON('ba_quick_settings', quickSettings); applyScreenFx(); }
  renderBadgeCard();
  renderDock();
  if (typeof data.l2dId === 'string' && data.l2dId !== activeL2DId) selectL2D(data.l2dId);
  persistConfigToDisk();
  showToast('Konfigurasi berhasil di-import!');
});
const setGazeBtn = $('#setGaze');
if (setGazeBtn) {
  setGazeBtn.classList.toggle('on', gazeOn);
  setGazeBtn.addEventListener('click', () => {
    gazeOn = !gazeOn;
    localStorage.setItem('ba_gaze_on', gazeOn ? '1' : '0');
    setGazeBtn.classList.toggle('on', gazeOn);
    l2d.setGazeEnabled(gazeOn);
    persistConfigToDisk();
    audio.click();
    showToast(gazeOn ? 'Eye-Follow Kursor: ON' : 'Eye-Follow Kursor: OFF');
  });
}
const autoHideBtn = $('#setAutoHideDock');
if (autoHideBtn) {
  autoHideBtn.classList.toggle('on', autoHideDock);
  autoHideBtn.addEventListener('click', () => {
    autoHideDock = !autoHideDock;
    localStorage.setItem('ba_auto_hide_dock', autoHideDock ? '1' : '0');
    autoHideBtn.classList.toggle('on', autoHideDock);
    audio.click();
    if (isTauri()) setAutoHideDock(autoHideDock);
    showToast(autoHideDock ? 'Auto-Hide Dock: ON (arahkan kursor ke tepi bawah)' : 'Auto-Hide Dock: OFF (dock selalu tampil)');
  });
}

// Windows Start Menu & Search
let nativeStartAppsPromise = null;
const hydratingIconPaths = new Set();

function scoreAppMatch(app, rawQuery) {
  const q = rawQuery.trim().toLowerCase();
  if (!q) return 1;
  const label = (app.label || '').toLowerCase();
  const path = (app.path || '').toLowerCase();
  const kind = (app.kind || '').toLowerCase();
  const tokens = q.split(/\s+/).filter(Boolean);
  for (const tok of tokens) {
    if (!label.includes(tok) && !path.includes(tok) && !kind.includes(tok)) {
      return 0;
    }
  }
  if (label === q) return 100;
  if (label.startsWith(q)) return 80;
  if (label.split(/[\s\-_.()]+/).some((w) => w.startsWith(q))) return 65;
  if (label.includes(q)) return 45;
  return 20;
}

async function hydrateVisibleAppIcons(apps) {
  if (!isTauri() || !Array.isArray(apps) || !apps.length) return;
  const toFetch = [];
  for (const app of apps) {
    const p = app && app.path;
    if (!p) continue;
    const pl = p.toLowerCase();
    if (pl.startsWith('shell:') || pl.startsWith('ms-settings:')) continue;
    if (app.native_icon || getCachedExeIcon(p) || hydratingIconPaths.has(pl)) continue;
    hydratingIconPaths.add(pl);
    toFetch.push(p);
    if (toFetch.length >= 16) break;
  }
  if (!toFetch.length) return;
  let changed = false;
  await Promise.all(
    toFetch.map(async (p) => {
      try {
        const icon = await getExeIcon(p);
        if (icon) changed = true;
      } finally {
        hydratingIconPaths.delete(p.toLowerCase());
      }
    }),
  );
  if (changed) {
    if ($('#modal-start')?.style.display === 'flex') renderStartMenu($('#startSearchInput').value);
    if ($('#modal-spotlight')?.style.display === 'flex') renderSpotlight();
  }
}

async function loadNativeStartApps(force = false) {
  if (!isTauri()) return null;
  if (!force && Array.isArray(nativeStartApps) && nativeStartApps.length) return nativeStartApps;
  if (nativeStartAppsPromise && !force) return nativeStartAppsPromise;
  const refBtn = $('#startRefreshBtn');
  if (refBtn && force) refBtn.classList.add('spinning');
  nativeStartAppsPromise = listStartApps(force)
    .then((apps) => {
      if (Array.isArray(apps) && apps.length) {
        nativeStartApps = apps;
        if ($('#modal-start')?.style.display === 'flex') renderStartMenu($('#startSearchInput').value);
        if ($('#modal-spotlight')?.style.display === 'flex') renderSpotlight();
      }
      return apps;
    })
    .finally(() => {
      nativeStartAppsPromise = null;
      if (refBtn) refBtn.classList.remove('spinning');
    });
  return nativeStartAppsPromise;
}

$('#startRefreshBtn')?.addEventListener('click', async () => {
  audio.click();
  if (!isTauri()) {
    showToast('Refresh aplikasi Windows tersedia di versi .exe');
    return;
  }
  const apps = await loadNativeStartApps(true);
  if (Array.isArray(apps)) {
    showToast(`Daftar aplikasi diperbarui (${apps.length} app)`);
  }
});

function renderStartMenu(query = '') {
  const q = query.trim().toLowerCase();
  $('#startUserName').textContent = profileName || 'Sensei';
  $('#startUserAvatar').textContent = (profileName || 'S').charAt(0).toUpperCase();

  const clearBtn = $('#startSearchClear');
  if (clearBtn) clearBtn.classList.toggle('visible', q.length > 0);
  const pinnedSection = $('#startPinnedSection');
  if (pinnedSection) pinnedSection.style.display = q.length > 0 ? 'none' : '';
  const recentWrapEl = $('#startRecentList');
  if (recentWrapEl) recentWrapEl.classList.toggle('searching', q.length > 0);

  const pinnedGrid = $('#startPinnedGrid');
  pinnedGrid.innerHTML = '';
  const pinnedList = q ? startPinned.filter((a) => scoreAppMatch(a, q) > 0) : startPinned;
  if (!pinnedList.length) {
    pinnedGrid.innerHTML = '<div style="grid-column:1/-1;text-align:center;color:var(--ba-muted);font-size:11.5px;padding:8px;">Tidak ada app pinned yang cocok.</div>';
  } else {
    pinnedList.forEach((app) => {
      const hasNative = Boolean(getNativeIcon(app));
      const wrap = document.createElement('div');
      wrap.className = 'start-app-wrap';
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'start-app-btn';
      btn.style.width = '100%';
      btn.innerHTML = `<span class="app-tile ${hasNative ? 'has-native-icon' : (app.color || 'blue')}">${makeVisual(app, 20)}</span><span class="start-app-name"></span>`;
      btn.querySelector('.start-app-name').textContent = app.label;
      btn.title = app.path;
      btn.addEventListener('click', () => {
        closeModal();
        launchApp(app);
      });
      const unpin = document.createElement('button');
      unpin.type = 'button';
      unpin.className = 'start-unpin-x';
      unpin.title = 'Unpin';
      unpin.textContent = '×';
      unpin.addEventListener('click', (e) => {
        e.stopPropagation();
        audio.back();
        startPinned = startPinned.filter((x) => (x.path || '').toLowerCase() !== (app.path || '').toLowerCase());
        saveJSON('ba_start_pinned_v1', startPinned);
        persistConfigToDisk();
        renderStartMenu($('#startSearchInput').value);
      });
      wrap.appendChild(btn);
      wrap.appendChild(unpin);
      pinnedGrid.appendChild(wrap);
    });
  }

  const recentWrap = $('#startRecentList');
  recentWrap.innerHTML = '';
  const recentSource = (isTauri() && Array.isArray(nativeStartApps) && nativeStartApps.length) ? nativeStartApps : START_RECENT_SEARCHES;
  let recentList;
  let totalMatches;
  if (q) {
    const dockFlat = [];
    dockItems.forEach((it) => {
      if (it.type === 'app') dockFlat.push(it);
      else if (it.type === 'folder' && Array.isArray(it.items)) it.items.forEach((s) => dockFlat.push(s));
    });
    const seen = new Set();
    const scored = [];
    [
      ...pinnedList.map((a) => ({ ...a, kind: a.kind || 'Pinned App' })),
      ...dockFlat.map((a) => ({ ...a, kind: a.kind || 'Dock App' })),
      ...recentSource,
    ].forEach((item) => {
      const score = scoreAppMatch(item, q);
      if (score <= 0) return;
      const key = `${(item.label || '').toLowerCase()}|${(item.path || '').toLowerCase()}`;
      if (seen.has(key)) return;
      seen.add(key);
      scored.push({ item, score });
    });
    scored.sort((a, b) => b.score - a.score || (a.item.label || '').toLowerCase().localeCompare((b.item.label || '').toLowerCase()));
    totalMatches = scored.length;
    recentList = scored.slice(0, 60).map((s) => s.item);
    $('#startRecentCount').textContent = `${totalMatches} ${totalMatches === 1 ? 'ITEM' : 'ITEMS'}`;
  } else {
    totalMatches = recentSource.length;
    recentList = recentSource.slice(0, 50);
    $('#startRecentCount').textContent = `${totalMatches} ${totalMatches === 1 ? 'APP' : 'APPS'}`;
  }
  if (!recentList.length) {
    recentWrap.innerHTML = '<div style="text-align:center;color:var(--ba-muted);font-size:11.5px;padding:10px;">Tidak ada aplikasi yang cocok.</div>';
  } else {
    recentList.forEach((item) => {
      const hasNative = Boolean(getNativeIcon(item));
      const isPinned = startPinned.some((x) => (x.path || '').toLowerCase() === (item.path || '').toLowerCase());
      const row = document.createElement('div');
      row.className = 'start-recent-row';
      row.style.cursor = 'pointer';
      row.title = item.path || item.label;
      row.innerHTML = `
        <span class="start-recent-icon app-tile ${hasNative ? 'has-native-icon' : (item.color || 'slate')}" style="margin-top:0;width:28px;height:28px;">${makeVisual(item, 15)}</span>
        <span class="start-recent-meta">
          <span class="start-recent-name"></span>
          <span class="start-recent-kind">${item.kind || 'App'}</span>
        </span>
        <span class="start-recent-time">${item.time || ''}</span>
        <button type="button" class="start-pin-btn ${isPinned ? 'pinned' : ''}" title="${isPinned ? 'Unpin' : 'Pin ke Start'}">${isPinned ? '★' : '☆'}</button>
      `;
      row.querySelector('.start-recent-name').textContent = item.label;
      row.addEventListener('click', (e) => {
        if (e.target.closest('.start-pin-btn')) return;
        closeModal();
        launchApp(item);
      });
      row.querySelector('.start-pin-btn').addEventListener('click', (e) => {
        e.stopPropagation();
        audio.click();
        if (isPinned) {
          startPinned = startPinned.filter((x) => (x.path || '').toLowerCase() !== (item.path || '').toLowerCase());
        } else {
          startPinned.push({ id: item.id, label: item.label, path: item.path, icon: item.icon || 'app', color: item.color || 'blue' });
        }
        saveJSON('ba_start_pinned_v1', startPinned);
        persistConfigToDisk();
        renderStartMenu($('#startSearchInput').value);
      });
      recentWrap.appendChild(row);
    });
    hydrateVisibleAppIcons(recentList.slice(0, 16));
  }
}

$('#startSearchInput').addEventListener('input', (e) => renderStartMenu(e.target.value));
$('#startSearchClear')?.addEventListener('click', () => {
  audio.click();
  $('#startSearchInput').value = '';
  renderStartMenu('');
  $('#startSearchInput').focus();
});
$('#startFilesBtn')?.addEventListener('click', () => {
  openSchaleFiles('desktop');
});
$('#startSwitchWinBtn').addEventListener('click', () => {
  $('#powerActions').classList.remove('open');
  closeModal();
  if (isTauri()) { hideToTray(); return; }
  setWinMode(true);
});
$('#startPowerBtn').addEventListener('click', (e) => {
  e.stopPropagation();
  audio.click();
  $('#powerActions').classList.toggle('open');
});
$$('#powerActions .power-opt').forEach((opt) => {
  opt.addEventListener('click', () => {
    audio.click();
    const act = opt.dataset.power;
    if (act === 'Restart' || act === 'Shut down') {
      if (powerConfirmAction !== act) {
        powerConfirmAction = act;
        clearTimeout(powerConfirmTimer);
        powerConfirmTimer = setTimeout(() => { powerConfirmAction = null; }, 4000);
        showToast(`Klik "${act}" sekali lagi dalam 4 detik untuk konfirmasi`);
        return;
      }
      powerConfirmAction = null;
      clearTimeout(powerConfirmTimer);
    }
    $('#powerActions').classList.remove('open');
    if (isTauri()) {
      const map = { 'Sleep': 'sleep', 'Restart': 'restart', 'Shut down': 'shutdown' };
      if (map[act]) { openSystemAction(map[act]); return; }
    }
    showToast(`Demo: aksi daya "${act}" (memanggil Windows API di versi .exe)`);
  });
});
document.addEventListener('click', (e) => {
  const pw = $('#powerActions');
  if (pw && !pw.contains(e.target) && !e.target.closest('#startPowerBtn')) pw.classList.remove('open');
});

// Win Mode Toggle (Left-click: Start Menu & Search; Back / Right-click / Ctrl+Alt+B: Normal Windows Desktop)
function setWinMode(val) {
  if (isTauri() && val) {
    hideToTray();
    return;
  }
  winMode = Boolean(val);
  document.body.classList.toggle('win-mode', winMode);
  if (winMode) backdrop.classList.remove('open');
}
$('#winModeBtn').addEventListener('click', () => {
  $('#startSearchInput').value = '';
  $('#powerActions').classList.remove('open');
  renderStartMenu('');
  loadNativeStartApps();
  openModal('start');
  setTimeout(() => $('#startSearchInput').focus(), 80);
});
$('#winModeBtn').addEventListener('contextmenu', (e) => {
  e.preventDefault();
  audio.back();
  setWinMode(true);
});
$('#exitWinBtn')?.addEventListener('click', () => { audio.back(); setWinMode(true); });
$('#returnLobbyBtn').addEventListener('click', () => { audio.cta(); setWinMode(false); });
window.addEventListener('keydown', (e) => {
  if (e.ctrlKey && e.altKey && e.key.toLowerCase() === 'b') {
    e.preventDefault();
    audio.click();
    setWinMode(!winMode);
  } else if (!dockOnly && ((e.altKey && e.code === 'Space') || (e.ctrlKey && e.key.toLowerCase() === 'k'))) {
    e.preventDefault();
    openSpotlight();
  } else if (!dockOnly && e.key === '?' && !['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) {
    e.preventDefault();
    openModal('shortcuts');
  } else if (e.key === 'Escape') {
    closeRunningContextMenu();
    $('#bgmPlaylistPop')?.classList.remove('open');
    if (backdrop.classList.contains('open')) closeModal();
    pop.classList.remove('open');
    $('#powerActions').classList.remove('open');
  }
});

// ============================================================
// RUNNING APPS CONTEXT MENU (Fokus / Min / Pin / Tutup)
// ============================================================
function closeRunningContextMenu() {
  $('#runningContextMenu')?.classList.remove('open');
  rctxTargetApp = null;
}

function openRunningContextMenu(app, anchorEl) {
  const menu = $('#runningContextMenu');
  if (!menu || !anchorEl) return;
  rctxTargetApp = app;
  const rc = anchorEl.getBoundingClientRect();
  menu.classList.add('open');
  const mw = menu.offsetWidth || 190;
  const mh = menu.offsetHeight || 34;
  const left = Math.max(8, Math.min(window.innerWidth - mw - 8, rc.left + rc.width / 2 - mw / 2));
  const top = dockOnly
    ? Math.max(window.innerHeight - 60, rc.top - mh - 4)
    : Math.max(8, rc.top - mh - 8);
  menu.style.left = `${Math.round(left)}px`;
  menu.style.top = `${Math.round(top)}px`;
}

$$('#runningContextMenu button').forEach((btn) => {
  btn.addEventListener('click', async (e) => {
    e.stopPropagation();
    const act = btn.dataset.rctx;
    const app = rctxTargetApp;
    closeRunningContextMenu();
    if (!app) return;
    if (act === 'focus') {
      audio.click();
      if (isTauri() && app.hwnd) { focusWindow(app.hwnd); setTimeout(pollRunningWindows, 220); }
      else { runningApps.forEach((r) => { r.focused = r.id === app.id; }); saveJSON('ba_running_v1', runningApps); renderRunningDock(); }
      showToast(`Fokus: ${app.label}`);
    } else if (act === 'min') {
      audio.click();
      if (isTauri() && app.hwnd) { await toggleWindow(app.hwnd); setTimeout(pollRunningWindows, 220); }
      else { app.focused = false; saveJSON('ba_running_v1', runningApps); renderRunningDock(); }
      showToast(`Minimize: ${app.label}`);
    } else if (act === 'pin') {
      audio.cta();
      const exists = dockItems.some((d) => d.type === 'app' && (d.path || '').toLowerCase() === (app.path || '').toLowerCase());
      if (exists) { showToast(`${app.label} sudah ada di Dock`); return; }
      dockItems.push({ id: `pin_${Date.now()}`, type: 'app', label: app.label, path: app.path, icon: app.icon || 'app', color: app.color || 'blue' });
      saveJSON('ba_dock_v1', dockItems);
      renderDock();
      persistConfigToDisk();
      showToast(`Di-pin ke Dock: ${app.label}`);
    } else if (act === 'close') {
      audio.back();
      if (isTauri() && app.hwnd) { closeWindow(app.hwnd); setTimeout(pollRunningWindows, 350); }
      else { runningApps = runningApps.filter((r) => r.id !== app.id); saveJSON('ba_running_v1', runningApps); renderRunningDock(); }
      showToast(`Ditutup: ${app.label}`);
    }
  });
});

document.addEventListener('click', (e) => {
  const m = $('#runningContextMenu');
  if (m && m.classList.contains('open') && !m.contains(e.target)) closeRunningContextMenu();
});

// ============================================================
// CALENDAR + MOMONOTE (Left-click Clock; Right-click = Show Desktop)
// ============================================================
const CAL_MONTHS = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
const CAL_DAYS = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];

function renderCalendarModal() {
  const now = new Date();
  const clockBig = $('#calClockBig');
  const dateSub = $('#calDateSub');
  if (clockBig) clockBig.textContent = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  if (dateSub) dateSub.textContent = `${CAL_DAYS[now.getDay()]}, ${now.getDate()} ${CAL_MONTHS[now.getMonth()]} ${now.getFullYear()}`;
  const lbl = $('#calMonthLabel');
  if (lbl) lbl.textContent = `${CAL_MONTHS[calViewMonth]} ${calViewYear}`;

  const grid = $('#calGrid');
  if (grid) {
    grid.innerHTML = '';
    const firstDay = new Date(calViewYear, calViewMonth, 1).getDay();
    const totalDays = new Date(calViewYear, calViewMonth + 1, 0).getDate();
    for (let i = 0; i < firstDay; i++) {
      const sp = document.createElement('span');
      sp.className = 'cal-day empty';
      grid.appendChild(sp);
    }
    for (let d = 1; d <= totalDays; d++) {
      const cell = document.createElement('span');
      const isToday = d === now.getDate() && calViewMonth === now.getMonth() && calViewYear === now.getFullYear();
      cell.className = `cal-day${isToday ? ' today' : ''}`;
      cell.textContent = String(d);
      grid.appendChild(cell);
    }
  }
  renderMomoNotes();
}

function renderMomoNotes() {
  const list = $('#memoList');
  const tag = $('#memoCountTag');
  if (tag) tag.textContent = String(momoNotes.filter((n) => !n.done).length);
  if (!list) return;
  list.innerHTML = '';
  if (!momoNotes.length) {
    list.innerHTML = '<div style="text-align:center;color:var(--ba-muted);font-size:11.5px;padding:18px 8px;">Belum ada catatan — tulis rencana Sensei di atas.</div>';
    return;
  }
  momoNotes.forEach((note) => {
    const row = document.createElement('div');
    row.className = `memo-card${note.done ? ' done' : ''}`;
    row.innerHTML = `<input type="checkbox" ${note.done ? 'checked' : ''} aria-label="Selesai" /><span class="memo-card-text"></span><button type="button" class="memo-del" title="Hapus">&times;</button>`;
    row.querySelector('.memo-card-text').textContent = note.text;
    row.querySelector('input').addEventListener('change', (e) => {
      audio.click();
      note.done = e.target.checked;
      saveJSON('ba_momo_notes_v1', momoNotes);
      persistConfigToDisk();
      renderMomoNotes();
    });
    row.querySelector('.memo-del').addEventListener('click', () => {
      audio.back();
      momoNotes = momoNotes.filter((n) => n.id !== note.id);
      saveJSON('ba_momo_notes_v1', momoNotes);
      persistConfigToDisk();
      renderMomoNotes();
    });
    list.appendChild(row);
  });
}

function openCalendarModal() {
  const now = new Date();
  calViewYear = now.getFullYear();
  calViewMonth = now.getMonth();
  renderCalendarModal();
  openModal('calendar');
}

$('#calPrevBtn')?.addEventListener('click', () => {
  audio.click();
  calViewMonth--;
  if (calViewMonth < 0) { calViewMonth = 11; calViewYear--; }
  renderCalendarModal();
});
$('#calNextBtn')?.addEventListener('click', () => {
  audio.click();
  calViewMonth++;
  if (calViewMonth > 11) { calViewMonth = 0; calViewYear++; }
  renderCalendarModal();
});
$('#memoForm')?.addEventListener('submit', (e) => {
  e.preventDefault();
  const inp = $('#memoInput');
  const txt = inp?.value.trim();
  if (!txt) return;
  audio.cta();
  momoNotes.unshift({ id: `n_${Date.now()}`, text: txt, done: false });
  inp.value = '';
  saveJSON('ba_momo_notes_v1', momoNotes);
  persistConfigToDisk();
  renderMomoNotes();
});
$('#calNotifBtn')?.addEventListener('click', () => {
  audio.click();
  if (isTauri()) openSystemAction('win_n');
  else showToast('Notification Center (Win + N tersedia di versi .exe)');
});
$('#calClipBtn')?.addEventListener('click', () => {
  audio.click();
  if (isTauri()) openSystemAction('win_v');
  else showToast('Clipboard History (Win + V tersedia di versi .exe)');
});
$('#calDesktopBtn')?.addEventListener('click', () => {
  audio.click();
  closeModal();
  if (isTauri()) showDesktopLobby();
  else showToast('Menampilkan Desktop Lobby');
});

// ============================================================
// SCHALE FILES DRAWER (Desktop / Downloads / Documents)
// ============================================================
const DEMO_FILES = {
  desktop: [
    { name: 'BA-Lobby.exe', path: 'Desktop\\BA-Lobby.exe', is_dir: false, size_kb: 41890, ext: 'EXE', modified_epoch: Math.floor(Date.now() / 1000) - 300 },
    { name: 'Catatan Proyek', path: 'Desktop\\Catatan Proyek', is_dir: true, size_kb: 0, ext: 'DIR', modified_epoch: Math.floor(Date.now() / 1000) - 7200 },
  ],
  downloads: [
    { name: 'BlueArchive-OST.mp3', path: 'Downloads\\BlueArchive-OST.mp3', is_dir: false, size_kb: 4820, ext: 'MP3', modified_epoch: Math.floor(Date.now() / 1000) - 1800 },
    { name: 'Dokumen-Tugas.pdf', path: 'Downloads\\Dokumen-Tugas.pdf', is_dir: false, size_kb: 1240, ext: 'PDF', modified_epoch: Math.floor(Date.now() / 1000) - 14400 },
  ],
  documents: [
    { name: 'Rencana-Mingguan.md', path: 'Documents\\Rencana-Mingguan.md', is_dir: false, size_kb: 14, ext: 'MD', modified_epoch: Math.floor(Date.now() / 1000) - 86400 },
  ],
};

function fmtSizeKb(kb) {
  if (!kb) return 'Folder';
  if (kb >= 1024) return `${(kb / 1024).toFixed(1)} MB`;
  return `${kb} KB`;
}

async function openSchaleFiles(scope = 'desktop') {
  filesScope = scope;
  $$('#filesTabs .modal-tab').forEach((t) => t.classList.toggle('active', t.dataset.fscope === scope));
  const inp = $('#filesSearchInput');
  if (inp) inp.value = '';
  openModal('files');
  const list = $('#filesList');
  if (list) list.innerHTML = '<div style="text-align:center;color:var(--ba-muted);font-size:12px;padding:18px;">Memuat file...</div>';
  if (isTauri()) {
    const res = await listQuickFiles(scope);
    filesCache = Array.isArray(res) ? res : [];
  } else {
    filesCache = DEMO_FILES[scope] || [];
  }
  renderSchaleFiles();
}

function renderSchaleFiles() {
  const list = $('#filesList');
  const countEl = $('#filesCountText');
  if (!list) return;
  const q = ($('#filesSearchInput')?.value || '').trim().toLowerCase();
  const rows = q ? filesCache.filter((f) => f.name.toLowerCase().includes(q) || f.ext.toLowerCase().includes(q)) : filesCache;
  if (countEl) countEl.textContent = `${rows.length} file`;
  list.innerHTML = '';
  if (!rows.length) {
    list.innerHTML = '<div style="text-align:center;color:var(--ba-muted);font-size:12px;padding:18px;">Tidak ada file yang cocok.</div>';
    return;
  }
  rows.forEach((f) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'file-row';
    const dStr = f.modified_epoch ? new Date(f.modified_epoch * 1000).toLocaleDateString('id-ID') : '';
    btn.innerHTML = `
      <span class="file-ext-badge${f.is_dir ? ' dir' : ''}">${f.ext}</span>
      <span class="file-meta">
        <span class="file-name"></span>
        <span class="file-sub">${fmtSizeKb(f.size_kb)}${dStr ? ` • ${dStr}` : ''}</span>
      </span>
    `;
    btn.querySelector('.file-name').textContent = f.name;
    btn.title = f.path;
    btn.addEventListener('click', () => {
      audio.click();
      if (isTauri()) { launchExe(f.path); showToast(`Membuka: ${f.name}`); }
      else showToast(`Demo: membuka ${f.name}`);
    });
    list.appendChild(btn);
  });
}

$$('#filesTabs .modal-tab').forEach((t) => {
  t.addEventListener('click', () => { audio.click(); openSchaleFiles(t.dataset.fscope); });
});
$('#filesSearchInput')?.addEventListener('input', renderSchaleFiles);
$('#openFilesFolderBtn')?.addEventListener('click', () => {
  audio.click();
  if (isTauri()) openSystemAction(`${filesScope}_dir`);
  else showToast(`Demo: membuka folder ${filesScope} di File Explorer`);
});

// ============================================================
// GLOBAL SPOTLIGHT LAUNCHER (Alt + Space / Ctrl + K)
// ============================================================
let spotItems = [];
let spotIdx = 0;

function safeEvalCalc(expr) {
  const cleaned = expr.trim().replace(/,/g, '.');
  if (!/^[0-9+\-*/().%\s]+$/.test(cleaned) || !/[+\-*/%]/.test(cleaned)) return null;
  try {
    const val = Function(`"use strict"; return (${cleaned});`)();
    if (typeof val === 'number' && Number.isFinite(val)) {
      return Number.isInteger(val) ? String(val) : String(Number(val.toFixed(6)));
    }
  } catch {}
  return null;
}

function buildSpotlightResults(rawQuery) {
  const q = rawQuery.trim();
  const ql = q.toLowerCase();
  const out = [];

  // 1. Instant Calculator
  const calc = q ? safeEvalCalc(q) : null;
  if (calc !== null) {
    out.push({
      badge: '=',
      title: calc,
      sub: `${q} (klik / Enter untuk salin)`,
      kind: 'CALC',
      run: () => {
        navigator.clipboard?.writeText(calc).catch(() => {});
        showToast(`Disalin: ${calc}`);
      },
    });
  }

  // 2. Instant L2D Command (`l2d mika`, `l2d random`)
  if (ql.startsWith('l2d')) {
    const sub = ql.replace(/^l2d\s*/, '').trim();
    if (sub === 'random' || sub === 'acak') {
      out.push({ badge: 'L2D', title: 'Acak Memorial Lobby', sub: 'Pilih otomatis dari daftar Favorit', kind: 'L2D', run: () => pickRandomL2D() });
    } else {
      L2D_CATALOG.filter((e) => !sub || e.name.toLowerCase().includes(sub) || e.school.toLowerCase().includes(sub))
        .slice(0, 8)
        .forEach((entry) => {
          out.push({
            badge: 'L2D',
            title: entry.name,
            sub: `${entry.school} • ${entry.variant}`,
            kind: entry.local || isL2DCached(entry.id) ? 'OFFLINE' : 'L2D',
            run: () => selectL2D(entry.id),
          });
        });
    }
  }

  // 3. Dock, Folder, Pinned & All Windows Start Apps (relevance-ranked)
  const allApps = [];
  dockItems.forEach((it) => {
    if (it.type === 'app') allApps.push(it);
    else if (it.type === 'folder' && Array.isArray(it.items)) it.items.forEach((s) => allApps.push(s));
  });
  startPinned.forEach((it) => allApps.push(it));
  if (Array.isArray(nativeStartApps)) nativeStartApps.forEach((it) => allApps.push(it));

  const seenApp = new Set();
  const scoredApps = [];
  allApps.forEach((app) => {
    const key = `${(app.label || '').toLowerCase()}|${(app.path || '').toLowerCase()}`;
    if (!key || key === '|' || seenApp.has(key)) return;
    const score = ql ? scoreAppMatch(app, ql) : 1;
    if (score <= 0) return;
    seenApp.add(key);
    scoredApps.push({ app, score });
  });
  scoredApps.sort((a, b) => b.score - a.score || (a.app.label || '').toLowerCase().localeCompare((b.app.label || '').toLowerCase()));
  const matchedTop = scoredApps.slice(0, ql ? 10 : 6).map((s) => s.app);
  matchedTop.forEach((app) => {
    out.push({
      badge: 'APP',
      title: app.label,
      sub: app.path || 'Application',
      kind: app.kind || 'APP',
      icon: getNativeIcon(app),
      run: () => launchApp(app),
    });
  });
  if (matchedTop.length) hydrateVisibleAppIcons(matchedTop);

  // 4. Built-in Schale Actions
  const actions = [
    { label: 'Schale Files (Desktop / Downloads)', sub: 'Buka drawer file terbaru', kind: 'FILES', run: () => openSchaleFiles('desktop') },
    { label: 'Kalender & MomoNote', sub: 'Jadwal bulanan & catatan cepat', kind: 'NOTE', run: () => openCalendarModal() },
    { label: 'Memorial Lobby (280 L2D)', sub: 'Pilih karakter lobby', kind: 'L2D', run: () => { renderActiveL2DCard(); switchSettingsTab('l2d'); openModal('settings'); } },
    { label: 'Options & Pengaturan', sub: 'Suara, cache offline, auto-rotate, backup', kind: 'CFG', run: () => { renderActiveL2DCard(); switchSettingsTab('general'); openModal('settings'); } },
    { label: 'Task Manager', sub: 'Pantau CPU, RAM & proses aktif', kind: 'SYS', run: () => { renderProcesses(); openModal('taskmgr'); if (isTauri()) tickTelemetry(); } },
    { label: 'Shortcuts & Commands (?)', sub: 'Cheat sheet shortcut & perintah Spotlight', kind: 'KEY', run: () => openModal('shortcuts') },
    { label: 'Notification Center (Win+N)', sub: 'Buka notifikasi Windows 11', kind: 'WIN', run: () => isTauri() ? openSystemAction('win_n') : showToast('Tersedia di versi .exe') },
    { label: 'Clipboard History (Win+V)', sub: 'Riwayat copy-paste Windows 11', kind: 'WIN', run: () => isTauri() ? openSystemAction('win_v') : showToast('Tersedia di versi .exe') },
    { label: 'Back to Windows Normal', sub: 'Tampilkan taskbar Windows asli', kind: 'EXIT', run: () => setWinMode(true) },
  ];
  actions.forEach((a) => {
    if (!ql || a.label.toLowerCase().includes(ql) || a.sub.toLowerCase().includes(ql)) {
      out.push({ badge: a.kind.slice(0, 3), title: a.label, sub: a.sub, kind: a.kind, run: a.run });
    }
  });

  return out.slice(0, 12);
}

function renderSpotlight() {
  const wrap = $('#spotlightResults');
  if (!wrap) return;
  const q = $('#spotlightInput')?.value || '';
  spotItems = buildSpotlightResults(q);
  if (spotIdx >= spotItems.length) spotIdx = 0;
  wrap.innerHTML = '';
  if (!spotItems.length) {
    wrap.innerHTML = '<div style="text-align:center;color:var(--ba-muted);font-size:12px;padding:18px;">Tidak ada hasil — coba ketik nama app, rumus, atau "l2d hina".</div>';
    return;
  }
  spotItems.forEach((it, i) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `spot-row${i === spotIdx ? ' selected' : ''}`;
    const iconHtml = it.icon
      ? `<img src="${it.icon}" alt="" style="width:100%;height:100%;object-fit:contain;background:#fff;padding:2px;" />`
      : it.badge;
    btn.innerHTML = `
      <span class="spot-row-icon">${iconHtml}</span>
      <span class="spot-row-meta">
        <span class="spot-row-name"></span>
        <span class="spot-row-sub"></span>
      </span>
      <span class="spot-kind-pill">${it.kind}</span>
    `;
    btn.querySelector('.spot-row-name').textContent = it.title;
    btn.querySelector('.spot-row-sub').textContent = it.sub;
    btn.addEventListener('click', () => {
      audio.cta();
      closeModal();
      it.run();
    });
    wrap.appendChild(btn);
  });
}

function openSpotlight(initialQuery = '') {
  spotIdx = 0;
  const inp = $('#spotlightInput');
  if (inp) inp.value = initialQuery;
  if (isTauri()) loadNativeStartApps();
  renderSpotlight();
  openModal('spotlight');
  setTimeout(() => {
    if (inp) {
      inp.focus();
      inp.setSelectionRange(inp.value.length, inp.value.length);
    }
  }, 60);
}

// Shortcuts & Commands Cheat Sheet
$('#shortcutsBtn')?.addEventListener('click', () => {
  openModal('shortcuts');
});
$$('#modal-shortcuts [data-sc-action]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const act = btn.dataset.scAction;
    audio.click();
    if (act === 'spotlight') openSpotlight('');
    else if (act === 'spotlight-l2d') openSpotlight('l2d ');
    else if (act === 'spotlight-calc') openSpotlight('1920/1.25');
    else if (act === 'l2d-random') { closeModal(); pickRandomL2D(); }
    else if (act === 'l2d-picker') { renderActiveL2DCard(); switchSettingsTab('l2d'); openModal('settings'); }
    else if (act === 'calendar') openCalendarModal();
    else if (act === 'files') openSchaleFiles('desktop');
    else if (act === 'win_n' || act === 'win_v' || act === 'win_a') {
      if (isTauri()) openSystemAction(act);
      else showToast(`Pintasan ${act.replace('_', '+').toUpperCase()} aktif di versi .exe`);
    }
  });
});

$('#spotlightInput')?.addEventListener('input', () => {
  spotIdx = 0;
  renderSpotlight();
});
$('#spotlightInput')?.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowDown') {
    e.preventDefault();
    if (spotItems.length) { spotIdx = (spotIdx + 1) % spotItems.length; renderSpotlight(); }
  } else if (e.key === 'ArrowUp') {
    e.preventDefault();
    if (spotItems.length) { spotIdx = (spotIdx - 1 + spotItems.length) % spotItems.length; renderSpotlight(); }
  } else if (e.key === 'Enter') {
    e.preventDefault();
    const chosen = spotItems[spotIdx];
    if (chosen) { audio.cta(); closeModal(); chosen.run(); }
  }
});

// Clock click in main/web opens Calendar + MomoNote; right-click shows Desktop
if (!dockOnly) {
  $('.dock-clock-col')?.addEventListener('click', () => {
    openCalendarModal();
  });
  $('.dock-clock-col')?.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    audio.click();
    showToast('Menampilkan Desktop Lobby');
  });
}

// Initial sync
renderBadgeCard();
renderActiveL2DCard();
renderCustomBgmList();
renderDock();
renderRunningDock();
renderDockWeather();
renderDockNet();
applyMixer(false);
applyScreenFx();
scheduleL2DRotate();
if (dockOnly) {
  $('.dock-clock-col')?.addEventListener('click', () => {
    audio.click();
    openLobbyModal('calendar');
  });
  $('.dock-clock-col')?.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    audio.click();
    showDesktopLobby();
  });
  const refreshFromStorage = () => {
    dockItems = loadJSON('ba_dock_v1', deepClone(DEFAULT_DOCK));
    weatherIdx = Math.max(0, Math.min(WEATHER_PRESETS.length - 1, Number(localStorage.getItem('ba_weather_idx') || 0)));
    liveWeather = loadJSON('ba_live_weather', liveWeather);
    netMode = localStorage.getItem('ba_net_mode') || 'lan';
    quickSettings = loadJSON('ba_quick_settings', quickSettings);
    renderDock();
    renderDockWeather();
    renderDockNet();
    resolveAllNativeIcons();
  };
  const pollDockNet = async () => {
    const nm = await getNetMode();
    if (nm && nm !== netMode) {
      netMode = nm;
      renderDockNet();
    }
  };
  onTauriEvent('dock-sync', refreshFromStorage);
  window.addEventListener('storage', refreshFromStorage);
  resolveAllNativeIcons();
  pollRunningWindows();
  pollDockNet();
  setInterval(pollRunningWindows, 2000);
  setInterval(pollDockNet, 4000);
} else if (isTauri()) {
  loadConfig().then((cfg) => {
    if (cfg && !localStorage.getItem('ba_dock_v1') && Array.isArray(cfg.dockItems)) {
      dockItems = cfg.dockItems;
      saveJSON('ba_dock_v1', dockItems);
      renderDock();
      syncDockState();
    }
    if (cfg && !localStorage.getItem('ba_start_pinned_v1') && Array.isArray(cfg.startPinned)) {
      startPinned = cfg.startPinned;
      saveJSON('ba_start_pinned_v1', startPinned);
    }
    if (cfg && !localStorage.getItem('ba_l2d_id') && typeof cfg.l2dId === 'string' && cfg.l2dId !== activeL2DId) {
      activeL2DId = cfg.l2dId;
      localStorage.setItem('ba_l2d_id', activeL2DId);
      renderActiveL2DCard();
      l2d.loadCharacter(activeL2DId);
    }
    if (cfg && !localStorage.getItem('ba_l2d_favs_v1') && Array.isArray(cfg.l2dFavorites)) {
      l2dFavorites = cfg.l2dFavorites;
      saveJSON('ba_l2d_favs_v1', l2dFavorites);
    }
    if (cfg && localStorage.getItem('ba_gaze_on') === null && typeof cfg.gazeOn === 'boolean') {
      gazeOn = cfg.gazeOn;
      localStorage.setItem('ba_gaze_on', gazeOn ? '1' : '0');
      $('#setGaze')?.classList.toggle('on', gazeOn);
      l2d.setGazeEnabled(gazeOn);
    }
    if (cfg && localStorage.getItem('ba_game_mode') === null && typeof cfg.gameModeOn === 'boolean') {
      gameModeOn = cfg.gameModeOn;
      localStorage.setItem('ba_game_mode', gameModeOn ? '1' : '0');
      $('#setGameMode')?.classList.toggle('on', gameModeOn);
    }
    if (cfg && localStorage.getItem('ba_l2d_rotate_min') === null && Number.isFinite(Number(cfg.l2dRotateMin))) {
      l2dRotateMin = Number(cfg.l2dRotateMin);
      localStorage.setItem('ba_l2d_rotate_min', String(l2dRotateMin));
      if (setAutoRotateSel) setAutoRotateSel.value = String(l2dRotateMin);
      scheduleL2DRotate();
    }
    if (cfg && !localStorage.getItem('ba_momo_notes_v1') && Array.isArray(cfg.momoNotes)) {
      momoNotes = cfg.momoNotes;
      saveJSON('ba_momo_notes_v1', momoNotes);
    }
    if (cfg && !localStorage.getItem('ba_custom_bgm_v1') && Array.isArray(cfg.customBgmList)) {
      customBgmList = cfg.customBgmList;
      saveJSON('ba_custom_bgm_v1', customBgmList);
      renderCustomBgmList();
    }
    const tpTitle = $('#tpTitleText');
    if (tpTitle) tpTitle.textContent = 'SCHALE SYSTEM MONITOR';
    persistConfigToDisk();
  });
  getHardwareBrightness().then((val) => {
    if (typeof val === 'number' && Number.isFinite(val)) {
      hwBrightnessSupported = true;
      quickSettings.brightness = Math.max(30, Math.min(100, val));
      applyScreenFx();
    }
  });
  fetchLiveWeather(false);
  setInterval(() => fetchLiveWeather(false), 30 * 60 * 1000);
  setTimeout(() => loadNativeStartApps(false), 900);
  onTauriEvent('lobby-resume', () => l2d.setPaused(false));
  onTauriEvent('open-modal', (payload) => {
    l2d.setPaused(false);
    const m = payload && payload.modal;
    if (m === 'folder' && payload.folder_id) {
      openFolderId = payload.folder_id;
      setFolderPanelMode(null);
      renderFolderModal();
      openModal('folder');
    } else if (m === 'add-dock') {
      renderDockManage();
      renderSwatches('dColorPicker', dPickColor, (v) => { dPickColor = v; updateDockAddPreview(); });
      renderIconPicker('dIconPicker', dPickIcon, (v) => { dPickIcon = v; updateDockAddPreview(); });
      updateDockAddPreview();
      updateFolderAddPreview();
      openModal('add-dock');
    } else if (m === 'spotlight') {
      openSpotlight();
    } else if (m === 'calendar') {
      openCalendarModal();
    } else if (m === 'files') {
      openSchaleFiles('desktop');
    } else if (m === 'workspace') {
      audio.cta();
      const curtain = $('#shittimCurtain');
      curtain.classList.add('active');
      setTimeout(() => { renderWorkspace(); openModal('workspace'); }, 220);
      setTimeout(() => curtain.classList.remove('active'), 460);
    }
  });
  resolveAllNativeIcons();
  setAutoHideDock(autoHideDock);
  tickTelemetry();
  pollMediaSession();
}
