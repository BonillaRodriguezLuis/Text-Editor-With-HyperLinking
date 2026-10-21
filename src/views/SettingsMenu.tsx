import React from "react";
import { AppSettings } from "./MarkdownEditorPane"; // adjust path

interface SettingsMenuProps {
  settings: AppSettings;
  onSettingsChange: (newSettings: AppSettings) => void;
}

export const SettingsMenu: React.FC<SettingsMenuProps> = ({ settings, onSettingsChange }) => {
  return (
    <div style={{ padding: "16px", backgroundColor: settings.theme === "dark" ? "#1e1e1e" : "#fff", color: settings.theme === "dark" ? "#fff" : "#000" }}>
      <h3>⚙️ Editor Settings</h3>
      
      <div style={{ marginBottom: "12px" }}>
        <label>
          <strong>Theme: </strong>
          <select 
            value={settings.theme} 
            onChange={(e) => onSettingsChange({ ...settings, theme: e.target.value as "dark" | "light" })}
          >
            <option value="dark">Dark</option>
            <option value="light">Light</option>
          </select>
        </label>
      </div>

      <div style={{ marginBottom: "12px" }}>
        <label style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <input 
            type="checkbox" 
            checked={settings.useRadialMenu} 
            onChange={(e) => onSettingsChange({ ...settings, useRadialMenu: e.target.checked })}
          />
          Use Experimental Circular Right-Click Menu
        </label>
      </div>

      <div style={{ marginBottom: "12px" }}>
        <label style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <input 
            type="checkbox" 
            checked={settings.showActionClarifier} 
            onChange={(e) => onSettingsChange({ ...settings, showActionClarifier: e.target.checked })}
          />
          Show Action Clarifier Toast (Bottom Popup)
        </label>
      </div>
    </div>
  );
};