//! Tauri IPC commands exposed to the frontend.

use crate::{apps, media, screentime, storage, system, taskbar};
use tauri::{command, AppHandle, Runtime};

// ── Config ────────────────────────────────────────────────────────────────────

#[command]
pub async fn get_config<R: Runtime>(app: AppHandle<R>) -> Result<storage::DockConfig, String> {
    Ok(storage::load_config(&app))
}

#[command]
pub async fn set_config<R: Runtime>(
    app: AppHandle<R>,
    config: storage::DockConfig,
) -> Result<(), String> {
    storage::save_config(&app, &config).map_err(|e| e.to_string())
}

#[command]
pub async fn get_widgets_layout<R: Runtime>(
    app: AppHandle<R>,
) -> Result<storage::WidgetLayout, String> {
    Ok(storage::load_layout(&app))
}

#[command]
pub async fn set_widgets_layout<R: Runtime>(
    app: AppHandle<R>,
    layout: storage::WidgetLayout,
) -> Result<(), String> {
    storage::save_layout(&app, &layout).map_err(|e| e.to_string())
}

// ── Apps ──────────────────────────────────────────────────────────────────────

#[command]
pub async fn list_running_apps() -> Result<Vec<apps::AppWindow>, String> {
    Ok(apps::enumerate_windows())
}

#[command]
pub async fn launch_app(exe_path: String) -> Result<(), String> {
    #[cfg(target_os = "windows")]
    {
        std::process::Command::new(&exe_path)
            .spawn()
            .map_err(|e| e.to_string())?;
    }
    Ok(())
}

#[command]
pub async fn focus_window(hwnd: isize) -> Result<(), String> {
    #[cfg(target_os = "windows")]
    {
        use windows::Win32::{
            Foundation::HWND,
            UI::WindowsAndMessaging::{SetForegroundWindow, ShowWindow, SW_RESTORE, IsIconic},
        };
        unsafe {
            let h = HWND(hwnd as *mut std::ffi::c_void);
            if IsIconic(h).as_bool() {
                let _ = ShowWindow(h, SW_RESTORE);
            }
            let _ = SetForegroundWindow(h);
        }
    }
    Ok(())
}

#[command]
pub async fn close_window(hwnd: isize) -> Result<(), String> {
    #[cfg(target_os = "windows")]
    {
        use windows::Win32::{
            Foundation::{HWND, LPARAM, WPARAM},
            UI::WindowsAndMessaging::{PostMessageW, WM_CLOSE},
        };
        unsafe {
            let _ = PostMessageW(
                HWND(hwnd as *mut std::ffi::c_void),
                WM_CLOSE,
                WPARAM(0),
                LPARAM(0),
            );
        }
    }
    Ok(())
}

#[command]
pub async fn pin_app(_exe_path: String) -> Result<(), String> {
    Ok(())
}

#[command]
pub async fn unpin_app(_exe_path: String) -> Result<(), String> {
    Ok(())
}

// ── System ────────────────────────────────────────────────────────────────────

#[command]
pub async fn get_system_snapshot() -> Result<system::SystemSnapshot, String> {
    // Returns the last emitted snapshot; the real data is pushed via events.
    // This command is for initial hydration.
    Ok(system::SystemSnapshot {
        cpu_percent: 0.0,
        ram_used_gb: 0.0,
        ram_total_gb: 0.0,
        net_recv_kbps: 0.0,
        net_send_kbps: 0.0,
        cpu_temp_c: None,
        battery_percent: None,
        battery_charging: None,
        cpu_history: vec![],
        net_history: vec![],
    })
}

// ── Media ─────────────────────────────────────────────────────────────────────

#[command]
pub async fn get_media_session() -> Result<media::MediaSession, String> {
    media::get_current_session().await.map_err(|e| e.to_string())
}

#[command]
pub async fn media_play_pause() -> Result<(), String> {
    media::play_pause().await.map_err(|e| e.to_string())
}

#[command]
pub async fn media_next() -> Result<(), String> {
    media::next_track().await.map_err(|e| e.to_string())
}

#[command]
pub async fn media_prev() -> Result<(), String> {
    media::prev_track().await.map_err(|e| e.to_string())
}

// ── Audio ─────────────────────────────────────────────────────────────────────

#[command]
pub async fn set_volume(_level: f32) -> Result<(), String> {
    Ok(())
}

#[command]
pub async fn get_volume() -> Result<f32, String> {
    Ok(50.0)
}

// ── Dock ──────────────────────────────────────────────────────────────────────

#[command]
pub async fn set_dock_edge<R: Runtime>(
    app: AppHandle<R>,
    edge: String, // "top" | "bottom"
) -> Result<(), String> {
    let mut cfg = storage::load_config(&app);
    cfg.dock_edge = edge;
    storage::save_config(&app, &cfg).map_err(|e| e.to_string())?;
    #[cfg(target_os = "windows")]
    {
        
        
        // Re-position is handled by the frontend requesting a restart or the
        // appbar module listening to config changes.
    }
    Ok(())
}

#[command]
pub async fn set_theme<R: Runtime>(app: AppHandle<R>, theme: String) -> Result<(), String> {
    let mut cfg = storage::load_config(&app);
    cfg.theme = theme;
    storage::save_config(&app, &cfg).map_err(|e| e.to_string())
}

#[command]
pub async fn set_dock_size<R: Runtime>(app: AppHandle<R>, size: String) -> Result<(), String> {
    let mut cfg = storage::load_config(&app);
    cfg.dock_size = size;
    storage::save_config(&app, &cfg).map_err(|e| e.to_string())
}

