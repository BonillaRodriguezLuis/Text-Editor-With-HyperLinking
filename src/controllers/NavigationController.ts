// src/controllers/NavigationController.ts
import { AbstractMediaSource, createMediaSource } from "../models/AbstractMediaSource";
import { WorkspaceManager } from "../services/WorkspaceManager";

/**
 * [MVC Controller] NavigationController
 * Intercepts media file selections and Markdown link clicks, instantiates the appropriate
 * AbstractMediaSource (VideoMediaSource or ImageMediaSource), and instructs the View to display it.
 */
export class NavigationController {
  private activeMediaSource: AbstractMediaSource | null = null;
  private onViewUpdate: () => void;

  constructor(onViewUpdate: () => void) {
    this.onViewUpdate = onViewUpdate;
  }

  public getActiveMediaSource(): AbstractMediaSource | null {
    return this.activeMediaSource;
  }

  /**
   * Opens a media file (.mp4, .mkv, .mov, .png, .jpg, .jpeg) in the SourceViewerPane.
   */
  public async openMediaFile(filePath: string, anchor?: string): Promise<AbstractMediaSource | null> {
    const source = createMediaSource(filePath);
    if (!source) return null;

    if (this.activeMediaSource) {
      this.activeMediaSource.dispose();
    }

    await source.load();
    if (anchor) {
      source.seekOffset(anchor);
    }

    this.activeMediaSource = source;
    this.onViewUpdate();
    return source;
  }

  /**
   * Resolves a clicked Markdown link relative to the current note and opens it if it's a media file.
   */
  public async handleLinkNavigation(baseNotePath: string, href: string): Promise<boolean> {
    const [rawPath, anchorHash] = href.split("#");
    const resolvedPath = WorkspaceManager.resolveRelativePath(baseNotePath, rawPath);

    if (WorkspaceManager.isMediaFile(resolvedPath)) {
      const exists = await WorkspaceManager.fileExists(resolvedPath);
      if (exists) {
        await this.openMediaFile(resolvedPath, anchorHash ? `#${anchorHash}` : undefined);
        return true;
      }
    }
    return false;
  }

  public closeMediaSource(): void {
    if (this.activeMediaSource) {
      this.activeMediaSource.dispose();
      this.activeMediaSource = null;
      this.onViewUpdate();
    }
  }
}