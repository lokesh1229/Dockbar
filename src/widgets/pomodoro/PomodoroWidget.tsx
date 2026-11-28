import React, { useCallback, useEffect, useRef, useState } from "react";
import type { WidgetTileProps, WidgetFlyoutProps } from "@/widgets/registry";
import styles from "./PomodoroWidget.module.css";

type Phase = "work" | "break" | "long-break";

function phaseLabel(p: Phase): string {
  if (p === "work") return "Work";
  if (p === "break") return "Break";
  return "Long Break";
}

function fmt(secs: number): string {
  const m = Math.floor(secs / 60);
  const s = secs % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

interface PomodoroState {
  phase: Phase;
  secondsLeft: number;
  running: boolean;
  sessions: number;
}

function initialState(settings: Record<string, unknown>): PomodoroState {
  const workMins = (settings.workMins as number) ?? 25;
  return {
    phase: "work",
    secondsLeft: workMins * 60,
    running: false,
    sessions: 0,
  };
}

// Shared state across tile + flyout for the same instance.
// A simple module-level map keyed by instanceId keeps both in sync
// without a global store.
const stateMap = new Map<string, PomodoroState>();

function getState(instanceId: string, settings: Record<string, unknown>): PomodoroState {
  if (!stateMap.has(instanceId)) {
    stateMap.set(instanceId, initialState(settings));
  }
  return stateMap.get(instanceId)!;
}

function usePomodoroState(instanceId: string, settings: Record<string, unknown>) {
  const [state, setStateLocal] = useState<PomodoroState>(() =>
    getState(instanceId, settings)
  );

  const setState = useCallback(
    (updater: (prev: PomodoroState) => PomodoroState) => {
      setStateLocal((prev) => {
        const next = updater(prev);
        stateMap.set(instanceId, next);
        return next;
      });
    },
    [instanceId]
  );

  const workMins = (settings.workMins as number) ?? 25;
  const breakMins = (settings.breakMins as number) ?? 5;
  const longBreakMins = (settings.longBreakMins as number) ?? 15;
  const sessionsBeforeLong = (settings.sessionsBeforeLong as number) ?? 4;

  const tickRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (!state.running) {
      if (tickRef.current) clearInterval(tickRef.current);
      return;
    }
    tickRef.current = setInterval(() => {
      setState((prev) => {
        if (prev.secondsLeft > 1) {
          return { ...prev, secondsLeft: prev.secondsLeft - 1 };
        }
        // Phase complete — advance
        if (prev.phase === "work") {
          const newSessions = prev.sessions + 1;
          const isLong = newSessions % sessionsBeforeLong === 0;
          const nextPhase: Phase = isLong ? "long-break" : "break";
          const nextSecs = isLong ? longBreakMins * 60 : breakMins * 60;
          return { phase: nextPhase, secondsLeft: nextSecs, running: false, sessions: newSessions };
        } else {
          return { phase: "work", secondsLeft: workMins * 60, running: false, sessions: prev.sessions };
        }
      });
    }, 1000);

    return () => {
      if (tickRef.current) clearInterval(tickRef.current);
    };
  }, [state.running, setState, workMins, breakMins, longBreakMins, sessionsBeforeLong]);

  const toggle = useCallback(() => {
    setState((prev) => ({ ...prev, running: !prev.running }));
  }, [setState]);

  const reset = useCallback(() => {
    setState(() => initialState(settings));
  }, [setState, settings]);

  const skipPhase = useCallback(() => {
    setState((prev) => {
      if (prev.phase === "work") {
        const newSessions = prev.sessions + 1;
        const isLong = newSessions % sessionsBeforeLong === 0;
        const nextPhase: Phase = isLong ? "long-break" : "break";
        return { phase: nextPhase, secondsLeft: (isLong ? longBreakMins : breakMins) * 60, running: false, sessions: newSessions };
      }
      return { phase: "work", secondsLeft: workMins * 60, running: false, sessions: prev.sessions };
    });
  }, [setState, workMins, breakMins, longBreakMins, sessionsBeforeLong]);

  return { state, toggle, reset, skipPhase };
}

// ── Tile ─────────────────────────────────────────────────────────────────────

