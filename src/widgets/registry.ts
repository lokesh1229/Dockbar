/**
 * Widget registry – the single source of truth for all available widgets.
 * To add a new widget:
 *   1. Create src/widgets/<id>/index.ts  (exports manifest + component)
 *   2. Import and register it here.
 */
import type { WidgetManifest } from "@/types";
import type { ComponentType } from "react";

import { manifest as clockManifest, TileComponent as ClockTile, FlyoutComponent as ClockFlyout } from "./clock";
import { manifest as cpuManifest, TileComponent as CpuTile, FlyoutComponent as CpuFlyout } from "./cpu-ram";
import { manifest as networkManifest, TileComponent as NetworkTile, FlyoutComponent as NetworkFlyout } from "./network";
import { manifest as batteryManifest, TileComponent as BatteryTile, FlyoutComponent as BatteryFlyout } from "./battery";
import { manifest as weatherManifest, TileComponent as WeatherTile, FlyoutComponent as WeatherFlyout } from "./weather";
import { manifest as mediaManifest, TileComponent as MediaTile, FlyoutComponent as MediaFlyout } from "./media";
import { manifest as pomodoroManifest, TileComponent as PomodoroTile, FlyoutComponent as PomodoroFlyout } from "./pomodoro";
import { manifest as stopwatchManifest, TileComponent as StopwatchTile, FlyoutComponent as StopwatchFlyout } from "./stopwatch";
import { manifest as todosManifest, TileComponent as TodosTile, FlyoutComponent as TodosFlyout } from "./todos";
import { manifest as notesManifest, TileComponent as NotesTile, FlyoutComponent as NotesFlyout } from "./notes";
import { manifest as volumeManifest, TileComponent as VolumeTile, FlyoutComponent as VolumeFlyout } from "./volume";
import { manifest as screenTimeManifest, TileComponent as ScreenTimeTile, FlyoutComponent as ScreenTimeFlyout } from "./screen-time";

export interface RegisteredWidget {
  manifest: WidgetManifest;
  TileComponent: ComponentType<WidgetTileProps>;
  FlyoutComponent: ComponentType<WidgetFlyoutProps>;
}

export interface WidgetTileProps {
  instanceId: string;
  size: "icon" | "small" | "wide";
  settings: Record<string, unknown>;
  isActive: boolean;
  onClick: () => void;
}

export interface WidgetFlyoutProps {
  instanceId: string;
  settings: Record<string, unknown>;
  onClose: () => void;
  onSettingsChange: (patch: Record<string, unknown>) => void;
}

const REGISTRY = new Map<string, RegisteredWidget>();

function register(entry: RegisteredWidget) {
  REGISTRY.set(entry.manifest.id, entry);
}

register({ manifest: clockManifest, TileComponent: ClockTile, FlyoutComponent: ClockFlyout });
register({ manifest: cpuManifest, TileComponent: CpuTile, FlyoutComponent: CpuFlyout });
register({ manifest: networkManifest, TileComponent: NetworkTile, FlyoutComponent: NetworkFlyout });
register({ manifest: batteryManifest, TileComponent: BatteryTile, FlyoutComponent: BatteryFlyout });
register({ manifest: weatherManifest, TileComponent: WeatherTile, FlyoutComponent: WeatherFlyout });
register({ manifest: mediaManifest, TileComponent: MediaTile, FlyoutComponent: MediaFlyout });
register({ manifest: pomodoroManifest, TileComponent: PomodoroTile, FlyoutComponent: PomodoroFlyout });
register({ manifest: stopwatchManifest, TileComponent: StopwatchTile, FlyoutComponent: StopwatchFlyout });
register({ manifest: todosManifest, TileComponent: TodosTile, FlyoutComponent: TodosFlyout });
register({ manifest: notesManifest, TileComponent: NotesTile, FlyoutComponent: NotesFlyout });
register({ manifest: volumeManifest, TileComponent: VolumeTile, FlyoutComponent: VolumeFlyout });
register({ manifest: screenTimeManifest, TileComponent: ScreenTimeTile, FlyoutComponent: ScreenTimeFlyout });

export function getWidget(id: string): RegisteredWidget | undefined {
  return REGISTRY.get(id);
}

export function getAllWidgets(): RegisteredWidget[] {
  return Array.from(REGISTRY.values());
}

export function getWidgetsByGroup(group: string): RegisteredWidget[] {
  return getAllWidgets().filter((w) => w.manifest.group === group);
}

export function getAllGroups(): string[] {
  return Array.from(new Set(getAllWidgets().map((w) => w.manifest.group)));
}
