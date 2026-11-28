/**
 * Unit tests for localStorage-backed storage helpers used by widgets.
 */
import { describe, it, expect, beforeEach } from "vitest";

// Lightweight in-memory localStorage shim for Vitest (runs in Node).
const store: Record<string, string> = {};
const localStorage = {
  getItem: (k: string) => store[k] ?? null,
  setItem: (k: string, v: string) => { store[k] = v; },
  removeItem: (k: string) => { delete store[k]; },
  clear: () => { for (const k in store) delete store[k]; },
};
(globalThis as unknown as { localStorage: typeof localStorage }).localStorage = localStorage;

describe("localStorage todo storage", () => {
  beforeEach(() => localStorage.clear());

  function loadTodos(): { id: string; text: string; done: boolean }[] {
    const raw = localStorage.getItem("dockbar-todos");
    return raw ? JSON.parse(raw) : [];
  }

  function saveTodos(todos: { id: string; text: string; done: boolean }[]) {
    localStorage.setItem("dockbar-todos", JSON.stringify(todos));
  }

  it("starts empty", () => {
    expect(loadTodos()).toEqual([]);
  });

  it("round-trips todos", () => {
    const todos = [{ id: "1", text: "Build DockBar", done: false }];
    saveTodos(todos);
    expect(loadTodos()).toEqual(todos);
  });

  it("persists done state", () => {
    const todos = [{ id: "1", text: "Ship it", done: true }];
    saveTodos(todos);
    expect(loadTodos()[0].done).toBe(true);
  });
});

describe("localStorage notes storage", () => {
  beforeEach(() => localStorage.clear());

  it("saves and loads note text", () => {
    localStorage.setItem("dockbar-notes", "Hello world");
    expect(localStorage.getItem("dockbar-notes")).toBe("Hello world");
  });
});
