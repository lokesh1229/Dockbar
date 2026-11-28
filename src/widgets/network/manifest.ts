import type { WidgetManifest } from "@/types";
export const manifest: WidgetManifest = {
  id: "network",
  name: "Network",
  group: "System",
  description: "Live upload and download speed.",
  supportedSizes: ["small", "wide"],
  defaultSize: "small",
  defaultSettings: {},
  settingsSchema: {},
};
