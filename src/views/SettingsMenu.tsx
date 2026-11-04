import React from "react";
import { AppSettings } from "./MarkdownEditorPane";
import { Icon } from "../components/Icon";

interface SettingsMenuProps {
  settings: AppSettings;
  onSettingsChange: (newSettings: AppSettings) => void;
  onClose: () => void;
}

export const SettingsMenu: React.FC<SettingsMenuProps> = ({
  settings,
  onSettingsChange,
  onClose,
}) => {
  const isLight = settings.theme === "light";
  const iconSuffix = isLight ? "-light" : "-fill";

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        backgroundColor: "rgba(0, 0, 0, 0.75)",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        zIndex: 1000,
      }}
    >
      <div
        style={{
          width: "600px",
          backgroundColor: isLight ? "#fff" : "#252526",
          border: `1px solid ${isLight ? "#ccc" : "#444"}`,
          borderRadius: "6px",
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
          color: isLight ? "#24292e" : "#d4d4d4",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            padding: "12px 16px",
            backgroundColor: isLight ? "#f1f1f1" : "#2d2d2d",
            borderBottom: `1px solid ${isLight ? "#ccc" : "#333"}`,
            color: isLight ? "#24292e" : "#fff",
            fontSize: "13px",
            fontWeight: 600,
          }}
        >
          <span style={{ display: "flex", alignItems: "center", gap: "6px" }}>
            <Icon name={`gear${iconSuffix}`} size="16px" /> IDE Settings & Preferences
          </span>
          <button
            onClick={onClose}
            style={{
              background: "transparent",
              color: isLight ? "#586069" : "#aaa",
              border: "none",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
            }}
          >
            <Icon name="minus-fill" size="14px" />
          </button>
        </div>

        {/* Padded Settings Body */}
        <div
          style={{
            padding: "20px 24px",
            display: "flex",
            flexDirection: "column",
            gap: "16px",
            fontSize: "13px",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "16px" }}>
            <div>
              <strong>Theme Preference</strong>
              <div style={{ color: isLight ? "#586069" : "#888", fontSize: "11px" }}>
                Switch between dark, light, or custom CSS mode
              </div>
            </div>
            <select
              value={settings.theme}
              onChange={(e) =>
                onSettingsChange({ ...settings, theme: e.target.value as "dark" | "light" | "custom" })
              }
              style={{
                backgroundColor: isLight ? "#fff" : "#3c3c3c",
                color: isLight ? "#24292e" : "#fff",
                border: `1px solid ${isLight ? "#ccc" : "#555"}`,
                borderRadius: "4px",
                padding: "4px 8px",
                flexShrink: 0,
              }}
            >
              <option value="dark">Dark Theme</option>
              <option value="light">Light Theme</option>
              <option value="custom">Custom CSS Theme</option>
            </select>
          </div>

          {settings.theme === "custom" && (
            <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
              <strong>Custom CSS Editor</strong>
              <textarea
                value={settings.customCss}
                onChange={(e) => onSettingsChange({ ...settings, customCss: e.target.value })}
                rows={6}
                style={{
                  backgroundColor: "#1e1e1e",
                  color: "#d4d4d4",
                  fontFamily: "Consolas, monospace",
                  fontSize: "12px",
                  padding: "8px",
                  borderRadius: "4px",
                  border: "1px solid #444",
                  resize: "vertical",
                }}
              />
            </div>
          )}

          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "16px" }}>
            <div>
              <strong>Experimental Circle Right-Click Menu</strong>
              <div style={{ color: isLight ? "#586069" : "#888", fontSize: "11px" }}>
                Use radial layout for quick text formatting
              </div>
            </div>
            <input
              type="checkbox"
              checked={settings.useRadialMenu}
              onChange={(e) => onSettingsChange({ ...settings, useRadialMenu: e.target.checked })}
              style={{ cursor: "pointer", flexShrink: 0 }}
            />
          </div>

          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "16px" }}>
            <div>
              <strong>Action Clarifier Popup (Toast)</strong>
              <div style={{ color: isLight ? "#586069" : "#888", fontSize: "11px" }}>
                Display toast notifications at the bottom of the screen
              </div>
            </div>
            <input
              type="checkbox"
              checked={settings.showActionClarifier}
              onChange={(e) => onSettingsChange({ ...settings, showActionClarifier: e.target.checked })}
              style={{ cursor: "pointer", flexShrink: 0 }}
            />
          </div>

          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "16px" }}>
            <div>
              <strong>Media Reference Mode</strong>
              <div style={{ color: isLight ? "#586069" : "#888", fontSize: "11px" }}>
                Choose whether referencing video/image files opens them separately in the split viewer or embeds them inside the note editor
              </div>
            </div>
            <select
              value={settings.mediaReferenceMode || "split"}
              onChange={(e) =>
                onSettingsChange({
                  ...settings,
                  mediaReferenceMode: e.target.value as "split" | "embed",
                })
              }
              style={{
                backgroundColor: isLight ? "#fff" : "#3c3c3c",
                color: isLight ? "#24292e" : "#fff",
                border: `1px solid ${isLight ? "#ccc" : "#555"}`,
                borderRadius: "4px",
                padding: "4px 8px",
                flexShrink: 0,
              }}
            >
              <option value="split">Open Separately (Split Viewer)</option>
              <option value="embed">Embed Inside Editor</option>
            </select>
          </div>
        </div>

        <div
          style={{
            padding: "12px 16px",
            backgroundColor: isLight ? "#f1f1f1" : "#2d2d2d",
            borderTop: `1px solid ${isLight ? "#ccc" : "#333"}`,
            display: "flex",
            justifyContent: "flex-end",
          }}
        >
          <button
            onClick={onClose}
            style={{
              backgroundColor: "#0e639c",
              color: "#fff",
              border: "none",
              borderRadius: "4px",
              padding: "6px 14px",
              cursor: "pointer",
              fontWeight: 600,
              fontSize: "12px",
            }}
          >
            Save & Close
          </button>
        </div>
      </div>
    </div>
  );
};