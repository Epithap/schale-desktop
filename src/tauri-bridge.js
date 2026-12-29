// Safe Tauri v2 bridge — falls back cleanly to browser demo mode when !isTauri()
import { invoke } from '@tauri-apps/api/core';
import { listen } from '@tauri-apps/api/event';
import { open as openDialog, save as saveDialog } from '@tauri-apps/plugin-dialog';

export const isTauri = () => Boolean(typeof window !== 'undefined' && window.__TAURI_INTERNALS__);
export const isDockView = () =>
  Boolean(typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('view') === 'dock');

export function onTauriEvent(name, handler) {
  if (!isTauri()) return Promise.resolve(() => {});
  return listen(name, (event) => handler(event.payload));
}

const iconCache = new Map();

export async function getExeIcon(path) {
  if (!isTauri() || !path) return null;
  const key = path.trim().toLowerCase();
  if (!key) return null;
  if (iconCache.has(key)) return iconCache.get(key);
  try {
    const dataUrl = await invoke('get_exe_icon', { path: path.trim() });
    if (dataUrl) {
      iconCache.set(key, dataUrl);
      return dataUrl;
    }
  } catch {
    // ignore missing icon gracefully
  }
  iconCache.set(key, null);
  return null;
}

export function getCachedExeIcon(path) {
  if (!path) return null;
  return iconCache.get(path.trim().toLowerCase()) || null;
}

export async function pickExeFile() {
  if (!isTauri()) return null;
  try {
    const selected = await openDialog({
      multiple: false,
      directory: false,
      filters: [{ name: 'Windows Application', extensions: ['exe', 'lnk'] }],
    });
    if (!selected || typeof selected !== 'string') return null;
    const base = selected.split(/[\\/]/).pop() || selected;
    const label = base.replace(/\.(exe|lnk)$/i, '');
    const nativeIcon = await getExeIcon(selected);
    return { path: selected, label, nativeIcon };
  } catch {
    return null;
  }
}

export async function launchExe(path) {
  if (!isTauri() || !path) return false;
  try {
    await invoke('launch_exe', { path });
    return true;
  } catch {
    return false;
  }
}

export async function listRunningWindows() {
  if (!isTauri()) return null;
  try {
    return await invoke('list_running_windows');
  } catch {
    return null;
  }
}

export async function focusWindow(hwnd) {
  if (!isTauri()) return;
  try {
    await invoke('focus_window', { hwnd });
  } catch {}
}

export async function closeWindow(hwnd) {
  if (!isTauri()) return;
  try {
    await invoke('close_window', { hwnd });
  } catch {}
}

export async function getSystemStats(includeProcesses = false) {
  if (!isTauri()) return null;
  try {
    return await invoke('get_system_stats', { includeProcesses: Boolean(includeProcesses) });
  } catch {
    return null;
  }
}

export async function getNetMode() {
  if (!isTauri()) return null;
  try {
    return await invoke('get_net_mode');
  } catch {
    return null;
  }
}

export async function getAudioState() {
  if (!isTauri()) return null;
  try {
    return await invoke('get_audio_state');
  } catch {
    return null;
  }
}

export async function setMasterVolume(percent) {
  if (!isTauri()) return;
  try {
    await invoke('set_master_volume', { percent: Math.round(percent) });
  } catch {}
}

export async function setMasterMute(muted) {
  if (!isTauri()) return;
  try {
    await invoke('set_master_mute', { muted: Boolean(muted) });
  } catch {}
}

export async function getMediaSession() {
  if (!isTauri()) return null;
  try {
    return await invoke('get_media_session');
  } catch {
    return null;
  }
}

export async function mediaControl(action) {
  if (!isTauri()) return false;
  try {
    await invoke('media_control', { action });
    return true;
  } catch {
    return false;
  }
}

export async function listStartApps(forceRefresh = false) {
  if (!isTauri()) return null;
  try {
    return await invoke('list_start_apps', { forceRefresh: Boolean(forceRefresh) });
  } catch {
    return null;
  }
}

export async function openSystemAction(action) {
  if (!isTauri()) return false;
  try {
    await invoke('open_system_action', { action });
    return true;
  } catch {
    return false;
  }
}

export async function hideToTray() {
  if (!isTauri()) return false;
  try {
    await invoke('hide_to_tray');
    return true;
  } catch {
    return false;
  }
}

export async function showDesktopLobby() {
  if (!isTauri()) return false;
  try {
    await invoke('show_desktop_lobby');
    return true;
  } catch {
    return false;
  }
}

export async function openLobbyModal(modal, folderId = null) {
  if (!isTauri()) return false;
  try {
    await invoke('open_lobby_modal', { modal, folderId });
    return true;
  } catch {
    return false;
  }
}

export async function syncDockState() {
  if (!isTauri()) return false;
  try {
    await invoke('sync_dock_state');
    return true;
  } catch {
    return false;
  }
}

export async function sendLobbyBottom() {
  if (!isTauri()) return false;
  try {
    await invoke('send_lobby_bottom');
    return true;
  } catch {
    return false;
  }
}

