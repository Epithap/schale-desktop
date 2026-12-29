// Permanent offline disk cache for streamed Spine 4.2 L2D assets
// Tauri: %APPDATA%\BA-Lobby\l2d\ | Browser: Cache Storage ('ba-l2d-offline-v1')
import { isTauri, l2dCacheList, l2dCacheRead, l2dCacheWrite, l2dCacheDelete } from './tauri-bridge.js';
import { getL2DAssetUrls } from './l2d-catalog.js';

const CACHE_NAME = 'ba-l2d-offline-v1';
const ASSET_URL_RE = /\/BA-Spine-Viewer-Asset(?:@main|\/main)\/memorial\/assets\/([^/?#]+\.(?:skel|atlas|png))$/i;

let installed = false;
let origFetch = null;
let autoCacheEnabled = true;
const cachedIds = new Set();
let cacheSizeMb = 0;

try {
  autoCacheEnabled = localStorage.getItem('ba_l2d_autocache') !== '0';
} catch {}

function mimeFor(filename) {
  const lower = filename.toLowerCase();
  if (lower.endsWith('.png')) return 'image/png';
  if (lower.endsWith('.atlas')) return 'text/plain; charset=utf-8';
  return 'application/octet-stream';
}

function bytesToBase64(bytes) {
  const chunk = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

function base64ToBytes(b64) {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

export function isL2DCached(id) {
  return cachedIds.has(id);
}

export function getL2DCacheSummary() {
  return { count: cachedIds.size, totalMb: cacheSizeMb, autoCache: autoCacheEnabled };
}

export function setAutoCacheEnabled(enabled) {
  autoCacheEnabled = Boolean(enabled);
  try { localStorage.setItem('ba_l2d_autocache', autoCacheEnabled ? '1' : '0'); } catch {}
}

export async function refreshL2DCacheList() {
  if (isTauri()) {
    const info = await l2dCacheList();
    cachedIds.clear();
    (info?.ids || []).forEach((id) => cachedIds.add(id));
    cacheSizeMb = Number(info?.total_mb || 0);
    return getL2DCacheSummary();
  }
  if (typeof caches !== 'undefined') {
    try {
      const c = await caches.open(CACHE_NAME);
      const keys = await c.keys();
      cachedIds.clear();
      for (const req of keys) {
        const m = req.url.match(ASSET_URL_RE);
        if (m && m[1].toLowerCase().endsWith('.skel')) {
          cachedIds.add(m[1].slice(0, -5));
        }
      }
      cacheSizeMb = 0;
    } catch {}
  }
  return getL2DCacheSummary();
}

export async function initL2DCache() {
  installL2DFetchCache();
  return await refreshL2DCacheList();
}

export function installL2DFetchCache() {
  if (installed || typeof window === 'undefined' || typeof window.fetch !== 'function') return;
  installed = true;
  origFetch = window.fetch.bind(window);

  window.fetch = async (input, init) => {
    const urlStr = typeof input === 'string' ? input : (input?.url || '');
    const m = urlStr.match(ASSET_URL_RE);
    if (!m) return origFetch(input, init);

    const filename = m[1];
    const isSkel = filename.toLowerCase().endsWith('.skel');

    if (isTauri()) {
      const b64 = await l2dCacheRead(filename);
      if (b64) {
        const bytes = base64ToBytes(b64);
        return new Response(bytes, { status: 200, headers: { 'Content-Type': mimeFor(filename) } });
      }
      const res = await origFetch(input, init);
      if (res.ok && autoCacheEnabled) {
        res.clone().arrayBuffer().then(async (buf) => {
          const ok = await l2dCacheWrite(filename, bytesToBase64(new Uint8Array(buf)));
          if (ok && isSkel) cachedIds.add(filename.slice(0, -5));
        }).catch(() => {});
      }
      return res;
    }

    if (typeof caches !== 'undefined') {
      try {
        const cache = await caches.open(CACHE_NAME);
        const hit = await cache.match(filename);
        if (hit) return hit;
        const res = await origFetch(input, init);
        if (res.ok && autoCacheEnabled) {
          cache.put(filename, res.clone()).catch(() => {});
          if (isSkel) cachedIds.add(filename.slice(0, -5));
        }
        return res;
      } catch {}
    }

    return origFetch(input, init);
  };
}

export async function cacheCharacterNow(entry) {
  if (!entry || entry.local) return true;
  const f = origFetch || window.fetch.bind(window);
  const candidates = getL2DAssetUrls(entry);

  for (const cand of candidates) {
    try {
      const [skelRes, atlasRes] = await Promise.all([f(cand.skel), f(cand.atlas)]);
      if (!skelRes.ok || !atlasRes.ok) continue;

      const skelBuf = await skelRes.arrayBuffer();
      const atlasText = await atlasRes.text();
      const baseDir = cand.atlas.slice(0, cand.atlas.lastIndexOf('/') + 1);

      // Parse PNG page names from atlas text
      const pngNames = [];
      for (const line of atlasText.split(/\r?\n/)) {
        const trimmed = line.trim();
        if (trimmed && /\.png$/i.test(trimmed) && !trimmed.includes(':')) {
          pngNames.push(trimmed);
        }
      }

      if (isTauri()) {
        await l2dCacheWrite(`${entry.id}.skel`, bytesToBase64(new Uint8Array(skelBuf)));
        await l2dCacheWrite(`${entry.id}.atlas`, bytesToBase64(new TextEncoder().encode(atlasText)));
        for (const pn of pngNames) {
          const pRes = await f(`${baseDir}${pn}`);
          if (pRes.ok) {
            const pBuf = await pRes.arrayBuffer();
            await l2dCacheWrite(pn, bytesToBase64(new Uint8Array(pBuf)));
          }
        }
      } else if (typeof caches !== 'undefined') {
        const cache = await caches.open(CACHE_NAME);
        await cache.put(`${entry.id}.skel`, new Response(skelBuf, { status: 200, headers: { 'Content-Type': 'application/octet-stream' } }));
        await cache.put(`${entry.id}.atlas`, new Response(atlasText, { status: 200, headers: { 'Content-Type': 'text/plain; charset=utf-8' } }));
        for (const pn of pngNames) {
          const pRes = await f(`${baseDir}${pn}`);
          if (pRes.ok) await cache.put(pn, pRes);
        }
      }

      cachedIds.add(entry.id);
      await refreshL2DCacheList();
      return true;
    } catch {}
  }
  return false;
}

export async function removeCharacterCache(id) {
  if (isTauri()) {
    await l2dCacheDelete(id);
  } else if (typeof caches !== 'undefined') {
    try {
      const cache = await caches.open(CACHE_NAME);
      const keys = await cache.keys();
      for (const req of keys) {
        const m = req.url.match(ASSET_URL_RE);
        const fname = m ? m[1] : req.url.split('/').pop();
        if (fname && (fname === `${id}.skel` || fname === `${id}.atlas` || (fname.startsWith(id) && fname.endsWith('.png')))) {
          await cache.delete(req);
        }
      }
    } catch {}
  }
  cachedIds.delete(id);
  await refreshL2DCacheList();
}
