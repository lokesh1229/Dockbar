import type { WidgetManifest } from "@/types";

export const manifest: WidgetManifest = {
  id: "stopwatch",
  name: "Stopwatch",
  group: "Productivity",
  description: "Lap stopwatch.",
  supportedSizes: ["icon", "small"],
  defaultSize: "small",
  defaultSettings: {},
  settingsSchema: {},
};
