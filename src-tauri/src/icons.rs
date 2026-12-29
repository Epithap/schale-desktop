use base64::{engine::general_purpose::STANDARD as B64, Engine as _};
use std::collections::HashMap;
use std::path::{Path, PathBuf};
use std::sync::{Mutex, OnceLock};

#[cfg(windows)]
use windows::{
    core::PCWSTR,
    Win32::Graphics::Gdi::{
        CreateCompatibleDC, DeleteDC, DeleteObject, GetDIBits, GetObjectW, BITMAP, BITMAPINFO,
        BITMAPINFOHEADER, BI_RGB, DIB_RGB_COLORS,
    },
    Win32::Storage::FileSystem::FILE_FLAGS_AND_ATTRIBUTES,
    Win32::UI::Shell::{SHGetFileInfoW, SHFILEINFOW, SHGFI_ICON, SHGFI_LARGEICON},
    Win32::UI::WindowsAndMessaging::{DestroyIcon, GetIconInfo, HICON, ICONINFO},
};

fn cache() -> &'static Mutex<HashMap<String, Option<String>>> {
    static ICON_CACHE: OnceLock<Mutex<HashMap<String, Option<String>>>> = OnceLock::new();
    ICON_CACHE.get_or_init(|| Mutex::new(HashMap::new()))
}

#[cfg(windows)]
fn read_app_path_registry(exe_name: &str) -> Option<PathBuf> {
    use windows::Win32::System::Registry::{
        RegCloseKey, RegOpenKeyExW, RegQueryValueExW, HKEY_CURRENT_USER, HKEY_LOCAL_MACHINE,
        KEY_READ, REG_VALUE_TYPE,
    };
    let subkey = format!(
        "SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\App Paths\\{}",
        exe_name
    );
    let subkey_w: Vec<u16> = subkey.encode_utf16().chain(std::iter::once(0)).collect();

    for root in [HKEY_CURRENT_USER, HKEY_LOCAL_MACHINE] {
        unsafe {
            let mut hkey = Default::default();
            if RegOpenKeyExW(root, PCWSTR(subkey_w.as_ptr()), 0, KEY_READ, &mut hkey).is_ok() {
                let mut buf = vec![0u16; 512];
                let mut byte_len = (buf.len() * 2) as u32;
                let mut val_type = REG_VALUE_TYPE(0);
                let ok = RegQueryValueExW(
                    hkey,
                    PCWSTR::null(),
                    None,
                    Some(&mut val_type),
                    Some(buf.as_mut_ptr() as *mut u8),
                    Some(&mut byte_len),
                )
                .is_ok();
                let _ = RegCloseKey(hkey);
                if ok && byte_len >= 2 {
                    let chars = (byte_len as usize) / 2;
                    let s = String::from_utf16_lossy(&buf[..chars])
                        .trim_end_matches('\0')
                        .trim_matches('"')
                        .to_string();
                    let p = PathBuf::from(&s);
                    if p.exists() {
                        return Some(p);
                    }
                }
            }
        }
    }
    None
}

fn find_discord_latest() -> Option<PathBuf> {
    let local = std::env::var_os("LOCALAPPDATA")?;
    let base = PathBuf::from(local).join("Discord");
    if !base.exists() {
        return None;
    }
    let mut best: Option<PathBuf> = None;
    if let Ok(entries) = std::fs::read_dir(&base) {
        for entry in entries.flatten() {
            let name = entry.file_name().to_string_lossy().to_string();
            if name.starts_with("app-") {
                let exe = entry.path().join("Discord.exe");
                if exe.exists() {
                    if best
                        .as_ref()
                        .map(|b| b.to_string_lossy().to_string() < exe.to_string_lossy().to_string())
                        .unwrap_or(true)
                    {
                        best = Some(exe);
                    }
                }
            }
        }
    }
    best.or_else(|| {
        let upd = base.join("Update.exe");
        if upd.exists() {
            Some(upd)
        } else {
            None
        }
    })
}

