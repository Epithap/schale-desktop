use std::sync::atomic::{AtomicBool, AtomicI32, AtomicIsize, Ordering};
use std::sync::OnceLock;
use std::time::Duration;
use tauri::{AppHandle, Manager};

#[cfg(windows)]
use windows::{
    core::PCWSTR,
    Win32::Foundation::{GetLastError, ERROR_ALREADY_EXISTS, HWND, POINT, RECT},
    Win32::Graphics::Gdi::{
        CombineRgn, CreateRectRgn, DeleteObject, GetDC, GetDeviceCaps, ReleaseDC, SetWindowRgn,
        LOGPIXELSX, RGN_OR,
    },
    Win32::System::Threading::CreateMutexW,
    Win32::UI::WindowsAndMessaging::{
        FindWindowW, GetClassNameW, GetCursorPos, GetForegroundWindow, GetSystemMetrics, GetWindow,
        GetWindowLongW, GetWindowRect, IsIconic, IsWindowVisible, IsZoomed, SetWindowLongW,
        SetWindowPos, ShowWindow, SystemParametersInfoW, GWL_EXSTYLE, GWL_STYLE, GW_HWNDNEXT,
        GW_OWNER, HWND_BOTTOM, HWND_NOTOPMOST, HWND_TOPMOST, SM_CXSCREEN, SM_CYSCREEN,
        SPIF_SENDCHANGE, SPI_SETWORKAREA, SWP_NOACTIVATE, SWP_NOMOVE, SWP_NOSIZE, SWP_SHOWWINDOW,
        SW_HIDE, SW_SHOW, SW_SHOWNOACTIVATE, WS_EX_TOOLWINDOW, WS_EX_TOPMOST, WS_MINIMIZEBOX,
    },
};

static INSTANCE_MUTEX: OnceLock<isize> = OnceLock::new();

static SHELL_ACTIVE: AtomicBool = AtomicBool::new(false);
static AUTO_HIDE_DOCK: AtomicBool = AtomicBool::new(false);
static DOCK_VISIBLE: AtomicBool = AtomicBool::new(true);
static LOBBY_RAISED: AtomicBool = AtomicBool::new(false);
static DOCK_HWND: AtomicIsize = AtomicIsize::new(0);
static MAIN_HWND: AtomicIsize = AtomicIsize::new(0);
static SCREEN_W: AtomicI32 = AtomicI32::new(1920);
static SCREEN_H: AtomicI32 = AtomicI32::new(1080);
static DOCK_WIN_H: AtomicI32 = AtomicI32::new(88);
static BAR_H: AtomicI32 = AtomicI32::new(60);
static WS_W: AtomicI32 = AtomicI32::new(138);

#[cfg(windows)]
fn wide(s: &str) -> Vec<u16> {
    s.encode_utf16().chain(std::iter::once(0)).collect()
}

#[cfg(windows)]
fn hwnd_from_isize(val: isize) -> HWND {
    HWND(val as *mut std::ffi::c_void)
}

#[cfg(windows)]
fn is_desktop_shell_window(hwnd: HWND) -> bool {
    if hwnd.0.is_null() {
        return false;
    }
    let mut buf = [0u16; 64];
    let len = unsafe { GetClassNameW(hwnd, &mut buf) };
    if len <= 0 {
        return false;
    }
    let cls = String::from_utf16_lossy(&buf[..len as usize]);
    matches!(
        cls.as_str(),
        "Progman" | "WorkerW" | "Shell_TrayWnd" | "Shell_SecondaryTrayWnd"
    )
}

#[cfg(windows)]
fn is_system_overlay_window(hwnd: HWND) -> bool {
    if hwnd.0.is_null() {
        return false;
    }
    let mut buf = [0u16; 64];
    let len = unsafe { GetClassNameW(hwnd, &mut buf) };
    if len <= 0 {
        return false;
    }
    let cls = String::from_utf16_lossy(&buf[..len as usize]);
    matches!(
        cls.as_str(),
        "Windows.UI.Core.CoreWindow"
            | "NotifyIconOverflowWindow"
            | "XamlExplorerHostIslandWindow"
            | "MultitaskingViewFrame"
    )
}

