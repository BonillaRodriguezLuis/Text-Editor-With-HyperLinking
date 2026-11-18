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
import { UnsupportedFilePane } from "./views/UnsupportedFilePane";
import { FileTypeValidator } from "./models/FileTypeValidator";
import "./App.css";

/**
 * Root Application Component
 * Initializes the MVC WorkspaceDirectory (Model), WorkspaceController, and NavigationController,
 * coordinates split-pane layout resizing, drag-and-drop file imports, active buffer flushing,
 * and renders the primary Views.
 */
export default function App() {
  const [, setTick] = useState(0);
  const triggerRender = () => setTick((t) => t + 1);

  const [conflictData, setConflictData] = useState<ConflictData | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 3000);
  };

  // Instantiate MVC Model and Controllers once per lifecycle
  const { workspaceModel, workspaceController, navigationController } = useMemo(() => {
    const model = new WorkspaceDirectory();
    const controller = new WorkspaceController(model, triggerRender);
    const navController = new NavigationController(triggerRender, showToast);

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
      mediaReferenceMode: "split",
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
  const unsupportedFile = navigationController.getUnsupportedFile();
  const seekVersion = navigationController.getSeekVersion();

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

  // Immediately flush an active note buffer to disk if it has unsaved changes
  const flushNoteBuffer = async (note: NoteDocument | null) => {
    if (!note || note.getStatus() === "saved") return;
    try {
      if (typeof (note as any).flush === "function") {
        await (note as any).flush();
      } else {
        await WorkspaceManager.writeFile(note.getFilePath(), note.getContent());
      }
    } catch (err) {
      console.error("Failed to flush active note buffer:", err);
    }
  };

  // Quality Requirement: Flush active note buffers immediately prior to window close
  useEffect(() => {
    const handleBeforeUnload = () => {
      if (leftNote && leftNote.getStatus() !== "saved") {
        WorkspaceManager.writeFile(leftNote.getFilePath(), leftNote.getContent());
      }
      if (rightNote && rightNote.getStatus() !== "saved") {
        WorkspaceManager.writeFile(rightNote.getFilePath(), rightNote.getContent());
      }
    };

    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
    };
  }, [leftNote, rightNote]);

  const handleCreateNewFile = async () => {
    const fileName = window.prompt("Enter new note name (e.g., lecture-1.md):");
    if (fileName) {
      await flushNoteBuffer(leftNote);
      await workspaceController.createNewNote(fileName);
    }
  };

  const handleSelectFile = async (node: FileNode) => {
    if (node.isDirectory) return;

    const validation = await FileTypeValidator.validateFile(node.path);
    if (!validation.isValid) {
      await navigationController.openMediaFile(node.path);
      return;
    }

    const lower = node.path.toLowerCase();
    if (WorkspaceManager.isMediaFile(node.path) || (lower.endsWith(".txt") && leftNote)) {
      await navigationController.openMediaFile(node.path);
    } else {
      await flushNoteBuffer(leftNote);
      await workspaceController.openFileNode(node);
    }
  };

  const handleOpenSplitView = async (node: FileNode) => {
    if (node.isDirectory) return;

    const validation = await FileTypeValidator.validateFile(node.path);
    if (
      !validation.isValid ||
      WorkspaceManager.isMediaFile(node.path) ||
      node.path.toLowerCase().endsWith(".txt")
    ) {
      await flushNoteBuffer(rightNote);
      setRightNote(null);
      await navigationController.openMediaFile(node.path);
      return;
    }

    try {
      await flushNoteBuffer(rightNote);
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

    if (
      (WorkspaceManager.isVideoFile(node.path) || WorkspaceManager.isImageFile(node.path)) &&
      mode === "embed"
    ) {
      const blobUrl = await WorkspaceManager.readBinaryFileAsUrl(node.path);
      const embedSnippet = WorkspaceManager.isVideoFile(node.path)
        ? `\n<video src="${blobUrl}" title="${node.name}" controls></video>\n`
        : `\n![${node.name}](${blobUrl})\n`;

      await navigator.clipboard.writeText(embedSnippet.trim());
      if (leftNote) {
        leftNote.updateContent(leftNote.getContent() + embedSnippet);
      }
      showToast(`Embedded ${node.name} into note`);
    } else {
      const markdownLink = `[${node.name}](${relPath})`;
      await navigator.clipboard.writeText(markdownLink);
      showToast(`Copied reference link: ${markdownLink}`);
      if (WorkspaceManager.isMediaFile(node.path) || node.path.toLowerCase().endsWith(".txt")) {
        await navigationController.openMediaFile(node.path);
      }
    }
  };

  // Drag-and-Drop File Import Handler with Defensive Header Validation
  const handleDropFiles = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();

    if (!rootPath) {
      showToast("Open a workspace folder first before dropping files.");
      return;
    }

    const files = Array.from(e.dataTransfer.files);
    if (files.length === 0) return;

    for (const file of files) {
      try {
        const importedPath = await WorkspaceManager.importDroppedFile(rootPath, file);
        await workspaceController.refreshWorkspace();
        const check = await FileTypeValidator.validateFile(importedPath);
        if (!check.isValid) {
          await navigationController.openMediaFile(importedPath);
        } else {
          showToast(`Imported "${file.name}" into workspace`);
        }
      } catch (err) {
        console.error("Failed to import dropped file:", err);
        showToast(`Failed to import "${file.name}"`);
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
  const hasRightPane = Boolean(rightNote || activeMediaSource || unsupportedFile);

  const activeSourceRelPath =
    activeMediaSource && (leftNote?.getFilePath() || rootPath)
      ? WorkspaceManager.getRelativePath(
          leftNote?.getFilePath() || rootPath!,
          activeMediaSource.getFilePath()
        )
      : activeMediaSource
      ? `./${activeMediaSource.getTitle()}`
      : "";

  return (
    <div
      onDragOver={(e) => e.preventDefault()}
      onDrop={handleDropFiles}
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

      {/* Non-Blocking Toast Indicator for Citations & Link-Rot Warnings */}
      {toastMessage && (
        <div
          style={{
            position: "fixed",
            bottom: "28px",
            right: "28px",
            backgroundColor: "#0e639c",
            color: "#ffffff",
            padding: "8px 16px",
            borderRadius: "6px",
            fontSize: "12.5px",
            fontWeight: 600,
            zIndex: 9999,
            boxShadow: "0 4px 12px rgba(0,0,0,0.4)",
          }}
        >
          {toastMessage}
        </div>
      )}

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

      {/* Main Multi-Pane Resizable Editor & Source Viewer Surface */}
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
        {leftNote || hasRightPane ? (
          <>
            {leftNote && (
              <div
                style={{
                  width: hasRightPane ? `${leftPaneWidthPercent}%` : "100%",
                  flex: hasRightPane ? `0 0 ${leftPaneWidthPercent}%` : 1,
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
                  onClosePane={async () => {
                    await flushNoteBuffer(leftNote);
                    setLeftNote(null);
                  }}
                  onOpenMediaLink={(href) =>
                    navigationController.handleLinkNavigation(leftNote.getFilePath(), href)
                  }
                  settings={settings}
                />
              </div>
            )}

            {/* Split-Pane Resizable Divider */}
            {leftNote && hasRightPane && (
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

            {/* Right Pane: UnsupportedFilePane, SourceViewerPane, or Secondary Note */}
            {unsupportedFile ? (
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
                <UnsupportedFilePane
                  info={unsupportedFile}
                  onClosePane={() => navigationController.closeMediaSource()}
                  settings={settings}
                />
              </div>
            ) : activeMediaSource ? (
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
                  relativePath={activeSourceRelPath}
                  seekVersion={seekVersion}
                  onClosePane={() => navigationController.closeMediaSource()}
                  onCopiedCitation={(link) => showToast(`Copied deep link: ${link}`)}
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
                    onClosePane={async () => {
                      await flushNoteBuffer(rightNote);
                      setRightNote(null);
                    }}
                    onOpenMediaLink={(href) =>
                      navigationController.handleLinkNavigation(rightNote.getFilePath(), href)
                    }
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
            <p>Select a file from the workspace tree, drag and drop files, or create a new note.</p>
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