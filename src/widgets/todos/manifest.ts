import type { WidgetManifest } from "@/types";

export const manifest: WidgetManifest = {
  id: "todos",
  name: "To-do List",
  group: "Productivity",
  description: "Quick personal to-do list, persisted locally.",
  supportedSizes: ["small", "wide"],
  defaultSize: "small",
  defaultSettings: {},
  settingsSchema: {},
};
