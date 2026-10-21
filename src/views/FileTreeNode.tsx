import React, { useState, useEffect } from "react";
import { FileNode } from "../models/WorkspaceDirectory";
import { WorkspaceTreePane } from "./WorkspaceTreePane";

export interface FileTreeNodeProps {
  node: FileNode;
  activeFilePath: string | null;
  onSelectFile: (node: FileNode) => void;
  onOpenSplitView?: (node: FileNode) => void;
  onSetRootFolder: (folderPath: string) => void;
  isLoading: boolean;
  theme?: "dark" | "light";
}

/**
 * Returns an icon representing the file type (.md, .txt, or fallback).
 */
const getFileIcon = (name: string): string => {
  const lower = name.toLowerCase();
  if (lower.endsWith(".md")) return "📝";
  if (lower.endsWith(".txt")) return "📄";
  return "📦";
};

const menuBtnStyle: React.CSSProperties = {
  background: "none",
  border: "none",
  color: "var(--text-color)",
  padding: "6px 16px",
  textAlign: "left",
  cursor: "pointer",
  fontSize: "12px",
  width: "100%",
  display: "block",
};

/**
 * [MVC View Subcomponent] FileTreeNode
 * Recursively renders a single folder or file node inside the WorkspaceTreePane,
 * including hover actions to set a subfolder as workspace root and a right-click context menu.
 */
export const FileTreeNode: React.FC<FileTreeNodeProps> = ({
  node,
  activeFilePath,
  onSelectFile,
  onOpenSplitView,
  onSetRootFolder,
  isLoading,
  theme,
}) => {
  const [isExpanded, setIsExpanded] = useState<boolean>(false);
  const [isHovered, setIsHovered] = useState<boolean>(false);
  const isActive = activeFilePath === node.path;

  const [contextMenu, setContextMenu] = useState<{ x: number; y: number; show: boolean }>({
    x: 0,
    y: 0,
    show: false,
  });

  useEffect(() => {
    const handleClick = () => setContextMenu((prev) => ({ ...prev, show: false }));
    document.addEventListener("click", handleClick);
    return () => document.removeEventListener("click", handleClick);
  }, []);

  const handleDeleteFile = (e: React.MouseEvent) => {
    e.stopPropagation();
    const confirmed = window.confirm(`Delete ${node.name}?`);
    if (confirmed) {
      console.log("Deleted", node.path);
    }
    setContextMenu((prev) => ({ ...prev, show: false }));
  };

  const handleRenameFile = (e: React.MouseEvent) => {
    e.stopPropagation();
    const newName = window.prompt("Enter new file name:", node.name);
    if (newName) {
      console.log("Renamed to", newName);
    }
    setContextMenu((prev) => ({ ...prev, show: false }));
  };

  const handleReferenceFile = (e: React.MouseEvent) => {
    e.stopPropagation();
    const markdownLink = `[${node.name}](./${node.name})`;
    navigator.clipboard.writeText(markdownLink);
    setContextMenu((prev) => ({ ...prev, show: false }));
  };

  const handleOpenSplit = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (onOpenSplitView) onOpenSplitView(node);
    setContextMenu((prev) => ({ ...prev, show: false }));
  };

  // Directory Node Rendering
  if (node.isDirectory) {
    return (
      <li style={{ margin: "2px 0" }}>
        <div
          onMouseEnter={() => setIsHovered(true)}
          onMouseLeave={() => setIsHovered(false)}
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "3px 6px",
            borderRadius: "3px",
            backgroundColor: isHovered ? "var(--hover-bg)" : "transparent",
            cursor: isLoading ? "wait" : "default",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "6px",
              cursor: isLoading ? "wait" : "pointer",
              flex: 1,
              minWidth: 0,
            }}
            onClick={() => {
              if (!isLoading) setIsExpanded(!isExpanded);
            }}
          >
            <span style={{ fontSize: "10px", color: "var(--text-color)", width: "12px", textAlign: "center" }}>
              {isExpanded ? "▼" : "▶"}
            </span>
            <span
              style={{
                color: "var(--folder-color)",
                fontSize: "13px",
                whiteSpace: "nowrap",
                overflow: "hidden",
                textOverflow: "ellipsis",
              }}
            >
              📁 {node.name}
            </span>
          </div>

          {isHovered && (
            <button
              disabled={isLoading}
              onClick={(e) => {
                e.stopPropagation();
                if (!isLoading) onSetRootFolder(node.path);
              }}
              style={{
                background: "#238636",
                color: "#fff",
                border: "none",
                borderRadius: "3px",
                width: "20px",
                height: "20px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                cursor: isLoading ? "wait" : "pointer",
                fontSize: "11px",
                flexShrink: 0,
              }}
              title="Make this folder the workspace root"
            >
              ➔
            </button>
          )}
        </div>

        {isExpanded && node.children && node.children.length > 0 && (
          <div style={{ paddingLeft: "12px" }}>
            <WorkspaceTreePane
              nodes={node.children}
              activeFilePath={activeFilePath}
              onSelectFile={onSelectFile}
              onOpenSplitView={onOpenSplitView}
              onSetRootFolder={onSetRootFolder}
              isLoading={isLoading}
              theme={theme}
            />
          </div>
        )}
      </li>
    );
  }

  // Standard File Node Rendering
  return (
    <li
      onClick={() => {
        if (!isLoading) onSelectFile(node);
      }}
      onContextMenu={(e) => {
        e.preventDefault();
        e.stopPropagation();
        setContextMenu({ x: e.clientX, y: e.clientY, show: true });
      }}
      style={{
        padding: "4px 8px",
        cursor: isLoading ? "wait" : "pointer",
        borderRadius: "3px",
        backgroundColor: isActive ? "var(--active-bg)" : "transparent",
        color: isActive ? "var(--active-text)" : "var(--text-color)",
        margin: "2px 0",
        fontSize: "13px",
        whiteSpace: "nowrap",
        overflow: "hidden",
        textOverflow: "ellipsis",
        position: "relative",
      }}
      onMouseEnter={(e) => {
        if (!isActive) e.currentTarget.style.backgroundColor = "var(--hover-bg)";
      }}
      onMouseLeave={(e) => {
        if (!isActive) e.currentTarget.style.backgroundColor = "transparent";
      }}
    >
      {getFileIcon(node.name)} {node.name}

      {/* Right-Click Context Menu Overlay */}
      {contextMenu.show && (
        <div
          onClick={(e) => e.stopPropagation()}
          style={{
            position: "fixed",
            top: contextMenu.y,
            left: contextMenu.x,
            zIndex: 9999,
            backgroundColor: "var(--menu-bg)",
            border: "1px solid var(--border-color)",
            borderRadius: "6px",
            padding: "4px 0",
            display: "flex",
            flexDirection: "column",
            boxShadow: "0 4px 12px rgba(0,0,0,0.3)",
            minWidth: "160px",
          }}
        >
          <button onClick={handleOpenSplit} style={menuBtnStyle}>
            📑 Open in Split View
          </button>
          <button onClick={handleReferenceFile} style={menuBtnStyle}>
            🔗 Reference File
          </button>
          <button onClick={handleRenameFile} style={menuBtnStyle}>
            ✏️ Rename
          </button>
          <button onClick={handleDeleteFile} style={{ ...menuBtnStyle, color: "#ff5555" }}>
            🗑️ Delete
          </button>
        </div>
      )}
    </li>
  );
};