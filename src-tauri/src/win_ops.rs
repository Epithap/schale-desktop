use crate::icons::{extract_icon_for_path, resolve_exe_path};
use serde::Serialize;
use std::path::{Path, PathBuf};
use std::sync::{Mutex, OnceLock, RwLock};
use sysinfo::{ProcessesToUpdate, System};

fn sys_monitor() -> &'static Mutex<System> {
    static SYS: OnceLock<Mutex<System>> = OnceLock::new();
    SYS.get_or_init(|| {
        let mut s = System::new();
        s.refresh_cpu_usage();
        s.refresh_memory();
        Mutex::new(s)
    })
}

#[cfg(windows)]
use windows::{
    core::{PCWSTR, PWSTR},
    Win32::Foundation::{BOOL, HWND, LPARAM, WIN32_ERROR, WPARAM},
    Win32::Media::Audio::Endpoints::IAudioEndpointVolume,
    Win32::Media::Audio::{eConsole, eRender, IMMDeviceEnumerator, MMDeviceEnumerator},
    Win32::NetworkManagement::IpHelper::{
        GetAdaptersAddresses, GAA_FLAG_INCLUDE_PREFIX, IP_ADAPTER_ADDRESSES_LH,
    },
    Win32::NetworkManagement::Ndis::IfOperStatusUp,
    Win32::Networking::WinSock::AF_UNSPEC,
    Win32::System::Com::{CoCreateInstance, CoInitializeEx, CLSCTX_ALL, COINIT_APARTMENTTHREADED},
    Win32::System::Power::{GetSystemPowerStatus, SYSTEM_POWER_STATUS},
    Win32::System::Threading::{
        OpenProcess, QueryFullProcessImageNameW, TerminateProcess, PROCESS_NAME_WIN32,
        PROCESS_QUERY_LIMITED_INFORMATION, PROCESS_TERMINATE,
    },
    Win32::System::Registry::{
        RegCloseKey, RegDeleteValueW, RegOpenKeyExW, RegQueryValueExW, RegSetValueExW,
        HKEY_CURRENT_USER, KEY_READ, KEY_SET_VALUE, REG_SZ,
    },
    Win32::UI::Input::KeyboardAndMouse::{
        SendInput, INPUT, INPUT_0, INPUT_KEYBOARD, KEYBDINPUT, KEYEVENTF_KEYUP, VIRTUAL_KEY,
        VK_A, VK_K, VK_LWIN, VK_N, VK_P, VK_V,
    },
    Win32::UI::Shell::ShellExecuteW,
    Win32::UI::WindowsAndMessaging::{
        EnumWindows, GetForegroundWindow, GetWindowLongW, GetWindowTextLengthW, GetWindowTextW,
        GetWindowThreadProcessId, IsIconic, IsWindowVisible, PostMessageW, SetForegroundWindow,
        ShowWindow, GWL_EXSTYLE, SW_MINIMIZE, SW_RESTORE, SW_SHOW, WM_CLOSE, WS_EX_TOOLWINDOW,
    },
};

#[derive(Serialize, Clone)]
pub struct RunningWindow {
    pub hwnd: isize,
    pub id: String,
    pub label: String,
    pub title: String,
    pub path: String,
    pub focused: bool,
    pub native_icon: Option<String>,
}

#[derive(Serialize)]
pub struct ProcessEntry {
    pub pid: u32,
    pub name: String,
    pub desc: String,
    pub cpu: f32,
    pub ram: u64,
}

#[derive(Serialize)]
pub struct SystemStats {
    pub cpu: u32,
    pub ram_used_gb: f32,
    pub ram_total_gb: f32,
    pub battery_pct: u32,
    pub ac_online: bool,
    pub has_battery: bool,
    pub net_mode: String,
    pub desktop_covered: bool,
    pub fullscreen_active: bool,
    pub processes: Vec<ProcessEntry>,
}

#[derive(Serialize, Clone)]
pub struct QuickFileEntry {
    pub name: String,
    pub path: String,
    pub is_dir: bool,
    pub size_kb: u64,
    pub ext: String,
    pub modified_epoch: u64,
}

#[derive(Serialize, Clone)]
pub struct BackgroundAppEntry {
    pub name: String,
    pub pid: u32,
    pub ram_mb: u64,
    pub path: String,
    pub native_icon: Option<String>,
}

#[derive(Serialize, Clone)]
pub struct L2DCacheInfo {
    pub ids: Vec<String>,
    pub total_mb: f32,
}

#[derive(Serialize)]
pub struct AudioState {
    pub master: u32,
    pub muted: bool,
}

#[derive(Serialize, Clone)]
pub struct StartAppEntry {
    pub id: String,
    pub label: String,
    pub kind: String,
    pub path: String,
    pub native_icon: Option<String>,
}

#[cfg(windows)]
fn ensure_com() {
    unsafe {
        let _ = CoInitializeEx(None, COINIT_APARTMENTTHREADED);
    }
}

#[cfg(windows)]
fn to_wide(s: &str) -> Vec<u16> {
    s.encode_utf16().chain(std::iter::once(0)).collect()
}

#[cfg(windows)]
fn shell_open(target: &str) -> Result<(), String> {
    ensure_com();
    let op = to_wide("open");
    let t = to_wide(target);
    unsafe {
        let h = ShellExecuteW(
            HWND::default(),
            PCWSTR(op.as_ptr()),
            PCWSTR(t.as_ptr()),
            PCWSTR::null(),
            PCWSTR::null(),
            SW_SHOW,
        );
        if (h.0 as isize) <= 32 {
            Err(format!("ShellExecuteW failed ({}) for {}", h.0 as isize, target))
        } else {
            Ok(())
        }
    }
}

