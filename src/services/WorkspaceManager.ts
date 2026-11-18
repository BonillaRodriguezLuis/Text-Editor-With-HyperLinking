// src/services/WorkspaceManager.ts
import { open } from "@tauri-apps/plugin-dialog";
import {
  readDir,
  readTextFile,
  writeTextFile,
  exists,
  readFile,
  writeFile as writeBinaryFile,
} from "@tauri-apps/plugin-fs";
import { FileNode } from "../models/WorkspaceDirectory";

export class WorkspaceManager {
  private static readonly VIDEO_EXTENSIONS = [".mp4", ".mkv", ".mov"];
  private static readonly IMAGE_EXTENSIONS = [".png", ".jpg", ".jpeg"];
  private static readonly PDF_EXTENSIONS = [".pdf"];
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

  public static isPdfFile(filePath: string): boolean {
    const lower = filePath.toLowerCase();
    return this.PDF_EXTENSIONS.some((ext) => lower.endsWith(ext));
  }

  public static isTextFile(filePath: string): boolean {
    const lower = filePath.toLowerCase();
    return this.TEXT_EXTENSIONS.some((ext) => lower.endsWith(ext));
  }

  public static isMediaFile(filePath: string): boolean {
    return (
      this.isVideoFile(filePath) ||
      this.isImageFile(filePath) ||
      this.isPdfFile(filePath)
    );
  }

  public static isSupportedFile(filePath: string): boolean {
    return this.isTextFile(filePath) || this.isMediaFile(filePath);
  }

  public static getMimeType(filePath: string): string {
    const lower = filePath.toLowerCase();
    if (lower.endsWith(".mp4")) return "video/mp4";
    if (lower.endsWith(".mkv")) return "video/x-matroska";
    if (lower.endsWith(".mov")) return "video/quicktime";
    if (lower.endsWith(".png")) return "image/png";
    if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return "image/jpeg";
    if (lower.endsWith(".pdf")) return "application/pdf";
    return "application/octet-stream";
  }

  /**
   * Reads the leading N bytes of a file for MIME magic number verification.
   */
  public static async readHeaderBytes(filePath: string, numBytes: number = 16): Promise<Uint8Array> {
    const bytes = await readFile(filePath);
    return bytes.slice(0, numBytes);
  }

  /**
   * Reads a local binary media or PDF file off disk and returns an in-app Blob URL.
   */
  public static async readBinaryFileAsUrl(filePath: string): Promise<string> {
    const bytes = await readFile(filePath);
    const mimeType = this.getMimeType(filePath);
    const blob = new Blob([bytes], { type: mimeType });
    return URL.createObjectURL(blob);
  }

  /**
   * Saves a dragged-and-dropped browser File object into the active workspace root directory.
   */
  public static async importDroppedFile(workspaceRoot: string, file: File): Promise<string> {
    const destPath = this.joinPath(workspaceRoot, file.name);
    const arrayBuffer = await file.arrayBuffer();
    await writeBinaryFile(destPath, new Uint8Array(arrayBuffer));
    return destPath;
  }

  /**
   * Computes a portable POSIX relative path from a directory or note file to a target file.
   */
  public static getRelativePath(fromFileOrDir: string, toFile: string): string {
    const normFrom = this.normalizePath(fromFileOrDir);
    const normTo = this.normalizePath(toFile);
    const fromParts = normFrom.split("/");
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
   * Resolves a relative Markdown link path against the active note's directory.
   */
  public static resolveRelativePath(baseFilePath: string, relativeLink: string): string {
    const cleanLink = decodeURIComponent(this.normalizePath(relativeLink).split("#")[0]);
    if (/^[a-zA-Z]:\//.test(cleanLink) || cleanLink.startsWith("/")) {
      return cleanLink;
    }

    const baseParts = this.normalizePath(baseFilePath).split("/");
    if (baseParts[baseParts.length - 1].includes(".")) {
      baseParts.pop();
    }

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
   * Recursively scans a workspace directory for folders and files,
   * sorting directories first followed by files alphabetically.
   */
  public static async scanDirectory(dirPath: string): Promise<FileNode[]> {
    try {
      const entries = await readDir(dirPath);
      const nodes: FileNode[] = [];

      for (const entry of entries) {
        if (entry.name.startsWith(".")) continue; // Skip hidden system/git folders
        const fullPath = this.joinPath(dirPath, entry.name);
        if (entry.isDirectory) {
          const children = await this.scanDirectory(fullPath);
          nodes.push({ name: entry.name, path: fullPath, isDirectory: true, children });
        } else {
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