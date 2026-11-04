import React from "react";
import { FileNode } from "../models/WorkspaceDirectory";
import { SaveStatus } from "../models/NoteDocument";
import { WorkspaceTreePane } from "./WorkspaceTreePane";
import { AppSettings } from "./MarkdownEditorPane";
import { Icon } from "../components/Icon";

interface SidebarPaneProps {
  sidebarWidth: number;
  isSidebarCollapsed: boolean;
  sidebarPosition: "left" | "right";
  isResizing: boolean;
  isLoading: boolean;
  rootPath: string | null;
  fileTree: FileNode[];
  activeFilePath: string | null;
  saveStatus: SaveStatus;
  settings: AppSettings;
  onToggleCollapse: (collapsed: boolean) => void;
  onTogglePosition: () => void;
  onSelectWorkspaceFolder: () => void;
  onCreateNewFile: () => void;
  onRefreshWorkspace: () => void;
  onOpenParentFolder: () => void;
  onSelectFile: (node: FileNode) => void;
  onOpenSplitView: (node: FileNode) => void;
  onSetRootFolder: (path: string) => void;
  onShowDocs: () => void;
  onShowSettings: () => void;
  onReferenceFile?: (node: FileNode) => void;
}

const headerCtrlBtnStyle: React.CSSProperties = {
  background: "transparent",
  color: "inherit",
  border: "1px solid var(--border-color, #444)",
  borderRadius: "3px",
  padding: "1px 6px",
  cursor: "pointer",
  fontSize: "12px",
  lineHeight: "1.2",
};

// Dynamic style helpers to respond to light/dark mode
const getIconBtnStyle = (isLight: boolean): React.CSSProperties => ({
  background: isLight ? "#e1e4e8" : "#333333",
  color: isLight ? "#24292e" : "#ffffff",
  border: `1px solid ${isLight ? "#c5c5c5" : "transparent"}`,
  borderRadius: "4px",
  width: "28px",
  height: "28px",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  cursor: "pointer",
  fontSize: "13px",
});

const getSidebarIconBtnStyle = (isLight: boolean): React.CSSProperties => ({
  background: isLight ? "#e1e4e8" : "#2d2d2d",
  color: isLight ? "#24292e" : "#ccc",
  border: `1px solid ${isLight ? "#c5c5c5" : "#444"}`,
  borderRadius: "4px",
  padding: "4px 8px",
  cursor: "pointer",
  fontSize: "15px",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
});

