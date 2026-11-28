import React from "react";
import { useDockStore } from "@/store/useDockStore";
import type { WidgetTileProps, WidgetFlyoutProps } from "@/widgets/registry";
import { Sparkline } from "@/dock/Sparkline";
import styles from "./CpuRamWidget.module.css";

export const TileComponent: React.FC<WidgetTileProps> = ({ isActive, onClick, settings }) => {
  const system = useDockStore((s) => s.system);
  const cpu = system?.cpuPercent ?? 0;
  const ram = system ? (system.ramUsedGb / system.ramTotalGb) * 100 : 0;
  const temp = settings.showTemp ? system?.cpuTempC : null;
  const history = system?.cpuHistory ?? [];

  return (
    <button
      className={`${styles.tile} ${isActive ? styles.active : ""}`}
      onClick={onClick}
      title="CPU & RAM"
      aria-label={`CPU ${cpu.toFixed(0)}%, RAM ${ram.toFixed(0)}%`}
    >
      <Sparkline data={history} width={48} height={20} color="var(--accent)" />
      <div className={styles.stats}>
        <span className={styles.value}>{cpu.toFixed(0)}<span className={styles.unit}>%</span></span>
        {temp != null && <span className={styles.temp}>{temp.toFixed(0)}°</span>}
      </div>
    </button>
  );
};

export const FlyoutComponent: React.FC<WidgetFlyoutProps> = ({ settings, onSettingsChange }) => {
  const system = useDockStore((s) => s.system);
  if (!system) return <div className={styles.flyout}>No data</div>;

  const ramPct = (system.ramUsedGb / system.ramTotalGb) * 100;
  return (
    <div className={styles.flyout}>
      <div className={styles.row}>
        <span className={styles.label}>CPU</span>
        <Sparkline data={system.cpuHistory} width={120} height={32} color="var(--accent)" />
        <span className={styles.bigVal}>{system.cpuPercent.toFixed(1)}%</span>
      </div>
      <div className={styles.row}>
        <span className={styles.label}>RAM</span>
        <div className={styles.ramBar}>
          <div className={styles.ramFill} style={{ width: `${ramPct}%` }} />
        </div>
        <span className={styles.bigVal}>
          {system.ramUsedGb.toFixed(1)}<span className={styles.unit}>/{system.ramTotalGb.toFixed(0)} GB</span>
        </span>
      </div>
      {system.cpuTempC != null && (
        <div className={styles.row}>
          <span className={styles.label}>Temp</span>
          <span className={styles.bigVal}>{system.cpuTempC.toFixed(0)}°C</span>
        </div>
      )}
      <div className={styles.row}>
        <span className={styles.label}>Net ↓</span>
        <Sparkline data={system.netHistory} width={120} height={32} color="#34C759" />
        <span className={styles.bigVal}>{(system.netRecvKbps / 1024).toFixed(1)}<span className={styles.unit}> MB/s</span></span>
      </div>
    </div>
  );
};
