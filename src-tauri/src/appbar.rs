//! AppBar registration via SHAppBarMessage.
//!
//! Docks the DockBar window to the top or bottom edge of the monitor,
//! reserves the work area so maximised apps respect it, and re-registers
//! when Explorer restarts (TaskbarCreated broadcast).

use anyhow::Result;
use std::sync::atomic::{AtomicBool, Ordering};
use tauri::{Manager, Runtime, WebviewWindow};
use windows::{
    core::PCWSTR,
    Win32::{
        Foundation::{HWND, LPARAM, LRESULT, RECT, WPARAM},
        Graphics::Gdi::{GetMonitorInfoW, MonitorFromWindow, MONITORINFO, MONITOR_DEFAULTTONEAREST},
        UI::{
            HiDpi::{GetDpiForMonitor, MDT_EFFECTIVE_DPI},
            Shell::{
                SHAppBarMessage, ABM_ACTIVATE, ABM_NEW, ABM_QUERYPOS,
                ABM_REMOVE, ABM_SETPOS, ABM_WINDOWPOSCHANGED, APPBARDATA,
                ABE_BOTTOM, ABE_TOP,
            },
            WindowsAndMessaging::{
                DefWindowProcW, RegisterWindowMessageW,
                SetWindowLongPtrW, SetWindowPos, HWND_TOPMOST,
                SWP_NOACTIVATE, SWP_SHOWWINDOW,
                WM_ACTIVATE, WM_WINDOWPOSCHANGED,
            },
        },
    },
};

static APPBAR_REGISTERED: AtomicBool = AtomicBool::new(false);

static mut TASKBAR_CREATED_MSG: u32 = 0;
static mut APPBAR_CALLBACK_MSG: u32 = 0;

pub fn register<R: Runtime>(app: &tauri::AppHandle<R>) -> Result<()> {
    let win = get_dock_window(app)?;
    let hwnd = get_hwnd(&win)?;

    let callback_msg = unsafe {
        let name: Vec<u16> = "DockBarCallbackMsg\0".encode_utf16().collect();
        let m = RegisterWindowMessageW(PCWSTR(name.as_ptr()));
        APPBAR_CALLBACK_MSG = m;
        m
    };

    let mut abd = make_abd(hwnd, callback_msg);
    unsafe { SHAppBarMessage(ABM_NEW, &mut abd) };

    position_appbar(hwnd, false /* bottom */, callback_msg)?;

    APPBAR_REGISTERED.store(true, Ordering::SeqCst);

    unsafe {
        let name: Vec<u16> = "TaskbarCreated\0".encode_utf16().collect();
        TASKBAR_CREATED_MSG = RegisterWindowMessageW(PCWSTR(name.as_ptr()));
    }

    subclass_window(hwnd);
    tracing::info!("AppBar registered (bottom edge)");
    Ok(())
}

pub fn unregister<R: Runtime>(app: &tauri::AppHandle<R>) -> Result<()> {
    if !APPBAR_REGISTERED.load(Ordering::SeqCst) { return Ok(()); }
    let win = get_dock_window(app)?;
    let hwnd = get_hwnd(&win)?;
    let mut abd = make_abd(hwnd, 0);
    unsafe { SHAppBarMessage(ABM_REMOVE, &mut abd) };
    APPBAR_REGISTERED.store(false, Ordering::SeqCst);
    tracing::info!("AppBar unregistered");
    Ok(())
}

/// Position the AppBar on the given edge.
/// `top_edge`: true = top of monitor, false = bottom.
pub fn position_appbar(hwnd: HWND, top_edge: bool, callback_msg: u32) -> Result<()> {
    let hmonitor = unsafe { MonitorFromWindow(hwnd, MONITOR_DEFAULTTONEAREST) };
    let mut mi = MONITORINFO {
        cbSize: std::mem::size_of::<MONITORINFO>() as u32,
        ..Default::default()
    };
    unsafe { GetMonitorInfoW(hmonitor, &mut mi).ok()? };

    let dpi = get_monitor_dpi(hmonitor);
    let logical_height: i32 = 56;
    let height = (logical_height as f32 * dpi / 96.0) as i32;

    let edge_id: u32 = if top_edge { ABE_TOP } else { ABE_BOTTOM };

    let proposed_rc = if top_edge {
        RECT {
            left:   mi.rcMonitor.left,
            top:    mi.rcMonitor.top,
            right:  mi.rcMonitor.right,
            bottom: mi.rcMonitor.top + height,
        }
    } else {
        RECT {
            left:   mi.rcMonitor.left,
            top:    mi.rcMonitor.bottom - height,
            right:  mi.rcMonitor.right,
            bottom: mi.rcMonitor.bottom,
        }
    };

    let mut abd = APPBARDATA {
        cbSize: std::mem::size_of::<APPBARDATA>() as u32,
        hWnd: hwnd,
        uCallbackMessage: callback_msg,
        uEdge: edge_id,
        rc: proposed_rc,
        lParam: LPARAM(0),
    };

    unsafe {
        SHAppBarMessage(ABM_QUERYPOS, &mut abd);
        if top_edge {
            abd.rc.bottom = abd.rc.top + height;
        } else {
            abd.rc.top = abd.rc.bottom - height;
        }
        SHAppBarMessage(ABM_SETPOS, &mut abd);

        SetWindowPos(
            hwnd,
            HWND_TOPMOST,
            abd.rc.left,
            abd.rc.top,
            abd.rc.right - abd.rc.left,
            abd.rc.bottom - abd.rc.top,
            SWP_NOACTIVATE | SWP_SHOWWINDOW,
        )?;
    }
    Ok(())
}

