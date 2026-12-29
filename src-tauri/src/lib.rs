mod icons;
mod media;
mod shell;
mod win_ops;

use serde::Serialize;
use tauri::menu::{Menu, MenuItem};
use tauri::tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent};
use tauri::{AppHandle, Emitter, Manager};
use tauri_plugin_global_shortcut::{Code, GlobalShortcutExt, Modifiers, Shortcut, ShortcutState};

#[derive(Serialize, Clone)]
struct OpenModalPayload {
    modal: String,
    folder_id: Option<String>,
}

fn toggle_shell(app: &AppHandle) {
    if shell::is_shell_active() {
        shell::deactivate_shell_mode(app);
    } else {
        shell::activate_shell_mode(app);
    }
}

#[tauri::command]
fn hide_to_tray(app: AppHandle) {
    shell::deactivate_shell_mode(&app);
}

#[tauri::command]
fn show_desktop_lobby(app: AppHandle) {
    shell::bring_lobby_front(&app);
    if let Some(main_win) = app.get_webview_window("main") {
        let _ = main_win.emit("lobby-resume", ());
    }
}

#[tauri::command]
fn open_lobby_modal(app: AppHandle, modal: String, folder_id: Option<String>) {
    shell::bring_lobby_front(&app);
    if let Some(main_win) = app.get_webview_window("main") {
        let _ = main_win.emit("lobby-resume", ());
        let _ = main_win.emit("open-modal", OpenModalPayload { modal, folder_id });
    }
}

#[tauri::command]
fn sync_dock_state(app: AppHandle) {
    if let Some(dock_win) = app.get_webview_window("dock") {
        let _ = dock_win.emit("dock-sync", ());
    }
}

#[tauri::command]
fn send_lobby_bottom() {
    shell::send_lobby_to_bottom();
}

#[tauri::command]
fn get_auto_hide_dock() -> bool {
    shell::get_auto_hide_dock()
}

#[tauri::command]
fn set_auto_hide_dock(app: AppHandle, enabled: bool) {
    shell::set_auto_hide_dock(&app, enabled);
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    if !shell::acquire_single_instance_lock() {
        return;
    }
    shell::install_panic_restore_hook();

    let app = tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(
            tauri_plugin_global_shortcut::Builder::new()
                .with_handler(|app, shortcut, event| {
                    if event.state() == ShortcutState::Pressed {
                        if shortcut.matches(Modifiers::ALT, Code::Space) {
                            if !shell::is_shell_active() {
                                shell::activate_shell_mode(app);
                            } else {
                                shell::bring_lobby_front(app);
                            }
                            if let Some(main_win) = app.get_webview_window("main") {
                                let _ = main_win.emit("lobby-resume", ());
                                let _ = main_win.emit(
                                    "open-modal",
                                    OpenModalPayload {
                                        modal: "spotlight".to_string(),
                                        folder_id: None,
                                    },
                                );
                            }
                        } else {
                            toggle_shell(app);
                        }
                    }
                })
                .build(),
        )
        .setup(|app| {
            let show_i = MenuItem::with_id(app, "show", "Aktifkan BA Lobby + Dock", true, None::<&str>)?;
            let hide_i = MenuItem::with_id(app, "hide", "Kembali ke Windows Normal", true, None::<&str>)?;
            let quit_i = MenuItem::with_id(app, "quit", "Keluar (Pulihkan Taskbar)", true, None::<&str>)?;
            let menu = Menu::with_items(app, &[&show_i, &hide_i, &quit_i])?;

            let mut tray_builder = TrayIconBuilder::new()
                .tooltip("SCHALE — Blue Archive Lobby (Ctrl+Alt+B)")
                .menu(&menu)
                .on_menu_event(|app, event| match event.id.as_ref() {
                    "show" => shell::activate_shell_mode(app),
                    "hide" => shell::deactivate_shell_mode(app),
                    "quit" => {
                        shell::deactivate_shell_mode(app);
                        app.exit(0);
                    }
                    _ => {}
                })
                .on_tray_icon_event(|tray, event| {
                    if let TrayIconEvent::Click {
                        button: MouseButton::Left,
                        button_state: MouseButtonState::Up,
                        ..
                    } = event
                    {
                        toggle_shell(tray.app_handle());
                    }
                });

            if let Some(icon) = app.default_window_icon() {
                tray_builder = tray_builder.icon(icon.clone());
            }
            let _ = tray_builder.build(app)?;

            let shortcut = Shortcut::new(Some(Modifiers::CONTROL | Modifiers::ALT), Code::KeyB);
            let _ = app.global_shortcut().register(shortcut);
            let spotlight_shortcut = Shortcut::new(Some(Modifiers::ALT), Code::Space);
            if let Err(e) = app.global_shortcut().register(spotlight_shortcut) {
                eprintln!("Alt+Space shortcut unavailable: {}", e);
            }

            shell::activate_shell_mode(app.handle());
            shell::start_taskbar_watchdog();

            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            hide_to_tray,
            show_desktop_lobby,
            open_lobby_modal,
            sync_dock_state,
            send_lobby_bottom,
            get_auto_hide_dock,
            set_auto_hide_dock,
            icons::get_exe_icon,
            win_ops::launch_exe,
            win_ops::list_running_windows,
            win_ops::focus_window,
            win_ops::toggle_window,
            win_ops::close_window,
            win_ops::kill_process,
            win_ops::get_net_mode,
            win_ops::get_system_stats,
            win_ops::get_audio_state,
            win_ops::set_master_volume,
            win_ops::set_master_mute,
            win_ops::list_start_apps,
            win_ops::load_config,
            win_ops::save_config,
            win_ops::get_run_at_startup,
            win_ops::set_run_at_startup,
            win_ops::get_hardware_brightness,
            win_ops::set_hardware_brightness,
            win_ops::list_quick_files,
            win_ops::list_background_apps,
            win_ops::l2d_cache_list,
            win_ops::l2d_cache_read,
            win_ops::l2d_cache_write,
            win_ops::l2d_cache_delete,
            win_ops::read_audio_data_url,
            win_ops::write_text_file,
            win_ops::read_text_file,
            win_ops::open_system_action,
            media::get_media_session,
            media::media_control,
        ])
        .build(tauri::generate_context!())
        .expect("error while building BA-Lobby");

    app.run(|app_handle, event| {
        if let tauri::RunEvent::Exit = event {
            shell::deactivate_shell_mode(app_handle);
        }
    });
}