#[cfg(windows)]
fn is_window_behind(target: HWND, reference: HWND) -> bool {
    if target.0.is_null() || reference.0.is_null() || target == reference {
        return false;
    }
    unsafe {
        let mut cur = reference;
        for _ in 0..128 {
            match GetWindow(cur, GW_HWNDNEXT) {
                Ok(next) => {
                    if next.0.is_null() {
                        return false;
                    }
                    if next == target {
                        return true;
                    }
                    cur = next;
                }
                Err(_) => return false,
            }
        }
    }
    false
}

#[cfg(windows)]
fn strip_minimize_box(hwnd: HWND) {
    unsafe {
        let style = GetWindowLongW(hwnd, GWL_STYLE) as u32;
        if (style & WS_MINIMIZEBOX.0) != 0 {
            SetWindowLongW(hwnd, GWL_STYLE, (style & !WS_MINIMIZEBOX.0) as i32);
        }
    }
}

#[cfg(windows)]
fn raise_lobby_above_desktop() {
    let mh_val = MAIN_HWND.load(Ordering::SeqCst);
    if mh_val == 0 {
        return;
    }
    let sw = SCREEN_W.load(Ordering::SeqCst);
    let sh = SCREEN_H.load(Ordering::SeqCst);
    let hwnd = hwnd_from_isize(mh_val);
    unsafe {
        let _ = ShowWindow(hwnd, SW_SHOWNOACTIVATE);
        // Use HWND_TOPMOST so Windows 11 DWM Show Desktop (Win+D) cannot hide main behind the wallpaper,
        // while keeping SWP_NOACTIVATE so a second Win+D cleanly restores apps.
        let _ = SetWindowPos(
            hwnd,
            HWND_TOPMOST,
            0,
            0,
            sw,
            sh,
            SWP_NOACTIVATE | SWP_SHOWWINDOW,
        );
    }
    LOBBY_RAISED.store(true, Ordering::SeqCst);
    show_dock_topmost();
}

#[cfg(windows)]
pub fn acquire_single_instance_lock() -> bool {
    let name = wide("Local\\SCHALE_BA_Lobby_SingleInstance_v1");
    unsafe {
        match CreateMutexW(None, false, PCWSTR(name.as_ptr())) {
            Ok(h) => {
                if GetLastError() == ERROR_ALREADY_EXISTS {
                    return false;
                }
                let _ = INSTANCE_MUTEX.set(h.0 as isize);
                true
            }
            Err(_) => true,
        }
    }
}

#[cfg(not(windows))]
pub fn acquire_single_instance_lock() -> bool {
    true
}

#[cfg(windows)]
pub fn hide_windows_taskbar() {
    // Only hide the primary monitor taskbar so dual-monitor users keep their secondary taskbar.
    unsafe {
        let w = wide("Shell_TrayWnd");
        if let Ok(hwnd) = FindWindowW(PCWSTR(w.as_ptr()), PCWSTR::null()) {
            if !hwnd.0.is_null() {
                let _ = ShowWindow(hwnd, SW_HIDE);
            }
        }
    }
}

#[cfg(windows)]
pub fn show_windows_taskbar() {
    unsafe {
        for cls in ["Shell_TrayWnd", "Shell_SecondaryTrayWnd"] {
            let w = wide(cls);
            if let Ok(hwnd) = FindWindowW(PCWSTR(w.as_ptr()), PCWSTR::null()) {
                if !hwnd.0.is_null() {
                    let _ = ShowWindow(hwnd, SW_SHOW);
                }
            }
        }
    }
}

#[cfg(not(windows))]
pub fn hide_windows_taskbar() {}
#[cfg(not(windows))]
pub fn show_windows_taskbar() {}

