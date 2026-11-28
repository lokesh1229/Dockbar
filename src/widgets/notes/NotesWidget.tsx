import React, { useCallback, useEffect, useRef, useState } from "react";
import { PencilLine } from "lucide-react";
import type { WidgetTileProps, WidgetFlyoutProps } from "@/widgets/registry";
import styles from "./NotesWidget.module.css";

const STORAGE_KEY = "dockbar-notes";

function loadNote(): string {
  try {
    return localStorage.getItem(STORAGE_KEY) ?? "";
  } catch {
    return "";
  }
}

function saveNote(text: string): void {
  localStorage.setItem(STORAGE_KEY, text);
}

// ── Tile ─────────────────────────────────────────────────────────────────────

export const TileComponent: React.FC<WidgetTileProps> = ({
  size,
  isActive,
  onClick,
}) => {
  const [note] = useState(loadNote);
  const preview = note.trim().slice(0, 40) || "No note yet";

  return (
    <button
      className={`${styles.tile} ${isActive ? styles.active : ""}`}
      onClick={onClick}
      title={preview}
    >
      <PencilLine size={16} className={styles.tileIcon} />
      {size !== "icon" && (
        <span className={styles.tilePreview}>
          {note.trim() ? preview : <span className={styles.empty}>Quick note…</span>}
        </span>
      )}
    </button>
  );
};

// ── Flyout ───────────────────────────────────────────────────────────────────

export const FlyoutComponent: React.FC<WidgetFlyoutProps> = () => {
  const [note, setNote] = useState(loadNote);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    textareaRef.current?.focus();
  }, []);

  const handleChange = useCallback((e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const value = e.target.value;
    setNote(value);
    // Debounce save by 300 ms
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(() => saveNote(value), 300);
  }, []);

  // Flush on unmount
  useEffect(() => {
    return () => {
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
      saveNote(note);
    };
  }, [note]);

  const handleClear = useCallback(() => {
    setNote("");
    saveNote("");
    textareaRef.current?.focus();
  }, []);

  const wordCount = note.trim() ? note.trim().split(/\s+/).length : 0;
  const charCount = note.length;

  return (
    <div className={styles.flyout}>
      <div className={styles.header}>
        <span className={styles.headerTitle}>Quick Note</span>
        <button className={styles.clearBtn} onClick={handleClear} disabled={!note}>
          Clear
        </button>
      </div>

      <textarea
        ref={textareaRef}
        className={styles.textarea}
        value={note}
        onChange={handleChange}
        placeholder="Start typing…"
        spellCheck
      />

      <div className={styles.footer}>
        <span className={styles.footerStat}>{wordCount} word{wordCount !== 1 ? "s" : ""}</span>
        <span className={styles.footerStat}>{charCount} char{charCount !== 1 ? "s" : ""}</span>
      </div>
    </div>
  );
};
