// src/models/AbstractMediaSource.ts
import { WorkspaceManager } from "../services/WorkspaceManager";
import { FileTypeValidator } from "./FileTypeValidator";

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
 * Implements AbstractMediaSource for plain-text (.txt) and Markdown (.md) reference files,
 * parsing #L=<number> or #L<number> fragment anchors to jump to and highlight specific lines.
 */
export class TextDocumentSource extends AbstractMediaSource {
  public lineCount: number = 0;
  public lines: string[] = [];
  public activeLine: number | null = null;

  public async load(): Promise<void> {
    const isValid = await this.validate();
    if (!isValid) throw new Error(`Invalid or corrupted text file: ${this.filePath}`);
    const content = await WorkspaceManager.readFile(this.filePath);
    this.lines = content.split(/\r?\n/);
    this.lineCount = this.lines.length;
  }

  public async validate(): Promise<boolean> {
    const res = await FileTypeValidator.validateFile(this.filePath);
    return res.isValid && (res.detectedType === "text" || res.detectedType === "markdown");
  }

  /**
   * Parses #L84 or #L=84 fragment identifiers and sets the active line offset.
   */
  public seekOffset(anchor: string): void {
    const clean = anchor.startsWith("#") ? anchor : `#${anchor}`;
    const match = clean.match(/^#L=?(\d+)$/i);
    if (match) {
      this.activeLine = Math.max(1, parseInt(match[1], 10));
    }
  }
}

/**
 * [MVC Model - Specialization] PdfDocumentSource
 * Implements AbstractMediaSource for PDF (.pdf) documents,
 * parsing #page=<number> fragment anchors to jump to specific pages.
 */
export class PdfDocumentSource extends AbstractMediaSource {
  public pageCount: number = 0;
  public activePage: number = 1;

  public async load(): Promise<void> {
    const isValid = await this.validate();
    if (!isValid) throw new Error(`Invalid or corrupted PDF file: ${this.filePath}`);
    this.mediaUrl = await WorkspaceManager.readBinaryFileAsUrl(this.filePath);
  }

  public async validate(): Promise<boolean> {
    const res = await FileTypeValidator.validateFile(this.filePath);
    return res.isValid && res.detectedType === "pdf";
  }

  /**
   * Parses #page=14 fragment identifiers and updates the active PDF page.
   */
  public seekOffset(anchor: string): void {
    const clean = anchor.startsWith("#") ? anchor : `#${anchor}`;
    const match = clean.match(/^#page=(\d+)$/i);
    if (match) {
      this.activePage = Math.max(1, parseInt(match[1], 10));
    }
  }
}

/**
 * [MVC Model - Specialization] VideoMediaSource
 * Supports .mp4, .mkv, and .mov files, parsing #t=<seconds> timestamps.
 */
export class VideoMediaSource extends AbstractMediaSource {
  public durationSeconds: number = 0;
  public activeTimestamp: number | null = null;

  public async load(): Promise<void> {
    const isValid = await this.validate();
    if (!isValid) throw new Error(`Unsupported or corrupted video format: ${this.filePath}`);
    this.mediaUrl = await WorkspaceManager.readBinaryFileAsUrl(this.filePath);
  }

  public async validate(): Promise<boolean> {
    const res = await FileTypeValidator.validateFile(this.filePath);
    return res.isValid && res.detectedType === "video";
  }

  /**
   * Parses #t=765 or #t=12:45 fragment identifiers and seeks player to seconds offset.
   */
  public seekOffset(anchor: string): void {
    const clean = anchor.startsWith("#") ? anchor : `#${anchor}`;
    const secMatch = clean.match(/^#t=(\d+(?:\.\d+)?)$/i);
    if (secMatch) {
      this.activeTimestamp = parseFloat(secMatch[1]);
      return;
    }
    const timeMatch = clean.match(/^#t=(?:(\d+):)?(\d+):(\d+)$/i);
    if (timeMatch) {
      const hours = timeMatch[1] ? parseInt(timeMatch[1], 10) : 0;
      const mins = parseInt(timeMatch[2], 10);
      const secs = parseInt(timeMatch[3], 10);
      this.activeTimestamp = hours * 3600 + mins * 60 + secs;
    }
  }
}

/**
 * [MVC Model - Specialization] ImageMediaSource
 * Supports .png, .jpg, and .jpeg files, parsing #xywh=x,y,w,h coordinate regions.
 */
export class ImageMediaSource extends AbstractMediaSource {
  public width: number = 0;
  public height: number = 0;
  public activeRegion: Rectangle | null = null;

  public async load(): Promise<void> {
    const isValid = await this.validate();
    if (!isValid) throw new Error(`Unsupported or corrupted image format: ${this.filePath}`);
    this.mediaUrl = await WorkspaceManager.readBinaryFileAsUrl(this.filePath);
  }

  public async validate(): Promise<boolean> {
    const res = await FileTypeValidator.validateFile(this.filePath);
    return res.isValid && res.detectedType === "image";
  }

  /**
   * Parses #xywh=240,18,60,60 fragment identifiers and sets the active highlight Rectangle.
   */
  public seekOffset(anchor: string): void {
    const clean = anchor.startsWith("#") ? anchor : `#${anchor}`;
    const match = clean.match(/^#xywh=(\d+),(\d+),(\d+),(\d+)$/i);
    if (match) {
      this.activeRegion = {
        x: parseInt(match[1], 10),
        y: parseInt(match[2], 10),
        width: parseInt(match[3], 10),
        height: parseInt(match[4], 10),
      };
    }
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
  if (WorkspaceManager.isPdfFile(filePath)) {
    return new PdfDocumentSource(filePath);
  }
  const lower = filePath.toLowerCase();
  if (lower.endsWith(".txt") || lower.endsWith(".md")) {
    return new TextDocumentSource(filePath);
  }
  return null;
}