#[tauri::command]
pub fn launch_exe(path: String) -> Result<(), String> {
    let trimmed = path.trim().trim_matches('"');
    if trimmed.is_empty() {
        return Err("Empty path".into());
    }
    crate::shell::send_lobby_to_bottom();
    #[cfg(windows)]
    {
        if trimmed.to_lowercase().starts_with("shell:") {
            let _ = std::process::Command::new("explorer.exe")
                .arg(trimmed)
                .spawn();
            return Ok(());
        }
        if trimmed.contains(':') && !trimmed.contains('\\') && !trimmed.contains('/') {
            return shell_open(trimmed);
        }
        let lower = trimmed.to_lowercase();
        if lower == "spotify.exe" || lower == "spotify" {
            if let Some(local) = std::env::var_os("LOCALAPPDATA") {
                let alias = PathBuf::from(local).join("Microsoft\\WindowsApps\\Spotify.exe");
                if alias.exists() {
                    return shell_open(&alias.to_string_lossy());
                }
            }
        }
        if let Some(resolved) = resolve_exe_path(trimmed) {
            return shell_open(&resolved.to_string_lossy());
        }
        return shell_open(trimmed);
    }
    #[cfg(not(windows))]
    Ok(())
}

#[cfg(windows)]
struct EnumCtx {
    fg: isize,
    self_pid: u32,
    items: Vec<RunningWindow>,
}

#[cfg(windows)]
unsafe extern "system" fn enum_windows_proc(hwnd: HWND, lparam: LPARAM) -> BOOL {
    let ctx = &mut *(lparam.0 as *mut EnumCtx);
    if !IsWindowVisible(hwnd).as_bool() {
        return BOOL(1);
    }
    let ex_style = GetWindowLongW(hwnd, GWL_EXSTYLE) as u32;
    if (ex_style & WS_EX_TOOLWINDOW.0) != 0 {
        return BOOL(1);
    }
    let len = GetWindowTextLengthW(hwnd);
    if len <= 0 {
        return BOOL(1);
    }
    let mut title_buf = vec![0u16; (len + 1) as usize];
    let read = GetWindowTextW(hwnd, &mut title_buf);
    if read <= 0 {
        return BOOL(1);
    }
    let title = String::from_utf16_lossy(&title_buf[..read as usize])
        .trim()
        .to_string();
    if title.is_empty() || title == "Program Manager" || title == "Windows Input Experience" {
        return BOOL(1);
    }

    let mut pid: u32 = 0;
    GetWindowThreadProcessId(hwnd, Some(&mut pid));
    if pid == 0 || pid == ctx.self_pid {
        return BOOL(1);
    }

    let mut exe_path = String::new();
    if let Ok(proc_h) = OpenProcess(PROCESS_QUERY_LIMITED_INFORMATION, false, pid) {
        let mut path_buf = vec![0u16; 1024];
        let mut size = path_buf.len() as u32;
        if QueryFullProcessImageNameW(
            proc_h,
            PROCESS_NAME_WIN32,
            PWSTR(path_buf.as_mut_ptr()),
            &mut size,
        )
        .is_ok()
        {
            exe_path = String::from_utf16_lossy(&path_buf[..size as usize]);
        }
        let _ = windows::Win32::Foundation::CloseHandle(proc_h);
    }
    if exe_path.is_empty() {
        return BOOL(1);
    }

    let lower = exe_path.to_lowercase();
    if lower.ends_with("\\applicationframehost.exe")
        || lower.ends_with("\\textinputhost.exe")
        || lower.ends_with("\\shellexperiencehost.exe")
        || lower.ends_with("\\startmenuexperiencehost.exe")
        || lower.ends_with("\\searchhost.exe")
    {
        return BOOL(1);
    }

    let stem = Path::new(&exe_path)
        .file_stem()
        .map(|s| s.to_string_lossy().to_string())
        .unwrap_or_else(|| title.clone());

    let id = stem.to_lowercase();
    // Deduplicate by app executable so taskbar stays clean like Windows 11
    if ctx.items.iter().any(|x| x.id == id) {
        if hwnd.0 as isize == ctx.fg {
            if let Some(item) = ctx.items.iter_mut().find(|x| x.id == id) {
                item.focused = true;
                item.hwnd = hwnd.0 as isize;
            }
        }
        return BOOL(1);
    }

    let icon = extract_icon_for_path(Path::new(&exe_path));
    ctx.items.push(RunningWindow {
        hwnd: hwnd.0 as isize,
        id,
        label: stem,
        title,
        path: exe_path,
        focused: hwnd.0 as isize == ctx.fg,
        native_icon: icon,
    });

    if ctx.items.len() >= 14 {
        return BOOL(0);
    }
    BOOL(1)
}

#[tauri::command]
pub async fn list_running_windows() -> Vec<RunningWindow> {
    tauri::async_runtime::spawn_blocking(|| {
        #[cfg(windows)]
        unsafe {
            let fg = GetForegroundWindow().0 as isize;
            let mut ctx = EnumCtx {
                fg,
                self_pid: std::process::id(),
                items: Vec::new(),
            };
            let _ = EnumWindows(Some(enum_windows_proc), LPARAM(&mut ctx as *mut _ as isize));
            return ctx.items;
        }
        #[cfg(not(windows))]
        Vec::new()
    })
    .await
    .unwrap_or_default()
}

#[tauri::command]
pub fn focus_window(hwnd: isize) {
    crate::shell::send_lobby_to_bottom();
    #[cfg(windows)]
    unsafe {
        let h = HWND(hwnd as *mut std::ffi::c_void);
        if IsIconic(h).as_bool() {
            let _ = ShowWindow(h, SW_RESTORE);
        } else {
            let _ = ShowWindow(h, SW_SHOW);
        }
        let _ = SetForegroundWindow(h);
    }
}

