import React, { useRef } from "react";
import { useDockStore } from "@/store/useDockStore";
import { getWidget } from "@/widgets/registry";
import { Flyout } from "./Flyout";
import styles from "./WidgetsZone.module.css";

interface Props {
  editMode?: boolean;
}

export const WidgetsZone: React.FC<Props> = ({ editMode = false }) => {
  const { layout, activeFlyout, openFlyout, closeFlyout, setLayout } = useDockStore();
  const tileRefs = useRef<Map<string, HTMLElement>>(new Map());

  const left   = layout.items.filter((i) => i.position === "left");
  const center = layout.items.filter((i) => i.position === "center");
  const right  = layout.items.filter((i) => i.position === "right");

  const handleSettingsChange = (instanceId: string, patch: Record<string, unknown>) => {
    setLayout({
      ...layout,
      items: layout.items.map((item) =>
        item.instanceId === instanceId
          ? { ...item, settings: { ...item.settings, ...patch } }
          : item
      ),
    });
  };

  const removeWidget = (instanceId: string) => {
    setLayout({ ...layout, items: layout.items.filter((i) => i.instanceId !== instanceId) });
  };

  function renderSection(items: typeof layout.items) {
    return items.map((item) => {
      const reg = getWidget(item.id);
      if (!reg) return null;
      const { TileComponent, FlyoutComponent } = reg;
      const isActive = activeFlyout === item.instanceId;

      return (
        <div
          key={item.instanceId}
          className={styles.tileWrap}
          ref={(el) => {
            if (el) tileRefs.current.set(item.instanceId, el);
            else    tileRefs.current.delete(item.instanceId);
          }}
        >
          <TileComponent
            instanceId={item.instanceId}
            size={item.size}
            settings={item.settings}
            isActive={isActive}
            onClick={() => isActive ? closeFlyout() : openFlyout(item.instanceId)}
          />

          {/* Edit-mode minus badge */}
          {editMode && (
            <button
              className={styles.minusBadge}
              onClick={(e) => { e.stopPropagation(); removeWidget(item.instanceId); }}
              aria-label={`Remove ${reg.manifest.name}`}
              title={`Remove ${reg.manifest.name}`}
            >
              −
            </button>
          )}

          {/* Open flyout */}
          {isActive && !editMode && (
            <Flyout
              anchorEl={tileRefs.current.get(item.instanceId) ?? null}
              onClose={closeFlyout}
            >
              <FlyoutComponent
                instanceId={item.instanceId}
                settings={item.settings}
                onClose={closeFlyout}
                onSettingsChange={(p) => handleSettingsChange(item.instanceId, p)}
              />
            </Flyout>
          )}
        </div>
      );
    });
  }

  return (
    <div className={styles.zone}>
      <div className={styles.section}>{renderSection(left)}</div>
      <div className={styles.section}>{renderSection(center)}</div>
      <div className={styles.section}>{renderSection(right)}</div>
    </div>
  );
};
