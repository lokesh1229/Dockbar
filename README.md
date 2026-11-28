# DockBar

A modern Windows 10/11 taskbar replacement with a live widget dock.
Frameless, always-on-top, registered as a real AppBar so maximised apps respect it.

---

## Features

- **Dock window** – top or bottom edge, full-width or floating pill, AppBar-registered.
- **Apps zone** – pinned and running apps, running dot, focused pill, bounce on launch.
- **Widget system** – 12 built-in widgets, drag-and-drop picker, per-instance settings.
- **Five themes** – Black, White, Midnight, iOS Glass, Liquid Glass (GPU refraction with CSS fallback).
- **Three dock sizes** – Small (44 px), Medium (56 px), Large (72 px).
- **Fully local** – no account, no telemetry, screen-time data in local SQLite only.

---

## Prerequisites

| Tool | Version | Install |
|------|---------|---------|
| Rust + Cargo | 1.77+ | [rustup.rs](https://rustup.rs/) |
| Node.js | 18+ | [nodejs.org](https://nodejs.org/) |
| WebView2 | any | Bundled with Windows 11; [download for Win10](https://developer.microsoft.com/en-us/microsoft-edge/webview2/) |
| Tauri CLI | 2.x | `npm install` (dev dep) |

Install Rust:
```powershell
winget install Rustlang.Rustup
rustup default stable
rustup target add x86_64-pc-windows-msvc
```

---

## Build and run

```powershell
# 1. Clone / open the workspace
cd d:\SmartDockBar

# 2. Install JS dependencies
npm install

# 3. Development (hot-reload)
npm run tauri dev

# 4. Production build
npm run tauri build
# → Installer at: src-tauri/target/release/bundle/msi/DockBar_*.msi
```

---

## Project structure

```
SmartDockBar/
├── src/                        React + TypeScript frontend
│   ├── dock/                   Dock window, apps zone, widget zone, flyout
│   │   ├── Dock.tsx
│   │   ├── AppsZone.tsx
│   │   ├── WidgetsZone.tsx
│   │   ├── Flyout.tsx
│   │   ├── Sparkline.tsx
│   │   └── DockContextMenu.tsx
│   ├── widgets/                Widget registry + all widget modules
│   │   ├── registry.ts         Central registry (add new widgets here)
│   │   ├── clock/
│   │   ├── cpu-ram/
│   │   ├── network/
│   │   ├── battery/
│   │   ├── weather/
│   │   ├── media/
│   │   ├── pomodoro/
│   │   ├── stopwatch/
│   │   ├── todos/
│   │   ├── notes/
│   │   ├── volume/
│   │   └── screen-time/
│   ├── picker/                 Widget picker window
│   ├── settings/               Settings window
│   ├── store/                  Zustand global store
│   ├── styles/                 CSS tokens, themes, global reset
│   └── types.ts                TypeScript types mirroring Rust structs
│
└── src-tauri/                  Rust backend
    ├── src/
    │   ├── lib.rs              App setup, plugin init, background workers
    │   ├── appbar.rs           SHAppBarMessage registration
    │   ├── taskbar.rs          Native taskbar autohide / restore
    │   ├── apps.rs             EnumWindows + shell hook
    │   ├── media.rs            Windows SMTC (now playing)
    │   ├── system.rs           CPU / RAM / network via sysinfo
    │   ├── screentime.rs       Foreground-app tracker + SQLite
    │   ├── storage.rs          Config and layout JSON persistence
    │   ├── commands.rs         Tauri IPC commands
    │   └── tray.rs             System tray menu
    ├── tauri.conf.json
    ├── Cargo.toml
    └── capabilities/
        └── default.json        Minimum permission set
```

---

## Adding a new widget

1. **Create the folder**: `src/widgets/<your-id>/`

2. **Write the manifest** (`manifest.ts`):
   ```typescript
   import type { WidgetManifest } from "@/types";
   export const manifest: WidgetManifest = {
     id: "my-widget",
     name: "My Widget",
     group: "System",           // must match one of the 12 group names
     description: "...",
     supportedSizes: ["small"], // "icon" | "small" | "wide"
     defaultSize: "small",
     defaultSettings: { key: "value" },
     settingsSchema: { type: "object", properties: { key: { type: "string" } } },
   };
   ```

3. **Write the components** (`MyWidget.tsx`):
   ```tsx
   export const TileComponent: React.FC<WidgetTileProps> = ({ settings, isActive, onClick }) => (
     <button className={...} onClick={onClick}>...</button>
   );
   export const FlyoutComponent: React.FC<WidgetFlyoutProps> = ({ settings, onSettingsChange }) => (
     <div>...</div>
   );
   ```

4. **Add an `index.ts`**:
   ```typescript
   export { manifest } from "./manifest";
   export { TileComponent, FlyoutComponent } from "./MyWidget";
   ```

5. **Register it** in `src/widgets/registry.ts`:
   ```typescript
   import { manifest as myManifest, TileComponent as MyTile, FlyoutComponent as MyFlyout } from "./my-widget";
   register({ manifest: myManifest, TileComponent: MyTile, FlyoutComponent: MyFlyout });
   ```

6. If the widget needs live data, add a Rust command in `commands.rs`, emit events from a background task in `lib.rs`, and subscribe in the component with `listen<T>("my:event", ...)`.

---

## Running tests

```powershell
# JavaScript unit tests
npm test

# Rust tests
cd src-tauri
cargo test
```

---

## Manual test checklist

### Multi-monitor
- [ ] Dock appears only on the primary monitor initially.
- [ ] Dragging the dock (via Settings → Position) to the other edge re-registers the AppBar.
- [ ] Connecting/disconnecting a monitor does not crash the app.
- [ ] On a 4K + 1080p setup, DPI scaling looks correct on both monitors.

### DPI and resolution
- [ ] At 125%, 150%, and 200% scale the dock height and icons are proportionally sized.
- [ ] No blurry text at any DPI setting.

### Fullscreen apps
- [ ] DockBar hides automatically when a game or fullscreen video app starts.
- [ ] DockBar reappears when the fullscreen app exits.

### Explorer restart
- [ ] Killing `explorer.exe` and restarting it via Task Manager causes DockBar to re-register as an AppBar (work area is still reserved).

### Taskbar restore
- [ ] After `npm run tauri dev` with taskbar mode = "autohide", killing the process restores the taskbar to its original state.
- [ ] After an unclean kill (Task Manager), the next launch detects the orphaned state and cleans up.

### Performance
- [ ] CPU usage < 1% at idle (no open flyouts, no animations in progress).
- [ ] RAM usage < 80 MB steady-state.
- [ ] No memory leak after 30 minutes idle (check Task Manager).

---

## Signing and auto-update (release only)

1. Generate a signing key pair:
   ```powershell
   npm run tauri signer generate -- -w dockbar.key
   ```
2. Set `TAURI_SIGNING_PRIVATE_KEY` and `TAURI_SIGNING_PRIVATE_KEY_PASSWORD` environment variables.
3. Update the `pubkey` in `tauri.conf.json → plugins → updater`.
4. Host the update manifest at the endpoint specified in `endpoints`.

---

## License

BUSL-1.1 — see `LICENSE`.
