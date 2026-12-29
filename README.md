<div align="center">

# SCHALE Desktop

**A Blue Archive-inspired Windows 10/11 Desktop Lobby & Persistent Dock Shell**  
Built with **Rust + Tauri v2 + PixiJS / Spine 4.2**

<p>
  <a href="https://github.com/Epithap/schale-desktop/releases/latest">
    <img src="https://img.shields.io/github/v/release/Epithap/schale-desktop?style=flat-square&color=2BB6FA&label=Release" alt="Latest Release" />
  </a>
  <img src="https://img.shields.io/badge/Platform-Windows%2010%2F11-0078D4?style=flat-square&logo=windows" alt="Windows 10/11" />
  <img src="https://img.shields.io/badge/Stack-Rust%20%2B%20Tauri%20v2-173556?style=flat-square&logo=rust" alt="Rust + Tauri v2" />
  <img src="https://img.shields.io/badge/Spine%204.2-280%20Memorial%20Lobbies-FF7597?style=flat-square" alt="280 Memorial Lobbies" />
  <a href="LICENSE">
    <img src="https://img.shields.io/badge/License-MIT%20(Code)-FFE433?style=flat-square&labelColor=173556" alt="MIT License" />
  </a>
</p>

<p>
  <a href="#features">Features</a> &bull;
  <a href="#download--installation">Download</a> &bull;
  <a href="#keyboard-shortcuts--controls">Shortcuts</a> &bull;
  <a href="#build-from-source">Build from Source</a> &bull;
  <a href="#safety--recovery">Safety &amp; Recovery</a>
</p>

<br />

<img src="docs/preview.jpg" alt="SCHALE Desktop Preview — Live Windows 11 Desktop Shell, Dark Glass BGM Player & Persistent Dock" width="900" />

</div>

---

> **Safe & Reversible — Zero System File Modification**  
> `SCHALE Desktop` never replaces `explorer.exe`, modifies system DLLs, or alters Windows shell registry keys. Switch back to normal Windows at any time using the **`Back`** button or **`Ctrl + Alt + B`**.

---

## Features

