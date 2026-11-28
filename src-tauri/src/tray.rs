//! System tray icon and menu.

use anyhow::Result;
use tauri::{
    menu::{Menu, MenuItem, PredefinedMenuItem},
    tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent},
    Manager, Runtime,
};

pub fn setup_tray<R: Runtime>(app: &tauri::AppHandle<R>) -> Result<()> {
    let settings_i = MenuItem::with_id(app, "settings", "Settings",   true, None::<&str>)?;
    let widgets_i  = MenuItem::with_id(app, "widgets",  "Widgets…",   true, None::<&str>)?;
    let sep        = PredefinedMenuItem::separator(app)?;
    let restart_i  = MenuItem::with_id(app, "restart",  "Restart DockBar", true, None::<&str>)?;
    let quit_i     = MenuItem::with_id(app, "quit",     "Quit DockBar",    true, None::<&str>)?;

    let menu = Menu::with_items(app, &[&settings_i, &widgets_i, &sep, &restart_i, &quit_i])?;

    TrayIconBuilder::new()
        .menu(&menu)
        .tooltip("DockBar")
        .on_menu_event(move |app, event| match event.id().as_ref() {
            "settings" => {
                if let Some(win) = app.get_webview_window("settings") {
                    let _ = win.show();
                    let _ = win.set_focus();
                } else {
                    let _ = tauri::WebviewWindowBuilder::new(
                        app,
                        "settings",
                        tauri::WebviewUrl::App("index.html#/settings".into()),
                    )
                    .title("DockBar Settings")
                    .inner_size(600.0, 480.0)
                    .resizable(false)
                    .build();
                }
            }
            "widgets" => {
                if let Some(win) = app.get_webview_window("picker") {
                    let _ = win.show();
                    let _ = win.set_focus();
                } else {
                    let _ = tauri::WebviewWindowBuilder::new(
                        app,
                        "picker",
                        tauri::WebviewUrl::App("index.html#/picker".into()),
                    )
                    .title("Widget Picker")
                    .inner_size(760.0, 500.0)
                    .resizable(true)
                    .build();
                }
            }
            "restart" => {
                app.restart();
            }
            "quit" => {
                let _ = crate::taskbar::restore();
                #[cfg(target_os = "windows")]
                let _ = crate::appbar::unregister(app);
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
                let app = tray.app_handle();
                if let Some(win) = app.get_webview_window("dock") {
                    if win.is_visible().unwrap_or(false) {
                        let _ = win.hide();
                    } else {
                        let _ = win.show();
                    }
                }
            }
        })
        .build(app)?;

    Ok(())
}
