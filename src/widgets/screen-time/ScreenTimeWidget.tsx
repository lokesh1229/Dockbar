import React, { useEffect, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { Monitor } from "lucide-react";
import type { AppUsageEntry, HourlyEntry } from "@/types";
import type { WidgetTileProps, WidgetFlyoutProps } from "@/widgets/registry";
import styles from "./ScreenTimeWidget.module.css";

function fmtSecs(s: number): string {
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  if (h > 0) return `${h}h ${m}m`;
  return `${m}m`;
}

function useST() {
  const [apps, setApps] = useState<AppUsageEntry[]>([]);
  const [hourly, setHourly] = useState<HourlyEntry[]>([]);

  useEffect(() => {
    const load = () => {
      invoke<AppUsageEntry[]>("get_screentime_today").then(setApps).catch(() => {});
      invoke<HourlyEntry[]>("get_screentime_history").then(setHourly).catch(() => {});
    };
    load();
    const id = setInterval(load, 60_000);
    return () => clearInterval(id);
  }, []);

  const totalSecs = apps.reduce((s, a) => s + a.totalSeconds, 0);
  return { apps, hourly, totalSecs };
}

export const TileComponent: React.FC<WidgetTileProps> = ({ isActive, onClick }) => {
  const { totalSecs, hourly } = useST();
  const maxH = Math.max(...hourly.map((h) => h.seconds), 1);
  const recent = hourly.slice(-8);

  return (
    <button
      className={`${styles.tile} ${isActive ? styles.active : ""}`}
      onClick={onClick}
      title="Screen Time"
      aria-label={`Screen Time: ${fmtSecs(totalSecs)} today`}
    >
      <div className={styles.info}>
        <span className={styles.label}>Screen Time</span>
        <span className={styles.total}>{fmtSecs(totalSecs)}</span>
      </div>
      <div className={styles.miniChart} aria-hidden="true">
        {recent.map((h) => (
          <div
            key={h.hour}
            className={styles.bar}
            style={{ height: `${Math.max(8, (h.seconds / maxH) * 24)}px` }}
          />
        ))}
      </div>
    </button>
  );
};

export const FlyoutComponent: React.FC<WidgetFlyoutProps> = () => {
  const { apps, hourly, totalSecs } = useST();
  const maxH = Math.max(...hourly.map((h) => h.seconds), 1);
  const maxApp = Math.max(...apps.map((a) => a.totalSeconds), 1);

  return (
    <div className={styles.flyout}>
      <div className={styles.flyoutTitle}>Today — {fmtSecs(totalSecs)} total</div>

      {/* Hourly bar chart */}
      <div>
        <div className={styles.chart}>
          {Array.from({ length: 24 }, (_, i) => {
            const h = hourly.find((x) => x.hour === i);
            const pct = h ? (h.seconds / maxH) * 100 : 0;
            return (
              <div key={i} title={`${i}:00`} className={styles.chartBar}
                style={{ height: `${Math.max(2, pct * 0.48)}px` }} />
            );
          })}
        </div>
      </div>

      {/* Top apps */}
      <div className={styles.appList}>
        {apps.slice(0, 6).map((a) => (
          <div key={a.exePath} className={styles.appRow}>
            <span className={styles.appName}>{a.appName}</span>
            <div className={styles.appBar}>
              <div className={styles.appBarFill}
                style={{ width: `${(a.totalSeconds / maxApp) * 100}%` }} />
            </div>
            <span className={styles.appTime}>{fmtSecs(a.totalSeconds)}</span>
          </div>
        ))}
      </div>
    </div>
  );
};