#[cfg(windows)]
fn set_work_area(left: i32, top: i32, right: i32, bottom: i32) {
    unsafe {
        let mut wa = RECT {
            left,
            top,
            right,
            bottom,
        };
        let _ = SystemParametersInfoW(
            SPI_SETWORKAREA,
            0,
            Some(&mut wa as *mut _ as *mut std::ffi::c_void),
            SPIF_SENDCHANGE,
        );
    }
}

#[cfg(windows)]
fn apply_active_work_area() {
    let sw = SCREEN_W.load(Ordering::SeqCst).max(1);
    let sh = SCREEN_H.load(Ordering::SeqCst).max(1);
    let bh = BAR_H.load(Ordering::SeqCst).max(48);
    if AUTO_HIDE_DOCK.load(Ordering::SeqCst) {
        // Auto-hide mode gives apps 100% of the screen
        set_work_area(0, 0, sw, sh);
    } else {
        // Always-visible dock reserves exact bottom bar height so maximized apps stop right above it
        set_work_area(0, 0, sw, sh - bh);
    }
}

#[cfg(windows)]
fn apply_dock_clickthrough_region(dock_hwnd_val: isize, sw: i32, dh: i32, bar_h: i32, ws_w: i32) {
    if dock_hwnd_val == 0 {
        return;
    }
    let hwnd = hwnd_from_isize(dock_hwnd_val);
    unsafe {
        let rgn_bar = CreateRectRgn(0, (dh - bar_h).max(0), sw, dh);
        let rgn_ws = CreateRectRgn((sw - ws_w).max(0), 0, sw, dh);
        let rgn_final = CreateRectRgn(0, 0, 0, 0);
        CombineRgn(rgn_final, rgn_bar, rgn_ws, RGN_OR);
        let _ = DeleteObject(rgn_bar);
        let _ = DeleteObject(rgn_ws);
        // OS takes ownership of rgn_final after SetWindowRgn succeeds
        let _ = SetWindowRgn(hwnd, rgn_final, true);
    }
}

#[cfg(not(windows))]
fn apply_active_work_area() {}

#[cfg(windows)]
fn restore_windows_work_area() {
    unsafe {
        let sw = SCREEN_W.load(Ordering::SeqCst).max(1);
        let sh = SCREEN_H.load(Ordering::SeqCst).max(1);
        let w = wide("Shell_TrayWnd");
        let mut tray_top = sh - 48;
        if let Ok(tray) = FindWindowW(PCWSTR(w.as_ptr()), PCWSTR::null()) {
            if !tray.0.is_null() {
                let mut rc = RECT::default();
                if GetWindowRect(tray, &mut rc).is_ok()
                    && rc.top > (sh - 200)
                    && rc.top < sh
                {
                    tray_top = rc.top;
                }
            }
        }
        set_work_area(0, 0, sw, tray_top);
    }
}

#[cfg(not(windows))]
fn restore_windows_work_area() {}

#[cfg(windows)]
fn show_dock_topmost() {
    let dh_val = DOCK_HWND.load(Ordering::SeqCst);
    if dh_val == 0 {
        return;
    }
    let sw = SCREEN_W.load(Ordering::SeqCst);
    let sh = SCREEN_H.load(Ordering::SeqCst);
    let dh = DOCK_WIN_H.load(Ordering::SeqCst);
    let hwnd = hwnd_from_isize(dh_val);
    unsafe {
        let _ = ShowWindow(hwnd, SW_SHOWNOACTIVATE);
        let _ = SetWindowPos(
            hwnd,
            HWND_TOPMOST,
            0,
            sh - dh,
            sw,
            dh,
            SWP_NOACTIVATE | SWP_SHOWWINDOW,
        );
    }
    DOCK_VISIBLE.store(true, Ordering::SeqCst);
}

#[cfg(windows)]
fn hide_dock_window() {
    let dh_val = DOCK_HWND.load(Ordering::SeqCst);
    if dh_val == 0 {
        return;
    }
    unsafe {
        let _ = ShowWindow(hwnd_from_isize(dh_val), SW_HIDE);
    }
    DOCK_VISIBLE.store(false, Ordering::SeqCst);
}

