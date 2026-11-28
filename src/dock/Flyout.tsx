import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useDockStore } from "@/store/useDockStore";
import styles from "./Flyout.module.css";

interface Props {
  anchorEl: HTMLElement | null;
  onClose: () => void;
  children: React.ReactNode;
}

export const Flyout: React.FC<Props> = ({ anchorEl, onClose, children }) => {
  const config  = useDockStore((s) => s.config);
  const panelRef = useRef<HTMLDivElement>(null);
  const dockOnTop = config.dockEdge === "top";

  // Position relative to the anchor tile's bounding rect
  const rect = anchorEl?.getBoundingClientRect();
  const anchorCenterX = rect ? rect.left + rect.width / 2 : 0;

  // Close on outside click
  useEffect(() => {
    const down = (e: MouseEvent) => {
      if (panelRef.current && !panelRef.current.contains(e.target as Node) &&
          anchorEl && !anchorEl.contains(e.target as Node)) {
        onClose();
      }
    };
    document.addEventListener("mousedown", down);
    return () => document.removeEventListener("mousedown", down);
  }, [onClose, anchorEl]);

  // Close on Escape
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", key);
    return () => document.removeEventListener("keydown", key);
  }, [onClose]);

  // Clamp to viewport so panel doesn't clip at screen edges
  const [left, setLeft] = useState(anchorCenterX);
  useLayoutEffect(() => {
    if (!panelRef.current) return;
    const pw = panelRef.current.offsetWidth;
    const vw = window.innerWidth;
    const half = pw / 2;
    setLeft(Math.max(half + 8, Math.min(anchorCenterX, vw - half - 8)));
  }, [anchorCenterX]);

  const dockH = parseInt(getComputedStyle(document.documentElement).getPropertyValue("--dock-h")) || 56;

  const posStyle: React.CSSProperties = {
    position: "fixed",
    left,
    transform: "translateX(-50%)",
    ...(dockOnTop
      ? { top: (rect?.bottom ?? dockH) + 10 }
      : { bottom: dockH + 10 }),
  };

  return createPortal(
    <div
      ref={panelRef}
      className={`${styles.panel} ${dockOnTop ? styles.below : ""}`}
      style={posStyle}
      role="dialog"
      aria-modal="false"
    >
      {/* Arrow pointing at the tile */}
      <div className={dockOnTop ? styles.arrowBelow : styles.arrowAbove} />
      {children}
    </div>,
    document.body
  );
};
