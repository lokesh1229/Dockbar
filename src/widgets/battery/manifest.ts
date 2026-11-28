import type { WidgetManifest } from "@/types";
export const manifest: WidgetManifest = {
  id: "battery",
  name: "Battery",
  group: "System",
  description: "Battery level and charging status.",
  supportedSizes: ["icon", "small"],
  defaultSize: "icon",
  defaultSettings: {},
  settingsSchema: {},
};
