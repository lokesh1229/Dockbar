import type { WidgetManifest } from "@/types";

export const manifest: WidgetManifest = {
  id: "notes",
  name: "Quick Note",
  group: "Productivity",
  description: "Sticky-note style quick notes, persisted locally.",
  supportedSizes: ["icon", "small"],
  defaultSize: "icon",
  defaultSettings: {},
  settingsSchema: {},
};
