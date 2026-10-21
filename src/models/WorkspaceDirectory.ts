/**
 * Represents a single file or directory entry within the local workspace tree.
 */
export interface FileNode {
  name: string;
  path: string;
  isDirectory: boolean;
  children?: FileNode[];
}

/**
 * [MVC Model] WorkspaceDirectory
 * Encapsulates the active workspace's root folder path and hierarchical FileNode tree
 * independent of the UI presentation layer.
 */
export class WorkspaceDirectory {
  private rootPath: string | null = null;
  private tree: FileNode[] = [];

  /**
   * Updates the current workspace root path and its scanned file tree.
   */
  public setRoot(path: string, tree: FileNode[]): void {
    this.rootPath = path;
    this.tree = tree;
  }

  /**
   * Returns the normalized absolute path of the active workspace root directory.
   */
  public getRoot(): string | null {
    return this.rootPath;
  }

  /**
   * Returns the hierarchical tree of files and directories in the workspace.
   */
  public getTree(): FileNode[] {
    return this.tree;
  }
}