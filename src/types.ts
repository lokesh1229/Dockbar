/** Shared TypeScript types mirroring Rust serde structs. */

export interface DockConfig {
  dockEdge: "top" | "bottom";
  dockSize: "small" | "medium" | "large";
  theme: "black" | "white" | "midnight" | "ios-glass" | "liquid-glass";
  taskbarMode: "unchanged" | "autohide" | "hidden";
  launchAtStartup: boolean;
  accentColor: string;
  fullscreenAutohide: boolean;
  floatingPill: boolean;
}

export interface WidgetLayout {
  items: WidgetItem[];
}

export interface WidgetItem {
  id: string;
  instanceId: string;
  position: "left" | "center" | "right";
  size: "icon" | "small" | "wide";
  settings: Record<string, unknown>;
}

export interface SystemSnapshot {
  cpuPercent: number;
  ramUsedGb: number;
  ramTotalGb: number;
  netRecvKbps: number;
  netSendKbps: number;
  cpuTempC: number | null;
  batteryPercent: number | null;
  batteryCharging: boolean | null;
  cpuHistory: number[];
  netHistory: number[];
}

export interface MediaSession {
  title: string;
  artist: string;
  album: string;
  artB64: string;
  isPlaying: boolean;
  positionSecs: number;
  durationSecs: number;
  sourceApp: string;
}

export interface AppWindow {
  hwnd: number;
  title: string;
  exePath: string;
  isFocused: boolean;
  isMinimised: boolean;
  isFlashing: boolean;
  iconB64: string;
}

// ── Widget registry types ─────────────────────────────────────────────────────

export type WidgetSize = "icon" | "small" | "wide";
export type WidgetGroup =
  | "Clocks"
  | "Productivity"
  | "System"
  | "Media & Audio"
  | "Weather"
  | "Screen Time"
  | "Apps & Files"
  | "AI"
  | "Analytics"
  | "Social"
  | "Stocks"
  | "Finance"
  | "Online & Mail";

export interface WidgetManifest {
  id: string;
  name: string;
  group: WidgetGroup;
  description: string;
  supportedSizes: WidgetSize[];
  defaultSize: WidgetSize;
  defaultSettings: Record<string, unknown>;
  /** JSON Schema for the settings object */
  settingsSchema: Record<string, unknown>;
}

export interface WeatherData {
  temperatureC: number;
  condition: string;
  conditionCode: number;
  windKmh: number;
  humidityPct: number;
  hourly: HourlyWeather[];
  daily: DailyWeather[];
}

export interface HourlyWeather {
  time: string;
  tempC: number;
  code: number;
}

export interface DailyWeather {
  date: string;
  maxC: number;
  minC: number;
  code: number;
}

export interface AppUsageEntry {
  appName: string;
  exePath: string;
  totalSeconds: number;
  date: string;
}

export interface HourlyEntry {
  hour: number;
  seconds: number;
}
