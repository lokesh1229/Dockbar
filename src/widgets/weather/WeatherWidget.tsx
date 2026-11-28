import React, { useEffect, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import type { WidgetTileProps, WidgetFlyoutProps } from "@/widgets/registry";
import type { WeatherData, DailyWeather } from "@/types";
import { wmoIcon, wmoLabel } from "./wmo";
import styles from "./WeatherWidget.module.css";

function toCelsius(settings: Record<string, unknown>) {
  return (settings.units as string) !== "fahrenheit";
}
function displayTemp(c: number, celsius: boolean) {
  return celsius ? `${c.toFixed(0)}°C` : `${(c * 9 / 5 + 32).toFixed(0)}°F`;
}

function useWeather(settings: Record<string, unknown>) {
  const [data, setData] = useState<WeatherData | null>(null);
  const lat = (settings.lat as number) ?? 40.7128;
  const lon = (settings.lon as number) ?? -74.006;

  useEffect(() => {
    invoke<WeatherData>("get_weather", { lat, lon })
      .then(setData)
      .catch(console.error);

    const id = setInterval(() => {
      invoke<WeatherData>("get_weather", { lat, lon }).then(setData).catch(console.error);
    }, 15 * 60 * 1000); // refresh every 15 min
    return () => clearInterval(id);
  }, [lat, lon]);

  return data;
}

export const TileComponent: React.FC<WidgetTileProps> = ({ isActive, onClick, settings }) => {
  const data = useWeather(settings);
  const celsius = toCelsius(settings);
  if (!data) return <button className={`${styles.tile} ${isActive ? styles.active : ""}`} onClick={onClick}>—</button>;

  return (
    <button className={`${styles.tile} ${isActive ? styles.active : ""}`} onClick={onClick} title="Weather" aria-label={`${displayTemp(data.temperatureC, celsius)}, ${data.condition}`}>
      <span className={styles.icon}>{wmoIcon(data.conditionCode)}</span>
      <div className={styles.info}>
        <span className={styles.temp}>{displayTemp(data.temperatureC, celsius)}</span>
        <span className={styles.cond}>{wmoLabel(data.conditionCode)}</span>
      </div>
    </button>
  );
};

export const FlyoutComponent: React.FC<WidgetFlyoutProps> = ({ settings }) => {
  const data = useWeather(settings);
  const celsius = toCelsius(settings);
  if (!data) return <div className={styles.flyout}>Loading…</div>;

  return (
    <div className={styles.flyout}>
      <div className={styles.flyoutHeader}>
        <span className={styles.flyoutIcon}>{wmoIcon(data.conditionCode)}</span>
        <div>
          <div className={styles.flyoutTemp}>{displayTemp(data.temperatureC, celsius)}</div>
          <div className={styles.flyoutCond}>{data.condition}</div>
          <div className={styles.flyoutMeta}>
            💨 {data.windKmh.toFixed(0)} km/h &nbsp;·&nbsp; 💧 {data.humidityPct}%
          </div>
        </div>
      </div>

      <div className={styles.sectionLabel}>5-Day Forecast</div>
      <div className={styles.dailyRow}>
        {data.daily.map((d) => (
          <div key={d.date} className={styles.dailyCard}>
            <span className={styles.dailyDay}>{new Date(d.date).toLocaleDateString("en-US", { weekday: "short" })}</span>
            <span>{wmoIcon(d.code)}</span>
            <span className={styles.dailyHigh}>{displayTemp(d.maxC, celsius)}</span>
            <span className={styles.dailyLow}>{displayTemp(d.minC, celsius)}</span>
          </div>
        ))}
      </div>
    </div>
  );
};
