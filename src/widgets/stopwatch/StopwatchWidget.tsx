import React, { useCallback, useEffect, useRef, useState } from "react";
import type { WidgetTileProps, WidgetFlyoutProps } from "@/widgets/registry";
import styles from "./StopwatchWidget.module.css";

function fmtElapsed(ms: number): string {
  const totalSecs = Math.floor(ms / 1000);
  const mins = Math.floor(totalSecs / 60);
  const secs = totalSecs % 60;
  const centis = Math.floor((ms % 1000) / 10);
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}.${String(centis).padStart(2, "0")}`;
}

function fmtShort(ms: number): string {
  const totalSecs = Math.floor(ms / 1000);
  const mins = Math.floor(totalSecs / 60);
  const secs = totalSecs % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export const TileComponent: React.FC<WidgetTileProps> = ({
  size,
  isActive,
  onClick,
}) => {
  const [elapsed, setElapsed] = useState(0);
  const [running, setRunning] = useState(false);
  const startRef = useRef<number>(0);
  const baseRef = useRef<number>(0);
  const rafRef = useRef<number>(0);

  useEffect(() => {
    if (!running) {
      cancelAnimationFrame(rafRef.current);
      return;
    }
    startRef.current = performance.now();
    const tick = () => {
      setElapsed(baseRef.current + (performance.now() - startRef.current));
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafRef.current);
  }, [running]);

  const handleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (running) {
      baseRef.current += performance.now() - startRef.current;
      setRunning(false);
    } else {
      setRunning(true);
    }
  };

  return (
    <button
      className={`${styles.tile} ${isActive ? styles.active : ""} ${running ? styles.running : ""}`}
      onClick={onClick}
      title="Stopwatch"
    >
      <span className={styles.icon}>⏱</span>
      {size !== "icon" && (
        <>
          <span className={styles.time}>{fmtShort(elapsed)}</span>
          <button
            className={styles.ctrlBtnSmall}
            onClick={handleClick}
            aria-label={running ? "Stop" : "Start"}
          >
            {running ? "⏸" : "▶"}
          </button>
        </>
      )}
    </button>
  );
};

export const FlyoutComponent: React.FC<WidgetFlyoutProps> = () => {
  const [elapsed, setElapsed] = useState(0);
  const [running, setRunning] = useState(false);
  const [laps, setLaps] = useState<number[]>([]);
  const startRef = useRef<number>(0);
  const baseRef = useRef<number>(0);
  const lapBaseRef = useRef<number>(0);
  const rafRef = useRef<number>(0);

  useEffect(() => {
    if (!running) {
      cancelAnimationFrame(rafRef.current);
      return;
    }
    startRef.current = performance.now();
    const tick = () => {
      setElapsed(baseRef.current + (performance.now() - startRef.current));
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafRef.current);
  }, [running]);

  const handleStartStop = useCallback(() => {
    if (running) {
      baseRef.current += performance.now() - startRef.current;
      setRunning(false);
    } else {
      setRunning(true);
    }
  }, [running]);

  const handleLap = useCallback(() => {
    const now = baseRef.current + (running ? performance.now() - startRef.current : 0);
    const lapTime = now - lapBaseRef.current;
    lapBaseRef.current = now;
    setLaps((prev) => [lapTime, ...prev]);
  }, [running]);

  const handleReset = useCallback(() => {
    cancelAnimationFrame(rafRef.current);
    setRunning(false);
    setElapsed(0);
    setLaps([]);
    baseRef.current = 0;
    lapBaseRef.current = 0;
  }, []);

  return (
    <div className={styles.flyout}>
      <div className={styles.flyoutTime}>{fmtElapsed(elapsed)}</div>

      <div className={styles.controls}>
        <button
          className={styles.ctrlBtn}
          onClick={handleReset}
          aria-label="Reset"
          disabled={elapsed === 0 && laps.length === 0}
        >
          Reset
        </button>
        <button
          className={`${styles.ctrlBtn} ${styles.ctrlBtnPrimary}`}
          onClick={handleStartStop}
          aria-label={running ? "Stop" : "Start"}
        >
          {running ? "⏸ Stop" : "▶ Start"}
        </button>
        <button
          className={styles.ctrlBtn}
          onClick={handleLap}
          aria-label="Lap"
          disabled={!running}
        >
          Lap
        </button>
      </div>

      {laps.length > 0 && (
        <div className={styles.lapList}>
          {laps.map((lap, i) => (
            <div key={i} className={styles.lapRow}>
              <span className={styles.lapIndex}>Lap {laps.length - i}</span>
              <span className={styles.lapTime}>{fmtElapsed(lap)}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
