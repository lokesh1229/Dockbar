//! Native taskbar visibility management.

use anyhow::Result;
use once_cell::sync::OnceCell;

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum TaskbarMode {
    Unchanged,
    AutoHide,
    Hidden,
}

static ORIGINAL_STATE: OnceCell<u32> = OnceCell::new();

pub fn apply_mode(mode: TaskbarMode) -> Result<()> {
    // Save original state once.
    ORIGINAL_STATE.get_or_init(|| read_autohide_state());

    match mode {
        TaskbarMode::Unchanged => {}
        TaskbarMode::AutoHide | TaskbarMode::Hidden => set_autohide(true)?,
    }
    Ok(())
}

pub fn restore() -> Result<()> {
    let original = ORIGINAL_STATE.get().copied().unwrap_or(0);
    // ABS_AUTOHIDE = 0x0000_0001
    set_autohide((original & 0x1) != 0)?;
    Ok(())
}

// ── Internals ────────────────────────────────────────────────────────────────

#[cfg(target_os = "windows")]
fn read_autohide_state() -> u32 {
    use windows::{
        core::PCWSTR,
        Win32::{
            Foundation::HWND,
            UI::Shell::{SHAppBarMessage, ABM_GETSTATE, APPBARDATA},
        },
    };
    unsafe {
        let name: Vec<u16> = "Shell_TrayWnd\0".encode_utf16().collect();
        let hwnd = windows::Win32::UI::WindowsAndMessaging::FindWindowW(
            PCWSTR(name.as_ptr()),
            PCWSTR::null(),
        ).unwrap_or(HWND(std::ptr::null_mut()));
        let mut abd = APPBARDATA {
            cbSize: std::mem::size_of::<APPBARDATA>() as u32,
            hWnd: hwnd,
            ..Default::default()
        };
        SHAppBarMessage(ABM_GETSTATE, &mut abd) as u32
    }
}

#[cfg(not(target_os = "windows"))]
fn read_autohide_state() -> u32 { 0 }

#[cfg(target_os = "windows")]
fn set_autohide(enable: bool) -> Result<()> {
    use windows::{
        core::PCWSTR,
        Win32::{
            Foundation::{HWND, LPARAM, WPARAM},
            UI::{
                Shell::{SHAppBarMessage, ABM_SETSTATE, APPBARDATA},
                WindowsAndMessaging::{FindWindowW, SendMessageTimeoutW, SMTO_ABORTIFHUNG},
            },
        },
    };
    unsafe {
        let class: Vec<u16> = "Shell_TrayWnd\0".encode_utf16().collect();
        let hwnd = FindWindowW(PCWSTR(class.as_ptr()), PCWSTR::null())
            .unwrap_or(HWND(std::ptr::null_mut()));

        let mut abd = APPBARDATA {
            cbSize: std::mem::size_of::<APPBARDATA>() as u32,
            hWnd: hwnd,
            lParam: LPARAM(if enable { 0x1 } else { 0 }), // ABS_AUTOHIDE = 1
            ..Default::default()
        };
        SHAppBarMessage(ABM_SETSTATE, &mut abd);

        // Notify Win11 taskbar to refresh
        if hwnd.0 != std::ptr::null_mut() {
            let mut result = 0usize;
            let _ = SendMessageTimeoutW(
                hwnd,
                0x05CB,
                WPARAM(0),
                LPARAM(0),
                SMTO_ABORTIFHUNG,
                200,
                Some(&mut result),
            );
        }
    }
    Ok(())
}

#[cfg(not(target_os = "windows"))]
fn set_autohide(_enable: bool) -> Result<()> { Ok(()) }
