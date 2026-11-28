import React from "react";
import { useDockStore } from "@/store/useDockStore";
import { Sparkline } from "@/dock/Sparkline";
import type { WidgetTileProps, WidgetFlyoutProps } from "@/widgets/registry";
import styles from "./NetworkWidget.module.css";

function fmt(kbps: number): string {
  if (kbps >= 1024) return `${(kbps / 1024).toFixed(1)} MB/s`;
  return `${kbps.toFixed(0)} KB/s`;
}

export const TileComponent: React.FC<WidgetTileProps> = ({ isActive, onClick }) => {
  const system = useDockStore((s) => s.system);
  return (
    <button className={`${styles.tile} ${isActive ? styles.active : ""}`} onClick={onClick} title="Network">
      <Sparkline data={system?.netHistory ?? []} width={44} height={18} color="#34C759" />
      <span className={styles.value}>↓ {fmt(system?.netRecvKbps ?? 0)}</span>
    </button>
  );
};

export const FlyoutComponent: React.FC<WidgetFlyoutProps> = () => {
  const system = useDockStore((s) => s.system);
  return (
    <div className={styles.flyout}>
      <div className={styles.row}><span>↓ Download</span><strong>{fmt(system?.netRecvKbps ?? 0)}</strong></div>
      <div className={styles.row}><span>↑ Upload</span><strong>{fmt(system?.netSendKbps ?? 0)}</strong></div>
    </div>
  );
};