export async function getAutoHideDock() {
  if (!isTauri()) return true;
  try {
    return Boolean(await invoke('get_auto_hide_dock'));
  } catch {
    return true;
  }
}

export async function setAutoHideDock(enabled) {
  if (!isTauri()) return false;
  try {
    await invoke('set_auto_hide_dock', { enabled: Boolean(enabled) });
    return true;
  } catch {
    return false;
  }
}

export async function toggleWindow(hwnd) {
  if (!isTauri()) return 'focused';
  try {
    return await invoke('toggle_window', { hwnd });
  } catch {
    return 'focused';
  }
}

export async function killProcess(pid) {
  if (!isTauri()) return false;
  try {
    await invoke('kill_process', { pid: Number(pid) });
    return true;
  } catch {
    return false;
  }
}

export async function loadConfig() {
  if (!isTauri()) return null;
  try {
    const raw = await invoke('load_config');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export async function saveConfig(obj) {
  if (!isTauri()) return false;
  try {
    await invoke('save_config', { json: JSON.stringify(obj, null, 2) });
    return true;
  } catch {
    return false;
  }
}

export async function getRunAtStartup() {
  if (!isTauri()) return false;
  try {
    return Boolean(await invoke('get_run_at_startup'));
  } catch {
    return false;
  }
}

export async function setRunAtStartup(enabled) {
  if (!isTauri()) return false;
  try {
    await invoke('set_run_at_startup', { enabled: Boolean(enabled) });
    return true;
  } catch {
    return false;
  }
}

export async function getHardwareBrightness() {
  if (!isTauri()) return null;
  try {
    return await invoke('get_hardware_brightness');
  } catch {
    return null;
  }
}

export async function setHardwareBrightness(percent) {
  if (!isTauri()) return false;
  try {
    return Boolean(await invoke('set_hardware_brightness', { percent: Math.round(percent) }));
  } catch {
    return false;
  }
}

export async function listQuickFiles(scope = 'desktop') {
  if (!isTauri()) return null;
  try {
    return await invoke('list_quick_files', { scope });
  } catch {
    return null;
  }
}

export async function listBackgroundApps() {
  if (!isTauri()) return null;
  try {
    return await invoke('list_background_apps');
  } catch {
    return null;
  }
}

export async function l2dCacheList() {
  if (!isTauri()) return { ids: [], total_mb: 0 };
  try {
    return await invoke('l2d_cache_list');
  } catch {
    return { ids: [], total_mb: 0 };
  }
}

export async function l2dCacheRead(filename) {
  if (!isTauri() || !filename) return null;
  try {
    return await invoke('l2d_cache_read', { filename });
  } catch {
    return null;
  }
}

export async function l2dCacheWrite(filename, dataB64) {
  if (!isTauri() || !filename || !dataB64) return false;
  try {
    await invoke('l2d_cache_write', { filename, dataB64 });
    return true;
  } catch {
    return false;
  }
}

export async function l2dCacheDelete(id) {
  if (!isTauri() || !id) return false;
  try {
    await invoke('l2d_cache_delete', { id });
    return true;
  } catch {
    return false;
  }
}

export async function pickAudioFile() {
  if (!isTauri()) return null;
  try {
    const selected = await openDialog({
      multiple: false,
      directory: false,
      filters: [{ name: 'Audio Files', extensions: ['mp3', 'ogg', 'wav', 'm4a', 'flac'] }],
    });
    if (!selected || typeof selected !== 'string') return null;
    const base = selected.split(/[\\/]/).pop() || selected;
    const label = base.replace(/\.(mp3|ogg|wav|m4a|flac)$/i, '');
    return { path: selected, label };
  } catch {
    return null;
  }
}

export async function readAudioDataUrl(path) {
  if (!isTauri() || !path) return null;
  try {
    return await invoke('read_audio_data_url', { path });
  } catch {
    return null;
  }
}

export async function exportJsonFile(defaultName, obj) {
  if (isTauri()) {
    try {
      const target = await saveDialog({
        defaultPath: defaultName,
        filters: [{ name: 'JSON Backup', extensions: ['json'] }],
      });
      if (!target) return false;
      await invoke('write_text_file', { path: target, content: JSON.stringify(obj, null, 2) });
      return true;
    } catch {
      return false;
    }
  }
  try {
    const blob = new Blob([JSON.stringify(obj, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = defaultName;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    return true;
  } catch {
    return false;
  }
}

export async function importJsonFile() {
  if (isTauri()) {
    try {
      const selected = await openDialog({
        multiple: false,
        directory: false,
        filters: [{ name: 'JSON Backup', extensions: ['json'] }],
      });
      if (!selected || typeof selected !== 'string') return null;
      const raw = await invoke('read_text_file', { path: selected });
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json,application/json';
    input.onchange = async () => {
      const f = input.files?.[0];
      if (!f) { resolve(null); return; }
      try {
        resolve(JSON.parse(await f.text()));
      } catch {
        resolve(null);
      }
    };
    input.click();
  });
}
