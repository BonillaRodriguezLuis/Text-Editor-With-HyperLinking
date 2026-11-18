// src/controllers/NavigationController.ts
import { AbstractMediaSource, createMediaSource } from "../models/AbstractMediaSource";
import { FileTypeValidator } from "../models/FileTypeValidator";
import { WorkspaceManager } from "../services/WorkspaceManager";
import { UnsupportedFileInfo } from "../views/UnsupportedFilePane";

/**
 * [MVC Controller] NavigationController
 * Intercepts Markdown link clicks, validates file headers via FileTypeValidator,
 * decodes fragment identifiers (#L, #page=, #t=, #xywh=), requests the appropriate
 * source from the Model, and commands SourceViewerPane or UnsupportedFilePane to update.
 */
export class NavigationController {
  private activeMediaSource: AbstractMediaSource | null = null;
  private unsupportedFile: UnsupportedFileInfo | null = null;
  private seekVersion: number = 0;
  private onViewUpdate: () => void;
  private onWarning?: (msg: string) => void;

  constructor(onViewUpdate: () => void, onWarning?: (msg: string) => void) {
    this.onViewUpdate = onViewUpdate;
    this.onWarning = onWarning;
  }

  public getActiveMediaSource(): AbstractMediaSource | null {
    return this.activeMediaSource;
  }

  public getUnsupportedFile(): UnsupportedFileInfo | null {
    return this.unsupportedFile;
  }

  public getSeekVersion(): number {
    return this.seekVersion;
  }

  /**
   * Validates and opens a reference file (.txt, .pdf, .mp4, .mkv, .mov, .png, .jpg, .jpeg)
   * in the SourceViewerPane, or routes to UnsupportedFilePane if corrupt/unsupported.
   */
  public async openMediaFile(filePath: string, anchor?: string): Promise<AbstractMediaSource | null> {
    const normPath = WorkspaceManager.normalizePath(filePath);
    const parts = normPath.split("/");
    const fileName = parts[parts.length - 1] || normPath;

    // If the same source is already open and we only need to seek to a new anchor:
    if (this.activeMediaSource && this.activeMediaSource.getFilePath() === normPath && anchor) {
      this.activeMediaSource.seekOffset(anchor);
      this.seekVersion++;
      this.onViewUpdate();
      return this.activeMediaSource;
    }

    // Defensive check via FileTypeValidator (MIME magic bytes + extension)
    const validation = await FileTypeValidator.validateFile(normPath);
    if (!validation.isValid) {
      if (this.activeMediaSource) {
        this.activeMediaSource.dispose();
        this.activeMediaSource = null;
      }
      this.unsupportedFile = {
        filePath: normPath,
        fileName,
        reason: validation.reason || "Unsupported or corrupted file format.",
      };
      this.onViewUpdate();
      return null;
    }

    const source = createMediaSource(normPath);
    if (!source) return null;

    if (this.activeMediaSource) {
      this.activeMediaSource.dispose();
    }
    this.unsupportedFile = null;

    try {
      await source.load();
      if (anchor) {
        source.seekOffset(anchor);
      }
      this.activeMediaSource = source;
      this.seekVersion++;
      this.onViewUpdate();
      return source;
    } catch (err) {
      this.unsupportedFile = {
        filePath: normPath,
        fileName,
        reason: String(err),
      };
      this.onViewUpdate();
      return null;
    }
  }

  /**
   * Resolves a clicked Markdown link relative to the active note and navigates to its deep-link offset.
   */
  public async handleLinkNavigation(baseNotePath: string, href: string): Promise<boolean> {
    if (/^https?:\/\//i.test(href)) {
      return false;
    }

    const [rawPath, anchorHash] = href.split("#");
    const resolvedPath = rawPath
      ? WorkspaceManager.resolveRelativePath(baseNotePath, rawPath)
      : WorkspaceManager.normalizePath(baseNotePath);

    const exists = await WorkspaceManager.fileExists(resolvedPath);
    if (!exists) {
      // Link Rot Mitigation: Non-blocking warning indicator if a referenced file cannot be resolved
      if (this.onWarning) {
        this.onWarning(`Referenced file not found: "${rawPath}"`);
      }
      return false;
    }

    await this.openMediaFile(resolvedPath, anchorHash ? `#${anchorHash}` : undefined);
    return true;
  }

  public closeMediaSource(): void {
    if (this.activeMediaSource) {
      this.activeMediaSource.dispose();
      this.activeMediaSource = null;
    }
    this.unsupportedFile = null;
    this.onViewUpdate();
  }
}