export const SidebarPane: React.FC<SidebarPaneProps> = ({
  sidebarWidth,
  isSidebarCollapsed,
  sidebarPosition,
  isResizing,
  isLoading,
  rootPath,
  fileTree,
  activeFilePath,
  saveStatus,
  settings,
  onToggleCollapse,
  onTogglePosition,
  onSelectWorkspaceFolder,
  onCreateNewFile,
  onRefreshWorkspace,
  onOpenParentFolder,
  onSelectFile,
  onOpenSplitView,
  onReferenceFile,
  onSetRootFolder,
  onShowDocs,
  onShowSettings,
}) => {
  const isLight = settings.theme === "light";
  const iconSuffix = isLight ? "-light" : "-fill";

  return (
    <aside
      style={{
        width: isSidebarCollapsed ? "42px" : `${sidebarWidth}px`,
        minWidth: isSidebarCollapsed ? "42px" : "180px",
        maxWidth: isSidebarCollapsed ? "42px" : "600px",
        flexShrink: 0,
        display: "flex",
        flexDirection: "column",
        backgroundColor: isLight ? "#f0f0f0" : "#252526",
        borderRight: sidebarPosition === "left" && isSidebarCollapsed ? `1px solid ${isLight ? "#ccc" : "#333"}` : "none",
        borderLeft: sidebarPosition === "right" && isSidebarCollapsed ? `1px solid ${isLight ? "#ccc" : "#333"}` : "none",
        transition: isResizing ? "none" : "width 0.15s ease",
        overflow: "hidden",
        boxSizing: "border-box",
      }}
    >
      {isSidebarCollapsed ? (
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "space-between",
            height: "100%",
            padding: "10px 0",
            boxSizing: "border-box",
          }}
        >
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "12px" }}>
            <button onClick={() => onToggleCollapse(false)} style={getIconBtnStyle(isLight)} title="Expand Sidebar">
              <Icon name={sidebarPosition === "left" ? `arrow-line-right${iconSuffix}` : `arrow-line-left${iconSuffix}`} />
            </button>
            <button onClick={onSelectWorkspaceFolder} style={getIconBtnStyle(isLight)} title="Open Workspace Folder">
              <Icon name={`folder-open${iconSuffix}`} />
            </button>
          </div>

          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "12px" }}>
            <span
              style={{
                width: "10px",
                height: "10px",
                borderRadius: "50%",
                backgroundColor:
                  saveStatus === "saved" ? "#4ec9b0" : saveStatus === "saving" ? "#dcdcaa" : "#f48771",
              }}
              title={`Status: ${saveStatus}`}
            />
            <button onClick={onShowDocs} style={getSidebarIconBtnStyle(isLight)} title="Documentation">
              <Icon name={`book-open${iconSuffix}`} />
            </button>
            <button onClick={onShowSettings} style={getSidebarIconBtnStyle(isLight)} title="Settings">
              <Icon name={`gear${iconSuffix}`} />
            </button>
          </div>
        </div>
      ) : (
        <>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              padding: "8px 12px",
              borderBottom: `1px solid ${isLight ? "#ccc" : "#333"}`,
              backgroundColor: isLight ? "#e1e4e8" : "#2d2d2d",
              fontSize: "11px",
              fontWeight: 600,
              color: isLight ? "#586069" : "#aaa",
              flexShrink: 0,
            }}
          >
            <span>
              WORKSPACE{" "}
              {isLoading && (
                <span style={{ color: "#dcdcaa", marginLeft: "6px", display: "inline-flex", alignItems: "center", gap: "4px" }}>
                  Calculating... <span className="spinner-icon"><Icon name={`arrows-counter-clockwise${iconSuffix}`} size="12px" /></span>
                </span>
              )}
            </span>
            <div style={{ display: "flex", gap: "4px" }}>
              <button onClick={onTogglePosition} style={headerCtrlBtnStyle} title="Toggle Dock Side">
                <Icon name={`arrows-counter-clockwise${iconSuffix}`} size="12px" />
              </button>
              <button onClick={() => onToggleCollapse(true)} style={headerCtrlBtnStyle} title="Minimize Sidebar">
                <Icon name={sidebarPosition === "left" ? `arrow-line-left${iconSuffix}` : `arrow-line-right${iconSuffix}`} size="12px" />
              </button>
            </div>
          </div>

          <div
            style={{
              padding: "12px",
              borderBottom: `1px solid ${isLight ? "#ccc" : "#333"}`,
              display: "flex",
              flexDirection: "column",
              gap: "8px",
              flexShrink: 0,
              minWidth: 0,
            }}
          >
            <button
              disabled={isLoading}
              onClick={onSelectWorkspaceFolder}
              style={{
                width: "100%",
                padding: "8px 12px",
                backgroundColor: isLoading ? "#444" : "#0e639c",
                color: "#fff",
                border: "none",
                borderRadius: "4px",
                cursor: isLoading ? "wait" : "pointer",
                fontWeight: 600,
              }}
            >
              {rootPath ? "Change Workspace" : "Open Workspace Folder"}
            </button>

            {rootPath && (
              <div style={{ display: "flex", gap: "6px", minWidth: 0 }}>
                <button
                  disabled={isLoading}
                  onClick={onCreateNewFile}
                  style={{
                    flex: 1,
                    padding: "6px 8px",
                    backgroundColor: isLoading ? "#444" : "#238636",
                    color: "#fff",
                    border: "none",
                    borderRadius: "4px",
                    cursor: isLoading ? "wait" : "pointer",
                    fontSize: "12px",
                    fontWeight: 600,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: "6px",
                  }}
                >
                  <Icon name="file-plus-fill" size="14px" /> New Note
                </button>
                <button
                  disabled={isLoading}
                  onClick={onRefreshWorkspace}
                  style={{
                    padding: "6px 10px",
                    backgroundColor: isLight ? "#d1d5da" : "#3a3d41",
                    color: isLight ? "#24292e" : "#ccc",
                    border: "none",
                    borderRadius: "4px",
                    cursor: isLoading ? "wait" : "pointer",
                    fontSize: "12px",
                    flexShrink: 0,
                    display: "flex",
                    alignItems: "center",
                  }}
                  title="Refresh Workspace"
                >
                  <Icon name={`arrows-counter-clockwise${iconSuffix}`} />
                </button>
              </div>
            )}

            {rootPath && (
              <div style={{ display: "flex", alignItems: "center", gap: "6px", marginTop: "2px", minWidth: 0 }}>
                <button
                  disabled={isLoading}
                  onClick={onOpenParentFolder}
                  style={{
                    background: isLight ? "#e1e4e8" : "#2d2d2d",
                    color: isLight ? "#24292e" : "#ccc",
                    border: `1px solid ${isLight ? "#c5c5c5" : "#444"}`,
                    borderRadius: "3px",
                    padding: "2px 6px",
                    cursor: isLoading ? "wait" : "pointer",
                    fontSize: "11px",
                    flexShrink: 0,
                    display: "flex",
                    alignItems: "center",
                    gap: "4px",
                  }}
                  title="Go to parent directory"
                >
                  <Icon name={`folder${iconSuffix}`} size="12px" /> ..
                </button>
                <p
                  style={{
                    fontSize: "11px",
                    color: isLight ? "#586069" : "#888",
                    margin: 0,
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                    flex: 1,
                    minWidth: 0,
                  }}
                  title={rootPath}
                >
                  {rootPath}
                </p>
              </div>
            )}
          </div>

          <div style={{ flex: 1, overflowY: "auto", overflowX: "hidden", padding: "8px 0", minWidth: 0 }}>
            {isLoading && fileTree.length === 0 ? (
              <div style={{ padding: "12px", fontSize: "12px", color: "#888" }}>Calculating directories...</div>
            ) : (
              <WorkspaceTreePane
                nodes={fileTree}
                activeFilePath={activeFilePath}
                onSelectFile={onSelectFile}
                onOpenSplitView={onOpenSplitView}
                onReferenceFile={onReferenceFile}
                onSetRootFolder={onSetRootFolder}
                isLoading={isLoading}
                theme={settings.theme === "light" ? "light" : "dark"}
              />
            )}
          </div>

          <div
            style={{
              padding: "8px 12px",
              borderTop: `1px solid ${isLight ? "#ccc" : "#333"}`,
              backgroundColor: isLight ? "#e1e4e8" : "#1e1e1e",
              fontSize: "11px",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              flexShrink: 0,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
              <span style={{ color: isLight ? "#586069" : "#888" }}>Status:</span>
              <span
                style={{
                  color: saveStatus === "saved" ? "#4ec9b0" : saveStatus === "saving" ? "#dcdcaa" : "#f48771",
                  fontWeight: 600,
                }}
              >
                {saveStatus === "saved" ? "Saved" : saveStatus === "saving" ? "Saving..." : "Unsaved changes"}
              </span>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: "4px" }}>
              <button onClick={onShowDocs} style={getSidebarIconBtnStyle(isLight)} title="Documentation">
                <Icon name={`book-open${iconSuffix}`} />
              </button>
              <button onClick={onShowSettings} style={getSidebarIconBtnStyle(isLight)} title="Settings">
                <Icon name={`gear${iconSuffix}`} />
              </button>
            </div>
          </div>
        </>
      )}
    </aside>
  );
};