#[tauri::command]
pub fn toggle_window(hwnd: isize) -> String {
    #[cfg(windows)]
    unsafe {
        let h = HWND(hwnd as *mut std::ffi::c_void);
        let fg = GetForegroundWindow().0 as isize;
        if fg == hwnd && !IsIconic(h).as_bool() {
            let _ = ShowWindow(h, SW_MINIMIZE);
            return "minimized".to_string();
        }
        if IsIconic(h).as_bool() {
            let _ = ShowWindow(h, SW_RESTORE);
        } else {
            let _ = ShowWindow(h, SW_SHOW);
        }
        let _ = SetForegroundWindow(h);
        return "focused".to_string();
    }
    #[cfg(not(windows))]
    {
        let _ = hwnd;
        "focused".to_string()
    }
}

#[tauri::command]
pub fn kill_process(pid: u32) -> Result<(), String> {
    if pid == 0 || pid == std::process::id() {
        return Err("Protected PID".into());
    }
    #[cfg(windows)]
    unsafe {
        let h = OpenProcess(PROCESS_TERMINATE, false, pid).map_err(|e| e.to_string())?;
        let res = TerminateProcess(h, 1);
        let _ = windows::Win32::Foundation::CloseHandle(h);
        res.map_err(|e| e.to_string())?;
        return Ok(());
    }
    #[cfg(not(windows))]
    Ok(())
}

#[tauri::command]
pub fn close_window(hwnd: isize) {
    #[cfg(windows)]
    unsafe {
        let h = HWND(hwnd as *mut std::ffi::c_void);
        let _ = PostMessageW(h, WM_CLOSE, WPARAM(0), LPARAM(0));
    }
}

#[cfg(windows)]
fn detect_net_mode() -> String {
    unsafe {
        let mut buf_len: u32 = 16 * 1024;
        let mut buf = vec![0u8; buf_len as usize];
        let ret = GetAdaptersAddresses(
            AF_UNSPEC.0 as u32,
            GAA_FLAG_INCLUDE_PREFIX,
            None,
            Some(buf.as_mut_ptr() as *mut IP_ADAPTER_ADDRESSES_LH),
            &mut buf_len,
        );
        if ret != WIN32_ERROR(0).0 {
            buf = vec![0u8; buf_len as usize];
            let ret2 = GetAdaptersAddresses(
                AF_UNSPEC.0 as u32,
                GAA_FLAG_INCLUDE_PREFIX,
                None,
                Some(buf.as_mut_ptr() as *mut IP_ADAPTER_ADDRESSES_LH),
                &mut buf_len,
            );
            if ret2 != WIN32_ERROR(0).0 {
                return "lan".to_string();
            }
        }

        let mut has_lan = false;
        let mut has_wifi = false;
        let mut ptr = buf.as_ptr() as *const IP_ADAPTER_ADDRESSES_LH;
        while !ptr.is_null() {
            let adapter = &*ptr;
            if adapter.OperStatus == IfOperStatusUp && !adapter.FirstUnicastAddress.is_null() {
                match adapter.IfType {
                    6 => has_lan = true,   // IF_TYPE_ETHERNET_CSMACD
                    71 => has_wifi = true, // IF_TYPE_IEEE80211
                    _ => {}
                }
            }
            ptr = adapter.Next;
        }
        if has_lan {
            "lan".to_string()
        } else if has_wifi {
            "wifi".to_string()
        } else {
            "offline".to_string()
        }
    }
}

#[tauri::command]
pub async fn get_net_mode() -> String {
    tauri::async_runtime::spawn_blocking(|| {
        #[cfg(windows)]
        {
            return detect_net_mode();
        }
        #[cfg(not(windows))]
        "lan".to_string()
    })
    .await
    .unwrap_or_else(|_| "lan".to_string())
}

#[tauri::command]
pub async fn get_system_stats(include_processes: Option<bool>) -> SystemStats {
    let want_procs = include_processes.unwrap_or(false);
    tauri::async_runtime::spawn_blocking(move || {
        let (cpu, ram_used_gb, ram_total_gb, procs) = if let Ok(mut sys) = sys_monitor().lock() {
            sys.refresh_cpu_usage();
            sys.refresh_memory();
            let cpu = sys.global_cpu_usage().round().clamp(0.0, 100.0) as u32;
            let ram_used_gb = (sys.used_memory() as f64 / (1024.0 * 1024.0 * 1024.0)) as f32;
            let ram_total_gb = (sys.total_memory() as f64 / (1024.0 * 1024.0 * 1024.0)).max(1.0) as f32;
            let procs = if want_procs {
                sys.refresh_processes(ProcessesToUpdate::All, true);
                let mut list: Vec<ProcessEntry> = sys
                    .processes()
                    .values()
                    .map(|p| ProcessEntry {
                        pid: p.pid().as_u32(),
                        name: p.name().to_string_lossy().to_string(),
                        desc: "Windows Process".to_string(),
                        cpu: p.cpu_usage(),
                        ram: p.memory() / (1024 * 1024),
                    })
                    .collect();
                list.sort_by(|a, b| b.ram.cmp(&a.ram));
                list.truncate(12);
                list
            } else {
                Vec::new()
            };
            (cpu, ram_used_gb, ram_total_gb, procs)
        } else {
            (0, 0.0, 16.0, Vec::new())
        };

        #[cfg(windows)]
        let (battery_pct, ac_online, has_battery, net_mode) = unsafe {
            let mut sps = SYSTEM_POWER_STATUS::default();
            if GetSystemPowerStatus(&mut sps).is_ok() {
                let pct = if sps.BatteryLifePercent == 255 {
                    100
                } else {
                    sps.BatteryLifePercent.min(100) as u32
                };
                let ac = sps.ACLineStatus == 1;
                let has_bat = (sps.BatteryFlag & 128) == 0;
                (pct, ac, has_bat, detect_net_mode())
            } else {
                (100, true, false, detect_net_mode())
            }
        };
        #[cfg(not(windows))]
        let (battery_pct, ac_online, has_battery, net_mode) = (100, true, false, "lan".to_string());

        SystemStats {
            cpu,
            ram_used_gb: (ram_used_gb * 10.0).round() / 10.0,
            ram_total_gb: ram_total_gb.round(),
            battery_pct,
            ac_online,
            has_battery,
            net_mode,
            desktop_covered: crate::shell::is_desktop_covered(),
            fullscreen_active: crate::shell::is_true_fullscreen(),
            processes: procs,
        }
    })
    .await
    .unwrap_or(SystemStats {
        cpu: 0,
        ram_used_gb: 0.0,
        ram_total_gb: 16.0,
        battery_pct: 100,
        ac_online: true,
        has_battery: false,
        net_mode: "lan".to_string(),
        desktop_covered: false,
        fullscreen_active: false,
        processes: Vec::new(),
    })
}

