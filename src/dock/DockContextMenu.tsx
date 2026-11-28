import React, { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { invoke } from "@tauri-apps/api/core";
import { useDockStore } from "@/store/useDockStore";
import type { DockConfig } from "@/types";
import styles from "./DockContextMenu.module.css";

interface Props { dockRef: React.RefObject<HTMLElement | null>; }

export const DockContextMenu: React.FC<Props> = ({ dockRef }) => {
  const { config, setConfig, togglePicker } = useDockStore();
  const [visible, setVisible] = useState(false);
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const menuRef = useRef<HTMLDivElement>(null);

  const show = useCallback((e: MouseEvent) => {
    e.preventDefault();
    setPos({ x: e.clientX, y: e.clientY });
    setVisible(true);
  }, []);

  const hide = useCallback(() => setVisible(false), []);

  useEffect(() => {
    const el = dockRef.current;
    if (!el) return;
    el.addEventListener("contextmenu", show as EventListener);
    document.addEventListener("mousedown", (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) hide();
    });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape") hide(); });
    return () => el.removeEventListener("contextmenu", show as EventListener);
  }, [dockRef, show, hide]);

  if (!visible) return null;

  // Clamp so menu never clips off-screen
  const menuW = 192, menuH = 280;
  const x = Math.min(pos.x, window.innerWidth  - menuW - 8);
  const y = Math.min(pos.y, window.innerHeight - menuH - 8);

  return createPortal(
    <div ref={menuRef} className={styles.menu} style={{ left: x, top: y }}>
      <Btn label="Widgets…" onAction={() => { togglePicker(); hide(); }} />
      <div className={styles.sep} />
      <SubMenu label="Size" arrow>
        {(["small","medium","large"] as DockConfig["dockSize"][]).map((s) => (
          <Btn key={s} label={s.charAt(0).toUpperCase()+s.slice(1)}
            active={config.dockSize === s}
            onAction={() => { setConfig({ dockSize: s }); hide(); }} />
        ))}
      </SubMenu>
      <SubMenu label="Theme" arrow>
        {(["black","white","midnight","ios-glass","liquid-glass"] as DockConfig["theme"][]).map((t) => (
          <Btn key={t} label={{ black:"Black", white:"White", midnight:"Midnight",
                "ios-glass":"iOS Glass", "liquid-glass":"Liquid Glass" }[t]}
            active={config.theme === t}
            onAction={() => { setConfig({ theme: t }); hide(); }} />
        ))}
      </SubMenu>
      <SubMenu label="Position" arrow>
        <Btn label="Top"    active={config.dockEdge==="top"}    onAction={() => { setConfig({ dockEdge:"top"    }); hide(); }} />
        <Btn label="Bottom" active={config.dockEdge==="bottom"} onAction={() => { setConfig({ dockEdge:"bottom" }); hide(); }} />
      </SubMenu>
      <div className={styles.sep} />
      <Btn label="Settings" onAction={() => {
        invoke("plugin:window|create", {}).catch(() => {});
        hide();
      }} />
      <div className={styles.sep} />
      <Btn label="Quit DockBar" destructive onAction={() => {
        invoke("restore_taskbar").catch(console.error);
        window.close();
      }} />
    </div>,
    document.body
  );
};

const Btn: React.FC<{
  label: string;
  active?: boolean;
  destructive?: boolean;
  onAction: () => void;
}> = ({ label, active, destructive, onAction }) => (
  <button
    className={`${styles.item} ${active ? styles.active : ""} ${destructive ? styles.destructive : ""}`}
    onClick={onAction}
  >
    {label}
    <span className={styles.check}>✓</span>
  </button>
);

const SubMenu: React.FC<{ label: string; arrow?: boolean; children: React.ReactNode }> = ({ label, children }) => {
  const [open, setOpen] = useState(false);
  return (
    <div className={styles.sub} onMouseEnter={() => setOpen(true)} onMouseLeave={() => setOpen(false)}>
      <button className={`${styles.item} ${styles.hasSubmenu}`}>
        {label} <span className={styles.arrow}>›</span>
      </button>
      {open && <div className={styles.subPanel}>{children}</div>}
    </div>
  );
};
