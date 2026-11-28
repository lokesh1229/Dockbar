mod appbar;
mod taskbar;
mod apps;
mod media;
mod system;
mod screentime;
mod storage;
mod commands;
mod tray;

use tracing_subscriber::{fmt, EnvFilter};

pub fn run() {
    fmt()
        .with_env_filter(EnvFilter::from_default_env())
        .init();

    tauri::Builder::default()
        .plugin(tauri_plugin_shell::init())
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_notification::init())
        .plugin(tauri_plugin_autostart::init(
            tauri_plugin_autostart::MacosLauncher::LaunchAgent,
            None::<Vec<&str>>,
        ))
        .plugin(tauri_plugin_process::init())
        .plugin(tauri_plugin_global_shortcut::Builder::new().build())
        .setup(|app| {
            let handle = app.handle().clone();

            storage::init(&handle)?;
            tray::setup_tray(&handle)?;

            // Use tauri's own async runtime — never bare tokio::spawn in setup.
            let h2 = handle.clone();
            tauri::async_runtime::spawn(async move {
                system::start_polling(h2).await;
            });

            let h3 = handle.clone();
            tauri::async_runtime::spawn(async move {
                media::start_session_watcher(h3).await;
            });

            let h4 = handle.clone();
            tauri::async_runtime::spawn(async move {
                screentime::start_tracker(h4).await;
            });

            #[cfg(target_os = "windows")]
            {
                let h5 = handle.clone();
                tauri::async_runtime::spawn(async move {
                    // Small delay so the webview window finishes creating before
                    // we try to get its HWND for AppBar registration.
                    tauri::async_runtime::spawn_blocking(|| {
                        std::thread::sleep(std::time::Duration::from_millis(800));
                    })
                    .await
                    .ok();

                    if let Err(e) = appbar::register(&h5) {
                        tracing::error!("AppBar registration failed: {e:#}");
                    }
                    apps::start_shell_hook(&h5);
                });
            }

            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            commands::get_config,
            commands::set_config,
            commands::get_widgets_layout,
            commands::set_widgets_layout,
            commands::list_running_apps,
            commands::launch_app,
            commands::focus_window,
            commands::close_window,
            commands::pin_app,
            commands::unpin_app,
            commands::get_system_snapshot,
            commands::get_media_session,
            commands::media_play_pause,
            commands::media_next,
            commands::media_prev,
            commands::set_volume,
            commands::get_volume,
            commands::set_dock_edge,
            commands::set_theme,
            commands::set_dock_size,
            commands::get_screentime_today,
            commands::get_screentime_history,
            commands::get_weather,
            commands::set_taskbar_visibility,
            commands::restore_taskbar,
        ])
        .run(tauri::generate_context!())
        .expect("error while running DockBar");
}
