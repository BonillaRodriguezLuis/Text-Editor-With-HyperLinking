import React, { useEffect, useMemo, useRef, useState } from "react";
import { WorkspaceDirectory, FileNode } from "./models/WorkspaceDirectory";
import { WorkspaceController } from "./controllers/WorkspaceController";
import { SidebarPane } from "./views/SidebarPane";
import { MarkdownEditorPane, AppSettings } from "./views/MarkdownEditorPane";
import { SettingsMenu } from "./views/SettingsMenu";
import { DocsModal } from "./views/modals/DocsModal";
import { ConflictModal, ConflictData } from "./views/modals/ConflictModal";
import { NoteDocument, SaveStatus } from "./models/NoteDocument";
import { WorkspaceManager } from "./services/WorkspaceManager";
import { NavigationController } from "./controllers/NavigationController";
import { SourceViewerPane } from "./views/SourceViewerPane";
import "./App.css";


/**
 * Root Application Component
 * Initializes the MVC WorkspaceDirectory (Model) and WorkspaceController (Controller),
 * coordinates split-pane layout resizing, and renders the primary Views.
 */
export default function App() {
  const [, setTick] = useState(0);
  const triggerRender = () => setTick((t) => t + 1);

  const [conflictData, setConflictData] = useState<ConflictData | null>(null);

  // Instantiate MVC Model and Controller once per lifecycle
  const { workspaceModel, workspaceController, navigationController } = useMemo(() => {
  const model = new WorkspaceDirectory();
  const controller = new WorkspaceController(model, triggerRender);
  const navController = new NavigationController(triggerRender);

    controller.setConflictHandler((localContent, diskContent, resolve) => {
      setConflictData({ localContent, diskContent, resolve });
    });

    return {
      workspaceModel: model,
      workspaceController: controller,
      navigationController: navController,
    };
  }, []);

  // Sidebar & Split-Pane Layout State
  const [sidebarWidth, setSidebarWidth] = useState<number>(280);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState<boolean>(false);
  const [sidebarPosition, setSidebarPosition] = useState<"left" | "right">("left");
  const [showDocsModal, setShowDocsModal] = useState<boolean>(false);
  const [showSettingsModal, setShowSettingsModal] = useState<boolean>(false);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>("saved");

  const [leftNote, setLeftNote] = useState<NoteDocument | null>(null);
  const [rightNote, setRightNote] = useState<NoteDocument | null>(null);
  const [leftPaneWidthPercent, setLeftPaneWidthPercent] = useState<number>(50);

  const isResizingRef = useRef<boolean>(false);
  const isPaneResizingRef = useRef<boolean>(false);

  // Global App Settings (persisted in localStorage)
  const [settings, setSettings] = useState<AppSettings>(() => {
    const saved = localStorage.getItem("ide_settings");
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        console.error(e);
      }
    }
    return {
      theme: "dark",
      customCss:
        "/* Custom Theme CSS Variables */\n:root {\n  --bg-color: #1e1e1e;\n  --text-color: #d4d4d4;\n  --toolbar-bg: #252526;\n  --border-color: #333333;\n}",
      useRadialMenu: false,
      showActionClarifier: true,
    };
  });

  useEffect(() => {
    localStorage.setItem("ide_settings", JSON.stringify(settings));
  }, [settings]);

