use base64::{engine::general_purpose::STANDARD as B64, Engine as _};
use serde::Serialize;
use std::sync::{Mutex, OnceLock};

fn thumb_cache() -> &'static Mutex<Option<(String, Option<String>)>> {
    static CACHE: OnceLock<Mutex<Option<(String, Option<String>)>>> = OnceLock::new();
    CACHE.get_or_init(|| Mutex::new(None))
}

#[cfg(windows)]
use windows::{
    Media::Control::{
        GlobalSystemMediaTransportControlsSessionManager,
        GlobalSystemMediaTransportControlsSessionPlaybackStatus,
    },
    Storage::Streams::{Buffer, DataReader, InputStreamOptions},
};

#[derive(Serialize)]
pub struct MediaSessionInfo {
    pub title: String,
    pub artist: String,
    pub playing: bool,
    pub position_sec: u32,
    pub duration_sec: u32,
    pub cover_data_url: Option<String>,
    pub source_app: String,
}

#[cfg(windows)]
fn read_thumbnail_data_url(
    props: &windows::Media::Control::GlobalSystemMediaTransportControlsSessionMediaProperties,
) -> Option<String> {
    let thumb_ref = props.Thumbnail().ok()?;
    let stream = thumb_ref.OpenReadAsync().ok()?.get().ok()?;
    let size = stream.Size().ok()?;
    if size == 0 || size > 4 * 1024 * 1024 {
        return None;
    }
    let buf = Buffer::Create(size as u32).ok()?;
    let filled = stream
        .ReadAsync(&buf, size as u32, InputStreamOptions::None)
        .ok()?
        .get()
        .ok()?;
    let len = filled.Length().ok()?;
    if len == 0 {
        return None;
    }
    let reader = DataReader::FromBuffer(&filled).ok()?;
    let mut bytes = vec![0u8; len as usize];
    reader.ReadBytes(&mut bytes).ok()?;

    let mime = if bytes.starts_with(&[0x89, 0x50, 0x4E, 0x47]) {
        "image/png"
    } else {
        "image/jpeg"
    };
    Some(format!("data:{};base64,{}", mime, B64.encode(bytes)))
}

#[cfg(windows)]
fn is_self_session(source_id: &str, title: &str) -> bool {
    let src = source_id.to_lowercase();
    src.contains("msedgewebview2")
        || src.contains("ba-lobby")
        || src.contains("ba_lobby")
        || title.starts_with("SCHALE")
}

#[cfg(windows)]
fn pick_external_session(
    manager: &windows::Media::Control::GlobalSystemMediaTransportControlsSessionManager,
) -> Option<windows::Media::Control::GlobalSystemMediaTransportControlsSession> {
    let sessions = manager.GetSessions().ok()?;
    let count = sessions.Size().ok()?;
    let mut best_playing = None;
    let mut first_external = None;
    for i in 0..count {
        let s = match sessions.GetAt(i) {
            Ok(v) => v,
            Err(_) => continue,
        };
        let src = s
            .SourceAppUserModelId()
            .ok()
            .map(|v| v.to_string())
            .unwrap_or_default();
        let title = s
            .TryGetMediaPropertiesAsync()
            .ok()
            .and_then(|op| op.get().ok())
            .and_then(|p| p.Title().ok())
            .map(|v| v.to_string())
            .unwrap_or_default();
        if is_self_session(&src, &title) {
            continue;
        }
        if src.to_lowercase().contains("spotify") {
            return Some(s);
        }
        let playing = s
            .GetPlaybackInfo()
            .ok()
            .and_then(|pi| pi.PlaybackStatus().ok())
            .map(|st| st == GlobalSystemMediaTransportControlsSessionPlaybackStatus::Playing)
            .unwrap_or(false);
        if playing && best_playing.is_none() {
            best_playing = Some(s);
        } else if first_external.is_none() {
            first_external = Some(s);
        }
    }
    best_playing.or(first_external)
}

#[tauri::command]
pub async fn get_media_session() -> Option<MediaSessionInfo> {
    tauri::async_runtime::spawn_blocking(|| {
        #[cfg(windows)]
        {
            let manager = GlobalSystemMediaTransportControlsSessionManager::RequestAsync()
                .ok()?
                .get()
                .ok()?;
            let session = pick_external_session(&manager)?;
            let props = session.TryGetMediaPropertiesAsync().ok()?.get().ok()?;
            let title = props.Title().ok()?.to_string();
            if title.trim().is_empty() || title.starts_with("SCHALE") {
                return None;
            }
            let artist = props
                .Artist()
                .ok()
                .map(|a| a.to_string())
                .unwrap_or_default();
            let source_app = session
                .SourceAppUserModelId()
                .ok()
                .map(|s| s.to_string())
                .unwrap_or_default();
            if is_self_session(&source_app, &title) {
                return None;
            }
            let playing = session
                .GetPlaybackInfo()
                .ok()
                .and_then(|pi| pi.PlaybackStatus().ok())
                .map(|st| st == GlobalSystemMediaTransportControlsSessionPlaybackStatus::Playing)
                .unwrap_or(false);

            let (position_sec, duration_sec) = session
                .GetTimelineProperties()
                .ok()
                .map(|tl| {
                    let pos = tl.Position().ok().map(|t| (t.Duration / 10_000_000).max(0) as u32).unwrap_or(0);
                    let end = tl.EndTime().ok().map(|t| (t.Duration / 10_000_000).max(0) as u32).unwrap_or(0);
                    (pos, end)
                })
                .unwrap_or((0, 0));

            let key = format!("{}||{}", title, artist);
            let cached_thumb = thumb_cache().lock().ok().and_then(|g| {
                g.as_ref().and_then(|(k, v)| if k == &key { Some(v.clone()) } else { None })
            });
            let cover_data_url = match cached_thumb {
                Some(hit) => hit,
                None => {
                    let fresh = read_thumbnail_data_url(&props);
                    if let Ok(mut g) = thumb_cache().lock() {
                        *g = Some((key, fresh.clone()));
                    }
                    fresh
                }
            };

            return Some(MediaSessionInfo {
                title,
                artist,
                playing,
                position_sec,
                duration_sec,
                cover_data_url,
                source_app,
            });
        }
        #[cfg(not(windows))]
        None
    })
    .await
    .ok()?
}

#[tauri::command]
pub fn media_control(action: String) -> Result<(), String> {
    #[cfg(windows)]
    {
        let manager = GlobalSystemMediaTransportControlsSessionManager::RequestAsync()
            .map_err(|e| e.to_string())?
            .get()
            .map_err(|e| e.to_string())?;
        let session = pick_external_session(&manager)
            .ok_or_else(|| "No external media session".to_string())?;
        match action.as_str() {
            "play_pause" => {
                let _ = session.TryTogglePlayPauseAsync();
            }
            "next" => {
                let _ = session.TrySkipNextAsync();
            }
            "prev" => {
                let _ = session.TrySkipPreviousAsync();
            }
            _ => return Err("Unknown media action".into()),
        }
        return Ok(());
    }
    #[cfg(not(windows))]
    {
        let _ = action;
        Ok(())
    }
}
