/**
 * Central Zustand store for DockBar.
 * All cross-widget state lives here; widget-local state lives inside the widget component.
 */
import { create } from "zustand";
import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import type { DockConfig, WidgetLayout, SystemSnapshot, MediaSession, AppWindow } from "@/types";

interface DockStore {
  // ── Config ────────────────────────────────────────────────────────────────
  config: DockConfig;
  layout: WidgetLayout;

  // ── Live data ─────────────────────────────────────────────────────────────
  system: SystemSnapshot | null;
  media: MediaSession | null;
  apps: AppWindow[];

  // ── UI state ──────────────────────────────────────────────────────────────
  activeFlyout: string | null;   // instanceId of the open flyout, or null
  pickerOpen: boolean;

  // ── Actions ───────────────────────────────────────────────────────────────
  init: () => Promise<void>;
  setConfig: (patch: Partial<DockConfig>) => Promise<void>;
  setLayout: (layout: WidgetLayout) => Promise<void>;
  openFlyout: (instanceId: string) => void;
  closeFlyout: () => void;
  togglePicker: () => void;
}

export const useDockStore = create<DockStore>((set, get) => ({
  config: defaultConfig(),
  layout: { items: [] },
  system: null,
  media: null,
  apps: [],
  activeFlyout: null,
  pickerOpen: false,

  init: async () => {
    try {
      const [config, layout] = await Promise.all([
        invoke<DockConfig>("get_config"),
        invoke<WidgetLayout>("get_widgets_layout"),
      ]);
      set({ config, layout });

      // Apply theme and size immediately.
      applyTheme(config.theme);
      applyDockSize(config.dockSize);

      // Subscribe to Rust-pushed events.
      await listen<SystemSnapshot>("system:snapshot", (e) =>
        set({ system: e.payload })
      );
      await listen<MediaSession>("media:updated", (e) =>
        set({ media: e.payload })
      );
      await listen<AppWindow[]>("apps:updated", (e) =>
        set({ apps: e.payload })
      );
    } catch (err) {
      console.error("DockStore init failed:", err);
    }
  },

  setConfig: async (patch) => {
    const next = { ...get().config, ...patch };
    set({ config: next });
    await invoke("set_config", { config: next });
    applyTheme(next.theme);
    applyDockSize(next.dockSize);
  },

  setLayout: async (layout) => {
    set({ layout });
    await invoke("set_widgets_layout", { layout });
  },

  openFlyout: (instanceId) => set({ activeFlyout: instanceId }),
  closeFlyout: () => set({ activeFlyout: null }),
  togglePicker: () => set((s) => ({ pickerOpen: !s.pickerOpen })),
}));

// ── Helpers ───────────────────────────────────────────────────────────────────

function defaultConfig(): DockConfig {
  return {
    dockEdge: "bottom",
    dockSize: "medium",
    theme: "midnight",
    taskbarMode: "autohide",
    launchAtStartup: false,
    accentColor: "#0A84FF",
    fullscreenAutohide: true,
    floatingPill: false,
  };
}

export function applyTheme(theme: string) {
  document.documentElement.setAttribute("data-theme", theme);
  document.documentElement.style.setProperty(
    "--pill-radius",
    theme === "ios-glass" || theme === "liquid-glass" ? "18px" : "0px"
  );
}

export function applyDockSize(size: string) {
  const h = size === "small" ? "44px" : size === "large" ? "72px" : "56px";
  document.documentElement.style.setProperty("--dock-h", h);
}
