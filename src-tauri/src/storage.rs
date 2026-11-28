//! Persistent storage: JSON config file + SQLite for screen time.

use anyhow::Result;
use serde::{Deserialize, Serialize};
use serde_json::Value;
use std::path::PathBuf;
use tauri::{Manager, Runtime};

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DockConfig {
    pub dock_edge: String,       // "top" | "bottom"
    pub dock_size: String,       // "small" | "medium" | "large"
    pub theme: String,           // "black" | "white" | "midnight" | "ios-glass" | "liquid-glass"
    pub taskbar_mode: String,    // "unchanged" | "autohide" | "hidden"
    pub launch_at_startup: bool,
    pub accent_color: String,    // CSS hex e.g. "#0A84FF"
    pub fullscreen_autohide: bool,
    pub floating_pill: bool,
}

impl Default for DockConfig {
    fn default() -> Self {
        DockConfig {
            dock_edge: "bottom".into(),
            dock_size: "medium".into(),
            theme: "midnight".into(),
            taskbar_mode: "autohide".into(),
            launch_at_startup: false,
            accent_color: "#0A84FF".into(),
            fullscreen_autohide: true,
            floating_pill: false,
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize, Default)]
#[serde(rename_all = "camelCase")]
pub struct WidgetLayout {
    /// Ordered list of widget instance descriptors.
    pub items: Vec<WidgetItem>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct WidgetItem {
    pub id: String,          // e.g. "clock-digital"
    pub instance_id: String, // uuid
    pub position: String,    // "left" | "center" | "right"
    pub size: String,        // "icon" | "small" | "wide"
    pub settings: Value,
}

fn app_data_dir<R: Runtime>(app: &tauri::AppHandle<R>) -> PathBuf {
    app.path()
        .app_data_dir()
        .unwrap_or_else(|_| PathBuf::from("."))
}

pub fn init<R: Runtime>(app: &tauri::AppHandle<R>) -> Result<()> {
    let dir = app_data_dir(app);
    std::fs::create_dir_all(&dir)?;

    let db_path = dir.join("screentime.db");
    crate::screentime::init_db(&db_path)?;

    // Seed default config if missing.
    let cfg_path = dir.join("config.json");
    if !cfg_path.exists() {
        let default = DockConfig::default();
        std::fs::write(&cfg_path, serde_json::to_string_pretty(&default)?)?;
    }

    // Seed default layout if missing.
    let layout_path = dir.join("layout.json");
    if !layout_path.exists() {
        let default_layout = default_widget_layout();
        std::fs::write(&layout_path, serde_json::to_string_pretty(&default_layout)?)?;
    }

    Ok(())
}

pub fn load_config<R: Runtime>(app: &tauri::AppHandle<R>) -> DockConfig {
    let path = app_data_dir(app).join("config.json");
    std::fs::read_to_string(&path)
        .ok()
        .and_then(|s| serde_json::from_str(&s).ok())
        .unwrap_or_default()
}

pub fn save_config<R: Runtime>(app: &tauri::AppHandle<R>, cfg: &DockConfig) -> Result<()> {
    let path = app_data_dir(app).join("config.json");
    std::fs::write(path, serde_json::to_string_pretty(cfg)?)?;
    Ok(())
}

pub fn load_layout<R: Runtime>(app: &tauri::AppHandle<R>) -> WidgetLayout {
    let path = app_data_dir(app).join("layout.json");
    std::fs::read_to_string(&path)
        .ok()
        .and_then(|s| serde_json::from_str(&s).ok())
        .unwrap_or_default()
}

pub fn save_layout<R: Runtime>(app: &tauri::AppHandle<R>, layout: &WidgetLayout) -> Result<()> {
    let path = app_data_dir(app).join("layout.json");
    std::fs::write(path, serde_json::to_string_pretty(layout)?)?;
    Ok(())
}

fn default_widget_layout() -> WidgetLayout {
    use serde_json::json;
    WidgetLayout {
        items: vec![
            WidgetItem {
                id: "clock-digital".into(),
                instance_id: "clock-1".into(),
                position: "right".into(),
                size: "small".into(),
                settings: json!({"show_seconds": true, "show_date": true}),
            },
            WidgetItem {
                id: "cpu-ram".into(),
                instance_id: "cpu-1".into(),
                position: "right".into(),
                size: "small".into(),
                settings: json!({}),
            },
            WidgetItem {
                id: "weather".into(),
                instance_id: "weather-1".into(),
                position: "right".into(),
                size: "small".into(),
                settings: json!({"city": "auto", "units": "celsius"}),
            },
            WidgetItem {
                id: "media".into(),
                instance_id: "media-1".into(),
                position: "center".into(),
                size: "wide".into(),
                settings: json!({}),
            },
        ],
    }
}
