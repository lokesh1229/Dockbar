import React, { useEffect, useRef, useState } from "react";
import { useDockStore, applyTheme, applyDockSize } from "@/store/useDockStore";
import { AppsZone } from "./AppsZone";
import { WidgetsZone } from "./WidgetsZone";
import { DockContextMenu } from "./DockContextMenu";
import styles from "./Dock.module.css";

export const Dock: React.FC = () => {
  const { config, init } = useDockStore();
  const dockRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    init();
  }, []);

  // Apply theme and size on every config change
  useEffect(() => {
    applyTheme(config.theme);
    applyDockSize(config.dockSize);
    // Propagate accent colour as CSS variable
    document.documentElement.style.setProperty("--accent", config.accentColor);
  }, [config.theme, config.dockSize, config.accentColor]);

  return (
    <div
      ref={dockRef}
      className={`${styles.dock} ${config.floatingPill ? styles.floating : ""}`}
      data-theme={config.theme}
      data-edge={config.dockEdge}
    >
      {/* Apps zone — left side: pinned + running apps */}
      <AppsZone />

      {/* Divider rule */}
      <div className={styles.divider} role="separator" />

      {/* Widgets zone — takes all remaining space */}
      <WidgetsZone />

      {/* Right-click context menu */}
      <DockContextMenu dockRef={dockRef} />
    </div>
  );
};
