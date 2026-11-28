//! Windows Global System Media Transport Controls integration.
//! Uses windows-rs WinRT async via windows::core::IAsyncOperation.

use anyhow::Result;
use serde::{Deserialize, Serialize};
use tauri::{Emitter, Runtime};

#[derive(Debug, Clone, Serialize, Deserialize, Default)]
#[serde(rename_all = "camelCase")]
pub struct MediaSession {
    pub title: String,
    pub artist: String,
    pub album: String,
    pub art_b64: String,
    pub is_playing: bool,
    pub position_secs: f64,
    pub duration_secs: f64,
    pub source_app: String,
}

pub async fn start_session_watcher<R: Runtime>(app: tauri::AppHandle<R>) {
    loop {
        let session = get_current_session().await.unwrap_or_default();
        let _ = app.emit("media:updated", &session);
        tokio::time::sleep(std::time::Duration::from_secs(2)).await;
    }
}

pub async fn get_current_session() -> Result<MediaSession> {
    #[cfg(target_os = "windows")]
    {
        // Run the synchronous WinRT call on a blocking thread so it doesn't
        // block the async executor.
        let result = tauri::async_runtime::spawn_blocking(get_session_sync).await??;
        return Ok(result);
    }
    #[cfg(not(target_os = "windows"))]
    Ok(MediaSession::default())
}

#[cfg(target_os = "windows")]
fn get_session_sync() -> Result<MediaSession> {
    use windows::{
        Media::Control::{
            GlobalSystemMediaTransportControlsSessionManager as Manager,
            GlobalSystemMediaTransportControlsSessionPlaybackStatus as Status,
        },
    };

    // WinRT async via .get() — blocks the calling (blocking) thread.
    let manager = Manager::RequestAsync()?.get()?;
    let session = match manager.GetCurrentSession() {
        Ok(s) => s,
        Err(_) => return Ok(MediaSession::default()),
    };

    let props = session.TryGetMediaPropertiesAsync()?.get()?;
    let title  = props.Title().map(|s| s.to_string()).unwrap_or_default();
    let artist = props.Artist().map(|s| s.to_string()).unwrap_or_default();
    let album  = props.AlbumTitle().map(|s| s.to_string()).unwrap_or_default();

    let playback  = session.GetPlaybackInfo()?;
    let status    = playback.PlaybackStatus()?;
    let is_playing = status == Status::Playing;

    let timeline = session.GetTimelineProperties()?;
    let position_secs = ts_to_secs(timeline.Position()?);
    let duration_secs = ts_to_secs(timeline.EndTime()?);

    let source_app = session.SourceAppUserModelId()
        .map(|s| s.to_string())
        .unwrap_or_default();

    Ok(MediaSession {
        title, artist, album,
        art_b64: String::new(),
        is_playing,
        position_secs,
        duration_secs,
        source_app,
    })
}

pub async fn play_pause() -> Result<()> {
    #[cfg(target_os = "windows")]
    tauri::async_runtime::spawn_blocking(|| -> Result<()> {
        use windows::Media::Control::GlobalSystemMediaTransportControlsSessionManager as Manager;
        let manager = Manager::RequestAsync()?.get()?;
        let session = manager.GetCurrentSession()?;
        session.TryTogglePlayPauseAsync()?.get()?;
        Ok(())
    }).await??;
    Ok(())
}

pub async fn next_track() -> Result<()> {
    #[cfg(target_os = "windows")]
    tauri::async_runtime::spawn_blocking(|| -> Result<()> {
        use windows::Media::Control::GlobalSystemMediaTransportControlsSessionManager as Manager;
        let manager = Manager::RequestAsync()?.get()?;
        let session = manager.GetCurrentSession()?;
        session.TrySkipNextAsync()?.get()?;
        Ok(())
    }).await??;
    Ok(())
}

pub async fn prev_track() -> Result<()> {
    #[cfg(target_os = "windows")]
    tauri::async_runtime::spawn_blocking(|| -> Result<()> {
        use windows::Media::Control::GlobalSystemMediaTransportControlsSessionManager as Manager;
        let manager = Manager::RequestAsync()?.get()?;
        let session = manager.GetCurrentSession()?;
        session.TrySkipPreviousAsync()?.get()?;
        Ok(())
    }).await??;
    Ok(())
}

#[cfg(target_os = "windows")]
fn ts_to_secs(ts: windows::Foundation::TimeSpan) -> f64 {
    ts.Duration as f64 / 10_000_000.0
}
