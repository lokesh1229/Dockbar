import type { WidgetManifest } from "@/types";

export const manifest: WidgetManifest = {
  id: "volume",
  name: "Volume",
  group: "Media & Audio",
  description: "System volume control.",
  supportedSizes: ["icon", "small"],
  defaultSize: "icon",
  defaultSettings: {},
  settingsSchema: {},
};
