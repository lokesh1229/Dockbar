/**
 * Unit tests for the widget registry.
 * Run with: npm test
 */
import { describe, it, expect } from "vitest";
import { getWidget, getAllWidgets, getWidgetsByGroup, getAllGroups } from "./registry";

describe("widget registry", () => {
  it("contains all expected widgets", () => {
    const ids = getAllWidgets().map((w) => w.manifest.id);
    expect(ids).toContain("clock-digital");
    expect(ids).toContain("cpu-ram");
    expect(ids).toContain("weather");
    expect(ids).toContain("media");
    expect(ids).toContain("battery");
    expect(ids).toContain("network");
    expect(ids).toContain("pomodoro");
    expect(ids).toContain("stopwatch");
    expect(ids).toContain("todos");
    expect(ids).toContain("notes");
    expect(ids).toContain("volume");
    expect(ids).toContain("screen-time");
  });

  it("returns undefined for unknown widget ids", () => {
    expect(getWidget("not-a-widget")).toBeUndefined();
  });

  it("every widget has required manifest fields", () => {
    for (const { manifest } of getAllWidgets()) {
      expect(manifest.id).toBeTruthy();
      expect(manifest.name).toBeTruthy();
      expect(manifest.group).toBeTruthy();
      expect(Array.isArray(manifest.supportedSizes)).toBe(true);
      expect(manifest.supportedSizes.length).toBeGreaterThan(0);
      expect(manifest.supportedSizes).toContain(manifest.defaultSize);
    }
  });

  it("groups are non-empty strings", () => {
    const groups = getAllGroups();
    expect(groups.length).toBeGreaterThan(0);
    for (const g of groups) {
      expect(typeof g).toBe("string");
      expect(g.length).toBeGreaterThan(0);
    }
  });

  it("getWidgetsByGroup filters correctly", () => {
    const system = getWidgetsByGroup("System");
    for (const w of system) {
      expect(w.manifest.group).toBe("System");
    }
  });

  it("every widget has a valid defaultSize in supportedSizes", () => {
    for (const { manifest } of getAllWidgets()) {
      expect(manifest.supportedSizes).toContain(manifest.defaultSize);
    }
  });
});
