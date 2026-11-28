//! Running-window enumeration and shell-hook monitoring.

use serde::{Deserialize, Serialize};
use std::sync::Mutex;
use tauri::{Emitter, Runtime};

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AppWindow {
    pub hwnd: isize,
    pub title: String,
    pub exe_path: String,
    pub is_focused: bool,
    pub is_minimised: bool,
    pub is_flashing: bool,
    pub icon_b64: String,
}

pub fn start_shell_hook<R: Runtime>(app: &tauri::AppHandle<R>) {
    let handle = app.clone();
    tokio::spawn(async move {
        loop {
            let windows = enumerate_windows();
            let _ = handle.emit("apps:updated", &windows);
            tokio::time::sleep(std::time::Duration::from_secs(2)).await;
        }
    });
}

pub fn enumerate_windows() -> Vec<AppWindow> {
    #[cfg(target_os = "windows")]
    {
        use windows::Win32::{
            Foundation::{BOOL, HWND, LPARAM},
            UI::WindowsAndMessaging::EnumWindows,
        };

        static RESULTS: Mutex<Vec<AppWindow>> = Mutex::new(Vec::new());

        // Clear before enumeration
        if let Ok(mut g) = RESULTS.lock() { g.clear(); }

        unsafe extern "system" fn callback(hwnd: HWND, _: LPARAM) -> BOOL {
            use windows::Win32::{
                Foundation::BOOL,
                Graphics::Dwm::{DwmGetWindowAttribute, DWMWA_CLOAKED},
                UI::WindowsAndMessaging::{
                    GetWindowTextW, GetWindowThreadProcessId, IsIconic, IsWindowVisible,
                },
                System::Threading::{
                    OpenProcess, QueryFullProcessImageNameW,
                    PROCESS_NAME_WIN32, PROCESS_QUERY_LIMITED_INFORMATION,
                },
            };

            if !IsWindowVisible(hwnd).as_bool() { return BOOL(1); }

            // Skip cloaked (UWP background)
            let mut cloaked: u32 = 0;
            let _ = DwmGetWindowAttribute(
                hwnd,
                DWMWA_CLOAKED,
                &mut cloaked as *mut _ as *mut _,
                std::mem::size_of::<u32>() as u32,
            );
            if cloaked != 0 { return BOOL(1); }

            let mut title_buf = [0u16; 256];
            let title_len = GetWindowTextW(hwnd, &mut title_buf);
            if title_len == 0 { return BOOL(1); }
            let title = String::from_utf16_lossy(&title_buf[..title_len as usize]);

            let exe_path = {
                let mut pid = 0u32;
                GetWindowThreadProcessId(hwnd, Some(&mut pid));
                if pid != 0 {
                    if let Ok(hproc) = OpenProcess(PROCESS_QUERY_LIMITED_INFORMATION, false, pid) {
                        let mut buf = [0u16; 1024];
                        let mut len = buf.len() as u32;
                        if QueryFullProcessImageNameW(
                            hproc,
                            PROCESS_NAME_WIN32,
                            windows::core::PWSTR(buf.as_mut_ptr()),
                            &mut len,
                        ).is_ok() {
                            String::from_utf16_lossy(&buf[..len as usize]).to_string()
                        } else { String::new() }
                    } else { String::new() }
                } else { String::new() }
            };

            let app_win = AppWindow {
                hwnd: hwnd.0 as isize,
                title,
                exe_path,
                is_focused: false,
                is_minimised: IsIconic(hwnd).as_bool(),
                is_flashing: false,
                icon_b64: String::new(),
            };

            if let Ok(mut g) = RESULTS.lock() { g.push(app_win); }
            BOOL(1)
        }

        unsafe { let _ = EnumWindows(Some(callback), LPARAM(0)); }

        RESULTS.lock().map(|g| g.clone()).unwrap_or_default()
    }

    #[cfg(not(target_os = "windows"))]
    vec![]
}