#[cfg(windows)]
fn get_endpoint_volume() -> Option<IAudioEndpointVolume> {
    ensure_com();
    unsafe {
        let enumerator: IMMDeviceEnumerator =
            CoCreateInstance(&MMDeviceEnumerator, None, CLSCTX_ALL).ok()?;
        let device = enumerator
            .GetDefaultAudioEndpoint(eRender, eConsole)
            .ok()?;
        let vol: IAudioEndpointVolume = device.Activate(CLSCTX_ALL, None).ok()?;
        Some(vol)
    }
}

#[tauri::command]
pub fn get_audio_state() -> AudioState {
    #[cfg(windows)]
    if let Some(vol) = get_endpoint_volume() {
        unsafe {
            let master = vol
                .GetMasterVolumeLevelScalar()
                .map(|v| (v * 100.0).round().clamp(0.0, 100.0) as u32)
                .unwrap_or(80);
            let muted = vol.GetMute().map(|m| m.as_bool()).unwrap_or(false);
            return AudioState { master, muted };
        }
    }
    AudioState {
        master: 80,
        muted: false,
    }
}

#[tauri::command]
pub fn set_master_volume(percent: u32) {
    #[cfg(windows)]
    if let Some(vol) = get_endpoint_volume() {
        let scalar = (percent.min(100) as f32) / 100.0;
        unsafe {
            let _ = vol.SetMasterVolumeLevelScalar(scalar, std::ptr::null());
        }
    }
}

#[tauri::command]
pub fn set_master_mute(muted: bool) {
    #[cfg(windows)]
    if let Some(vol) = get_endpoint_volume() {
        unsafe {
            let _ = vol.SetMute(muted, std::ptr::null());
        }
    }
}

fn collect_shortcuts(dir: &Path, out: &mut Vec<PathBuf>, depth: usize, max_depth: usize) {
    if depth > max_depth || !dir.exists() {
        return;
    }
    if let Ok(entries) = std::fs::read_dir(dir) {
        for entry in entries.flatten() {
            let p = entry.path();
            if p.is_dir() {
                collect_shortcuts(&p, out, depth + 1, max_depth);
            } else if p
                .extension()
                .map(|e| {
                    let s = e.to_string_lossy();
                    s.eq_ignore_ascii_case("lnk") || s.eq_ignore_ascii_case("url")
                })
                .unwrap_or(false)
            {
                out.push(p);
            }
        }
    }
}

fn start_apps_cache() -> &'static RwLock<Option<Vec<StartAppEntry>>> {
    static CACHE: OnceLock<RwLock<Option<Vec<StartAppEntry>>>> = OnceLock::new();
    CACHE.get_or_init(|| RwLock::new(None))
}

#[cfg(windows)]
fn scan_all_start_apps(seen: &mut std::collections::HashSet<String>, out: &mut Vec<StartAppEntry>) {
    use std::os::windows::process::CommandExt;
    const CREATE_NO_WINDOW: u32 = 0x08000000;
    let output = std::process::Command::new("powershell")
        .args([
            "-NoProfile",
            "-NonInteractive",
            "-Command",
            "[Console]::OutputEncoding = [System.Text.Encoding]::UTF8; Get-StartApps | Select-Object Name,AppID | ConvertTo-Json -Compress",
        ])
        .creation_flags(CREATE_NO_WINDOW)
        .output();
    let Ok(out_buf) = output else { return };
    if !out_buf.status.success() {
        return;
    }
    let text = String::from_utf8_lossy(&out_buf.stdout);
    let Ok(val) = serde_json::from_str::<serde_json::Value>(&text) else { return };
    let arr = match val.as_array() {
        Some(a) => a.clone(),
        None => vec![val],
    };
    for item in arr {
        let Some(name) = item.get("Name").and_then(|v| v.as_str()) else { continue };
        let Some(app_id) = item.get("AppID").and_then(|v| v.as_str()) else { continue };
        let label = name.trim().to_string();
        let lower = label.to_lowercase();
        let id_lower = app_id.trim().to_lowercase();
        if label.is_empty()
            || seen.contains(&lower)
            || id_lower.starts_with("http://")
            || id_lower.starts_with("https://")
            || id_lower.ends_with(".chm")
            || lower.contains("uninstall")
            || lower.contains("readme")
            || lower.contains("website")
        {
            continue;
        }
        seen.insert(lower.clone());
        let is_uwp = app_id.contains('!');
        let trimmed_id = app_id.trim();
        let app_path_obj = Path::new(trimmed_id);
        let path = if app_path_obj.is_absolute() && app_path_obj.exists() {
            trimmed_id.to_string()
        } else {
            format!("shell:AppsFolder\\{}", trimmed_id)
        };
        out.push(StartAppEntry {
            id: format!("sa_{}", lower.replace(' ', "_")),
            label,
            kind: if is_uwp {
                "Store / UWP".to_string()
            } else {
                "App".to_string()
            },
            path,
            native_icon: None,
        });
    }
}