#[cfg(windows)]
pub fn position_dock_window(dock_hwnd_val: isize, screen_w: i32, screen_h: i32, dock_win_h: i32) {
    if dock_hwnd_val == 0 {
        return;
    }
    let hwnd = hwnd_from_isize(dock_hwnd_val);
    let bh = BAR_H.load(Ordering::SeqCst);
    let wsw = WS_W.load(Ordering::SeqCst);
    unsafe {
        let ex = GetWindowLongW(hwnd, GWL_EXSTYLE) as u32;
        SetWindowLongW(hwnd, GWL_EXSTYLE, (ex | WS_EX_TOOLWINDOW.0) as i32);
        strip_minimize_box(hwnd);
        let _ = SetWindowPos(
            hwnd,
            HWND_TOPMOST,
            0,
            screen_h - dock_win_h,
            screen_w,
            dock_win_h,
            SWP_NOACTIVATE | SWP_SHOWWINDOW,
        );
    }
    apply_dock_clickthrough_region(dock_hwnd_val, screen_w, dock_win_h, bh, wsw);
    DOCK_VISIBLE.store(true, Ordering::SeqCst);
    apply_active_work_area();
}

#[cfg(windows)]
pub fn pin_lobby_to_desktop(main_hwnd_val: isize, screen_w: i32, screen_h: i32) {
    if main_hwnd_val == 0 {
        return;
    }
    let hwnd = hwnd_from_isize(main_hwnd_val);
    unsafe {
        let ex = GetWindowLongW(hwnd, GWL_EXSTYLE) as u32;
        SetWindowLongW(hwnd, GWL_EXSTYLE, (ex | WS_EX_TOOLWINDOW.0) as i32);
        strip_minimize_box(hwnd);
        let _ = SetWindowPos(
            hwnd,
            HWND_BOTTOM,
            0,
            0,
            screen_w,
            screen_h,
            SWP_NOACTIVATE | SWP_SHOWWINDOW,
        );
    }
    LOBBY_RAISED.store(false, Ordering::SeqCst);
}

#[cfg(windows)]
pub fn send_lobby_to_bottom() {
    let val = MAIN_HWND.load(Ordering::SeqCst);
    if val == 0 {
        return;
    }
    let hwnd = hwnd_from_isize(val);
    unsafe {
        let _ = SetWindowPos(
            hwnd,
            HWND_NOTOPMOST,
            0,
            0,
            0,
            0,
            SWP_NOACTIVATE | SWP_NOMOVE | SWP_NOSIZE,
        );
        let _ = SetWindowPos(
            hwnd,
            HWND_BOTTOM,
            0,
            0,
            0,
            0,
            SWP_NOACTIVATE | SWP_NOMOVE | SWP_NOSIZE,
        );
    }
    LOBBY_RAISED.store(false, Ordering::SeqCst);
}

#[cfg(not(windows))]
pub fn send_lobby_to_bottom() {}

pub fn is_shell_active() -> bool {
    SHELL_ACTIVE.load(Ordering::SeqCst)
}

pub fn get_auto_hide_dock() -> bool {
    AUTO_HIDE_DOCK.load(Ordering::SeqCst)
}

pub fn set_auto_hide_dock(_app: &AppHandle, enabled: bool) {
    AUTO_HIDE_DOCK.store(enabled, Ordering::SeqCst);
    if !SHELL_ACTIVE.load(Ordering::SeqCst) {
        return;
    }
    apply_active_work_area();
    #[cfg(windows)]
    if !enabled {
        show_dock_topmost();
    } else if is_desktop_covered() {
        hide_dock_window();
    } else {
        show_dock_topmost();
    }
}