// ── Screen time ───────────────────────────────────────────────────────────────

#[command]
pub async fn get_screentime_today() -> Result<Vec<screentime::AppUsageEntry>, String> {
    Ok(screentime::get_today_summary())
}

#[command]
pub async fn get_screentime_history() -> Result<Vec<screentime::HourlyEntry>, String> {
    Ok(screentime::get_hourly_today())
}

// ── Weather ───────────────────────────────────────────────────────────────────

#[derive(serde::Serialize, serde::Deserialize, Debug, Clone)]
#[serde(rename_all = "camelCase")]
pub struct WeatherData {
    pub temperature_c: f32,
    pub condition: String,
    pub condition_code: i32,
    pub wind_kmh: f32,
    pub humidity_pct: i32,
    pub hourly: Vec<HourlyWeather>,
    pub daily: Vec<DailyWeather>,
}

#[derive(serde::Serialize, serde::Deserialize, Debug, Clone)]
#[serde(rename_all = "camelCase")]
pub struct HourlyWeather {
    pub time: String,
    pub temp_c: f32,
    pub code: i32,
}

#[derive(serde::Serialize, serde::Deserialize, Debug, Clone)]
#[serde(rename_all = "camelCase")]
pub struct DailyWeather {
    pub date: String,
    pub max_c: f32,
    pub min_c: f32,
    pub code: i32,
}

#[command]
pub async fn get_weather(lat: f64, lon: f64) -> Result<WeatherData, String> {
    fetch_weather(lat, lon).await.map_err(|e| e.to_string())
}

async fn fetch_weather(lat: f64, lon: f64) -> anyhow::Result<WeatherData> {
    let url = format!(
        "https://api.open-meteo.com/v1/forecast\
         ?latitude={lat}&longitude={lon}\
         &current=temperature_2m,weathercode,windspeed_10m,relativehumidity_2m\
         &hourly=temperature_2m,weathercode\
         &daily=temperature_2m_max,temperature_2m_min,weathercode\
         &timezone=auto&forecast_days=5"
    );
    let resp: serde_json::Value = reqwest::get(&url).await?.json().await?;
    let cur = &resp["current"];
    Ok(WeatherData {
        temperature_c: cur["temperature_2m"].as_f64().unwrap_or(0.0) as f32,
        condition: wmo_to_condition(cur["weathercode"].as_i64().unwrap_or(0) as i32),
        condition_code: cur["weathercode"].as_i64().unwrap_or(0) as i32,
        wind_kmh: cur["windspeed_10m"].as_f64().unwrap_or(0.0) as f32,
        humidity_pct: cur["relativehumidity_2m"].as_i64().unwrap_or(0) as i32,
        hourly: parse_hourly(&resp),
        daily: parse_daily(&resp),
    })
}

fn parse_hourly(v: &serde_json::Value) -> Vec<HourlyWeather> {
    let times = v["hourly"]["time"].as_array().cloned().unwrap_or_default();
    let temps = v["hourly"]["temperature_2m"].as_array().cloned().unwrap_or_default();
    let codes = v["hourly"]["weathercode"].as_array().cloned().unwrap_or_default();
    times
        .iter()
        .zip(temps.iter())
        .zip(codes.iter())
        .take(24)
        .map(|((t, temp), code)| HourlyWeather {
            time: t.as_str().unwrap_or("").to_string(),
            temp_c: temp.as_f64().unwrap_or(0.0) as f32,
            code: code.as_i64().unwrap_or(0) as i32,
        })
        .collect()
}

fn parse_daily(v: &serde_json::Value) -> Vec<DailyWeather> {
    let dates = v["daily"]["time"].as_array().cloned().unwrap_or_default();
    let maxs = v["daily"]["temperature_2m_max"].as_array().cloned().unwrap_or_default();
    let mins = v["daily"]["temperature_2m_min"].as_array().cloned().unwrap_or_default();
    let codes = v["daily"]["weathercode"].as_array().cloned().unwrap_or_default();
    dates
        .iter()
        .zip(maxs.iter())
        .zip(mins.iter())
        .zip(codes.iter())
        .map(|(((d, max), min), code)| DailyWeather {
            date: d.as_str().unwrap_or("").to_string(),
            max_c: max.as_f64().unwrap_or(0.0) as f32,
            min_c: min.as_f64().unwrap_or(0.0) as f32,
            code: code.as_i64().unwrap_or(0) as i32,
        })
        .collect()
}

/// WMO weather code → human-readable label.
fn wmo_to_condition(code: i32) -> String {
    match code {
        0 => "Clear sky",
        1 => "Mainly clear",
        2 => "Partly cloudy",
        3 => "Overcast",
        45 | 48 => "Foggy",
        51 | 53 | 55 => "Drizzle",
        61 | 63 | 65 => "Rain",
        71 | 73 | 75 => "Snow",
        80 | 81 | 82 => "Rain showers",
        95 => "Thunderstorm",
        96 | 99 => "Thunderstorm w/ hail",
        _ => "Unknown",
    }
    .into()
}

// ── Taskbar ───────────────────────────────────────────────────────────────────

#[command]
pub async fn set_taskbar_visibility(mode: String) -> Result<(), String> {
    let m = match mode.as_str() {
        "autohide" => taskbar::TaskbarMode::AutoHide,
        "hidden" => taskbar::TaskbarMode::Hidden,
        _ => taskbar::TaskbarMode::Unchanged,
    };
    taskbar::apply_mode(m).map_err(|e| e.to_string())
}

#[command]
pub async fn restore_taskbar() -> Result<(), String> {
    taskbar::restore().map_err(|e| e.to_string())
}