| Area | What You Get |
|---|---|
| **280 Memorial Lobbies (Spine 4.2)** | **`Hoshino (Summer)`** bundled offline, plus **279 characters** streamed with dual-CDN fallback, permanent disk cache (`%APPDATA%\BA-Lobby\l2d\`), Favorites, Eye-Follow cursor, Auto-Rotate, and **Smart Game Mode** (auto-pauses WebGL during fullscreen apps/games). |
| **Dark Glass BGM Player + Spotify Takeover** | Frosted cover-tinted Dark Glass player with **all 100 offline Blue Archive OST `.ogg` tracks**, a dedicated **`Select Music`** bar below the player (search, composer filters, favorites, shuffle, loop), 10-bar waveform visualizer, scrubbing, and automatic **Spotify / Windows SMTC** takeover & fallback. |
| **Persistent Schale Dock & Folder Drawer** | Pin any `.exe` with native Windows icon extraction, organize apps into frosted sky-glass folders (compact launcher grid with collapsible **`+ Tambah`** & **`Edit`** panels), reorder items (`↑`/`↓`), and control running windows via right-click (`Fokus \| Min \| Pin \| Tutup`). |
| **Complete Start Menu & Spotlight (`Alt + Space`)** | Indexes Start Menu shortcuts (`.lnk`/`.url`), Desktop shortcuts, `Get-StartApps` (Win32, MSIX, Store/UWP), and built-in system tools (`cmd`, `regedit`, `control`, `devmgmt`, etc.) with multi-word relevance ranking, lazy icons, refresh (`↻`), inline calculator (`1920/1.25`), and `l2d <name>` commands. |
| **Workspace, Calendar & Utilities** | Real hardware brightness (with dim fallback), Night Light, Wi-Fi/Bluetooth/Audio quick controls, live weather, CPU/RAM/Battery telemetry, **Kalender & MomoNote** to-do list, **Schale Files** drawer (`Desktop`, `Downloads`, `Documents`), **Task Manager**, and **Snipping Tool**. |
| **Shell Safety & Multi-Monitor Ready** | Properly handles **`Win + D`** (keeps the lobby & dock visible above the wallpaper; pressing `Win + D` again restores your windows), **dual-monitor safe** (only hides the primary `Shell_TrayWnd`), **single-instance guard**, and **live resolution / DPI adaptation**. |

---

## Download & Installation

1. Go to [**Releases**](https://github.com/Epithap/schale-desktop/releases/latest) and download both files into the same folder:
   - **`BA-Lobby.exe`** *(standalone binary with Hoshino Summer + all 100 offline Blue Archive OST tracks)*
   - **`Restore-Taskbar.bat`** *(emergency DPI-aware taskbar recovery utility)*
2. Double-click **`BA-Lobby.exe`**.
   - **Windows SmartScreen:** Since indie builds are not code-signed, Windows may show *"Windows protected your PC"*. Click **More info → Run anyway**.
   - **WebView2:** Pre-installed on Windows 11. Older Windows 10 systems may require the Microsoft Edge WebView2 Runtime.
3. **Clean exit:** Right-click the **BA-Lobby** icon in the System Tray and select **Keluar (Pulihkan Taskbar)**.

---

## Keyboard Shortcuts & Controls

| Shortcut / Action | Description |
|---|---|
| `Ctrl + Alt + B` | Toggle between **SCHALE Desktop** and normal Windows |
| `Alt + Space` | Open global **Schale Spotlight** launcher |
| `Ctrl + K` | Open Spotlight inside the lobby |
| `?` | Open interactive Shortcuts & Commands cheat sheet |
| `Click Clock` | Open **Kalender & MomoNote** *(Right-click: Show Desktop lobby)* |
| `Click Select Music` / `BA OST` | Open the **100-track offline Blue Archive OST** selector (search, filter, favorites, shuffle, loop) |
| `Click Album Cover` | Play / Pause current track |
| `Click / Right-click L2D btn` | Browse 280 Memorial Lobbies / pick a random Favorite |
| `Right-click Running App` | Quick menu (`Fokus \| Min \| Pin \| Tutup`) |
| `Right-click Snip` | Save a PNG snapshot of the current lobby character |

---

<details>
<summary><strong>Included Offline Blue Archive OST Playlist (All 100 Tracks)</strong></summary>

<br />

Includes **all 100 tracks** from the [*Blue Archive OST Full* Spotify playlist](https://open.spotify.com/playlist/5RQ0SmKBsimTMegmHuRN7o) bundled locally in `public/bgm/` as `.ogg` files — including *Constant Moderato*, *Midsummer Cat*, *Connected Sky*, *Shooting Stars*, *Future Bossa*, *Lemonade Diary*, *Signal of Abydos*, *Mischievous Step*, *Unwelcome School*, *Mechanical JUNGLE (Hi-Tech Full On MIX)*, and more.

> Open the searchable **Select Music** modal right below the BGM card to filter by **Mitsukiyo**, **KARUT**, **Nor**, or **★ Favorites**, toggle **Shuffle / Loop**, or search any track title. When **Spotify** (or another Windows media player) plays music, the card automatically switches to live Spotify metadata, album art, and controls.

</details>

<details>
<summary><strong>Build from Source</strong></summary>

### Prerequisites
- **Node.js** 18+
- **Rust** (`rustup`, MSVC toolchain on Windows)
- **Microsoft Edge WebView2 Runtime** (pre-installed on Windows 11)

### Steps
```bash
git clone https://github.com/Epithap/schale-desktop.git
cd schale-desktop
npm install

npm run dev          # Live web preview at http://127.0.0.1:5173/
npm run build        # Production web bundle -> dist/
npm run build:exe    # Standalone Windows binary -> src-tauri/target/release/ba-lobby.exe
```

</details>

---

## Safety & Recovery

If you force-kill `BA-Lobby.exe` via Task Manager or Windows crashes while the shell is active, double-click **`Restore-Taskbar.bat`** (DPI-aware for 100%, 125%, 150%, and 200% scaling) to immediately restore the Windows taskbar and work area.

---

## Disclaimer & License

- **Fan-Project Disclaimer:** `SCHALE Desktop` is a **non-commercial fan-made project** and is not affiliated with, endorsed by, or sponsored by **NEXON Games Co., Ltd.** or **Yostar, Inc.**
- All *Blue Archive* characters, Live2D/Spine assets (`public/l2d/`), UI textures (`public/ui/`, `public/shitim/`), and OST audio files (`public/bgm/`) remain the exclusive property of their respective copyright holders. If you are a rights holder and request removal, please open an issue.
- Original source code is licensed under the **[MIT License](LICENSE)**.
