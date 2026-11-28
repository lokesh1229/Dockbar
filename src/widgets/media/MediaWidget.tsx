import React from "react";
import { invoke } from "@tauri-apps/api/core";
import { useDockStore } from "@/store/useDockStore";
import { Play, Pause, SkipBack, SkipForward, Music } from "lucide-react";
import type { WidgetTileProps, WidgetFlyoutProps } from "@/widgets/registry";
import styles from "./MediaWidget.module.css";

export const TileComponent: React.FC<WidgetTileProps> = ({ isActive, onClick }) => {
  const media = useDockStore((s) => s.media);

  if (!media || !media.title) {
    return (
      <button className={`${styles.tile} ${isActive ? styles.active : ""}`} onClick={onClick} title="Media">
        <Music size={16} className={styles.idleIcon} />
      </button>
    );
  }

  return (
    <button className={`${styles.tile} ${styles.wide} ${isActive ? styles.active : ""}`} onClick={onClick} title={`${media.title} – ${media.artist}`}>
      <div className={styles.art}>
        {media.artB64
          ? <img src={`data:image/png;base64,${media.artB64}`} alt="Album art" />
          : <Music size={18} />}
      </div>
      <div className={styles.trackInfo}>
        <span className={styles.title}>{media.title}</span>
        <span className={styles.artist}>{media.artist}</span>
      </div>
      <div className={styles.controls} onClick={(e) => e.stopPropagation()}>
        <button onClick={() => invoke("media_prev")} aria-label="Previous"><SkipBack size={13} /></button>
        <button
          onClick={() => invoke("media_play_pause")}
          className={styles.playBtn}
          aria-label={media.isPlaying ? "Pause" : "Play"}
        >
          {media.isPlaying ? <Pause size={14} /> : <Play size={14} />}
        </button>
        <button onClick={() => invoke("media_next")} aria-label="Next"><SkipForward size={13} /></button>
      </div>
    </button>
  );
};

export const FlyoutComponent: React.FC<WidgetFlyoutProps> = () => {
  const media = useDockStore((s) => s.media);
  if (!media || !media.title) return <div className={styles.flyout}><Music size={24} /><span>Nothing playing</span></div>;

  const pct = media.durationSecs > 0 ? (media.positionSecs / media.durationSecs) * 100 : 0;
  const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

  return (
    <div className={styles.flyout}>
      <div className={styles.flyoutArt}>
        {media.artB64
          ? <img src={`data:image/png;base64,${media.artB64}`} alt="Album art" />
          : <Music size={40} />}
      </div>
      <div className={styles.flyoutTitle}>{media.title}</div>
      <div className={styles.flyoutArtist}>{media.artist}</div>
      {media.album && <div className={styles.flyoutAlbum}>{media.album}</div>}
      <div className={styles.progress}>
        <div className={styles.progressFill} style={{ width: `${pct}%` }} />
      </div>
      <div className={styles.times}><span>{fmt(media.positionSecs)}</span><span>{fmt(media.durationSecs)}</span></div>
      <div className={styles.flyoutControls}>
        <button onClick={() => invoke("media_prev")} aria-label="Previous"><SkipBack size={20} /></button>
        <button onClick={() => invoke("media_play_pause")} className={styles.flyoutPlay} aria-label={media.isPlaying ? "Pause" : "Play"}>
          {media.isPlaying ? <Pause size={22} /> : <Play size={22} />}
        </button>
        <button onClick={() => invoke("media_next")} aria-label="Next"><SkipForward size={20} /></button>
      </div>
    </div>
  );
};
