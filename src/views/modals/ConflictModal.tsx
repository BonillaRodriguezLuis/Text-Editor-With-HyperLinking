import React from "react";
import { Icon } from "../../components/Icon";

export interface ConflictData {
  localContent: string;
  diskContent: string;
  resolve: (overwrite: boolean) => void;
}

interface ConflictModalProps {
  conflictData: ConflictData;
  onResolved: () => void;
}

/**
 * [MVC View Subcomponent] ConflictModal
 * Renders a side-by-side comparison when a file is modified externally on disk
 * before auto-save flushes, letting the user choose whether to keep disk changes or overwrite.
 */
export const ConflictModal: React.FC<ConflictModalProps> = ({ conflictData, onResolved }) => {
  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        backgroundColor: "rgba(0, 0, 0, 0.8)",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        zIndex: 2000,
      }}
    >
      <div
        style={{
          width: "85vw",
          height: "85vh",
          backgroundColor: "#252526",
          border: "1px solid #444",
          borderRadius: "6px",
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
          color: "#d4d4d4",
          fontFamily: "Consolas, monospace",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            padding: "12px 16px",
            backgroundColor: "#2d2d2d",
            borderBottom: "1px solid #333",
            color: "#fff",
            fontSize: "13px",
            fontWeight: 600,
          }}
        >
          <span style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <Icon name="warning-diamond-fill" size="16px" /> File Conflict Detected: Modified Externally on Disk
          </span>
          <div style={{ display: "flex", gap: "8px" }}>
            <button
              onClick={() => {
                conflictData.resolve(false);
                onResolved();
              }}
              style={{
                backgroundColor: "#3a3d41",
                color: "#fff",
                border: "none",
                borderRadius: "4px",
                padding: "6px 12px",
                cursor: "pointer",
                fontSize: "12px",
              }}
            >
              Discard Changes (Keep Disk Version)
            </button>
            <button
              onClick={() => {
                conflictData.resolve(true);
                onResolved();
              }}
              style={{
                backgroundColor: "#238636",
                color: "#fff",
                border: "none",
                borderRadius: "4px",
                padding: "6px 12px",
                cursor: "pointer",
                fontSize: "12px",
                fontWeight: 600,
              }}
            >
              Overwrite Disk (Keep My Changes)
            </button>
          </div>
        </div>

        <div style={{ display: "flex", flex: 1, overflow: "hidden" }}>
          <div style={{ flex: 1, display: "flex", flexDirection: "column", borderRight: "1px solid #333" }}>
            <div style={{ padding: "8px 12px", backgroundColor: "#331c1c", color: "#f48771", fontSize: "12px", fontWeight: "bold" }}>
              Disk Version (Modified Externally)
            </div>
            <pre
              style={{
                flex: 1,
                margin: 0,
                padding: "12px",
                overflow: "auto",
                backgroundColor: "#1e1e1e",
                color: "#ce9178",
                fontSize: "13px",
                lineHeight: "1.5",
              }}
            >
              {conflictData.diskContent}
            </pre>
          </div>

          <div style={{ flex: 1, display: "flex", flexDirection: "column" }}>
            <div style={{ padding: "8px 12px", backgroundColor: "#1b3320", color: "#4ec9b0", fontSize: "12px", fontWeight: "bold" }}>
              Your Current Editor Changes
            </div>
            <pre
              style={{
                flex: 1,
                margin: 0,
                padding: "12px",
                overflow: "auto",
                backgroundColor: "#1e1e1e",
                color: "#b5cea8",
                fontSize: "13px",
                lineHeight: "1.5",
              }}
            >
              {conflictData.localContent}
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
};