pub fn resolve_exe_path(raw: &str) -> Option<PathBuf> {
    let trimmed = raw.trim().trim_matches('"');
    if trimmed.is_empty() || trimmed.contains(':') && !trimmed.contains('\\') && !trimmed.contains('/') {
        // e.g. ms-settings: URI
        return None;
    }
    let direct = PathBuf::from(trimmed);
    if direct.exists() {
        return Some(direct);
    }

    let lower = trimmed.to_lowercase();
    let local = std::env::var_os("LOCALAPPDATA").map(PathBuf::from);
    let appdata = std::env::var_os("APPDATA").map(PathBuf::from);
    let pf = std::env::var_os("ProgramFiles").map(PathBuf::from);
    let pf86 = std::env::var_os("ProgramFiles(x86)").map(PathBuf::from);
    let windir = std::env::var_os("WINDIR")
        .map(PathBuf::from)
        .unwrap_or_else(|| PathBuf::from("C:\\Windows"));

    // Fast path for well-known Windows desktop apps
    let known: Vec<PathBuf> = match lower.as_str() {
        "explorer.exe" | "explorer" => vec![windir.join("explorer.exe")],
        "taskmgr.exe" | "taskmgr" => vec![windir.join("System32\\taskmgr.exe")],
        "snippingtool.exe" | "snippingtool" => vec![
            windir.join("System32\\SnippingTool.exe"),
            windir.join("Sysnative\\SnippingTool.exe"),
        ],
        "chrome.exe" | "chrome" => {
            let mut v = Vec::new();
            if let Some(p) = &pf {
                v.push(p.join("Google\\Chrome\\Application\\chrome.exe"));
            }
            if let Some(p) = &pf86 {
                v.push(p.join("Google\\Chrome\\Application\\chrome.exe"));
            }
            if let Some(p) = &local {
                v.push(p.join("Google\\Chrome\\Application\\chrome.exe"));
            }
            v
        }
        "spotify.exe" | "spotify" => {
            let mut v = Vec::new();
            if let Some(p) = &appdata {
                v.push(p.join("Spotify\\Spotify.exe"));
            }
            if let Some(p) = &local {
                v.push(p.join("Spotify\\Spotify.exe"));
            }
            if let Some(p) = &pf {
                let winapps = p.join("WindowsApps");
                if let Ok(entries) = std::fs::read_dir(&winapps) {
                    for entry in entries.flatten() {
                        let name = entry.file_name().to_string_lossy().to_string();
                        if name.starts_with("SpotifyAB.SpotifyMusic_") {
                            let s1 = entry.path().join("Spotify.exe");
                            if s1.exists() {
                                v.push(s1);
                            }
                            let s2 = entry.path().join("SpotifyLauncher.exe");
                            if s2.exists() {
                                v.push(s2);
                            }
                        }
                    }
                }
            }
            if let Some(p) = &local {
                v.push(p.join("Microsoft\\WindowsApps\\Spotify.exe"));
            }
            v
        }
        "antigravity.exe" | "antigravity" | "antigravity ide" => {
            let mut v = Vec::new();
            if let Some(p) = &local {
                v.push(p.join("Programs\\Antigravity\\Antigravity.exe"));
                v.push(p.join("Antigravity\\Antigravity.exe"));
            }
            v
        }
        "code.exe" | "vscode" => {
            let mut v = Vec::new();
            if let Some(p) = &local {
                v.push(p.join("Programs\\Microsoft VS Code\\Code.exe"));
            }
            if let Some(p) = &pf {
                v.push(p.join("Microsoft VS Code\\Code.exe"));
            }
            v
        }
        "discord.exe" | "discord" => {
            if let Some(d) = find_discord_latest() {
                vec![d]
            } else {
                vec![]
            }
        }
        "steam.exe" | "steam" => {
            let mut v = Vec::new();
            if let Some(p) = &pf86 {
                v.push(p.join("Steam\\steam.exe"));
            }
            if let Some(p) = &pf {
                v.push(p.join("Steam\\steam.exe"));
            }
            v
        }
        "wt.exe" | "terminal" => {
            let mut v = Vec::new();
            if let Some(p) = &local {
                v.push(p.join("Microsoft\\WindowsApps\\wt.exe"));
            }
            v
        }
        _ => Vec::new(),
    };
    for cand in known {
        if cand.exists() {
            return Some(cand);
        }
    }

    // Registry App Paths
    #[cfg(windows)]
    {
        if let Some(p) = read_app_path_registry(trimmed) {
            return Some(p);
        }
        if !lower.ends_with(".exe") {
            if let Some(p) = read_app_path_registry(&format!("{}.exe", trimmed)) {
                return Some(p);
            }
        }
    }

    // Check PATH
    if let Some(path_var) = std::env::var_os("PATH") {
        for dir in std::env::split_paths(&path_var) {
            let p1 = dir.join(trimmed);
            if p1.exists() {
                return Some(p1);
            }
            if !lower.ends_with(".exe") {
                let p2 = dir.join(format!("{}.exe", trimmed));
                if p2.exists() {
                    return Some(p2);
                }
            }
        }
    }

    None
}

