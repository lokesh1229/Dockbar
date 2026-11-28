//! Screen time tracker – polls foreground window once per second.

use anyhow::Result;
use chrono::{Local, Timelike};
use rusqlite::{params, Connection};
use serde::{Deserialize, Serialize};
use std::sync::Mutex;
use tauri::Runtime;

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AppUsageEntry {
    pub app_name: String,
    pub exe_path: String,
    pub total_seconds: i64,
    pub date: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct HourlyEntry {
    pub hour: u8,
    pub seconds: i64,
}

static DB: Mutex<Option<Connection>> = Mutex::new(None);

pub fn init_db(db_path: &std::path::Path) -> Result<()> {
    let conn = Connection::open(db_path)?;
    conn.execute_batch(
        "CREATE TABLE IF NOT EXISTS screen_time (
             id        INTEGER PRIMARY KEY AUTOINCREMENT,
             date      TEXT NOT NULL,
             hour      INTEGER NOT NULL,
             app_name  TEXT NOT NULL,
             exe_path  TEXT NOT NULL,
             seconds   INTEGER NOT NULL DEFAULT 0
         );
         CREATE UNIQUE INDEX IF NOT EXISTS idx_st_uniq
             ON screen_time(date, hour, exe_path);",
    )?;
    *DB.lock().unwrap() = Some(conn);
    Ok(())
}

pub async fn start_tracker<R: Runtime>(app: tauri::AppHandle<R>) {
    tauri::async_runtime::spawn_blocking(move || {
        tracker_loop(app);
    });
}

fn tracker_loop<R: Runtime>(_app: tauri::AppHandle<R>) {
    loop {
        std::thread::sleep(std::time::Duration::from_secs(1));

        let (exe, _title) = get_foreground_app();
        if exe.is_empty() { continue; }

        let now = Local::now();
        let date = now.date_naive().to_string();
        let hour = now.hour() as u8;
        let app_name = derive_app_name(&exe);

        if let Ok(guard) = DB.lock() {
            if let Some(conn) = guard.as_ref() {
                let _ = conn.execute(
                    "INSERT INTO screen_time(date, hour, app_name, exe_path, seconds)
                     VALUES (?1,?2,?3,?4,1)
                     ON CONFLICT(date,hour,exe_path)
                     DO UPDATE SET seconds = seconds + 1",
                    params![date, hour, app_name, exe],
                );
            }
        }
    }
}

pub fn get_today_summary() -> Vec<AppUsageEntry> {
    let today = Local::now().date_naive().to_string();
    let guard = DB.lock().unwrap();
    let conn = match guard.as_ref() { Some(c) => c, None => return vec![] };
    let mut stmt = conn.prepare(
        "SELECT app_name, exe_path, SUM(seconds)
         FROM screen_time WHERE date=?1
         GROUP BY exe_path ORDER BY SUM(seconds) DESC LIMIT 20",
    ).unwrap();
    stmt.query_map(params![today], |row| {
        Ok(AppUsageEntry {
            app_name: row.get(0)?,
            exe_path: row.get(1)?,
            total_seconds: row.get(2)?,
            date: today.clone(),
        })
    })
    .unwrap()
    .filter_map(|r| r.ok())
    .collect()
}

pub fn get_hourly_today() -> Vec<HourlyEntry> {
    let today = Local::now().date_naive().to_string();
    let guard = DB.lock().unwrap();
    let conn = match guard.as_ref() { Some(c) => c, None => return vec![] };
    let mut stmt = conn.prepare(
        "SELECT hour, SUM(seconds) FROM screen_time
         WHERE date=?1 GROUP BY hour ORDER BY hour",
    ).unwrap();
    stmt.query_map(params![today], |row| {
        Ok(HourlyEntry {
            hour: row.get::<_, i64>(0)? as u8,
            seconds: row.get(1)?,
        })
    })
    .unwrap()
    .filter_map(|r| r.ok())
    .collect()
}

fn get_foreground_app() -> (String, String) {
    #[cfg(target_os = "windows")]
    unsafe {
        use windows::{
            core::PWSTR,
            Win32::{
                Foundation::HWND,
                UI::WindowsAndMessaging::{
                    GetForegroundWindow, GetWindowTextW, GetWindowThreadProcessId,
                },
                System::Threading::{
                    OpenProcess, QueryFullProcessImageNameW,
                    PROCESS_NAME_WIN32, PROCESS_QUERY_LIMITED_INFORMATION,
                },
            },
        };
        let hwnd: HWND = GetForegroundWindow();
        if hwnd.0.is_null() { return (String::new(), String::new()); }

        let mut title_buf = [0u16; 256];
        let title_len = GetWindowTextW(hwnd, &mut title_buf);
        let title = String::from_utf16_lossy(&title_buf[..title_len as usize]);

        let mut pid = 0u32;
        GetWindowThreadProcessId(hwnd, Some(&mut pid));
        if pid == 0 { return (String::new(), title); }

        let hproc = match OpenProcess(PROCESS_QUERY_LIMITED_INFORMATION, false, pid) {
            Ok(h) => h,
            Err(_) => return (String::new(), title),
        };
        let mut buf = [0u16; 1024];
        let mut len = buf.len() as u32;
        if QueryFullProcessImageNameW(hproc, PROCESS_NAME_WIN32, PWSTR(buf.as_mut_ptr()), &mut len).is_ok() {
            let path = String::from_utf16_lossy(&buf[..len as usize]).to_string();
            return (path, title);
        }
        (String::new(), title)
    }
    #[cfg(not(target_os = "windows"))]
    (String::new(), String::new())
}

fn derive_app_name(exe_path: &str) -> String {
    std::path::Path::new(exe_path)
        .file_stem()
        .and_then(|s| s.to_str())
        .unwrap_or("Unknown")
        .to_string()
}
