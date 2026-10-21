/**
 * Represents a 2D coordinate bounding box for #xywh= image region deep-linking.
 */
export interface Rectangle {
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * [MVC Model - Abstract Superclass] AbstractMediaSource
 * Declares common attributes (filePath, title) and polymorphic operations (load, validate, seekOffset)
 * for deep-linked reference sources (Text, PDF, Video, Image).
 */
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

/**
 * [MVC Model - Specialization] TextDocumentSource
 * Implements AbstractMediaSource for plain-text (.txt) and Markdown (.md) reference files,
 * parsing #L=<number> fragment anchors to jump to specific line numbers.
 */
export class TextDocumentSource extends AbstractMediaSource {
  public lineCount: number = 0;
  public lines: string[] = [];
  public activeLine: number | null = null;

  public async load(): Promise<void> {
    // Populates line array when opened in SourceViewerPane
  }

  public async validate(): Promise<boolean> {
    return this.filePath.endsWith(".txt") || this.filePath.endsWith(".md");
  }

  /**
   * Parses #L= or #L<number> fragment identifiers and sets the active line offset.
   */
  public seekOffset(anchor: string): void {
    const match = anchor.match(/^#L=?(\d+)$/i);
    if (match) {
      this.activeLine = parseInt(match[1], 10);
    }
  }
}