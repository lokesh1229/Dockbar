import type { WidgetManifest } from "@/types";
export const manifest: WidgetManifest = {
  id: "media",
  name: "Now Playing",
  group: "Media & Audio",
  description: "Controls for the active media session via Windows SMTC.",
  supportedSizes: ["wide"],
  defaultSize: "wide",
  defaultSettings: {},
  settingsSchema: {},
};
