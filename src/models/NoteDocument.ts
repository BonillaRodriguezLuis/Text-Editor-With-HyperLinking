import { WorkspaceManager } from "../services/WorkspaceManager";

export type SaveStatus = "saved" | "saving" | "unsaved";

export interface NoteObserver {
  onNoteUpdated: (content: string, status: SaveStatus) => void;
}

export type ConflictHandler = (
  localContent: string,
  diskContent: string,
  resolve: (choice: "keep_local" | "use_disk") => void
) => void;

/**
 * [MVC Model & Observer Subject] NoteDocument
 * Manages active markdown/text content, debounced 3-second auto-saving, immediate buffer flushing,
 * external disk conflict detection, and observer notifications.
 */
export class NoteDocument {
  private filePath: string;
  private content: string;
  private lastSavedDiskContent: string;
  private status: SaveStatus = "saved";
  private observers: Set<NoteObserver> = new Set();
  private saveTimeout: ReturnType<typeof setTimeout> | null = null;
  private conflictHandler?: ConflictHandler;

  constructor(
    filePath: string,
    initialContent: string = "",
    conflictHandler?: ConflictHandler
  ) {
    this.filePath = WorkspaceManager.normalizePath(filePath);
    this.content = initialContent;
    this.lastSavedDiskContent = initialContent;
    this.conflictHandler = conflictHandler;
  }

  public getFilePath(): string {
    return this.filePath;
  }

  public getContent(): string {
    return this.content;
  }

  public getStatus(): SaveStatus {
    return this.status;
  }

  public setConflictHandler(handler: ConflictHandler): void {
    this.conflictHandler = handler;
  }

  public addObserver(observer: NoteObserver): void {
    this.observers.add(observer);
  }

  public removeObserver(observer: NoteObserver): void {
    this.observers.delete(observer);
  }

  private notifyObservers(): void {
    for (const obs of this.observers) {
      obs.onNoteUpdated(this.content, this.status);
    }
  }

  /**
   * Updates the active note buffer and schedules a non-blocking auto-save after 3 seconds of inactivity.
   */
  public updateContent(newContent: string): void {
    if (newContent === this.content) return;
    this.content = newContent;
    this.status = "unsaved";
    this.notifyObservers();

    if (this.saveTimeout) {
      clearTimeout(this.saveTimeout);
    }

    this.saveTimeout = setTimeout(() => {
      this.saveToDisk();
    }, 3000);
  }

  /**
   * Checks for external disk modifications and writes the active buffer to disk.
   */
  public async saveToDisk(): Promise<void> {
    if (this.saveTimeout) {
      clearTimeout(this.saveTimeout);
      this.saveTimeout = null;
    }

    if (this.status === "saved") return;

    this.status = "saving";
    this.notifyObservers();

    try {
      const existsOnDisk = await WorkspaceManager.fileExists(this.filePath);
      if (existsOnDisk && this.conflictHandler) {
        const currentDiskContent = await WorkspaceManager.readFile(this.filePath);
        if (
          currentDiskContent !== this.lastSavedDiskContent &&
          currentDiskContent !== this.content
        ) {
          this.conflictHandler(this.content, currentDiskContent, async (choice) => {
            if (choice === "keep_local") {
              await WorkspaceManager.writeFile(this.filePath, this.content);
              this.lastSavedDiskContent = this.content;
              this.status = "saved";
              this.notifyObservers();
            } else {
              this.content = currentDiskContent;
              this.lastSavedDiskContent = currentDiskContent;
              this.status = "saved";
              this.notifyObservers();
            }
          });
          return;
        }
      }

      await WorkspaceManager.writeFile(this.filePath, this.content);
      this.lastSavedDiskContent = this.content;
      this.status = "saved";
      this.notifyObservers();
    } catch (err) {
      console.error("Failed to save note to disk:", err);
      this.status = "unsaved";
      this.notifyObservers();
    }
  }

  /**
   * Cancels any pending 3-second debounce timer and immediately flushes the buffer to disk.
   */
  public async flush(): Promise<void> {
    if (this.saveTimeout) {
      clearTimeout(this.saveTimeout);
      this.saveTimeout = null;
    }
    if (this.status !== "saved") {
      this.status = "saving";
      this.notifyObservers();
      await WorkspaceManager.writeFile(this.filePath, this.content);
      this.lastSavedDiskContent = this.content;
      this.status = "saved";
      this.notifyObservers();
    }
  }
}