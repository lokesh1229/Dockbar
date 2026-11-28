import React, { useCallback, useEffect, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { Volume2, VolumeX, Volume1 } from "lucide-react";
import type { WidgetTileProps, WidgetFlyoutProps } from "@/widgets/registry";
import styles from "./VolumeWidget.module.css";

function VolumeIcon({ level, muted }: { level: number; muted: boolean }) {
  if (muted || level === 0) return <VolumeX size={16} />;
  if (level < 50) return <Volume1 size={16} />;
  return <Volume2 size={16} />;
}

function useVolume() {
  const [level, setLevelState] = useState<number>(50);
  const [muted, setMutedState] = useState<boolean>(false);

  useEffect(() => {
    invoke<number>("get_volume")
      .then((v) => setLevelState(Math.round(v)))
      .catch(() => {});
  }, []);

  const setLevel = useCallback((v: number) => {
    setLevelState(v);
    invoke("set_volume", { level: v }).catch(() => {});
  }, []);

  const toggleMute = useCallback(() => {
    const nextMuted = !muted;
    setMutedState(nextMuted);
    invoke("set_muted", { muted: nextMuted }).catch(() => {});
  }, [muted]);

  return { level, muted, setLevel, toggleMute };
}

// ── Tile ─────────────────────────────────────────────────────────────────────

export const TileComponent: React.FC<WidgetTileProps> = ({
  size,
  isActive,
  onClick,
}) => {
  const { level, muted } = useVolume();

  return (
    <button
      className={`${styles.tile} ${isActive ? styles.active : ""} ${muted ? styles.muted : ""}`}
      onClick={onClick}
      title={muted ? "Muted" : `Volume: ${level}%`}
    >
      <span className={styles.icon}>
        <VolumeIcon level={level} muted={muted} />
      </span>
      {size !== "icon" && (
        <span className={styles.levelText}>{muted ? "Muted" : `${level}%`}</span>
      )}
    </button>
  );
};

// ── Flyout ───────────────────────────────────────────────────────────────────

export const FlyoutComponent: React.FC<WidgetFlyoutProps> = () => {
  const { level, muted, setLevel, toggleMute } = useVolume();

  return (
    <div className={styles.flyout}>
      <div className={styles.flyoutHeader}>
        <span className={styles.flyoutIcon}>
          <VolumeIcon level={level} muted={muted} />
        </span>
        <span className={styles.flyoutLevel}>{muted ? "Muted" : `${level}%`}</span>
      </div>

      {/* Vertical slider */}
      <div className={styles.sliderWrap}>
        <input
          type="range"
          min={0}
          max={100}
          value={muted ? 0 : level}
          className={styles.slider}
          onChange={(e) => {
            const v = Number(e.target.value);
            setLevel(v);
            if (muted && v > 0) toggleMute(); // un-mute on drag
          }}
          aria-label="Volume"
          disabled={muted}
        />
        <div className={styles.sliderTrackLabels}>
          <span>100</span>
          <span>50</span>
          <span>0</span>
        </div>
      </div>

      <button
        className={`${styles.muteBtn} ${muted ? styles.muteBtnActive : ""}`}
        onClick={toggleMute}
        aria-label={muted ? "Unmute" : "Mute"}
      >
        {muted ? <Volume2 size={15} /> : <VolumeX size={15} />}
        <span>{muted ? "Unmute" : "Mute"}</span>
      </button>
    </div>
  );
};
