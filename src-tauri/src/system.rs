//! System telemetry: CPU, RAM, network, battery, temperature.
//! Uses sysinfo 0.30 exact API.

use serde::{Deserialize, Serialize};
use sysinfo::{Components, CpuRefreshKind, Networks, RefreshKind, System};
use tauri::{Emitter, Runtime};

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SystemSnapshot {
    pub cpu_percent: f32,
    pub ram_used_gb: f32,
    pub ram_total_gb: f32,
    pub net_recv_kbps: f32,
    pub net_send_kbps: f32,
    pub cpu_temp_c: Option<f32>,
    pub battery_percent: Option<f32>,
    pub battery_charging: Option<bool>,
    pub cpu_history: Vec<f32>,
    pub net_history: Vec<f32>,
}

pub async fn start_polling<R: Runtime>(app: tauri::AppHandle<R>) {
    tauri::async_runtime::spawn_blocking(move || poll_loop(app));
}

fn poll_loop<R: Runtime>(app: tauri::AppHandle<R>) {
    let mut sys = System::new_with_specifics(
        RefreshKind::new()
            .with_cpu(CpuRefreshKind::everything())
            .with_memory(sysinfo::MemoryRefreshKind::everything()),
    );
    let mut networks   = Networks::new_with_refreshed_list();
    let mut components = Components::new_with_refreshed_list();

    let mut cpu_history: std::collections::VecDeque<f32> = std::collections::VecDeque::with_capacity(61);
    let mut net_history: std::collections::VecDeque<f32> = std::collections::VecDeque::with_capacity(61);

    loop {
        // sysinfo 0.30: no arguments on these refresh methods
        sys.refresh_cpu_usage();
        sys.refresh_memory();
        networks.refresh();
        components.refresh();

        let cpu       = sys.global_cpu_info().cpu_usage();
        let ram_used  = sys.used_memory()  as f32 / 1_073_741_824.0;
        let ram_total = sys.total_memory() as f32 / 1_073_741_824.0;

        let (recv, send) = networks.iter().fold((0u64, 0u64), |(r, s), (_, n)| {
            (r + n.received(), s + n.transmitted())
        });
        let net_recv_kbps = recv as f32 / 1024.0;
        let net_send_kbps = send as f32 / 1024.0;

        // temperature() returns f32, not Option<f32>; treat 0.0 as unavailable
        let cpu_temp = components
            .iter()
            .find(|c| c.label().to_lowercase().contains("cpu"))
            .map(|c| c.temperature())
            .filter(|&t| t > 0.0);

        let (battery_pct, battery_charging) = get_battery_info();

        cpu_history.push_back(cpu);
        if cpu_history.len() > 60 { cpu_history.pop_front(); }
        net_history.push_back(net_recv_kbps);
        if net_history.len() > 60 { net_history.pop_front(); }

        let snap = SystemSnapshot {
            cpu_percent: cpu,
            ram_used_gb: ram_used,
            ram_total_gb: ram_total,
            net_recv_kbps,
            net_send_kbps,
            cpu_temp_c: cpu_temp,
            battery_percent: battery_pct,
            battery_charging,
            cpu_history: cpu_history.iter().copied().collect(),
            net_history: net_history.iter().copied().collect(),
        };

        let _ = app.emit("system:snapshot", &snap);
        std::thread::sleep(std::time::Duration::from_secs(1));
    }
}

fn get_battery_info() -> (Option<f32>, Option<bool>) {
    #[cfg(target_os = "windows")]
    {
        use windows::Win32::System::Power::{GetSystemPowerStatus, SYSTEM_POWER_STATUS};
        unsafe {
            let mut status = SYSTEM_POWER_STATUS::default();
            if GetSystemPowerStatus(&mut status).is_ok() {
                let pct = if status.BatteryLifePercent == 255 {
                    None
                } else {
                    Some(status.BatteryLifePercent as f32)
                };
                return (pct, Some(status.ACLineStatus == 1));
            }
        }
    }
    (None, None)
}