const rootPath = workspaceModel.getRoot();
  const fileTree = workspaceModel.getTree();
  const activeNote = workspaceController.getActiveNote();
  const isLoading = workspaceController.isLoading();
  const activeMediaSource = navigationController.getActiveMediaSource();

  // Sync active note from controller to the primary (left) editor pane
  useEffect(() => {
    if (activeNote) {
      setLeftNote(activeNote);
    }
  }, [activeNote]);

  // Observer Pattern: Observe save status changes on the active note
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

 const handleSelectFile = async (node: FileNode) => {
    if (node.isDirectory) return;
    if (WorkspaceManager.isMediaFile(node.path)) {
      await navigationController.openMediaFile(node.path);
    } else {
      await workspaceController.openFileNode(node);
    }
  };

  const handleOpenSplitView = async (node: FileNode) => {
    if (node.isDirectory) return;
    if (WorkspaceManager.isMediaFile(node.path)) {
      await navigationController.openMediaFile(node.path);
      return;
    }
    try {
      const content = await WorkspaceManager.readFile(node.path);
      const doc = new NoteDocument(node.path, content);
      navigationController.closeMediaSource();
      setRightNote(doc);
    } catch (err) {
      console.error("Failed to open split view note:", err);
    }
  };

  const handleReferenceFile = async (node: FileNode) => {
    if (node.isDirectory) return;
    const baseRef = leftNote?.getFilePath() || rootPath || "";
    const relPath = baseRef ? WorkspaceManager.getRelativePath(baseRef, node.path) : `./${node.name}`;
    const mode = settings.mediaReferenceMode || "split";

    if (WorkspaceManager.isMediaFile(node.path) && mode === "embed") {
      // Embed mode: Resolve media URL and embed directly inside the active note
      const blobUrl = await WorkspaceManager.readBinaryFileAsUrl(node.path);
      const embedSnippet = WorkspaceManager.isVideoFile(node.path)
        ? `\n<video src="${blobUrl}" title="${node.name}" controls></video>\n`
        : `\n![${node.name}](${blobUrl})\n`;

      await navigator.clipboard.writeText(embedSnippet.trim());
      if (leftNote) {
        leftNote.updateContent(leftNote.getContent() + embedSnippet);
      }
    } else {
      // Split-pane mode: Copy standard Markdown reference link and open in SourceViewerPane
      const markdownLink = `[${node.name}](${relPath})`;
      await navigator.clipboard.writeText(markdownLink);
      if (WorkspaceManager.isMediaFile(node.path)) {
        await navigationController.openMediaFile(node.path);
      }
    }
  };

  // Global mouse listeners for smooth sidebar and split-pane resizing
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

      {/* Extracted Workspace Sidebar View */}
      <SidebarPane
        sidebarWidth={sidebarWidth}
        isSidebarCollapsed={isSidebarCollapsed}
        sidebarPosition={sidebarPosition}
        isResizing={isResizingRef.current}
        isLoading={isLoading}
        rootPath={rootPath}
        fileTree={fileTree}
        activeFilePath={leftNote?.getFilePath() ?? null}
        saveStatus={saveStatus}
        settings={settings}
        onToggleCollapse={setIsSidebarCollapsed}
        onTogglePosition={() => setSidebarPosition(sidebarPosition === "left" ? "right" : "left")}
        onSelectWorkspaceFolder={() => workspaceController.selectWorkspaceFolder()}
        onCreateNewFile={handleCreateNewFile}
        onRefreshWorkspace={() => workspaceController.refreshWorkspace()}
        onOpenParentFolder={() => workspaceController.openParentFolder()}
        onSelectFile={handleSelectFile}
        onOpenSplitView={handleOpenSplitView}
        onReferenceFile={handleReferenceFile}
        onSetRootFolder={(path) => workspaceController.setWorkspaceRoot(path)}
        onShowDocs={() => setShowDocsModal(true)}
        onShowSettings={() => setShowSettingsModal(true)}
      />

      {/* Sidebar Drag Handle */}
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
        {leftNote || rightNote || activeMediaSource ? (
          <>
            {leftNote && (
              <div
                style={{
                  width: rightNote || activeMediaSource ? `${leftPaneWidthPercent}%` : "100%",
                  flex: rightNote || activeMediaSource ? `0 0 ${leftPaneWidthPercent}%` : 1,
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
                  onOpenMediaLink={(href) =>
                    navigationController.handleLinkNavigation(leftNote.getFilePath(), href)
                  }
                  settings={settings}
                />
              </div>
            )}

            {/* Split-Pane Resizable Divider */}
            {leftNote && (rightNote || activeMediaSource) && (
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

            {/* Right Pane: Either SourceViewerPane for Media or Secondary Note */}
            {activeMediaSource ? (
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
                <SourceViewerPane
                  key={activeMediaSource.getFilePath()}
                  source={activeMediaSource}
                  onClosePane={() => navigationController.closeMediaSource()}
                  settings={settings}
                />
              </div>
            ) : (
              rightNote && (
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
              )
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

      {/* Modals */}
      {showDocsModal && <DocsModal isLight={isLight} onClose={() => setShowDocsModal(false)} />}
      {conflictData && <ConflictModal conflictData={conflictData} onResolved={() => setConflictData(null)} />}
      {showSettingsModal && (
        <SettingsMenu
          settings={settings}
          onSettingsChange={setSettings}
          onClose={() => setShowSettingsModal(false)}
        />
      )}
    </div>
  );
}