import React, { useEffect, useMemo, useRef, useState } from "react";
import { WorkspaceDirectory, FileNode } from "./models/WorkspaceDirectory";
import { WorkspaceController } from "./controllers/WorkspaceController";
import { WorkspaceTreePane } from "./views/WorkspaceTreePane";
import { MarkdownEditorPane, AppSettings } from "./views/MarkdownEditorPane";
import { NoteDocument, SaveStatus } from "./models/NoteDocument";
import { WorkspaceManager } from "./services/WorkspaceManager";
import "./App.css";

export default function App() {
  const [, setTick] = useState(0);
  const triggerRender = () => setTick((t) => t + 1);

  const { workspaceModel, workspaceController } = useMemo(() => {
    const model = new WorkspaceDirectory();
    const controller = new WorkspaceController(model, triggerRender);
    
    controller.setConflictHandler((localContent, diskContent, resolve) => {
      setConflictData({ localContent, diskContent, resolve });
    });

    return { workspaceModel: model, workspaceController: controller };
  }, []);

  const [sidebarWidth, setSidebarWidth] = useState<number>(280);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState<boolean>(false);
  const [sidebarPosition, setSidebarPosition] = useState<"left" | "right">("left");
  const [showDocsModal, setShowDocsModal] = useState<boolean>(false);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>("saved");

  // Multi-pane split view state & Resizable Split Width
  const [leftNote, setLeftNote] = useState<NoteDocument | null>(null);
  const [rightNote, setRightNote] = useState<NoteDocument | null>(null);
  const [leftPaneWidthPercent, setLeftPaneWidthPercent] = useState<number>(50);
  const isPaneResizingRef = useRef<boolean>(false);

  // Global App Settings State (Persisted in localStorage)
  const [settings, setSettings] = useState<AppSettings>(() => {
    const saved = localStorage.getItem("ide_settings");
    if (saved) {
      try { return JSON.parse(saved); } catch (e) { console.error(e); }
    }
    return {
      theme: "dark",
      customCss: "/* Custom Theme CSS Variables */\n:root {\n  --bg-color: #1e1e1e;\n  --text-color: #d4d4d4;\n  --toolbar-bg: #252526;\n  --border-color: #333333;\n}",
      useRadialMenu: false,
      showActionClarifier: true,
    };
  });

  useEffect(() => {
    localStorage.setItem("ide_settings", JSON.stringify(settings));
  }, [settings]);
  
  const [conflictData, setConflictData] = useState<{
    localContent: string;
    diskContent: string;
    resolve: (overwrite: boolean) => void;
  } | null>(null);

  const isResizingRef = useRef<boolean>(false);

  const rootPath = workspaceModel.getRoot();
  const fileTree = workspaceModel.getTree();
  const activeNote = workspaceController.getActiveNote();
  const isLoading = workspaceController.isLoading();

  useEffect(() => {
    if (activeNote) {
      setLeftNote(activeNote);
    }
  }, [activeNote]);

  useEffect(() => {
    const targetNote = leftNote || rightNote;
    if (!targetNote) {
      setSaveStatus("saved");
      return;
    }

    setSaveStatus(targetNote.getStatus());

    const observer = {
      onNoteUpdated: (_content: string, status: SaveStatus) => {
        setSaveStatus(status);
      },
    };

    targetNote.addObserver(observer);
    return () => {
      targetNote.removeObserver(observer);
    };
  }, [leftNote, rightNote]);

  const handleCreateNewFile = async () => {
    const fileName = window.prompt("Enter new note name (e.g., lecture-1.md):");
    if (fileName) {
      await workspaceController.createNewNote(fileName);
    }
  };

  const handleOpenSplitView = async (node: FileNode) => {
    if (node.isDirectory) return;
    try {
      const content = await WorkspaceManager.readFile(node.path);
      const doc = new NoteDocument(node.path, content);
      setRightNote(doc);
    } catch (err) {
      console.error("Failed to open split view note:", err);
    }
  };

  // Sidebar & Pane Resizing Logic
  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (isResizingRef.current) {
        const newWidth =
          sidebarPosition === "left" ? e.clientX : window.innerWidth - e.clientX;

        if (newWidth < 120) {
          setIsSidebarCollapsed(true);
          isResizingRef.current = false;
          document.body.style.cursor = "default";
          document.body.style.userSelect = "auto";
        } else {
          setIsSidebarCollapsed(false);
          setSidebarWidth(Math.min(Math.max(newWidth, 180), 600));
        }
      } else if (isPaneResizingRef.current) {
        const mainContainer = document.getElementById("main-editor-container");
        if (mainContainer) {
          const rect = mainContainer.getBoundingClientRect();
          const offsetX = e.clientX - rect.left;
          const percentage = (offsetX / rect.width) * 100;
          setLeftPaneWidthPercent(Math.min(Math.max(percentage, 20), 80));
        }
      }
    };

    const handleMouseUp = () => {
      if (isResizingRef.current || isPaneResizingRef.current) {
        isResizingRef.current = false;
        isPaneResizingRef.current = false;
        document.body.style.cursor = "default";
        document.body.style.userSelect = "auto";
      }
    };

    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mouseup", handleMouseUp);
    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
    };
  }, [sidebarPosition]);

  const startResizing = (e: React.MouseEvent) => {
    e.preventDefault();
    isResizingRef.current = true;
    document.body.style.cursor = "col-resize";
    document.body.style.userSelect = "none";
  };

  const startPaneResizing = (e: React.MouseEvent) => {
    e.preventDefault();
    isPaneResizingRef.current = true;
    document.body.style.cursor = "col-resize";
    document.body.style.userSelect = "none";
  };

  const [showSettingsModal, setShowSettingsModal] = useState<boolean>(false);
  const isLight = settings.theme === "light";

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        display: "flex",
        flexDirection: sidebarPosition === "left" ? "row" : "row-reverse",
        height: "100vh",
        width: "100vw",
        backgroundColor: isLight ? "#f5f5f5" : "#181818",
        overflow: "hidden",
        boxSizing: "border-box",
      }}
    >
      <style>{settings.theme === "custom" ? settings.customCss : ""}</style>

      {/* Sidebar View */}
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
          transition: isResizingRef.current ? "none" : "width 0.15s ease",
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
              <button onClick={() => setIsSidebarCollapsed(false)} style={iconBtnStyle} title="Expand Sidebar">
                {sidebarPosition === "left" ? "»" : "«"}
              </button>
              <button onClick={() => workspaceController.selectWorkspaceFolder()} style={iconBtnStyle} title="Open Workspace Folder">
                📁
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
              <button onClick={() => setShowDocsModal(true)} style={sidebarIconBtnStyle} title="Documentation">
                📖
              </button>
              <button onClick={() => setShowSettingsModal(true)} style={sidebarIconBtnStyle} title="Settings">
                ⚙️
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
                  <span style={{ color: "#dcdcaa", marginLeft: "6px" }}>
                    Calculating... <span className="spinner-icon">🔄</span>
                  </span>
                )}
              </span>
              <div style={{ display: "flex", gap: "4px" }}>
                <button
                  onClick={() => setSidebarPosition(sidebarPosition === "left" ? "right" : "left")}
                  style={headerCtrlBtnStyle}
                  title="Toggle Dock Side"
                >
                  ⇄
                </button>
                <button
                  onClick={() => setIsSidebarCollapsed(true)}
                  style={headerCtrlBtnStyle}
                  title="Minimize Sidebar"
                >
                  {sidebarPosition === "left" ? "«" : "»"}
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
                onClick={() => workspaceController.selectWorkspaceFolder()}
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
                    onClick={handleCreateNewFile}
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
                    }}
                  >
                    + New Note
                  </button>
                  <button
                    disabled={isLoading}
                    onClick={() => workspaceController.refreshWorkspace()}
                    style={{
                      padding: "6px 10px",
                      backgroundColor: isLight ? "#d1d5da" : "#3a3d41",
                      color: isLight ? "#24292e" : "#ccc",
                      border: "none",
                      borderRadius: "4px",
                      cursor: isLoading ? "wait" : "pointer",
                      fontSize: "12px",
                      flexShrink: 0,
                    }}
                    title="Refresh Workspace"
                  >
                    🔄
                  </button>
                </div>
              )}

              {rootPath && (
                <div style={{ display: "flex", alignItems: "center", gap: "6px", marginTop: "2px", minWidth: 0 }}>
                  <button
                    disabled={isLoading}
                    onClick={() => workspaceController.openParentFolder()}
                    style={{
                      background: isLight ? "#e1e4e8" : "#2d2d2d",
                      color: isLight ? "#24292e" : "#ccc",
                      border: `1px solid ${isLight ? "#c5c5c5" : "#444"}`,
                      borderRadius: "3px",
                      padding: "2px 6px",
                      cursor: isLoading ? "wait" : "pointer",
                      fontSize: "11px",
                      flexShrink: 0,
                    }}
                    title="Go to parent directory"
                  >
                    📁 ..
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
                  activeFilePath={leftNote?.getFilePath() ?? null}
                  onSelectFile={(node) => workspaceController.openFileNode(node)}
                  onOpenSplitView={handleOpenSplitView}
                  onSetRootFolder={(path) => workspaceController.setWorkspaceRoot(path)}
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
                <button onClick={() => setShowDocsModal(true)} style={sidebarIconBtnStyle} title="Documentation">
                  📖
                </button>
                <button onClick={() => setShowSettingsModal(true)} style={sidebarIconBtnStyle} title="Settings">
                  ⚙️
                </button>
              </div>
            </div>
          </>
        )}
      </aside>

      {!isSidebarCollapsed && (
        <div
          onMouseDown={startResizing}
          title="Drag to resize sidebar"
          style={{
            width: "5px",
            flexShrink: 0,
            cursor: "col-resize",
            backgroundColor: isLight ? "#d1d5da" : "#2a2a2a",
            transition: "background-color 0.15s",
            zIndex: 10,
          }}
          onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = "#007acc")}
          onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = isLight ? "#d1d5da" : "#2a2a2a")}
        />
      )}

      {/* Main Multi-Pane Resizable Editor Surface */}
      <main
        id="main-editor-container"
        style={{
          flex: 1,
          padding: "16px",
          display: "flex",
          gap: "8px",
          minWidth: 0,
          height: "100%",
          overflow: "hidden",
          position: "relative",
          boxSizing: "border-box",
        }}
      >
        {leftNote || rightNote ? (
          <>
            {leftNote && (
              <div
                style={{
                  width: rightNote ? `${leftPaneWidthPercent}%` : "100%",
                  flex: rightNote ? `0 0 ${leftPaneWidthPercent}%` : 1,
                  display: "flex",
                  flexDirection: "column",
                  minWidth: "200px",
                  height: "100%",
                  overflow: "hidden",
                  position: "relative",
                }}
              >
                <MarkdownEditorPane
                  key={leftNote.getFilePath()}
                  note={leftNote}
                  onConvertToMd={() => workspaceController.convertActiveTxtToMd()}
                  onClosePane={() => setLeftNote(null)}
                  settings={settings}
                />
              </div>
            )}

            {/* Resizable Splitter Bar */}
            {leftNote && rightNote && (
              <div
                onMouseDown={startPaneResizing}
                title="Drag to resize panes"
                style={{
                  width: "6px",
                  flexShrink: 0,
                  cursor: "col-resize",
                  backgroundColor: isLight ? "#d1d5da" : "#2a2a2a",
                  borderRadius: "3px",
                  zIndex: 5,
                }}
                onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = "#007acc")}
                onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = isLight ? "#d1d5da" : "#2a2a2a")}
              />
            )}

            {rightNote && (
              <div
                style={{
                  flex: 1,
                  display: "flex",
                  flexDirection: "column",
                  minWidth: "200px",
                  height: "100%",
                  overflow: "hidden",
                  position: "relative",
                }}
              >
                <MarkdownEditorPane
                  key={`split-${rightNote.getFilePath()}`}
                  note={rightNote}
                  onClosePane={() => setRightNote(null)}
                  settings={settings}
                />
              </div>
            )}
          </>
        ) : (
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              justifyContent: "center",
              alignItems: "center",
              width: "100%",
              height: "100%",
              color: isLight ? "#586069" : "#666",
              gap: "10px",
            }}
          >
            <p>Select a .md file from the workspace tree or create a new note.</p>
          </div>
        )}
      </main>

      {/* Documentation Modal */}
      {showDocsModal && (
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
              width: "750px",
              height: "80vh",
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
              <span>📖 Tauri Markdown IDE - Documentation & Reference Guide</span>
              <button
                onClick={() => setShowDocsModal(false)}
                style={{
                  background: "transparent",
                  color: isLight ? "#586069" : "#aaa",
                  border: "none",
                  cursor: "pointer",
                  fontSize: "16px",
                  fontWeight: "bold",
                }}
              >
                ✕
              </button>
            </div>

            <div
              style={{
                flex: 1,
                padding: "20px 24px",
                overflowY: "auto",
                lineHeight: "1.6",
                fontSize: "14px",
              }}
            >
              <h2 style={{ color: "#0e639c", marginTop: 0 }}>Architecture & Features Overview</h2>
              <p>
                This IDE is built using a strict <strong>Model-View-Controller (MVC)</strong> architecture combined with the Observer pattern for auto-saving and Tauri’s native filesystem APIs.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Side-by-Side Diff Conflict Modal */}
      {conflictData && (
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
              <span>⚠️ File Conflict Detected: Modified Externally on Disk</span>
              <div style={{ display: "flex", gap: "8px" }}>
                <button
                  onClick={() => {
                    conflictData.resolve(false);
                    setConflictData(null);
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
                    setConflictData(null);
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
      )}

      {/* Settings Modal */}
      {showSettingsModal && (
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
              <span>⚙️ IDE Settings & Preferences</span>
              <button
                onClick={() => setShowSettingsModal(false)}
                style={{ background: "transparent", color: isLight ? "#586069" : "#aaa", border: "none", cursor: "pointer", fontSize: "16px", fontWeight: "bold" }}
              >
                ✕
              </button>
            </div>

            <div style={{ padding: "20px 24px", display: "flex", flexDirection: "column", gap: "16px", fontSize: "13px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div>
                  <strong>Theme Preference</strong>
                  <div style={{ color: isLight ? "#586069" : "#888", fontSize: "11px" }}>Switch between dark, light, or custom CSS mode</div>
                </div>
                <select
                  value={settings.theme}
                  onChange={(e) => setSettings({ ...settings, theme: e.target.value as "dark" | "light" | "custom" })}
                  style={{ backgroundColor: isLight ? "#fff" : "#3c3c3c", color: isLight ? "#24292e" : "#fff", border: `1px solid ${isLight ? "#ccc" : "#555"}`, borderRadius: "4px", padding: "4px 8px" }}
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
                    onChange={(e) => setSettings({ ...settings, customCss: e.target.value })}
                    rows={6}
                    style={{
                      backgroundColor: "#1e1e1e",
                      color: "#d4d4d4",
                      fontFamily: "Consolas, monospace",
                      fontSize: "12px",
                      padding: "8px",
                      borderRadius: "4px",
                      border: "1px solid #444",
                      resize: "vertical"
                    }}
                  />
                </div>
              )}

              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div>
                  <strong>Experimental Circle Right-Click Menu</strong>
                  <div style={{ color: isLight ? "#586069" : "#888", fontSize: "11px" }}>Use radial layout for quick text formatting</div>
                </div>
                <input
                  type="checkbox"
                  checked={settings.useRadialMenu}
                  onChange={(e) => setSettings({ ...settings, useRadialMenu: e.target.checked })}
                  style={{ cursor: "pointer" }}
                />
              </div>

              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div>
                  <strong>Action Clarifier Popup (Toast)</strong>
                  <div style={{ color: isLight ? "#586069" : "#888", fontSize: "11px" }}>Display toast notifications at the bottom of the screen</div>
                </div>
                <input
                  type="checkbox"
                  checked={settings.showActionClarifier}
                  onChange={(e) => setSettings({ ...settings, showActionClarifier: e.target.checked })}
                  style={{ cursor: "pointer" }}
                />
              </div>
            </div>

            <div style={{ padding: "12px 16px", backgroundColor: isLight ? "#f1f1f1" : "#2d2d2d", borderTop: `1px solid ${isLight ? "#ccc" : "#333"}`, display: "flex", justifyContent: "flex-end" }}>
              <button
                onClick={() => setShowSettingsModal(false)}
                style={{ backgroundColor: "#0e639c", color: "#fff", border: "none", borderRadius: "4px", padding: "6px 14px", cursor: "pointer", fontWeight: 600, fontSize: "12px" }}
              >
                Save & Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const headerCtrlBtnStyle: React.CSSProperties = {
  background: "transparent",
  color: "inherit",
  border: "1px solid #444",
  borderRadius: "3px",
  padding: "1px 6px",
  cursor: "pointer",
  fontSize: "12px",
  lineHeight: "1.2",
};

const iconBtnStyle: React.CSSProperties = {
  background: "#333333",
  color: "#ffffff",
  border: "none",
  borderRadius: "4px",
  width: "28px",
  height: "28px",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  cursor: "pointer",
  fontSize: "13px",
};

const sidebarIconBtnStyle: React.CSSProperties = {
  background: "#2d2d2d",
  color: "#ccc",
  border: "1px solid #444",
  borderRadius: "4px",
  padding: "4px 8px",
  cursor: "pointer",
  fontSize: "15px",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
};