#[cfg(windows)]
pub fn is_desktop_covered() -> bool {
    if !SHELL_ACTIVE.load(Ordering::SeqCst) {
        return false;
    }
    unsafe {
        let fg = GetForegroundWindow();
        if fg.0.is_null() {
            return false;
        }
        let fg_val = fg.0 as isize;
        if fg_val == MAIN_HWND.load(Ordering::SeqCst)
            || fg_val == DOCK_HWND.load(Ordering::SeqCst)
            || is_desktop_shell_window(fg)
        {
            return false;
        }
        let mut rc = RECT::default();
        if GetWindowRect(fg, &mut rc).is_ok() {
            let sw = SCREEN_W.load(Ordering::SeqCst).max(1) as i64;
            let sh = SCREEN_H.load(Ordering::SeqCst).max(1) as i64;
            // Clamp to primary monitor (0,0)-(sw,sh) so maximized apps on monitor 2 don't trigger monitor 1 cover.
            let ix_w = (rc.right.min(sw as i32) - rc.left.max(0)).max(0) as i64;
            let ix_h = (rc.bottom.min(sh as i32) - rc.top.max(0)).max(0) as i64;
            if ix_w * ix_h == 0 {
                return false;
            }
            if IsZoomed(fg).as_bool() && ix_w * 100 >= sw * 50 && ix_h * 100 >= sh * 50 {
                return true;
            }
            if (ix_w * ix_h) * 100 >= (sw * sh) * 80 {
                return true;
            }
        }
    }
    false
}

#[cfg(not(windows))]
pub fn is_desktop_covered() -> bool {
    false
}

#[cfg(windows)]
pub fn is_true_fullscreen() -> bool {
    unsafe {
        let fg = GetForegroundWindow();
        if fg.0.is_null() {
            return false;
        }
        let fg_val = fg.0 as isize;
        if fg_val == MAIN_HWND.load(Ordering::SeqCst)
            || fg_val == DOCK_HWND.load(Ordering::SeqCst)
            || is_desktop_shell_window(fg)
            || IsIconic(fg).as_bool()
            || !IsWindowVisible(fg).as_bool()
        {
            return false;
        }
        let mut rc = RECT::default();
        if GetWindowRect(fg, &mut rc).is_ok() {
            let sw = SCREEN_W.load(Ordering::SeqCst);
            let sh = SCREEN_H.load(Ordering::SeqCst);
            return rc.left <= 0 && rc.top <= 0 && rc.right >= sw && rc.bottom >= sh;
        }
    }
    false
}

pub fn activate_shell_mode(app: &AppHandle) {
    let (mut sw, mut sh, mut scale) = (1920i32, 1080i32, 1.0f64);
    if let Some(main_win) = app.get_webview_window("main") {
        if let Ok(Some(mon)) = main_win.primary_monitor() {
            sw = mon.size().width as i32;
            sh = mon.size().height as i32;
            scale = mon.scale_factor();
        }
        #[cfg(windows)]
        if let Ok(h) = main_win.hwnd() {
            MAIN_HWND.store(h.0 as isize, Ordering::SeqCst);
        }
        let _ = main_win.show();
    }

    let dock_win_h = (88.0 * scale).round().clamp(76.0, 145.0) as i32;
    let bar_h = (60.0 * scale).round().clamp(52.0, 100.0) as i32;
    let ws_w = (138.0 * scale).round().clamp(115.0, 220.0) as i32;
    SCREEN_W.store(sw, Ordering::SeqCst);
    SCREEN_H.store(sh, Ordering::SeqCst);
    DOCK_WIN_H.store(dock_win_h, Ordering::SeqCst);
    BAR_H.store(bar_h, Ordering::SeqCst);
    WS_W.store(ws_w, Ordering::SeqCst);

    #[cfg(windows)]
    if let Some(dock_win) = app.get_webview_window("dock") {
        if let Ok(h) = dock_win.hwnd() {
            DOCK_HWND.store(h.0 as isize, Ordering::SeqCst);
        }
        let _ = dock_win.show();
    }

    SHELL_ACTIVE.store(true, Ordering::SeqCst);
    hide_windows_taskbar();

    #[cfg(windows)]
    {
        let mh = MAIN_HWND.load(Ordering::SeqCst);
        let dh = DOCK_HWND.load(Ordering::SeqCst);
        pin_lobby_to_desktop(mh, sw, sh);
        position_dock_window(dh, sw, sh, dock_win_h);
    }
}