fn append_builtin_system_apps(
    seen: &mut std::collections::HashSet<String>,
    out: &mut Vec<StartAppEntry>,
) {
    let builtins: &[(&str, &str, &str)] = &[
        ("Control Panel", "System", "control.exe"),
        ("Command Prompt (cmd)", "System", "cmd.exe"),
        ("Windows PowerShell", "System", "powershell.exe"),
        ("Registry Editor (regedit)", "System", "regedit.exe"),
        ("Task Manager (taskmgr)", "System", "taskmgr.exe"),
        ("Device Manager (devmgmt)", "System", "devmgmt.msc"),
        ("Disk Management (diskmgmt)", "System", "diskmgmt.msc"),
        ("Services (services.msc)", "System", "services.msc"),
        ("Resource Monitor (resmon)", "System", "resmon.exe"),
        ("Snipping Tool", "System", "SnippingTool.exe"),
        ("Calculator (calc)", "System", "calc.exe"),
        ("Notepad", "System", "notepad.exe"),
        ("Paint (mspaint)", "System", "mspaint.exe"),
        ("Windows Settings", "System", "ms-settings:"),
        ("File Explorer", "System", "explorer.exe"),
    ];
    for (label, kind, path) in builtins {
        let lower = label.to_lowercase();
        let base_key = lower.split(" (").next().unwrap_or(&lower).to_string();
        if seen.contains(&lower) || seen.contains(&base_key) {
            continue;
        }
        seen.insert(lower.clone());
        out.push(StartAppEntry {
            id: format!("sys_{}", base_key.replace(' ', "_")),
            label: (*label).to_string(),
            kind: (*kind).to_string(),
            path: (*path).to_string(),
            native_icon: None,
        });
    }
}

#[tauri::command]
pub async fn list_start_apps(force_refresh: Option<bool>) -> Vec<StartAppEntry> {
    let refresh = force_refresh.unwrap_or(false);
    if !refresh {
        if let Ok(guard) = start_apps_cache().read() {
            if let Some(ref cached) = *guard {
                return cached.clone();
            }
        }
    }
    let list = tauri::async_runtime::spawn_blocking(|| {
        let mut shortcuts = Vec::new();
        if let Some(pd) = std::env::var_os("ProgramData") {
            collect_shortcuts(
                &PathBuf::from(pd).join("Microsoft\\Windows\\Start Menu"),
                &mut shortcuts,
                0,
                5,
            );
        }
        if let Some(ad) = std::env::var_os("APPDATA") {
            collect_shortcuts(
                &PathBuf::from(ad).join("Microsoft\\Windows\\Start Menu"),
                &mut shortcuts,
                0,
                5,
            );
        }
        if let Some(up) = std::env::var_os("USERPROFILE") {
            collect_shortcuts(
                &PathBuf::from(up).join("Desktop"),
                &mut shortcuts,
                0,
                1,
            );
        }
        if let Some(pub_dir) = std::env::var_os("PUBLIC") {
            collect_shortcuts(
                &PathBuf::from(pub_dir).join("Desktop"),
                &mut shortcuts,
                0,
                1,
            );
        }

        let mut items = Vec::new();
        let mut seen = std::collections::HashSet::new();
        for p in shortcuts {
            let label = match p.file_stem() {
                Some(s) => s.to_string_lossy().trim().to_string(),
                None => continue,
            };
            let lower = label.to_lowercase();
            let ext_is_url = p
                .extension()
                .map(|e| e.to_string_lossy().eq_ignore_ascii_case("url"))
                .unwrap_or(false);
            if label.is_empty()
                || lower.contains("uninstall")
                || lower.contains("readme")
                || lower.contains("website")
                || seen.contains(&lower)
            {
                continue;
            }
            seen.insert(lower.clone());
            items.push(StartAppEntry {
                id: lower.replace(' ', "_"),
                label,
                kind: if ext_is_url {
                    "Shortcut".to_string()
                } else {
                    "App".to_string()
                },
                path: p.to_string_lossy().to_string(),
                native_icon: None,
            });
            if items.len() >= 1000 {
                break;
            }
        }
        #[cfg(windows)]
        scan_all_start_apps(&mut seen, &mut items);
        append_builtin_system_apps(&mut seen, &mut items);
        items.sort_by(|a, b| a.label.to_lowercase().cmp(&b.label.to_lowercase()));
        items
    })
    .await
    .unwrap_or_default();

    if let Ok(mut guard) = start_apps_cache().write() {
        *guard = Some(list.clone());
    }
    list
}

fn config_file_path() -> Option<PathBuf> {
    let appdata = std::env::var_os("APPDATA")?;
    Some(PathBuf::from(appdata).join("BA-Lobby").join("config.json"))
}

#[tauri::command]
pub fn load_config() -> Option<String> {
    let p = config_file_path()?;
    std::fs::read_to_string(p).ok()
}

#[tauri::command]
pub fn save_config(json: String) -> Result<(), String> {
    let p = config_file_path().ok_or_else(|| "APPDATA missing".to_string())?;
    if let Some(parent) = p.parent() {
        std::fs::create_dir_all(parent).map_err(|e| e.to_string())?;
    }
    std::fs::write(&p, json).map_err(|e| e.to_string())
}

#[tauri::command]
pub fn get_run_at_startup() -> bool {
    #[cfg(windows)]
    unsafe {
        let key_w = to_wide("SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Run");
        let name_w = to_wide("BA-Lobby");
        let mut hkey = Default::default();
        if RegOpenKeyExW(
            HKEY_CURRENT_USER,
            PCWSTR(key_w.as_ptr()),
            0,
            KEY_READ,
            &mut hkey,
        )
        .is_ok()
        {
            let mut size: u32 = 0;
            let exists = RegQueryValueExW(
                hkey,
                PCWSTR(name_w.as_ptr()),
                None,
                None,
                None,
                Some(&mut size),
            )
            .is_ok()
                && size > 0;
            let _ = RegCloseKey(hkey);
            return exists;
        }
    }
    false
}