// ── Helpers ──────────────────────────────────────────────────────────────────

fn get_dock_window<R: Runtime>(app: &tauri::AppHandle<R>) -> Result<WebviewWindow<R>> {
    app.get_webview_window("dock")
        .ok_or_else(|| anyhow::anyhow!("dock window not found"))
}

fn get_hwnd<R: Runtime>(win: &WebviewWindow<R>) -> Result<HWND> {
    #[cfg(target_os = "windows")]
    {
        // win.hwnd() returns tauri's re-exported HWND; extract the raw pointer
        // and wrap in our windows-0.58 HWND.
        let tauri_hwnd = win.hwnd().map_err(|e| anyhow::anyhow!("hwnd() failed: {e}"))?;
        // Both HWNDs are `*mut c_void` wrappers; the pointer value is the same.
        let raw_ptr = tauri_hwnd.0 as *mut std::ffi::c_void;
        return Ok(HWND(raw_ptr));
    }
    #[cfg(not(target_os = "windows"))]
    bail!("not Windows")
}

fn make_abd(hwnd: HWND, callback_msg: u32) -> APPBARDATA {
    APPBARDATA {
        cbSize: std::mem::size_of::<APPBARDATA>() as u32,
        hWnd: hwnd,
        uCallbackMessage: callback_msg,
        uEdge: ABE_BOTTOM,
        rc: RECT::default(),
        lParam: LPARAM(0),
    }
}

fn get_monitor_dpi(hmonitor: windows::Win32::Graphics::Gdi::HMONITOR) -> f32 {
    let mut dpi_x = 0u32;
    let mut dpi_y = 0u32;
    unsafe { let _ = GetDpiForMonitor(hmonitor, MDT_EFFECTIVE_DPI, &mut dpi_x, &mut dpi_y); }
    if dpi_x == 0 { 96.0 } else { dpi_x as f32 }
}

// ── Minimal window subclassing for AppBar callbacks ───────────────────────────

fn subclass_window(hwnd: HWND) {
    // Store the original WndProc and replace with ours.
    // For production, prefer SetWindowSubclass (comctl32).
    unsafe {
        SetWindowLongPtrW(
            hwnd,
            windows::Win32::UI::WindowsAndMessaging::GWLP_WNDPROC,
            appbar_wndproc as *const () as isize,
        );
    }
}

unsafe extern "system" fn appbar_wndproc(
    hwnd: HWND,
    msg: u32,
    wparam: WPARAM,
    lparam: LPARAM,
) -> LRESULT {
    let cb = APPBAR_CALLBACK_MSG;

    if msg == cb {
        let mut abd = make_abd(hwnd, cb);
        match wparam.0 as u32 {
            4 => { // ABN_POSCHANGED
                let _ = position_appbar(hwnd, false, cb);
                SHAppBarMessage(ABM_WINDOWPOSCHANGED, &mut abd);
            }
            _ => {}
        }
        return LRESULT(0);
    }

    if msg == TASKBAR_CREATED_MSG && TASKBAR_CREATED_MSG != 0 {
        let mut abd = make_abd(hwnd, cb);
        SHAppBarMessage(ABM_NEW, &mut abd);
        let _ = position_appbar(hwnd, false, cb);
    }

    if msg == WM_ACTIVATE {
        let mut abd = make_abd(hwnd, cb);
        SHAppBarMessage(ABM_ACTIVATE, &mut abd);
    }

    if msg == WM_WINDOWPOSCHANGED {
        let mut abd = make_abd(hwnd, cb);
        SHAppBarMessage(ABM_WINDOWPOSCHANGED, &mut abd);
    }

    DefWindowProcW(hwnd, msg, wparam, lparam)
}
