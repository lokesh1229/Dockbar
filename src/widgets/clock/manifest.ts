import type { WidgetManifest } from "@/types";

export const manifest: WidgetManifest = {
  id: "clock-digital",
  name: "Clock",
  group: "Clocks",
  description: "Digital clock with optional date, seconds, and world-clock overlay.",
  supportedSizes: ["small", "wide"],
  defaultSize: "small",
  defaultSettings: {
    showSeconds: true,
    showDate: true,
    format24h: false,
    timezone: "local",
  },
  settingsSchema: {
    type: "object",
    properties: {
      showSeconds: { type: "boolean", title: "Show seconds" },
      showDate:    { type: "boolean", title: "Show date" },
      format24h:   { type: "boolean", title: "24-hour format" },
      timezone:    { type: "string",  title: "Time zone (IANA or 'local')" },
    },
  },
};
