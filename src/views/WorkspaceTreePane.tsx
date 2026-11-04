import React from "react";
import { FileNode } from "../models/WorkspaceDirectory";
import { FileTreeNode } from "./FileTreeNode";

interface WorkspaceTreePaneProps {
  nodes: FileNode[];
  activeFilePath: string | null;
  onSelectFile: (node: FileNode) => void;
  onOpenSplitView?: (node: FileNode) => void;
  onReferenceFile?: (node: FileNode) => void; // <-- Add to interface
  onSetRootFolder: (folderPath: string) => void;
  isLoading: boolean;
  theme?: "dark" | "light";
}

/**
 * [MVC View] WorkspaceTreePane
 * Displays the hierarchical list of folders and files within the active workspace directory.
 */
export const WorkspaceTreePane: React.FC<WorkspaceTreePaneProps> = ({
  nodes,
  activeFilePath,
  onSelectFile,
  onOpenSplitView,
  onReferenceFile,
  onSetRootFolder,
  isLoading,
  theme = "dark",
}) => {
  const isLight = theme === "light";
  const treeThemeVars = {
    "--bg-color": isLight ? "#ffffff" : "#1e1e1e",
    "--hover-bg": isLight ? "#e1e4e8" : "#2a2d2e",
    "--active-bg": isLight ? "#c8e1ff" : "#37373d",
    "--text-color": isLight ? "#24292e" : "#cccccc",
    "--active-text": isLight ? "#0366d6" : "#ffffff",
    "--folder-color": isLight ? "#b08800" : "#dcdcaa",
    "--menu-bg": isLight ? "#f3f3f3" : "#252526",
    "--border-color": isLight ? "#d1d5da" : "#454545",
  } as React.CSSProperties;

  return (
    <ul style={{ listStyle: "none", paddingLeft: "8px", margin: 0, ...treeThemeVars }}>
      {nodes.map((node) => (
        <FileTreeNode
          key={node.path}
          node={node}
          activeFilePath={activeFilePath}
          onSelectFile={onSelectFile}
          onOpenSplitView={onOpenSplitView}
          onReferenceFile={onReferenceFile} // <-- Pass to FileTreeNode
          onSetRootFolder={onSetRootFolder}
          isLoading={isLoading}
          theme={theme}
        />
      ))}
    </ul>
  );
};