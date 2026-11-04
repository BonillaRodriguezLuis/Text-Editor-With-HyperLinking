// src/models/AbstractMediaSource.ts
import { WorkspaceManager } from "../services/WorkspaceManager";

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
  protected mediaUrl: string | null = null;

  constructor(filePath: string, title?: string) {
    this.filePath = WorkspaceManager.normalizePath(filePath);
    const parts = this.filePath.split("/");
    this.title = title || parts[parts.length - 1] || "Untitled";
  }

  public getFilePath(): string {
    return this.filePath;
  }

  public getTitle(): string {
    return this.title;
  }

  public getMediaUrl(): string | null {
    return this.mediaUrl;
  }

  public dispose(): void {
    if (this.mediaUrl && this.mediaUrl.startsWith("blob:")) {
      URL.revokeObjectURL(this.mediaUrl);
      this.mediaUrl = null;
    }
  }

  public abstract load(): Promise<void>;
  public abstract validate(): Promise<boolean>;
  public abstract seekOffset(anchor: string): void;
}

/**
 * [MVC Model - Specialization] TextDocumentSource
 */
export class TextDocumentSource extends AbstractMediaSource {
  public lineCount: number = 0;
  public lines: string[] = [];
  public activeLine: number | null = null;

  public async load(): Promise<void> {
    const content = await WorkspaceManager.readFile(this.filePath);
    this.lines = content.split(/\r?\n/);
    this.lineCount = this.lines.length;
  }

  public async validate(): Promise<boolean> {
    const lower = this.filePath.toLowerCase();
    return lower.endsWith(".txt") || lower.endsWith(".md");
  }

  public seekOffset(anchor: string): void {
    const match = anchor.match(/^#L=?(\d+)$/i);
    if (match) {
      this.activeLine = parseInt(match[1], 10);
    }
  }
}

/**
 * [MVC Model - Specialization] VideoMediaSource
 * Supports .mp4, .mkv, and .mov files.
 */
export class VideoMediaSource extends AbstractMediaSource {
  public durationSeconds: number = 0;

  public async load(): Promise<void> {
    const isValid = await this.validate();
    if (!isValid) throw new Error(`Unsupported video format: ${this.filePath}`);
    this.mediaUrl = await WorkspaceManager.readBinaryFileAsUrl(this.filePath);
  }

  public async validate(): Promise<boolean> {
    return WorkspaceManager.isVideoFile(this.filePath);
  }

  public seekOffset(_anchor: string): void {
    // Timestamp (#t=) seeking will be implemented in a later iteration
  }
}

/**
 * [MVC Model - Specialization] ImageMediaSource
 * Supports .png, .jpg, and .jpeg files.
 */
export class ImageMediaSource extends AbstractMediaSource {
  public width: number = 0;
  public height: number = 0;
  public activeRegion: Rectangle | null = null;

  public async load(): Promise<void> {
    const isValid = await this.validate();
    if (!isValid) throw new Error(`Unsupported image format: ${this.filePath}`);
    this.mediaUrl = await WorkspaceManager.readBinaryFileAsUrl(this.filePath);
  }

  public async validate(): Promise<boolean> {
    return WorkspaceManager.isImageFile(this.filePath);
  }

  public seekOffset(_anchor: string): void {
    // Picture boundary (#xywh=) highlighting will be implemented in a later iteration
  }
}

/**
 * Factory helper to instantiate the appropriate AbstractMediaSource subclass from a file path.
 */
export function createMediaSource(filePath: string): AbstractMediaSource | null {
  if (WorkspaceManager.isVideoFile(filePath)) {
    return new VideoMediaSource(filePath);
  }
  if (WorkspaceManager.isImageFile(filePath)) {
    return new ImageMediaSource(filePath);
  }
  const lower = filePath.toLowerCase();
  if (lower.endsWith(".txt") || lower.endsWith(".md")) {
    return new TextDocumentSource(filePath);
  }
  return null;
}