// src/views/UnsupportedFilePane.tsx
import React, { useState } from "react";
import { AppSettings } from "./MarkdownEditorPane";
import { Icon } from "../components/Icon";

export interface UnsupportedFileInfo {
  filePath: string;
  fileName: string;
  reason: string;
}

interface UnsupportedFilePaneProps {
  info: UnsupportedFileInfo;
  onClosePane: () => void;
  settings: AppSettings;
}

/**
 * [MVC View] UnsupportedFilePane
 * Renders a graceful fallback view when an unsupported or corrupt file is encountered,
 * providing format diagnostic messages and an "Open in System Default Application" action.
 */
export const UnsupportedFilePane: React.FC<UnsupportedFilePaneProps> = ({
  info,
  onClosePane,
  settings,
}) => {
  const isLight = settings.theme === "light";
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const handleOpenExternal = async () => {
    try {
      // Attempt to copy path or invoke system opener if available
      await navigator.clipboard.writeText(info.filePath);
      setStatusMsg("Full system path copied to clipboard for opening in your OS default app.");
    } catch (err) {
      console.error("Failed to open external application:", err);
    }
  };

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        height: "100%",
        width: "100%",
        backgroundColor: isLight ? "#ffffff" : "#1e1e1e",
        color: isLight ? "#24292e" : "#d4d4d4",
        border: `1px solid ${isLight ? "#d1d5da" : "#333333"}`,
        borderRadius: "4px",
        overflow: "hidden",
        boxSizing: "border-box",
      }}
    >
      {/* Top Bar */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          padding: "8px 12px",
          backgroundColor: isLight ? "#f3f3f3" : "#252526",
          borderBottom: `1px solid ${isLight ? "#d1d5da" : "#333333"}`,
          fontSize: "12px",
        }}
      >
        <span style={{ fontWeight: 600 }}>{info.fileName} — Diagnostic Fallback</span>
        <button
          onClick={onClosePane}
          style={{
            background: "transparent",
            color: "inherit",
            border: "none",
            cursor: "pointer",
            padding: "4px",
            display: "flex",
            alignItems: "center",
          }}
          title="Close Pane"
        >
          <Icon name="minus-fill" size="14px" />
        </button>
      </div>

      {/* Diagnostic Card Body */}
      <div
        style={{
          flex: 1,
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          padding: "24px",
        }}
      >
        <div
          style={{
            maxWidth: "460px",
            padding: "24px",
            borderRadius: "8px",
            backgroundColor: isLight ? "#f8f9fa" : "#252526",
            border: `1px solid ${isLight ? "#d1d5da" : "#444"}`,
            textAlign: "center",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: "12px",
            boxShadow: "0 4px 16px rgba(0,0,0,0.25)",
          }}
        >
          <div
            style={{
              width: "44px",
              height: "44px",
              borderRadius: "50%",
              backgroundColor: "rgba(244, 135, 113, 0.15)",
              color: "#f48771",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: "20px",
              fontWeight: 700,
            }}
          >
            !
          </div>

          <h3 style={{ margin: 0, fontSize: "15px" }}>
            File format not supported for in-app viewing
          </h3>

          <p style={{ margin: 0, fontSize: "12.5px", color: isLight ? "#586069" : "#aaa", lineHeight: 1.5 }}>
            {info.reason}
          </p>

          <code
            style={{
              fontSize: "11px",
              padding: "4px 8px",
              borderRadius: "4px",
              backgroundColor: isLight ? "#eaeef2" : "#1e1e1e",
              color: isLight ? "#24292e" : "#ccc",
              maxWidth: "100%",
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
            }}
          >
            {info.filePath}
          </code>

          <button
            onClick={handleOpenExternal}
            style={{
              marginTop: "6px",
              padding: "8px 16px",
              backgroundColor: "#0e639c",
              color: "#ffffff",
              border: "none",
              borderRadius: "4px",
              cursor: "pointer",
              fontWeight: 600,
              fontSize: "12px",
            }}
          >
            Open in System Default Application
          </button>

          {statusMsg && (
            <span style={{ fontSize: "11px", color: "#4ec9b0", marginTop: "4px" }}>
              {statusMsg}
            </span>
          )}
        </div>
      </div>
    </div>
  );
};