export const TileComponent: React.FC<WidgetTileProps> = ({
  instanceId,
  size,
  settings,
  isActive,
  onClick,
}) => {
  const { state, toggle } = usePomodoroState(instanceId, settings);

  const handlePlayStop = (e: React.MouseEvent) => {
    e.stopPropagation();
    toggle();
  };

  return (
    <button
      className={`${styles.tile} ${isActive ? styles.active : ""} ${state.running ? styles.running : ""}`}
      onClick={onClick}
      title={`Pomodoro – ${phaseLabel(state.phase)}`}
    >
      <span className={styles.emoji}>🍅</span>
      {size !== "icon" && (
        <>
          <span className={styles.time}>{fmt(state.secondsLeft)}</span>
          <button
            className={`${styles.ctrlBtn} ${styles.ctrlBtnSmall}`}
            onClick={handlePlayStop}
            aria-label={state.running ? "Pause" : "Start"}
          >
            {state.running ? "⏸" : "▶"}
          </button>
        </>
      )}
    </button>
  );
};

// ── Flyout ───────────────────────────────────────────────────────────────────

export const FlyoutComponent: React.FC<WidgetFlyoutProps> = ({
  instanceId,
  settings,
  onSettingsChange,
}) => {
  const { state, toggle, reset, skipPhase } = usePomodoroState(instanceId, settings);

  const workMins = (settings.workMins as number) ?? 25;
  const breakMins = (settings.breakMins as number) ?? 5;
  const longBreakMins = (settings.longBreakMins as number) ?? 15;
  const sessionsBeforeLong = (settings.sessionsBeforeLong as number) ?? 4;

  const totalSecs =
    state.phase === "work"
      ? workMins * 60
      : state.phase === "break"
      ? breakMins * 60
      : longBreakMins * 60;

  const progress = totalSecs > 0 ? ((totalSecs - state.secondsLeft) / totalSecs) * 100 : 0;

  return (
    <div className={styles.flyout}>
      {/* Phase label */}
      <div className={styles.phaseLabel}>{phaseLabel(state.phase)}</div>

      {/* Big timer */}
      <div className={styles.flyoutTime}>{fmt(state.secondsLeft)}</div>

      {/* Progress ring / bar */}
      <div className={styles.progressBar}>
        <div
          className={`${styles.progressFill} ${state.phase === "work" ? styles.progressWork : styles.progressBreak}`}
          style={{ width: `${progress}%` }}
        />
      </div>

      {/* Session dots */}
      <div className={styles.sessionDots}>
        {Array.from({ length: sessionsBeforeLong }).map((_, i) => (
          <span
            key={i}
            className={`${styles.dot} ${i < state.sessions % sessionsBeforeLong || (state.sessions > 0 && state.sessions % sessionsBeforeLong === 0 && i < sessionsBeforeLong) ? styles.dotDone : ""}`}
          />
        ))}
      </div>

      {/* Controls */}
      <div className={styles.controls}>
        <button className={styles.ctrlBtn} onClick={reset} aria-label="Reset" title="Reset">
          ↺
        </button>
        <button
          className={`${styles.ctrlBtn} ${styles.ctrlBtnPrimary}`}
          onClick={toggle}
          aria-label={state.running ? "Pause" : "Start"}
        >
          {state.running ? "⏸ Pause" : "▶ Start"}
        </button>
        <button className={styles.ctrlBtn} onClick={skipPhase} aria-label="Skip" title="Skip phase">
          ⏭
        </button>
      </div>

      {/* Settings */}
      <div className={styles.settingsGrid}>
        <label className={styles.settingRow}>
          <span>Work (min)</span>
          <input
            type="number"
            min={1}
            max={120}
            value={workMins}
            className={styles.numInput}
            onChange={(e) =>
              onSettingsChange({ ...settings, workMins: Number(e.target.value) })
            }
          />
        </label>
        <label className={styles.settingRow}>
          <span>Short break (min)</span>
          <input
            type="number"
            min={1}
            max={60}
            value={breakMins}
            className={styles.numInput}
            onChange={(e) =>
              onSettingsChange({ ...settings, breakMins: Number(e.target.value) })
            }
          />
        </label>
        <label className={styles.settingRow}>
          <span>Long break (min)</span>
          <input
            type="number"
            min={1}
            max={60}
            value={longBreakMins}
            className={styles.numInput}
            onChange={(e) =>
              onSettingsChange({ ...settings, longBreakMins: Number(e.target.value) })
            }
          />
        </label>
        <label className={styles.settingRow}>
          <span>Sessions before long</span>
          <input
            type="number"
            min={1}
            max={10}
            value={sessionsBeforeLong}
            className={styles.numInput}
            onChange={(e) =>
              onSettingsChange({ ...settings, sessionsBeforeLong: Number(e.target.value) })
            }
          />
        </label>
      </div>
    </div>
  );
};
