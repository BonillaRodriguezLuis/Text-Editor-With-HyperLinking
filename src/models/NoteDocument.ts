export type SaveStatus = "saved" | "saving" | "unsaved";

export interface NoteObserver {
  onNoteUpdated: (content: string, status: SaveStatus) => void;
}

export class NoteDocument {
  private filePath: string;
  private content: string;
  private status: SaveStatus = "saved";
  private observers: NoteObserver[] = [];
  private saveTimeout: ReturnType<typeof setTimeout> | null = null;
  private lastDiskContent: string;
  private conflictHandler?: (localContent: string, diskContent: string, resolve: (overwrite: boolean) => void) => void;

  constructor(
    filePath: string, 
    initialContent: string, 
    conflictHandler?: (localContent: string, diskContent: string, resolve: (overwrite: boolean) => void) => void
  ) {
    this.filePath = filePath;
    this.content = initialContent;
    this.lastDiskContent = initialContent;
    this.conflictHandler = conflictHandler;
  }

  public setConflictHandler(handler: (localContent: string, diskContent: string, resolve: (overwrite: boolean) => void) => void): void {
    this.conflictHandler = handler;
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

  public addObserver(observer: NoteObserver): void {
    this.observers.push(observer);
  }

  public removeObserver(observer: NoteObserver): void {
    this.observers = this.observers.filter((obs) => obs !== observer);
  }

  private notifyObservers(): void {
    for (const obs of this.observers) {
      obs.onNoteUpdated(this.content, this.status);
    }
  }

  public updateContent(newContent: string): void {
    if (this.content === newContent) return;
    this.content = newContent;
    this.status = "unsaved";
    this.notifyObservers();

    if (this.saveTimeout) clearTimeout(this.saveTimeout);

    this.saveTimeout = setTimeout(async () => {
      await this.flushToDisk();
    }, 1500);
  }

  public async flushToDisk(): Promise<void> {
    if (this.saveTimeout) {
      clearTimeout(this.saveTimeout);
      this.saveTimeout = null;
    }

    if (this.status === "saved") return;

    this.status = "saving";
    this.notifyObservers();

    try {
      const { readTextFile, writeTextFile } = await import("@tauri-apps/plugin-fs");
      
      const currentDiskContent = await readTextFile(this.filePath);
      if (currentDiskContent !== this.lastDiskContent && this.content !== currentDiskContent) {
        const overwrite = await new Promise<boolean>((resolve) => {
          if (this.conflictHandler) {
            this.conflictHandler(this.content, currentDiskContent, resolve);
          } else {
            resolve(window.confirm("File modified externally. Overwrite?"));
          }
        });

        if (!overwrite) {
          this.status = "unsaved";
          this.notifyObservers();
          return;
        }
      }

      await writeTextFile(this.filePath, this.content);
      this.lastDiskContent = this.content;
      this.status = "saved";
    } catch (err) {
      console.error("Failed to save note:", err);
      this.status = "unsaved";
    }
    this.notifyObservers();
  }
}