#[tauri::command]
pub fn set_run_at_startup(enabled: bool) -> Result<(), String> {
    #[cfg(windows)]
    unsafe {
        let key_w = to_wide("SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Run");
        let name_w = to_wide("BA-Lobby");
        let mut hkey = Default::default();
        RegOpenKeyExW(
            HKEY_CURRENT_USER,
            PCWSTR(key_w.as_ptr()),
            0,
            KEY_SET_VALUE,
            &mut hkey,
        )
        .ok()
        .map_err(|e| e.to_string())?;
        if enabled {
            let exe = std::env::current_exe().map_err(|e| e.to_string())?;
            let val = format!("\"{}\"", exe.to_string_lossy());
            let val_w = to_wide(&val);
            let bytes: Vec<u8> = val_w.iter().flat_map(|u| u.to_le_bytes()).collect();
            let res = RegSetValueExW(
                hkey,
                PCWSTR(name_w.as_ptr()),
                0,
                REG_SZ,
                Some(&bytes),
            );
            let _ = RegCloseKey(hkey);
            res.ok().map_err(|e| e.to_string())?;
        } else {
            let _ = RegDeleteValueW(hkey, PCWSTR(name_w.as_ptr()));
            let _ = RegCloseKey(hkey);
        }
        return Ok(());
    }
    #[cfg(not(windows))]
    {
        let _ = enabled;
        Ok(())
    }
}

#[cfg(windows)]
fn send_win_combo(key: VIRTUAL_KEY) {
    let make = |vk: VIRTUAL_KEY, flags| INPUT {
        r#type: INPUT_KEYBOARD,
        Anonymous: INPUT_0 {
            ki: KEYBDINPUT {
                wVk: vk,
                dwFlags: flags,
                ..Default::default()
            },
        },
    };
    let inputs = [
        make(VK_LWIN, Default::default()),
        make(key, Default::default()),
        make(key, KEYEVENTF_KEYUP),
        make(VK_LWIN, KEYEVENTF_KEYUP),
    ];
    unsafe {
        SendInput(&inputs, std::mem::size_of::<INPUT>() as i32);
    }
}

#[tauri::command]
pub fn open_system_action(action: String) -> Result<(), String> {
    if !matches!(action.as_str(), "win_a" | "win_k" | "win_p" | "win_n" | "win_v") {
        crate::shell::send_lobby_to_bottom();
    }
    #[cfg(windows)]
    match action.as_str() {
        "win_a" => {
            send_win_combo(VK_A);
            Ok(())
        }
        "win_k" => {
            send_win_combo(VK_K);
            Ok(())
        }
        "win_p" => {
            send_win_combo(VK_P);
            Ok(())
        }
        "win_n" => {
            send_win_combo(VK_N);
            Ok(())
        }
        "win_v" => {
            send_win_combo(VK_V);
            Ok(())
        }
        "desktop_dir" => {
            let home = std::env::var("USERPROFILE").unwrap_or_default();
            shell_open(&format!("{}\\Desktop", home))
        }
        "downloads_dir" => {
            let home = std::env::var("USERPROFILE").unwrap_or_default();
            shell_open(&format!("{}\\Downloads", home))
        }
        "documents_dir" => {
            let home = std::env::var("USERPROFILE").unwrap_or_default();
            shell_open(&format!("{}\\Documents", home))
        }
        "settings" => shell_open("ms-settings:"),
        "accessibility" => shell_open("ms-settings:easeofaccess"),
        "nightlight" => shell_open("ms-settings:nightlight"),
        "hotspot" => shell_open("ms-settings:network-mobilehotspot"),
        "nearby" => shell_open("ms-settings:crossdevice"),
        "power_settings" => shell_open("ms-settings:powersleep"),
        "wifi" => shell_open("ms-settings:network-wifi"),
        "bluetooth" => shell_open("ms-settings:bluetooth"),
        "airplane" => shell_open("ms-settings:network-airplanemode"),
        "sound" => shell_open("ms-settings:sound"),
        "sound_mixer" => shell_open("ms-settings:apps-volume"),
        "snip" => launch_exe("SnippingTool.exe".to_string()),
        "taskmgr" => launch_exe("taskmgr.exe".to_string()),
        "sleep" => {
            let _ = std::process::Command::new("rundll32.exe")
                .args(["powrprof.dll,SetSuspendState", "0,1,0"])
                .spawn();
            Ok(())
        }
        "restart" => {
            let _ = std::process::Command::new("shutdown")
                .args(["/r", "/t", "0"])
                .spawn();
            Ok(())
        }
        "shutdown" => {
            let _ = std::process::Command::new("shutdown")
                .args(["/s", "/t", "0"])
                .spawn();
            Ok(())
        }
        other => Err(format!("Unknown system action: {}", other)),
    }
    #[cfg(not(windows))]
    {
        let _ = action;
        Ok(())
    }
}

// ============================================================
// TIER 1/2/3 DAILY-DRIVER COMMANDS
// ============================================================

fn l2d_cache_dir() -> PathBuf {
    let base = std::env::var("APPDATA").unwrap_or_else(|_| ".".to_string());
    PathBuf::from(base).join("BA-Lobby").join("l2d")
}

fn sanitize_cache_name(name: &str) -> Option<String> {
    let trimmed = name.trim();
    if trimmed.is_empty() || trimmed.len() > 140 || trimmed.contains("..") {
        return None;
    }
    if trimmed
        .chars()
        .all(|c| c.is_ascii_alphanumeric() || matches!(c, '_' | '-' | '.'))
    {
        Some(trimmed.to_string())
    } else {
        None
    }
}

