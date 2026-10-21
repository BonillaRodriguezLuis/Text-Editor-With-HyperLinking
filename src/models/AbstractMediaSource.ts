export interface Rectangle {
  x: number;
  y: number;
  width: number;
  height: number;
}

export abstract class AbstractMediaSource {
  protected filePath: string;
  protected title: string;

  constructor(filePath: string, title: string) {
    this.filePath = filePath;
    this.title = title;
  }

  public getFilePath(): string {
    return this.filePath;
  }

  public getTitle(): string {
    return this.title;
  }

  public abstract load(): Promise<void>;
  public abstract validate(): Promise<boolean>;
  public abstract seekOffset(anchor: string): void;
}

export class TextDocumentSource extends AbstractMediaSource {
  public lineCount: number = 0;
  public lines: string[] = [];
  public activeLine: number | null = null;

  public async load(): Promise<void> {
    // Implemented in Iteration 2
  }

  public async validate(): Promise<boolean> {
    return this.filePath.endsWith(".txt") || this.filePath.endsWith(".md");
  }

  public seekOffset(anchor: string): void {
    // Parses #L= or #L<number>
    const match = anchor.match(/^#L=?(\d+)$/i);
    if (match) {
      this.activeLine = parseInt(match[1], 10);
    }
  }
}