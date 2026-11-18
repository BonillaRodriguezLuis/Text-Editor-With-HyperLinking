// src/models/FileTypeValidator.ts
import { WorkspaceManager } from "../services/WorkspaceManager";

export interface ValidationResult {
  isValid: boolean;
  detectedType: "markdown" | "text" | "pdf" | "video" | "image" | "unsupported" | "corrupt";
  reason?: string;
}

/**
 * [MVC Model] FileTypeValidator
 * Performs defensive validation by inspecting file extensions and MIME magic numbers
 * (file headers) to identify unsupported or corrupted file types before loading.
 */
export class FileTypeValidator {
  private static readonly SUPPORTED_EXTENSIONS = [
    ".md",
    ".txt",
    ".pdf",
    ".mp4",
    ".mkv",
    ".mov",
    ".png",
    ".jpg",
    ".jpeg",
  ];

  public static isExtensionSupported(filePath: string): boolean {
    const lower = filePath.toLowerCase();
    return this.SUPPORTED_EXTENSIONS.some((ext) => lower.endsWith(ext));
  }

  /**
   * Validates a file's extension and inspects its leading magic bytes on disk.
   */
  public static async validateFile(filePath: string): Promise<ValidationResult> {
    const lower = filePath.toLowerCase();

    if (!this.isExtensionSupported(lower)) {
      const ext = lower.includes(".") ? lower.substring(lower.lastIndexOf(".")) : "unknown";
      return {
        isValid: false,
        detectedType: "unsupported",
        reason: `File extension "${ext}" is not supported for in-app viewing.`,
      };
    }

    try {
      const bytes = await WorkspaceManager.readHeaderBytes(filePath, 16);

      // Empty files are valid for .md and .txt notes, but corrupt for binary media/PDFs
      if (bytes.length === 0) {
        if (lower.endsWith(".md")) return { isValid: true, detectedType: "markdown" };
        if (lower.endsWith(".txt")) return { isValid: true, detectedType: "text" };
        return {
          isValid: false,
          detectedType: "corrupt",
          reason: "The file is empty (0 bytes) and cannot be decoded as media or PDF.",
        };
      }

      // 1. PDF Magic Bytes: %PDF- (25 50 44 46 2D)
      if (lower.endsWith(".pdf")) {
        const isPdf =
          bytes.length >= 4 &&
          bytes[0] === 0x25 &&
          bytes[1] === 0x50 &&
          bytes[2] === 0x44 &&
          bytes[3] === 0x46;
        return isPdf
          ? { isValid: true, detectedType: "pdf" }
          : {
              isValid: false,
              detectedType: "corrupt",
              reason: "Missing %PDF header signature. The PDF file may be corrupted.",
            };
      }

      // 2. PNG Magic Bytes: 89 50 4E 47 0D 0A 1A 0A
      if (lower.endsWith(".png")) {
        const isPng =
          bytes.length >= 8 &&
          bytes[0] === 0x89 &&
          bytes[1] === 0x50 &&
          bytes[2] === 0x4e &&
          bytes[3] === 0x47;
        return isPng
          ? { isValid: true, detectedType: "image" }
          : {
              isValid: false,
              detectedType: "corrupt",
              reason: "Invalid PNG magic header bytes. The image file appears corrupted.",
            };
      }

      // 3. JPEG Magic Bytes: FF D8 FF
      if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) {
        const isJpeg =
          bytes.length >= 3 &&
          bytes[0] === 0xff &&
          bytes[1] === 0xd8 &&
          bytes[2] === 0xff;
        return isJpeg
          ? { isValid: true, detectedType: "image" }
          : {
              isValid: false,
              detectedType: "corrupt",
              reason: "Invalid JPEG SOI marker (FF D8 FF). The image file appears corrupted.",
            };
      }

      // 4. MKV / EBML Magic Bytes: 1A 45 DF A3
      if (lower.endsWith(".mkv")) {
        const isMkv =
          bytes.length >= 4 &&
          bytes[0] === 0x1a &&
          bytes[1] === 0x45 &&
          bytes[2] === 0xdf &&
          bytes[3] === 0xa3;
        return isMkv
          ? { isValid: true, detectedType: "video" }
          : {
              isValid: false,
              detectedType: "corrupt",
              reason: "Missing Matroska (EBML 1A 45 DF A3) header signature.",
            };
      }

      // 5. MP4 / MOV ISO Base Media Magic Bytes: "ftyp" at offset 4 (66 74 79 70) or "moov"/"wide"/"mdat"
      if (lower.endsWith(".mp4") || lower.endsWith(".mov")) {
        const boxType =
          bytes.length >= 8
            ? String.fromCharCode(bytes[4], bytes[5], bytes[6], bytes[7])
            : "";
        const validBoxes = ["ftyp", "moov", "mdat", "wide", "free", "skip"];
        return validBoxes.includes(boxType)
          ? { isValid: true, detectedType: "video" }
          : {
              isValid: false,
              detectedType: "corrupt",
              reason: "Invalid MP4/QuickTime container header (missing ISO ftyp/moov atom).",
            };
      }

      // 6. Plain Text & Markdown check (ensure no null binary bytes in header)
      if (lower.endsWith(".md") || lower.endsWith(".txt")) {
        const hasNullByte = bytes.some((b) => b === 0x00);
        if (hasNullByte) {
          return {
            isValid: false,
            detectedType: "corrupt",
            reason: "Binary null bytes detected in text file header.",
          };
        }
        return {
          isValid: true,
          detectedType: lower.endsWith(".md") ? "markdown" : "text",
        };
      }

      return { isValid: false, detectedType: "unsupported" };
    } catch (err) {
      return {
        isValid: false,
        detectedType: "corrupt",
        reason: `Could not read file header from disk: ${String(err)}`,
      };
    }
  }
}