#[tauri::command]
pub async fn get_hardware_brightness() -> Option<u32> {
    #[cfg(windows)]
    {
        return tauri::async_runtime::spawn_blocking(|| {
            use std::os::windows::process::CommandExt;
            const CREATE_NO_WINDOW: u32 = 0x08000000;
            let out = std::process::Command::new("powershell")
                .args([
                    "-NoProfile",
                    "-NonInteractive",
                    "-Command",
                    "(Get-WmiObject -Namespace root/WMI -Class WmiMonitorBrightness -ErrorAction SilentlyContinue | Select-Object -First 1).CurrentBrightness",
                ])
                .creation_flags(CREATE_NO_WINDOW)
                .output()
                .ok()?;
            if !out.status.success() {
                return None;
            }
            let text = String::from_utf8_lossy(&out.stdout);
            text.trim().parse::<u32>().ok().map(|v| v.min(100))
        })
        .await
        .ok()
        .flatten();
    }
    #[cfg(not(windows))]
    {
        None
    }
}

#[tauri::command]
pub async fn set_hardware_brightness(percent: u32) -> bool {
    let val = percent.clamp(5, 100);
    #[cfg(windows)]
    {
        return tauri::async_runtime::spawn_blocking(move || {
            use std::os::windows::process::CommandExt;
            const CREATE_NO_WINDOW: u32 = 0x08000000;
            let cmd = format!(
                "$m = Get-WmiObject -Namespace root/WMI -Class WmiMonitorBrightnessMethods -ErrorAction SilentlyContinue | Select-Object -First 1; if ($m) {{ $m.WmiSetBrightness(1, {}) | Out-Null; 'OK' }}",
                val
            );
            let Ok(out) = std::process::Command::new("powershell")
                .args(["-NoProfile", "-NonInteractive", "-Command", &cmd])
                .creation_flags(CREATE_NO_WINDOW)
                .output()
            else {
                return false;
            };
            String::from_utf8_lossy(&out.stdout).contains("OK")
        })
        .await
        .unwrap_or(false);
    }
    #[cfg(not(windows))]
    {
        let _ = val;
        false
    }
}

#[tauri::command]
pub async fn list_quick_files(scope: String) -> Vec<QuickFileEntry> {
    tauri::async_runtime::spawn_blocking(move || {
        let home = std::env::var("USERPROFILE").unwrap_or_default();
        let sub = match scope.to_lowercase().as_str() {
            "downloads" => "Downloads",
            "documents" => "Documents",
            _ => "Desktop",
        };
        let dir = PathBuf::from(home).join(sub);
        let Ok(rd) = std::fs::read_dir(&dir) else {
            return Vec::new();
        };
        let mut items = Vec::new();
        for entry in rd.flatten() {
            let name = entry.file_name().to_string_lossy().to_string();
            let lower = name.to_lowercase();
            if name.starts_with('.') || lower == "desktop.ini" || lower == "thumbs.db" {
                continue;
            }
            let Ok(meta) = entry.metadata() else {
                continue;
            };
            let is_dir = meta.is_dir();
            let size_kb = if is_dir { 0 } else { (meta.len() + 1023) / 1024 };
            let ext = if is_dir {
                "DIR".to_string()
            } else {
                entry
                    .path()
                    .extension()
                    .map(|e| e.to_string_lossy().to_uppercase())
                    .unwrap_or_else(|| "FILE".to_string())
            };
            let modified_epoch = meta
                .modified()
                .ok()
                .and_then(|t| t.duration_since(std::time::UNIX_EPOCH).ok())
                .map(|d| d.as_secs())
                .unwrap_or(0);
            items.push(QuickFileEntry {
                name,
                path: entry.path().to_string_lossy().to_string(),
                is_dir,
                size_kb,
                ext,
                modified_epoch,
            });
        }
        items.sort_by(|a, b| b.modified_epoch.cmp(&a.modified_epoch));
        items.truncate(30);
        items
    })
    .await
    .unwrap_or_default()
}

#[tauri::command]
pub async fn list_background_apps() -> Vec<BackgroundAppEntry> {
    tauri::async_runtime::spawn_blocking(move || {
        use std::collections::HashSet;
        let skip = [
            "svchost", "system", "registry", "smss", "csrss", "wininit", "services",
            "lsass", "winlogon", "fontdrvhost", "dwm", "conhost", "runtimebroker",
            "searchhost", "shellexperiencehost", "startmenuexperiencehost", "textinputhost",
            "ctfmon", "sihost", "taskhostw", "dllhost", "audiodg", "spoolsv", "explorer",
            "msedgewebview2", "ba-lobby", "smartscreen", "securityhealthservice",
            "windowsterminal", "powershell", "cmd", "wmiprvse", "memcompression",
        ];
        let priority = [
            "spotify", "discord", "steam", "steamwebhelper", "antigravity", "code",
            "chrome", "brave", "obs64", "nvidia", "nvcontainer", "riotclientservices",
            "telegram", "whatsapp", "sharex", "everything", "powertoys", "vlc",
            "onedrive", "securityhealthsystray", "lghub", "razer",
        ];
        let mut seen = HashSet::new();
        let mut out: Vec<(bool, BackgroundAppEntry)> = Vec::new();
        if let Ok(mut sys) = sys_monitor().lock() {
            sys.refresh_processes(ProcessesToUpdate::All, true);
            for p in sys.processes().values() {
                let Some(exe) = p.exe() else { continue };
                let exe_str = exe.to_string_lossy().to_string();
                let stem = exe
                    .file_stem()
                    .map(|s| s.to_string_lossy().to_string())
                    .unwrap_or_else(|| p.name().to_string_lossy().to_string());
                let lower = stem.to_lowercase();
                if lower.is_empty() || skip.contains(&lower.as_str()) {
                    continue;
                }
                let lower_path = exe_str.to_lowercase();
                if lower_path.contains("\\windows\\system32\\") && !lower.contains("security") {
                    continue;
                }
                if !seen.insert(lower.clone()) {
                    continue;
                }
                let is_pri = priority.iter().any(|k| lower.contains(k));
                let ram_mb = p.memory() / (1024 * 1024);
                out.push((
                    is_pri,
                    BackgroundAppEntry {
                        name: stem,
                        pid: p.pid().as_u32(),
                        ram_mb,
                        path: exe_str,
                        native_icon: None,
                    },
                ));
            }
        }
        out.sort_by(|a, b| b.0.cmp(&a.0).then_with(|| b.1.ram_mb.cmp(&a.1.ram_mb)));
        out.truncate(12);
        out.into_iter()
            .map(|(_, mut e)| {
                e.native_icon = extract_icon_for_path(Path::new(&e.path));
                e
            })
            .collect()
    })
    .await
    .unwrap_or_default()
}

