import React from "react";
import ReactDOM from "react-dom/client";
import { HashRouter, Routes, Route } from "react-router-dom";
import { Dock } from "@/dock/Dock";
import { WidgetPicker } from "@/picker/WidgetPicker";
import { SettingsApp } from "@/settings/SettingsApp";
import "@/styles/global.css";

// Apply the saved theme/size immediately before first paint to avoid FOUC.
(function bootstrap() {
  try {
    const raw = localStorage.getItem("dockbar-config-preview");
    if (raw) {
      const c = JSON.parse(raw);
      if (c.theme) document.documentElement.setAttribute("data-theme", c.theme);
      const h = c.dockSize === "small" ? "44px" : c.dockSize === "large" ? "72px" : "56px";
      document.documentElement.style.setProperty("--dock-h", h);
    } else {
      document.documentElement.setAttribute("data-theme", "midnight");
    }
  } catch {}
})();

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <HashRouter>
      <Routes>
        <Route path="/" element={<Dock />} />
        <Route path="/picker" element={<WidgetPicker />} />
        <Route path="/settings" element={<SettingsApp />} />
      </Routes>
    </HashRouter>
  </React.StrictMode>
);