#[cfg(windows)]
fn hicon_to_png_data_url(hicon: HICON) -> Option<String> {
    unsafe {
        let mut info = ICONINFO::default();
        if GetIconInfo(hicon, &mut info).is_err() {
            return None;
        }
        let hbm_color = info.hbmColor;
        let hbm_mask = info.hbmMask;

        let cleanup = || {
            if !hbm_color.is_invalid() {
                let _ = DeleteObject(hbm_color);
            }
            if !hbm_mask.is_invalid() {
                let _ = DeleteObject(hbm_mask);
            }
        };

        if hbm_color.is_invalid() {
            cleanup();
            return None;
        }

        let mut bmp = BITMAP::default();
        let got = GetObjectW(
            hbm_color,
            std::mem::size_of::<BITMAP>() as i32,
            Some(&mut bmp as *mut _ as *mut std::ffi::c_void),
        );
        if got == 0 || bmp.bmWidth <= 0 || bmp.bmHeight <= 0 {
            cleanup();
            return None;
        }

        let width = bmp.bmWidth as usize;
        let height = bmp.bmHeight as usize;
        let hdc = CreateCompatibleDC(None);
        if hdc.is_invalid() {
            cleanup();
            return None;
        }

        let mut bmi = BITMAPINFO {
            bmiHeader: BITMAPINFOHEADER {
                biSize: std::mem::size_of::<BITMAPINFOHEADER>() as u32,
                biWidth: width as i32,
                biHeight: -(height as i32), // top-down
                biPlanes: 1,
                biBitCount: 32,
                biCompression: BI_RGB.0,
                ..Default::default()
            },
            ..Default::default()
        };

        let mut pixels = vec![0u8; width * height * 4];
        let lines = GetDIBits(
            hdc,
            hbm_color,
            0,
            height as u32,
            Some(pixels.as_mut_ptr() as *mut std::ffi::c_void),
            &mut bmi,
            DIB_RGB_COLORS,
        );

        let mut mask_pixels = vec![0u8; width * height * 4];
        let has_mask = !hbm_mask.is_invalid()
            && GetDIBits(
                hdc,
                hbm_mask,
                0,
                height as u32,
                Some(mask_pixels.as_mut_ptr() as *mut std::ffi::c_void),
                &mut bmi,
                DIB_RGB_COLORS,
            ) > 0;

        let _ = DeleteDC(hdc);
        cleanup();

        if lines == 0 {
            return None;
        }

        // Convert BGRA -> RGBA and handle legacy zero-alpha icons via mask
        let mut has_nonzero_alpha = false;
        for px in pixels.chunks_exact(4) {
            if px[3] != 0 {
                has_nonzero_alpha = true;
                break;
            }
        }

        for i in 0..(width * height) {
            let idx = i * 4;
            let b = pixels[idx];
            let g = pixels[idx + 1];
            let r = pixels[idx + 2];
            let a = if has_nonzero_alpha {
                pixels[idx + 3]
            } else if has_mask {
                // White (255) in AND mask means transparent
                if mask_pixels[idx] == 255 && mask_pixels[idx + 1] == 255 && mask_pixels[idx + 2] == 255 {
                    0
                } else {
                    255
                }
            } else if r != 0 || g != 0 || b != 0 {
                255
            } else {
                0
            };
            pixels[idx] = r;
            pixels[idx + 1] = g;
            pixels[idx + 2] = b;
            pixels[idx + 3] = a;
        }

        let mut png_bytes = Vec::new();
        {
            let mut encoder = png::Encoder::new(&mut png_bytes, width as u32, height as u32);
            encoder.set_color(png::ColorType::Rgba);
            encoder.set_depth(png::BitDepth::Eight);
            let mut writer = encoder.write_header().ok()?;
            writer.write_image_data(&pixels).ok()?;
        }
        Some(format!("data:image/png;base64,{}", B64.encode(png_bytes)))
    }
}

#[cfg(windows)]
pub fn extract_icon_for_path(path: &Path) -> Option<String> {
    let key = path.to_string_lossy().to_lowercase();
    if let Ok(guard) = cache().lock() {
        if let Some(hit) = guard.get(&key) {
            return hit.clone();
        }
    }

    let wide: Vec<u16> = path
        .to_string_lossy()
        .encode_utf16()
        .chain(std::iter::once(0))
        .collect();

    let result = unsafe {
        let mut shfi = SHFILEINFOW::default();
        let ok = SHGetFileInfoW(
            PCWSTR(wide.as_ptr()),
            FILE_FLAGS_AND_ATTRIBUTES(0),
            Some(&mut shfi),
            std::mem::size_of::<SHFILEINFOW>() as u32,
            SHGFI_ICON | SHGFI_LARGEICON,
        );
        if ok != 0 && !shfi.hIcon.is_invalid() {
            let png_url = hicon_to_png_data_url(shfi.hIcon);
            let _ = DestroyIcon(shfi.hIcon);
            png_url
        } else {
            None
        }
    };

    if let Ok(mut guard) = cache().lock() {
        guard.insert(key, result.clone());
    }
    result
}

#[cfg(not(windows))]
pub fn extract_icon_for_path(_path: &Path) -> Option<String> {
    None
}

#[tauri::command]
pub fn get_exe_icon(path: String) -> Option<String> {
    let resolved = resolve_exe_path(&path)?;
    extract_icon_for_path(&resolved)
}
