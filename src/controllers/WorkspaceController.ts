import { WorkspaceDirectory, FileNode } from "../models/WorkspaceDirectory";
import { NoteDocument } from "../models/NoteDocument";
import { WorkspaceManager } from "../services/WorkspaceManager";

export class WorkspaceController {
  private workspaceModel: WorkspaceDirectory;
  private activeNote: NoteDocument | null = null;
  private onStateChange: () => void;
  private loading: boolean = false;
  private onConflictCallback?: (local: string, disk: string, resolve: (overwrite: boolean) => void) => void;

  constructor(workspaceModel: WorkspaceDirectory, onStateChange: () => void) {
    this.workspaceModel = workspaceModel;
    this.onStateChange = onStateChange;
  }

  public setConflictHandler(handler: (local: string, disk: string, resolve: (overwrite: boolean) => void) => void) {
    this.onConflictCallback = handler;
  }

  public isLoading(): boolean {
    return this.loading;
  }

  private setLoading(val: boolean) {
    this.loading = val;
    this.onStateChange();
  }

  public async selectWorkspaceFolder(): Promise<void> {
    const path = await WorkspaceManager.pickWorkspaceFolder();
    if (path) {
      this.setLoading(true);
      const tree = await WorkspaceManager.scanDirectory(path);
      this.workspaceModel.setRoot(path, tree);
      this.activeNote = null;
      this.setLoading(false);
    }
  }

  public async refreshWorkspace(): Promise<void> {
    const root = this.workspaceModel.getRoot();
    if (!root) return;
    this.setLoading(true);
    const tree = await WorkspaceManager.scanDirectory(root);
    this.workspaceModel.setRoot(root, tree);
    this.setLoading(false);
  }

  public async setWorkspaceRoot(dirPath: string): Promise<void> {
    this.setLoading(true);
    const tree = await WorkspaceManager.scanDirectory(dirPath);
    this.workspaceModel.setRoot(dirPath, tree);
    this.activeNote = null;
    this.setLoading(false);
  }

  private createNoteDocument(path: string, content: string): NoteDocument {
    const note = new NoteDocument(path, content);
    note.setConflictHandler((l, d, r) => {
      if (this.onConflictCallback) this.onConflictCallback(l, d, r);
    });
    return note;
  }

  public async openFileNode(node: FileNode): Promise<void> {
    if (node.isDirectory) return;

    if (this.activeNote) {
      await this.activeNote.flushToDisk();
    }

    if (node.name.endsWith(".md") || node.name.endsWith(".txt")) {
      const content = await WorkspaceManager.readFile(node.path);
      this.activeNote = this.createNoteDocument(node.path, content);
      this.onStateChange();
    }
  }

  public async createNewNote(rawName: string): Promise<void> {
    const root = this.workspaceModel.getRoot();
    if (!root || !rawName.trim()) return;

    const fileName = rawName.endsWith(".md") ? rawName : `${rawName}.md`;
    const fullPath = WorkspaceManager.joinPath(root, fileName);

    if (await WorkspaceManager.fileExists(fullPath)) {
      alert("A file with that name already exists.");
      return;
    }

    const initialText = `# ${fileName.replace(/\.md$/, "")}\n\n`;
    await WorkspaceManager.writeFile(fullPath, initialText);
    await this.refreshWorkspace();

    this.activeNote = this.createNoteDocument(fullPath, initialText);
    this.onStateChange();
  }

  public getActiveNote(): NoteDocument | null {
    return this.activeNote;
  }

  public async convertActiveTxtToMd(): Promise<void> {
    if (!this.activeNote) return;
    const currentPath = this.activeNote.getFilePath();
    if (!currentPath.endsWith(".txt")) return;

    const newPath = currentPath.replace(/\.txt$/, ".md");
    if (await WorkspaceManager.fileExists(newPath)) {
      alert("A .md file with that name already exists.");
      return;
    }

    const content = this.activeNote.getContent();
    await WorkspaceManager.writeFile(newPath, content);
    this.activeNote = this.createNoteDocument(newPath, content);
    await this.refreshWorkspace();
    this.onStateChange();
  }

  public async openParentFolder(): Promise<void> {
    const root = this.workspaceModel.getRoot();
    if (!root) return;

    const lastSlash = Math.max(root.lastIndexOf("/"), root.lastIndexOf("\\"));
    if (lastSlash === -1) return;

    const parentDir = root.substring(0, lastSlash);
    if (parentDir && parentDir.length >= 3) {
      await this.setWorkspaceRoot(parentDir);
    }
  }

  public async loadNoteDocument(path: string): Promise<NoteDocument> {
    const content = await WorkspaceManager.readFile(path);
    return this.createNoteDocument(path, content);
  }
}