import type { WidgetManifest } from "@/types";

export const manifest: WidgetManifest = {
  id: "screen-time",
  name: "Screen Time",
  group: "Screen Time",
  description: "Today's total screen time and per-app usage.",
  supportedSizes: ["small", "wide"],
  defaultSize: "small",
  defaultSettings: {},
  settingsSchema: {},
};
