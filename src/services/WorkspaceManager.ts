import { open } from "@tauri-apps/plugin-dialog";
import { readDir, readTextFile, writeTextFile, exists } from "@tauri-apps/plugin-fs";
import { FileNode } from "../models/WorkspaceDirectory";

export class WorkspaceManager {
  public static normalizePath(p: string): string {
    return p.replace(/\\/g, "/");
  }

  public static joinPath(parent: string, child: string): string {
    const cleanParent = this.normalizePath(parent).replace(/\/$/, "");
    return `${cleanParent}/${child}`;
  }

  public static async pickWorkspaceFolder(): Promise<string | null> {
    const selected = await open({ directory: true, multiple: false });
    return typeof selected === "string" ? this.normalizePath(selected) : null;
  }

  public static async scanDirectory(dirPath: string): Promise<FileNode[]> {
    try {
      const entries = await readDir(dirPath);
      const nodes: FileNode[] = [];

      for (const entry of entries) {
        const fullPath = this.joinPath(dirPath, entry.name);
        if (entry.isDirectory) {
          const children = await this.scanDirectory(fullPath);
          nodes.push({ name: entry.name, path: fullPath, isDirectory: true, children });
        } else {
          const lower = entry.name.toLowerCase();
          if (lower.endsWith(".md") || lower.endsWith(".txt")) {
            nodes.push({ name: entry.name, path: fullPath, isDirectory: false });
          }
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