#[tauri::command]
pub async fn l2d_cache_list() -> L2DCacheInfo {
    tauri::async_runtime::spawn_blocking(|| {
        let dir = l2d_cache_dir();
        let Ok(rd) = std::fs::read_dir(&dir) else {
            return L2DCacheInfo {
                ids: Vec::new(),
                total_mb: 0.0,
            };
        };
        let mut ids = Vec::new();
        let mut total_bytes: u64 = 0;
        for entry in rd.flatten() {
            if let Ok(meta) = entry.metadata() {
                if meta.is_file() {
                    total_bytes += meta.len();
                    let name = entry.file_name().to_string_lossy().to_string();
                    if let Some(stem) = name.strip_suffix(".skel") {
                        ids.push(stem.to_string());
                    }
                }
            }
        }
        ids.sort();
        L2DCacheInfo {
            ids,
            total_mb: ((total_bytes as f64 / (1024.0 * 1024.0)) * 10.0).round() as f32 / 10.0,
        }
    })
    .await
    .unwrap_or(L2DCacheInfo {
        ids: Vec::new(),
        total_mb: 0.0,
    })
}

#[tauri::command]
pub async fn l2d_cache_read(filename: String) -> Option<String> {
    let safe = sanitize_cache_name(&filename)?;
    tauri::async_runtime::spawn_blocking(move || {
        use base64::{engine::general_purpose::STANDARD, Engine};
        let p = l2d_cache_dir().join(safe);
        let bytes = std::fs::read(p).ok()?;
        Some(STANDARD.encode(bytes))
    })
    .await
    .ok()
    .flatten()
}

#[tauri::command]
pub async fn l2d_cache_write(filename: String, data_b64: String) -> Result<(), String> {
    let safe = sanitize_cache_name(&filename).ok_or_else(|| "Invalid cache filename".to_string())?;
    tauri::async_runtime::spawn_blocking(move || {
        use base64::{engine::general_purpose::STANDARD, Engine};
        let dir = l2d_cache_dir();
        std::fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
        let bytes = STANDARD.decode(data_b64).map_err(|e| e.to_string())?;
        let dest = dir.join(&safe);
        let tmp = dir.join(format!("{}.tmp", safe));
        std::fs::write(&tmp, &bytes).map_err(|e| e.to_string())?;
        std::fs::rename(&tmp, &dest).map_err(|e| e.to_string())?;
        Ok(())
    })
    .await
    .map_err(|e| e.to_string())?
}

#[tauri::command]
pub async fn l2d_cache_delete(id: String) -> Result<(), String> {
    let safe = sanitize_cache_name(&id).ok_or_else(|| "Invalid cache id".to_string())?;
    tauri::async_runtime::spawn_blocking(move || {
        let dir = l2d_cache_dir();
        let Ok(rd) = std::fs::read_dir(&dir) else {
            return Ok(());
        };
        for entry in rd.flatten() {
            let name = entry.file_name().to_string_lossy().to_string();
            let matches_exact = name == format!("{}.skel", safe)
                || name == format!("{}.atlas", safe)
                || name == format!("{}.png", safe)
                || (name.starts_with(&safe)
                    && name.ends_with(".png")
                    && name[safe.len()..name.len() - 4]
                        .chars()
                        .all(|c| c.is_ascii_digit()));
            if matches_exact {
                let _ = std::fs::remove_file(entry.path());
            }
        }
        Ok(())
    })
    .await
    .map_err(|e| e.to_string())?
}

#[tauri::command]
pub async fn read_audio_data_url(path: String) -> Result<String, String> {
    tauri::async_runtime::spawn_blocking(move || {
        use base64::{engine::general_purpose::STANDARD, Engine};
        let p = PathBuf::from(path.trim());
        let meta = std::fs::metadata(&p).map_err(|e| e.to_string())?;
        if meta.len() > 30 * 1024 * 1024 {
            return Err("File audio maksimal 30 MB".to_string());
        }
        let ext = p
            .extension()
            .map(|e| e.to_string_lossy().to_lowercase())
            .unwrap_or_default();
        let mime = match ext.as_str() {
            "mp3" => "audio/mpeg",
            "ogg" => "audio/ogg",
            "wav" => "audio/wav",
            "m4a" => "audio/mp4",
            "flac" => "audio/flac",
            _ => return Err("Format audio tidak didukung".to_string()),
        };
        let bytes = std::fs::read(&p).map_err(|e| e.to_string())?;
        Ok(format!("data:{};base64,{}", mime, STANDARD.encode(bytes)))
    })
    .await
    .map_err(|e| e.to_string())?
}

#[tauri::command]
pub fn write_text_file(path: String, content: String) -> Result<(), String> {
    let p = PathBuf::from(path.trim());
    if let Some(parent) = p.parent() {
        let _ = std::fs::create_dir_all(parent);
    }
    std::fs::write(&p, content).map_err(|e| e.to_string())
}

#[tauri::command]
pub fn read_text_file(path: String) -> Result<String, String> {
    std::fs::read_to_string(path.trim()).map_err(|e| e.to_string())
}
