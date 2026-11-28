import React, { useEffect, useRef, useState } from "react";
import type { WidgetTileProps, WidgetFlyoutProps } from "@/widgets/registry";
import styles from "./ClockWidget.module.css";

function getTime(tz: string, format24h: boolean, showSeconds: boolean) {
  const d = tz === "local" ? new Date() : new Date(new Date().toLocaleString("en-US", { timeZone: tz }));
  const h = format24h ? d.getHours() : d.getHours() % 12 || 12;
  const m = String(d.getMinutes()).padStart(2, "0");
  const s = String(d.getSeconds()).padStart(2, "0");
  const ampm = format24h ? "" : d.getHours() < 12 ? " AM" : " PM";
  return showSeconds ? `${h}:${m}:${s}${ampm}` : `${h}:${m}${ampm}`;
}

function getDate() {
  return new Date().toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}

export const TileComponent: React.FC<WidgetTileProps> = ({
  instanceId,
  size,
  settings,
  isActive,
  onClick,
}) => {
  const tz = (settings.timezone as string) ?? "local";
  const format24h = Boolean(settings.format24h);
  const showSeconds = Boolean(settings.showSeconds);
  const showDate = Boolean(settings.showDate);

  const [time, setTime] = useState(() => getTime(tz, format24h, showSeconds));
  const [date, setDate] = useState(getDate);

  useEffect(() => {
    const id = setInterval(() => {
      setTime(getTime(tz, format24h, showSeconds));
      setDate(getDate());
    }, 1000);
    return () => clearInterval(id);
  }, [tz, format24h, showSeconds]);

  return (
    <button
      className={`${styles.tile} ${isActive ? styles.active : ""}`}
      onClick={onClick}
      aria-label={`Clock: ${time}`}
      title="Clock"
    >
      <span className={styles.time}>{time}</span>
      {showDate && size !== "icon" && (
        <span className={styles.date}>{date}</span>
      )}
    </button>
  );
};

export const FlyoutComponent: React.FC<WidgetFlyoutProps> = ({
  settings,
  onSettingsChange,
}) => {
  const tz = (settings.timezone as string) ?? "local";
  const format24h = Boolean(settings.format24h);
  const showSeconds = Boolean(settings.showSeconds);
  const [time, setTime] = useState(() => getTime(tz, format24h, showSeconds));
  const [date, setDate] = useState(getDate);

  useEffect(() => {
    const id = setInterval(() => {
      setTime(getTime(tz, format24h, showSeconds));
      setDate(getDate());
    }, 1000);
    return () => clearInterval(id);
  }, [tz, format24h, showSeconds]);

  return (
    <div className={styles.flyout}>
      <div className={styles.flyoutTime}>{time}</div>
      <div className={styles.flyoutDate}>{date}</div>
      <div className={styles.flyoutSettings}>
        <label className={styles.toggle}>
          <input
            type="checkbox"
            checked={format24h}
            onChange={(e) => onSettingsChange({ ...settings, format24h: e.target.checked })}
          />
          24-hour format
        </label>
        <label className={styles.toggle}>
          <input
            type="checkbox"
            checked={showSeconds}
            onChange={(e) => onSettingsChange({ ...settings, showSeconds: e.target.checked })}
          />
          Show seconds
        </label>
        <label className={styles.toggle}>
          <input
            type="checkbox"
            checked={Boolean(settings.showDate)}
            onChange={(e) => onSettingsChange({ ...settings, showDate: e.target.checked })}
          />
          Show date
        </label>
      </div>
    </div>
  );
};
