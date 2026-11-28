import type { WidgetManifest } from "@/types";
export const manifest: WidgetManifest = {
  id: "cpu-ram",
  name: "CPU & RAM",
  group: "System",
  description: "Live CPU and RAM usage with sparklines.",
  supportedSizes: ["small", "wide"],
  defaultSize: "small",
  defaultSettings: { showTemp: true },
  settingsSchema: {
    type: "object",
    properties: { showTemp: { type: "boolean", title: "Show CPU temperature" } },
  },
};
