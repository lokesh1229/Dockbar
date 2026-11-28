import React, { useCallback, useEffect, useRef, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { useDockStore } from "@/store/useDockStore";
import type { AppWindow } from "@/types";
import styles from "./AppsZone.module.css";

export const AppsZone: React.FC = () => {
  const apps = useDockStore((s) => s.apps);

  return (
    <div className={styles.zone} role="toolbar" aria-label="Running applications">
      {apps.map((app) => (
        <AppIcon key={app.hwnd} app={app} />
      ))}
    </div>
  );
};

const AppIcon: React.FC<{ app: AppWindow }> = ({ app }) => {
  const isNew = useRef(true);
  useEffect(() => { isNew.current = false; }, []);

  const handleClick = useCallback(() => {
    invoke("focus_window", { hwnd: app.hwnd }).catch(console.error);
  }, [app.hwnd]);

  const handleAuxClick = useCallback((e: React.MouseEvent) => {
    if (e.button === 1) invoke("launch_app", { exePath: app.exePath }).catch(console.error);
  }, [app.exePath]);

  const handleContextMenu = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    // TODO Milestone 2: show close/pin context menu
  }, []);

  const label = app.title || "App";
  const cls = [
    styles.app,
    app.isFocused  ? styles.focused   : "",
    app.isFlashing ? styles.flashing  : "",
    app.isMinimised? styles.minimised : "",
    isNew.current  ? styles.new       : "",
  ].filter(Boolean).join(" ");

  return (
    <div
      className={cls}
      title={label}
      role="button"
      tabIndex={0}
      aria-label={label}
      aria-pressed={app.isFocused}
      onClick={handleClick}
      onMouseDown={handleAuxClick}
      onContextMenu={handleContextMenu}
      onKeyDown={(e) => e.key === "Enter" && handleClick()}
    >
      <div className={styles.iconWrap}>
        {app.iconB64
          ? <img src={`data:image/png;base64,${app.iconB64}`} alt={label} className={styles.icon} draggable={false} />
          : <div className={styles.defaultIcon}>{label.charAt(0).toUpperCase()}</div>
        }
      </div>
      <span className={styles.dot} aria-hidden="true" />
    </div>
  );
};
