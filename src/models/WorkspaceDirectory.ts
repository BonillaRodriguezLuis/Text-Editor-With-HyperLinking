export interface FileNode {
  name: string;
  path: string;
  isDirectory: boolean;
  children?: FileNode[];
}

export class WorkspaceDirectory {
  private rootPath: string | null = null;
  private tree: FileNode[] = [];

  public setRoot(path: string, tree: FileNode[]): void {
    this.rootPath = path;
    this.tree = tree;
  }

  public getRoot(): string | null {
    return this.rootPath;
  }

  public getTree(): FileNode[] {
    return this.tree;
  }
}