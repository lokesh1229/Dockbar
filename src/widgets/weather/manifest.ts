import type { WidgetManifest } from "@/types";
export const manifest: WidgetManifest = {
  id: "weather",
  name: "Weather",
  group: "Weather",
  description: "Current temperature, condition, and 5-day forecast via Open-Meteo.",
  supportedSizes: ["small", "wide"],
  defaultSize: "small",
  defaultSettings: { lat: 40.7128, lon: -74.006, units: "celsius", cityName: "New York" },
  settingsSchema: {
    type: "object",
    properties: {
      lat:      { type: "number", title: "Latitude" },
      lon:      { type: "number", title: "Longitude" },
      units:    { type: "string", enum: ["celsius", "fahrenheit"], title: "Units" },
      cityName: { type: "string", title: "City name (display only)" },
    },
  },
};