pub fn deactivate_shell_mode(app: &AppHandle) {
    SHELL_ACTIVE.store(false, Ordering::SeqCst);
    DOCK_VISIBLE.store(false, Ordering::SeqCst);
    send_lobby_to_bottom();
    show_windows_taskbar();
    restore_windows_work_area();

    if let Some(dock_win) = app.get_webview_window("dock") {
        let _ = dock_win.hide();
    }
    if let Some(main_win) = app.get_webview_window("main") {
        let _ = main_win.hide();
    }
}

pub fn bring_lobby_front(app: &AppHandle) {
    if let Some(main_win) = app.get_webview_window("main") {
        #[cfg(windows)]
        if let Ok(h) = main_win.hwnd() {
            let hwnd = hwnd_from_isize(h.0 as isize);
            unsafe {
                if IsIconic(hwnd).as_bool() {
                    let _ = ShowWindow(hwnd, SW_SHOWNOACTIVATE);
                }
            }
        }
        let _ = main_win.show();
        let _ = main_win.set_focus();
    }
    LOBBY_RAISED.store(true, Ordering::SeqCst);
    #[cfg(windows)]
    if SHELL_ACTIVE.load(Ordering::SeqCst) {
        show_dock_topmost();
    }
}

pub fn start_taskbar_watchdog() {
    #[cfg(windows)]
    std::thread::spawn(|| {
        let mut tick: u32 = 0;
        let mut away_ticks: u32 = 0;
        loop {
            std::thread::sleep(Duration::from_millis(80));
            if !SHELL_ACTIVE.load(Ordering::SeqCst) {
                away_ticks = 0;
                continue;
            }
            tick = tick.wrapping_add(1);

            let sw = SCREEN_W.load(Ordering::SeqCst);
            let sh = SCREEN_H.load(Ordering::SeqCst);
            let dh = DOCK_WIN_H.load(Ordering::SeqCst);

            // Protect against Win + D / Win + M showing bare Windows desktop with hidden taskbar
            unsafe {
                let fg = GetForegroundWindow();
                let mh_val = MAIN_HWND.load(Ordering::SeqCst);
                let dh_val = DOCK_HWND.load(Ordering::SeqCst);
                let main_hwnd = hwnd_from_isize(mh_val);
                let dock_hwnd = hwnd_from_isize(dh_val);

                if is_desktop_shell_window(fg) {
                    let is_topmost = mh_val != 0
                        && ((GetWindowLongW(main_hwnd, GWL_EXSTYLE) as u32 & WS_EX_TOPMOST.0) != 0);
                    let main_bad = mh_val != 0
                        && (!is_topmost
                            || IsIconic(main_hwnd).as_bool()
                            || !IsWindowVisible(main_hwnd).as_bool()
                            || is_window_behind(main_hwnd, fg));
                    if main_bad {
                        raise_lobby_above_desktop();
                    }
                    let dock_bad = dh_val != 0
                        && (!DOCK_VISIBLE.load(Ordering::SeqCst)
                            || !IsWindowVisible(dock_hwnd).as_bool()
                            || IsIconic(dock_hwnd).as_bool()
                            || (mh_val != 0 && is_window_behind(dock_hwnd, main_hwnd)));
                    if dock_bad {
                        show_dock_topmost();
                    }
                } else if mh_val != 0
                    && (IsIconic(main_hwnd).as_bool() || !IsWindowVisible(main_hwnd).as_bool())
                {
                    let _ = ShowWindow(main_hwnd, SW_SHOWNOACTIVATE);
                    send_lobby_to_bottom();
                } else if LOBBY_RAISED.load(Ordering::SeqCst)
                    && !fg.0.is_null()
                    && fg.0 as isize != mh_val
                    && fg.0 as isize != dh_val
                    && !is_system_overlay_window(fg)
                {
                    let owned_by_main = match GetWindow(fg, GW_OWNER) {
                        Ok(owner) => owner.0 as isize == mh_val,
                        Err(_) => false,
                    };
                    if !owned_by_main {
                        send_lobby_to_bottom();
                    }
                }
            }

            // Check primary taskbar visibility & live resolution/DPI changes every ~1.44s (18 * 80ms)
            if tick % 18 == 0 {
                unsafe {
                    let cur_sw = GetSystemMetrics(SM_CXSCREEN);
                    let cur_sh = GetSystemMetrics(SM_CYSCREEN);
                    if cur_sw >= 640 && cur_sh >= 480 && (cur_sw != sw || cur_sh != sh) {
                        let dc = GetDC(HWND::default());
                        let dpi = if !dc.0.is_null() {
                            let val = GetDeviceCaps(dc, LOGPIXELSX);
                            let _ = ReleaseDC(HWND::default(), dc);
                            val
                        } else {
                            96
                        };
                        let scale = (dpi as f64 / 96.0).clamp(1.0, 3.0);
                        let new_dock_h = (88.0 * scale).round().clamp(76.0, 145.0) as i32;
                        let new_bar_h = (60.0 * scale).round().clamp(52.0, 100.0) as i32;
                        let new_ws_w = (138.0 * scale).round().clamp(115.0, 220.0) as i32;
                        SCREEN_W.store(cur_sw, Ordering::SeqCst);
                        SCREEN_H.store(cur_sh, Ordering::SeqCst);
                        DOCK_WIN_H.store(new_dock_h, Ordering::SeqCst);
                        BAR_H.store(new_bar_h, Ordering::SeqCst);
                        WS_W.store(new_ws_w, Ordering::SeqCst);
                        pin_lobby_to_desktop(MAIN_HWND.load(Ordering::SeqCst), cur_sw, cur_sh);
                        position_dock_window(DOCK_HWND.load(Ordering::SeqCst), cur_sw, cur_sh, new_dock_h);
                    }

                    let mut tray_reappeared = false;
                    let w = wide("Shell_TrayWnd");
                    if let Ok(hwnd) = FindWindowW(PCWSTR(w.as_ptr()), PCWSTR::null()) {
                        if !hwnd.0.is_null() && IsWindowVisible(hwnd).as_bool() {
                            let _ = ShowWindow(hwnd, SW_HIDE);
                            tray_reappeared = true;
                        }
                    }
                    if tray_reappeared {
                        apply_active_work_area();
                        if DOCK_VISIBLE.load(Ordering::SeqCst) {
                            show_dock_topmost();
                        }
                    }
                }
            }

            // Smart auto-hide / edge-hover behavior
            let mut pt = POINT::default();
            let got_cursor = unsafe { GetCursorPos(&mut pt).is_ok() };
            let auto_hide = AUTO_HIDE_DOCK.load(Ordering::SeqCst);
            let covered = is_desktop_covered();
            let visible = DOCK_VISIBLE.load(Ordering::SeqCst);

            if auto_hide {
                if !covered {
                    away_ticks = 0;
                    if !visible {
                        show_dock_topmost();
                    }
                } else if got_cursor {
                    if pt.y >= sh - 4 {
                        away_ticks = 0;
                        if !visible {
                            show_dock_topmost();
                        }
                    } else if visible {
                        if pt.y >= sh - dh - 8 {
                            away_ticks = 0;
                        } else if pt.y < sh - dh - 12 {
                            away_ticks = away_ticks.saturating_add(1);
                            if away_ticks >= 4 {
                                away_ticks = 0;
                                hide_dock_window();
                            }
                        }
                    }
                }
            } else {
                // Always-visible dock still hides during true fullscreen video/game
                let fs = is_true_fullscreen();
                if fs && visible {
                    hide_dock_window();
                } else if !fs && !visible {
                    show_dock_topmost();
                }
            }
            let _ = sw;
        }
    });
}

pub fn install_panic_restore_hook() {
    let prev = std::panic::take_hook();
    std::panic::set_hook(Box::new(move |info| {
        SHELL_ACTIVE.store(false, Ordering::SeqCst);
        DOCK_VISIBLE.store(false, Ordering::SeqCst);
        show_windows_taskbar();
        restore_windows_work_area();
        prev(info);
    }));
}
