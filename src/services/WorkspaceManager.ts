// src/services/WorkspaceManager.ts
import { open } from "@tauri-apps/plugin-dialog";
import { readDir, readTextFile, writeTextFile, exists, readFile } from "@tauri-apps/plugin-fs";
import { FileNode } from "../models/WorkspaceDirectory";

export class WorkspaceManager {
  private static readonly VIDEO_EXTENSIONS = [".mp4", ".mkv", ".mov"];
  private static readonly IMAGE_EXTENSIONS = [".png", ".jpg", ".jpeg"];
  private static readonly TEXT_EXTENSIONS = [".md", ".txt"];

  public static normalizePath(p: string): string {
    return p.replace(/\\/g, "/");
  }

  public static joinPath(parent: string, child: string): string {
    const cleanParent = this.normalizePath(parent).replace(/\/$/, "");
    return `${cleanParent}/${child}`;
  }

  public static isVideoFile(filePath: string): boolean {
    const lower = filePath.toLowerCase();
    return this.VIDEO_EXTENSIONS.some((ext) => lower.endsWith(ext));
  }

  public static isImageFile(filePath: string): boolean {
    const lower = filePath.toLowerCase();
    return this.IMAGE_EXTENSIONS.some((ext) => lower.endsWith(ext));
  }

  public static isMediaFile(filePath: string): boolean {
    return this.isVideoFile(filePath) || this.isImageFile(filePath);
  }

  public static isSupportedFile(filePath: string): boolean {
    const lower = filePath.toLowerCase();
    return (
      this.TEXT_EXTENSIONS.some((ext) => lower.endsWith(ext)) ||
      this.isMediaFile(lower)
    );
  }

  public static getMimeType(filePath: string): string {
    const lower = filePath.toLowerCase();
    if (lower.endsWith(".mp4")) return "video/mp4";
    if (lower.endsWith(".mkv")) return "video/x-matroska";
    if (lower.endsWith(".mov")) return "video/quicktime";
    if (lower.endsWith(".png")) return "image/png";
    if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return "image/jpeg";
    return "application/octet-stream";
  }

  /**
   * Reads a local binary media file off disk and returns an in-app Blob URL.
   */
  public static async readBinaryFileAsUrl(filePath: string): Promise<string> {
    const bytes = await readFile(filePath);
    const mimeType = this.getMimeType(filePath);
    const blob = new Blob([bytes], { type: mimeType });
    return URL.createObjectURL(blob);
  }

  /**
   * Computes a relative POSIX path from a directory or file to a target file.
   */
  public static getRelativePath(fromFileOrDir: string, toFile: string): string {
    const normFrom = this.normalizePath(fromFileOrDir);
    const normTo = this.normalizePath(toFile);
    const fromParts = normFrom.split("/");
    // If fromFileOrDir has an extension, pop the filename to get its parent directory
    if (fromParts[fromParts.length - 1].includes(".")) {
      fromParts.pop();
    }
    const toParts = normTo.split("/");

    while (fromParts.length > 0 && toParts.length > 0 && fromParts[0] === toParts[0]) {
      fromParts.shift();
      toParts.shift();
    }

    const upLevels = fromParts.map(() => "..");
    const rel = [...upLevels, ...toParts].join("/");
    return rel.startsWith(".") ? rel : `./${rel}`;
  }

  /**
   * Resolves a relative link path against the active note's directory or workspace root.
   */
  public static resolveRelativePath(baseFilePath: string, relativeLink: string): string {
    const cleanLink = this.normalizePath(relativeLink).split("#")[0];
    if (/^[a-zA-Z]:\//.test(cleanLink) || cleanLink.startsWith("/")) {
      return cleanLink;
    }

    const baseParts = this.normalizePath(baseFilePath).split("/");
    baseParts.pop(); // Remove active note filename

    const relParts = cleanLink.split("/");
    for (const part of relParts) {
      if (part === "." || part === "") continue;
      if (part === "..") {
        baseParts.pop();
      } else {
        baseParts.push(part);
      }
    }
    return baseParts.join("/");
  }

  public static async pickWorkspaceFolder(): Promise<string | null> {
    const selected = await open({ directory: true, multiple: false });
    return typeof selected === "string" ? this.normalizePath(selected) : null;
  }

  /**
   * Recursively scans a workspace directory for folders, notes (.md, .txt),
   * videos (.mp4, .mkv, .mov), and images (.png, .jpg, .jpeg).
   */
  public static async scanDirectory(dirPath: string): Promise<FileNode[]> {
    try {
      const entries = await readDir(dirPath);
      const nodes: FileNode[] = [];

      for (const entry of entries) {
        const fullPath = this.joinPath(dirPath, entry.name);
        if (entry.isDirectory) {
          const children = await this.scanDirectory(fullPath);
          nodes.push({ name: entry.name, path: fullPath, isDirectory: true, children });
        } else if (this.isSupportedFile(entry.name)) {
          nodes.push({ name: entry.name, path: fullPath, isDirectory: false });
        }
      }

      return nodes.sort((a, b) => {
        if (a.isDirectory === b.isDirectory) return a.name.localeCompare(b.name);
        return a.isDirectory ? -1 : 1;
      });
    } catch (err) {
      console.error("Error reading directory:", err);
      return [];
    }
  }

  public static async readFile(filePath: string): Promise<string> {
    return await readTextFile(filePath);
  }

  public static async writeFile(filePath: string, content: string): Promise<void> {
    await writeTextFile(filePath, content);
  }

  public static async fileExists(filePath: string): Promise<boolean> {
    return await exists(filePath);
  }
}