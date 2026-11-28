import React from "react";
import { useDockStore } from "@/store/useDockStore";
import { BatteryFull, BatteryMedium, BatteryLow, BatteryCharging } from "lucide-react";
import type { WidgetTileProps, WidgetFlyoutProps } from "@/widgets/registry";
import styles from "./BatteryWidget.module.css";

function BatteryIcon({ pct, charging }: { pct: number; charging: boolean }) {
  if (charging) return <BatteryCharging size={16} />;
  if (pct > 60) return <BatteryFull size={16} />;
  if (pct > 25) return <BatteryMedium size={16} />;
  return <BatteryLow size={16} />;
}

export const TileComponent: React.FC<WidgetTileProps> = ({ isActive, onClick, size }) => {
  const system = useDockStore((s) => s.system);
  const pct = system?.batteryPercent ?? null;
  const charging = system?.batteryCharging ?? false;
  if (pct === null) return null; // hide on desktops without battery

  return (
    <button className={`${styles.tile} ${isActive ? styles.active : ""}`} onClick={onClick} title={`Battery ${pct}%`} aria-label={`Battery ${pct}%`}>
      <BatteryIcon pct={pct} charging={charging} />
      {size !== "icon" && <span className={styles.pct}>{pct.toFixed(0)}%</span>}
    </button>
  );
};

export const FlyoutComponent: React.FC<WidgetFlyoutProps> = () => {
  const system = useDockStore((s) => s.system);
  const pct = system?.batteryPercent ?? 0;
  const charging = system?.batteryCharging ?? false;
  return (
    <div className={styles.flyout}>
      <div className={styles.bigRow}>
        <BatteryIcon pct={pct} charging={charging} />
        <span className={styles.bigVal}>{pct.toFixed(0)}%</span>
      </div>
      <div className={styles.bar}><div className={styles.fill} style={{ width: `${pct}%`, background: pct < 20 ? "#FF3B30" : "var(--accent)" }} /></div>
      <div className={styles.status}>{charging ? "Charging" : "On battery"}</div>
    </div>
  );
};
