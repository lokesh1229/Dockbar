import React, { useState, useMemo } from "react";
import {
  Search, Clock, Settings, Cpu, Folder, Headphones,
  Sparkles, BarChart2, Users, TrendingUp, DollarSign,
  Cloud, Mail, Grid, X
} from "lucide-react";
import { useDockStore } from "@/store/useDockStore";
import { getAllWidgets, getWidgetsByGroup } from "@/widgets/registry";
import type { WidgetGroup } from "@/types";
import styles from "./WidgetPicker.module.css";

const GROUP_ICONS: Record<string, React.ReactNode> = {
  "All Widgets":    <Grid size={15} />,
  "Clocks":         <Clock size={15} />,
  "Productivity":   <Settings size={15} />,
  "System":         <Cpu size={15} />,
  "Apps & Files":   <Folder size={15} />,
  "Media & Audio":  <Headphones size={15} />,
  "AI":             <Sparkles size={15} />,
  "Analytics":      <BarChart2 size={15} />,
  "Social":         <Users size={15} />,
  "Stocks":         <TrendingUp size={15} />,
  "Finance":        <DollarSign size={15} />,
  "Weather":        <Cloud size={15} />,
  "Online & Mail":  <Mail size={15} />,
  "Screen Time":    <BarChart2 size={15} />,
};

const SIDEBAR_GROUPS = [
  "All Widgets","Clocks","Productivity","System",
  "Apps & Files","Media & Audio","AI","Analytics",
  "Social","Stocks","Finance","Weather","Online & Mail",
];

export const WidgetPicker: React.FC = () => {
  const { layout, setLayout } = useDockStore();
  const [activeGroup, setActiveGroup] = useState("All Widgets");
  const [query, setQuery] = useState("");

  const all = getAllWidgets();
  const totalInBar = layout.items.length;

  const displayed = useMemo(() => {
    let list = activeGroup === "All Widgets" ? all : all.filter((w) => w.manifest.group === activeGroup);
    if (query.trim()) {
      const q = query.toLowerCase();
      list = list.filter((w) =>
        w.manifest.name.toLowerCase().includes(q) ||
        w.manifest.description.toLowerCase().includes(q)
      );
    }
    return list;
  }, [activeGroup, query, all]);

  // Group displayed widgets by their group for the "All Widgets" view
  const grouped = useMemo(() => {
    if (activeGroup !== "All Widgets") return { [activeGroup]: displayed };
    const map: Record<string, typeof displayed> = {};
    for (const w of displayed) {
      (map[w.manifest.group] = map[w.manifest.group] ?? []).push(w);
    }
    return map;
  }, [activeGroup, displayed]);

  const addWidget = (id: string) => {
    const reg = all.find((w) => w.manifest.id === id);
    if (!reg) return;
    setLayout({
      ...layout,
      items: [...layout.items, {
        id: reg.manifest.id,
        instanceId: `${reg.manifest.id}-${Date.now()}`,
        position: "right",
        size: reg.manifest.defaultSize,
        settings: { ...reg.manifest.defaultSettings },
      }],
    });
  };

  return (
    <div className={styles.root} data-theme="midnight">
      {/* Sidebar */}
      <nav className={styles.sidebar}>
        <div className={styles.searchWrap}>
          <Search size={13} className={styles.searchIcon} />
          <input
            className={styles.searchInput}
            placeholder="Search widgets"
            value={query}
            onChange={(e) => { setQuery(e.target.value); setActiveGroup("All Widgets"); }}
          />
        </div>
        {SIDEBAR_GROUPS.map((g) => (
          <button
            key={g}
            className={`${styles.groupBtn} ${activeGroup === g && !query ? styles.groupActive : ""}`}
            onClick={() => { setActiveGroup(g); setQuery(""); }}
          >
            <span className={styles.groupIcon}>{GROUP_ICONS[g]}</span>
            {g}
          </button>
        ))}
      </nav>

      {/* Main content */}
      <main className={styles.main}>
        <div className={styles.mainHeader}>
          <span className={styles.mainTitle}>
            {query ? `Results for "${query}"` : activeGroup === "All Widgets" ? "All Widgets" : activeGroup}
          </span>
          <span className={styles.mainCount}>{displayed.length} &nbsp; {totalInBar} in bar</span>
          <button className={styles.mainClose} onClick={() => window.close()} title="Close">
            <X size={16} />
          </button>
        </div>

        {Object.entries(grouped).map(([group, widgets]) => (
          <div key={group} className={styles.groupSection}>
            {activeGroup === "All Widgets" && (
              <div className={styles.groupLabel}>
                <span>{GROUP_ICONS[group]}</span>
                {group}
              </div>
            )}
            <div className={styles.grid}>
              {widgets.map((reg) => (
                <WidgetCard key={reg.manifest.id} reg={reg} onAdd={() => addWidget(reg.manifest.id)} />
              ))}
            </div>
          </div>
        ))}

        {displayed.length === 0 && (
          <div className={styles.empty}>No widgets found.</div>
        )}
      </main>
    </div>
  );
};

const WidgetCard: React.FC<{
  reg: ReturnType<typeof getAllWidgets>[0];
  onAdd: () => void;
}> = ({ reg, onAdd }) => {
  const handleDragStart = (e: React.DragEvent) => {
    e.dataTransfer.setData("widget-id", reg.manifest.id);
    e.dataTransfer.effectAllowed = "copy";
  };

  return (
    <div className={styles.card} draggable onDragStart={handleDragStart} title={reg.manifest.description}>
      <div className={styles.preview}>
        <reg.TileComponent
          instanceId="preview"
          size={reg.manifest.defaultSize}
          settings={reg.manifest.defaultSettings}
          isActive={false}
          onClick={onAdd}
        />
      </div>
      <span className={styles.cardName}>{reg.manifest.name}</span>
      <button className={styles.addBtn} onClick={onAdd} aria-label={`Add ${reg.manifest.name}`}>+</button>
    </div>
  );
};
