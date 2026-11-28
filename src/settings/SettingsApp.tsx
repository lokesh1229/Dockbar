/**
 * Settings window – full configuration UI.
 */
import React from "react";
import { useDockStore } from "@/store/useDockStore";
import { invoke } from "@tauri-apps/api/core";
import styles from "./SettingsApp.module.css";

type ThemeId = "black" | "white" | "midnight" | "ios-glass" | "liquid-glass";
type SizeId  = "small" | "medium" | "large";
type ModeId  = "unchanged" | "autohide" | "hidden";

const THEMES: { id: ThemeId; label: string }[] = [
  { id: "black",        label: "Black" },
  { id: "white",        label: "White" },
  { id: "midnight",     label: "Midnight" },
  { id: "ios-glass",    label: "iOS Glass" },
  { id: "liquid-glass", label: "Liquid Glass" },
];

const SIZES: { id: SizeId; label: string }[] = [
  { id: "small",  label: "Small (44 px)" },
  { id: "medium", label: "Medium (56 px)" },
  { id: "large",  label: "Large (72 px)" },
];

export const SettingsApp: React.FC = () => {
  const { config, setConfig } = useDockStore();

  return (
    <div className={styles.root}>
      <h1 className={styles.title}>DockBar Settings</h1>

      <Section title="Appearance">
        <Row label="Theme">
          <div className={styles.pills}>
            {THEMES.map((t) => (
              <button
                key={t.id}
                className={`${styles.pill} ${config.theme === t.id ? styles.pillActive : ""}`}
                onClick={() => setConfig({ theme: t.id })}
              >
                {t.label}
              </button>
            ))}
          </div>
        </Row>
        <Row label="Dock size">
          <div className={styles.pills}>
            {SIZES.map((s) => (
              <button
                key={s.id}
                className={`${styles.pill} ${config.dockSize === s.id ? styles.pillActive : ""}`}
                onClick={() => setConfig({ dockSize: s.id })}
              >
                {s.label}
              </button>
            ))}
          </div>
        </Row>
        <Row label="Floating pill">
          <Toggle
            checked={config.floatingPill}
            onChange={(v) => setConfig({ floatingPill: v })}
          />
        </Row>
        <Row label="Accent colour">
          <input
            type="color"
            value={config.accentColor}
            onChange={(e) => setConfig({ accentColor: e.target.value })}
            className={styles.colorInput}
          />
        </Row>
      </Section>

      <Section title="Position">
        <Row label="Dock edge">
          <div className={styles.pills}>
            <button className={`${styles.pill} ${config.dockEdge === "top" ? styles.pillActive : ""}`} onClick={() => setConfig({ dockEdge: "top" })}>Top</button>
            <button className={`${styles.pill} ${config.dockEdge === "bottom" ? styles.pillActive : ""}`} onClick={() => setConfig({ dockEdge: "bottom" })}>Bottom</button>
          </div>
        </Row>
      </Section>

      <Section title="Taskbar">
        <Row label="Native taskbar">
          <div className={styles.pills}>
            {(["unchanged","autohide","hidden"] as ModeId[]).map((m) => (
              <button
                key={m}
                className={`${styles.pill} ${config.taskbarMode === m ? styles.pillActive : ""}`}
                onClick={() => {
                  setConfig({ taskbarMode: m });
                  invoke("set_taskbar_visibility", { mode: m }).catch(console.error);
                }}
              >
                {m.charAt(0).toUpperCase() + m.slice(1)}
              </button>
            ))}
          </div>
        </Row>
        <Row label="Hide in fullscreen">
          <Toggle checked={config.fullscreenAutohide} onChange={(v) => setConfig({ fullscreenAutohide: v })} />
        </Row>
      </Section>

      <Section title="Startup">
        <Row label="Launch at login">
          <Toggle checked={config.launchAtStartup} onChange={(v) => setConfig({ launchAtStartup: v })} />
        </Row>
      </Section>

      <div className={styles.footer}>
        <span className={styles.version}>DockBar v0.1.0</span>
      </div>
    </div>
  );
};

const Section: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
  <div className={styles.section}>
    <div className={styles.sectionTitle}>{title}</div>
    {children}
  </div>
);

const Row: React.FC<{ label: string; children: React.ReactNode }> = ({ label, children }) => (
  <div className={styles.row}>
    <span className={styles.rowLabel}>{label}</span>
    <div className={styles.rowControl}>{children}</div>
  </div>
);

const Toggle: React.FC<{ checked: boolean; onChange: (v: boolean) => void }> = ({ checked, onChange }) => (
  <button
    role="switch"
    aria-checked={checked}
    className={`${styles.toggle} ${checked ? styles.toggleOn : ""}`}
    onClick={() => onChange(!checked)}
  >
    <span className={styles.toggleThumb} />
  </button>
);
