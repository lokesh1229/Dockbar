import type { WidgetManifest } from "@/types";

export const manifest: WidgetManifest = {
  id: "pomodoro",
  name: "Pomodoro",
  group: "Productivity",
  description: "25/5 Pomodoro timer with custom intervals.",
  supportedSizes: ["icon", "small"],
  defaultSize: "small",
  defaultSettings: {
    workMins: 25,
    breakMins: 5,
    longBreakMins: 15,
    sessionsBeforeLong: 4,
  },
  settingsSchema: {
    type: "object",
    properties: {
      workMins:           { type: "number", title: "Work duration (minutes)" },
      breakMins:          { type: "number", title: "Short break (minutes)" },
      longBreakMins:      { type: "number", title: "Long break (minutes)" },
      sessionsBeforeLong: { type: "number", title: "Sessions before long break" },
    },
  },
};
