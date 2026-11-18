import React, { useEffect, useState, useRef } from "react";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Image from "@tiptap/extension-image";
import { TextStyle } from "@tiptap/extension-text-style";
import Color from "@tiptap/extension-color";
import Highlight from "@tiptap/extension-highlight";
import { Markdown } from "tiptap-markdown";
import { NoteDocument, NoteObserver, SaveStatus } from "../models/NoteDocument";
import { EditorStyles } from "./editor/EditorStyles";
import { EditorHeader } from "./editor/EditorHeader";
import { EditorToolbar } from "./editor/EditorToolbar";
import { EditorContextMenu } from "./editor/EditorContextMenu";
import "@tiptap/core";
import { Node, mergeAttributes } from "@tiptap/core";

declare module "@tiptap/core" {
  interface Storage {
    markdown: {
      getMarkdown: () => string;
    };
  }
}

/**
 * Global application settings interface shared across Views.
 */
export interface AppSettings {
  theme: "dark" | "light" | "custom";
  customCss?: string;
  useRadialMenu: boolean;
  showActionClarifier: boolean;
  mediaReferenceMode?: "split" | "embed";
}

interface MarkdownEditorPaneProps {
  note: NoteDocument;
  onConvertToMd?: () => void;
  onClosePane?: () => void;
  onOpenMediaLink?: (href: string) => void;
  settings?: AppSettings;
}

const VideoExtension = Node.create({
  name: "video",
  group: "block",
  atom: true,
  draggable: true,

  addAttributes() {
    return {
      src: { default: null },
      title: { default: null },
      controls: { default: true },
    };
  },

  parseHTML() {
    return [{ tag: "video" }];
  },

  renderHTML({ HTMLAttributes }) {
    return [
      "video",
      mergeAttributes(HTMLAttributes, {
        controls: "true",
        style:
          "max-width: 100%; max-height: 360px; border-radius: 4px; display: block; margin: 8px 0; background: #000;",
      }),
    ];
  },

  addStorage() {
    return {
      markdown: {
        serialize(state: any, node: any) {
          state.write(
            `<video src="${node.attrs.src || ""}" title="${node.attrs.title || ""}" controls></video>\n\n`
          );
        },
        parse: {},
      },
    };
  },
});

/**
 * Helper to parse hex (with optional 8-digit alpha) or rgb/rgba color strings
 * into a standard 6-digit hex string and 0-100 opacity percentage.
 */
const parseColor = (
  colorStr: string | undefined | null,
  defaultHex: string
): { hex: string; opacity: number } => {
  if (!colorStr) return { hex: defaultHex, opacity: 100 };
  if (colorStr.startsWith("#")) {
    if (colorStr.length === 9) {
      const hex = colorStr.slice(0, 7);
      const a = Math.round((parseInt(colorStr.slice(7, 9), 16) / 255) * 100);
      return { hex, opacity: a };
    }
    return { hex: colorStr.slice(0, 7), opacity: 100 };
  }
  if (colorStr.startsWith("rgb")) {
    const match = colorStr.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/);
    if (match) {
      const r = parseInt(match[1]).toString(16).padStart(2, "0");
      const g = parseInt(match[2]).toString(16).padStart(2, "0");
      const b = parseInt(match[3]).toString(16).padStart(2, "0");
      const a = match[4] ? Math.round(parseFloat(match[4]) * 100) : 100;
      return { hex: `#${r}${g}${b}`, opacity: a };
    }
  }
  return { hex: defaultHex, opacity: 100 };
};

const defaultSettings: AppSettings = {
  theme: "dark",
  useRadialMenu: false,
  showActionClarifier: true,
  mediaReferenceMode: "split",
};

/**
 * [MVC View] MarkdownEditorPane
 * Renders the active NoteDocument inside either a rich-text TipTap Markdown surface
 * or a raw plain-text/Markdown source textarea. Implements NoteObserver to stay
 * synchronized with disk flushes and external updates.
 */
export const MarkdownEditorPane: React.FC<MarkdownEditorPaneProps> = ({
  note,
  onConvertToMd,
  onClosePane,
  onOpenMediaLink,
  settings = defaultSettings,
}) => {
  const [content, setContent] = useState<string>(note.getContent());
  const [, setStatus] = useState<SaveStatus>(note.getStatus());
  const [activeFormatLabel, setActiveFormatLabel] = useState<string>("Paragraph");
  const [isRawView, setIsRawView] = useState<boolean>(false);
  const [isToolbarExpanded, setIsToolbarExpanded] = useState<boolean>(true);
  const [lineSpacing, setLineSpacing] = useState<string>("1.6");
  const [fontSize, setFontSize] = useState<string>("15px");

  const [activeColor, setActiveColor] = useState<string>("#ffffff");
  const [activeHighlight, setActiveHighlight] = useState<string>("#ffeb3b");
  const [highlightOpacity, setHighlightOpacity] = useState<number>(100);

  const [contextMenu, setContextMenu] = useState<{ x: number; y: number; show: boolean }>({
    x: 0,
    y: 0,
    show: false,
  });
  const [actionClarifier, setActionClarifier] = useState<string | null>(null);

  const colorTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const highlightTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const clarifierTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const isInternalUpdate = useRef<boolean>(false);

  const filePath = note.getFilePath();
  const isTxt = filePath.toLowerCase().endsWith(".txt");

  const isLight = settings.theme === "light";
  const themeVars =
    settings.theme === "custom"
      ? {}
      : ({
          "--bg-color": isLight ? "#ffffff" : "#1e1e1e",
          "--text-color": isLight ? "#24292e" : "#d4d4d4",
          "--toolbar-bg": isLight ? "#f3f3f3" : "#252526",
          "--border-color": isLight ? "#d1d5da" : "#333333",
          "--btn-bg": isLight ? "#e1e4e8" : "#2d2d2d",
          "--btn-hover": isLight ? "#d1d5da" : "#444444",
          "--btn-active": isLight ? "#0366d6" : "#0e639c",
          "--btn-active-text": "#ffffff",
          "--btn-text": isLight ? "#24292e" : "#cccccc",
          "--editor-line-spacing": lineSpacing,
          "--editor-font-size": fontSize,
        } as React.CSSProperties);

  /**
   * Executes a formatting command and optionally shows a bottom toast clarifier.
   */
  const runAction = (actionName: string, actionFn: () => void) => {
    actionFn();
    if (settings.showActionClarifier) {
      setActionClarifier(actionName);
      if (clarifierTimeoutRef.current) clearTimeout(clarifierTimeoutRef.current);
      clarifierTimeoutRef.current = setTimeout(() => setActionClarifier(null), 1500);
    }
  };

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3, 4, 5, 6] },
        link: {
          openOnClick: false,
          HTMLAttributes: {
            class: "editor-deep-link",
            style: "color: #4daafc; text-decoration: underline; cursor: pointer;",
          },
          isAllowedUri: (url, ctx) => {
            if (
              url.startsWith("./") ||
              url.startsWith("../") ||
              url.startsWith("/") ||
              url.startsWith("#") ||
              /^[a-zA-Z0-9_\-/]+\.[a-zA-Z0-9]+/.test(url)
            ) {
              return true;
            }
            return ctx.defaultValidate(url);
          },
        },
      }),
      Image,
      VideoExtension,
      TextStyle,
      Color,
      Highlight.configure({ multicolor: true }),
      Markdown.configure({
        html: true,
        transformPastedText: true,
        transformCopiedText: true,
      }),
    ],
    content: note.getContent(),
    editorProps: {
      handlePaste: (view, event) => {
        const text = event.clipboardData?.getData("text/plain")?.trim();
        if (!text) return false;

        // Convert pasted Markdown links [Label](./path/to/file.ext#anchor) into clickable link marks
        const mdLinkMatch = text.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
        if (mdLinkMatch) {
          event.preventDefault();
          const [, label, href] = mdLinkMatch;
          const { state, dispatch } = view;
          const linkMark = state.schema.marks.link.create({ href });
          const linkTextNode = state.schema.text(label, [linkMark]);
          const spaceNode = state.schema.text(" ");
          const tr = state.tr
            .replaceSelectionWith(linkTextNode, false)
            .insert(state.selection.from + label.length, spaceNode);
          dispatch(tr);
          return true;
        }
        return false;
      },
      handleDOMEvents: {
        contextmenu: (_view, event) => {
          event.preventDefault();
          setContextMenu({ x: event.clientX, y: event.clientY, show: true });
          return true;
        },
        click: (_view, event) => {
          const target = event.target as HTMLElement;
          const anchor = target.closest("a");
          if (anchor && anchor.getAttribute("href") && onOpenMediaLink) {
            event.preventDefault();
            onOpenMediaLink(anchor.getAttribute("href")!);
            return true;
          }
          return false;
        },
      },
    },
    onUpdate: ({ editor }) => {
      isInternalUpdate.current = true;
      const md = editor.storage.markdown.getMarkdown();
      note.updateContent(md);
      setContent(md);
      setTimeout(() => {
        isInternalUpdate.current = false;
      }, 50);
    },
    onSelectionUpdate: ({ editor }) => {
      if (editor.isActive("heading", { level: 1 })) setActiveFormatLabel("Heading 1");
      else if (editor.isActive("heading", { level: 2 })) setActiveFormatLabel("Heading 2");
      else if (editor.isActive("heading", { level: 3 })) setActiveFormatLabel("Heading 3");
      else if (editor.isActive("heading", { level: 4 })) setActiveFormatLabel("Heading 4");
      else if (editor.isActive("heading", { level: 5 })) setActiveFormatLabel("Heading 5");
      else if (editor.isActive("heading", { level: 6 })) setActiveFormatLabel("Heading 6");
      else if (editor.isActive("blockquote")) setActiveFormatLabel("Blockquote");
      else if (editor.isActive("bulletList")) setActiveFormatLabel("Bullet List");
      else if (editor.isActive("orderedList")) setActiveFormatLabel("Numbered List");
      else if (editor.isActive("codeBlock")) setActiveFormatLabel("Code Block");
      else setActiveFormatLabel("Paragraph");

      const parsedColor = parseColor(
        editor.getAttributes("textStyle").color,
        isLight ? "#000000" : "#ffffff"
      );
      setActiveColor(parsedColor.hex);

      const parsedHighlight = parseColor(editor.getAttributes("highlight").color, "#ffeb3b");
      setActiveHighlight(parsedHighlight.hex);
      setHighlightOpacity(parsedHighlight.opacity);
    },
  });

  // Dismiss custom right-click context menu on any global click
  useEffect(() => {
    const handleGlobalClick = () => setContextMenu((prev) => ({ ...prev, show: false }));
    document.addEventListener("click", handleGlobalClick);
    return () => document.removeEventListener("click", handleGlobalClick);
  }, []);

  // Observer Pattern: Subscribe to NoteDocument changes and auto-save status updates
  useEffect(() => {
    if (editor && editor.storage.markdown.getMarkdown() !== note.getContent()) {
      editor.commands.setContent(note.getContent());
    }

    const observer: NoteObserver = {
      onNoteUpdated: (updatedContent: string, updatedStatus: SaveStatus) => {
        setContent(updatedContent);
        setStatus(updatedStatus);

        if (
          !isInternalUpdate.current &&
          editor &&
          editor.storage.markdown.getMarkdown() !== updatedContent
        ) {
          editor.commands.setContent(updatedContent);
        }
      },
    };

    note.addObserver(observer);
    return () => note.removeObserver(observer);
  }, [note, editor]);

  const handleHeadingChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const val = e.target.value;
    if (!editor) return;
    if (val === "p") {
      runAction("Paragraph", () => editor.chain().focus().setParagraph().run());
    } else {
      runAction(`Heading ${val}`, () =>
        editor
          .chain()
          .focus()
          .toggleHeading({ level: parseInt(val, 10) as 1 | 2 | 3 | 4 | 5 | 6 })
          .run()
      );
    }
  };

  const handleHighlightChange = (hex: string, opacity: number) => {
    setActiveHighlight(hex);
    setHighlightOpacity(opacity);
    if (highlightTimeoutRef.current) clearTimeout(highlightTimeoutRef.current);

    highlightTimeoutRef.current = setTimeout(() => {
      if (!editor) return;
      if (opacity === 0) {
        runAction("Cleared Highlight", () => editor.chain().focus().unsetHighlight().run());
      } else {
        const alphaHex = Math.round((opacity / 100) * 255)
          .toString(16)
          .padStart(2, "0");
        const finalColor = opacity === 100 ? hex : `${hex}${alphaHex}`;
        runAction("Highlight Text", () =>
          editor.chain().focus().setHighlight({ color: finalColor }).run()
        );
      }
    }, 250);
  };

  const handleColorChange = (hex: string) => {
    setActiveColor(hex);
    if (colorTimeoutRef.current) clearTimeout(colorTimeoutRef.current);
    colorTimeoutRef.current = setTimeout(() => {
      if (editor) runAction("Text Color", () => editor.chain().focus().setColor(hex).run());
    }, 250);
  };

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        height: "100%",
        width: "100%",
        minWidth: 0,
        overflow: "hidden",
        boxSizing: "border-box",
        ...themeVars,
      }}
    >
      <EditorStyles />

      {/* Action Clarifier Toast Popup */}
      {actionClarifier && (
        <div
          style={{
            position: "fixed",
            bottom: "30px",
            left: "50%",
            transform: "translateX(-50%)",
            backgroundColor: "var(--btn-active)",
            color: "var(--btn-active-text)",
            padding: "8px 24px",
            borderRadius: "20px",
            zIndex: 10000,
            boxShadow: "0 4px 12px rgba(0,0,0,0.3)",
            fontWeight: 600,
            fontSize: "14px",
            pointerEvents: "none",
            animation: "fadeInOut 1.5s ease-in-out forwards",
          }}
        >
          {actionClarifier}
        </div>
      )}

      {/* Right-Click Context Menu Overlay */}
      {contextMenu.show && editor && (
        <EditorContextMenu
          editor={editor}
          x={contextMenu.x}
          y={contextMenu.y}
          useRadialMenu={settings.useRadialMenu}
          activeColor={activeColor}
          activeHighlight={activeHighlight}
          onColorChange={handleColorChange}
          onHighlightChange={handleHighlightChange}
          onClose={() => setContextMenu({ ...contextMenu, show: false })}
          runAction={runAction}
        />
      )}

      {/* Hidden File Input for Local Image Insertion */}
      <input
        type="file"
        accept=".png, .jpeg, .jpg"
        ref={fileInputRef}
        style={{ display: "none" }}
        onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
          const file = e.target.files?.[0];
          if (file && editor) {
            const reader = new FileReader();
            reader.onload = (event: ProgressEvent<FileReader>) => {
              const target = event.target as FileReader;
              if (target?.result) {
                runAction("Image Added", () =>
                  editor
                    .chain()
                    .focus()
                    .setImage({ src: target.result as string, alt: file.name })
                    .run()
                );
              }
            };
            reader.readAsDataURL(file);
          }
          e.target.value = "";
        }}
      />

      {/* Top Header Bar */}
      <EditorHeader
        filePath={filePath}
        isTxt={isTxt}
        isRawView={isRawView}
        onToggleRawView={() => setIsRawView(!isRawView)}
        onConvertToMd={onConvertToMd}
        onClosePane={onClosePane}
      />

      {/* Collapsible Formatting Toolbar */}
      {!isTxt && !isRawView && editor && (
        <EditorToolbar
          editor={editor}
          isToolbarExpanded={isToolbarExpanded}
          onToggleExpand={() => setIsToolbarExpanded(!isToolbarExpanded)}
          activeFormatLabel={activeFormatLabel}
          fontSize={fontSize}
          onFontSizeChange={setFontSize}
          lineSpacing={lineSpacing}
          onLineSpacingChange={setLineSpacing}
          activeColor={activeColor}
          onColorChange={handleColorChange}
          onResetColor={() => {
            setActiveColor("#ffffff");
            runAction("Cleared Color", () => editor.chain().focus().unsetColor().run());
          }}
          activeHighlight={activeHighlight}
          highlightOpacity={highlightOpacity}
          onHighlightChange={handleHighlightChange}
          onResetHighlight={() => {
            setActiveHighlight("#ffeb3b");
            setHighlightOpacity(100);
            runAction("Cleared Highlight", () => editor.chain().focus().unsetHighlight().run());
          }}
          onHeadingChange={handleHeadingChange}
          onTriggerImageUpload={() => fileInputRef.current?.click()}
          runAction={runAction}
        />
      )}

      {/* Editor Surface or Raw Markdown Surface */}
      <div
        style={{
          flex: 1,
          border: "1px solid var(--border-color)",
          borderRadius: isTxt || isRawView || !isToolbarExpanded ? "4px" : "0 0 4px 4px",
          overflow: "hidden",
          display: "flex",
          flexDirection: "column",
          minWidth: 0,
        }}
      >
        {isTxt || isRawView ? (
          <textarea
            value={content}
            onChange={(e) => {
              const val = e.target.value;
              setContent(val);
              note.updateContent(val);

              if (editor && !isTxt) {
                isInternalUpdate.current = true;
                editor.commands.setContent(val);
                setTimeout(() => {
                  isInternalUpdate.current = false;
                }, 50);
              }
            }}
            style={{
              flex: 1,
              backgroundColor: "var(--bg-color)",
              color: "var(--text-color)",
              border: "none",
              padding: "16px 24px",
              fontFamily: "Consolas, monospace",
              fontSize: "14px",
              lineHeight: "1.6",
              resize: "none",
              outline: "none",
            }}
          />
        ) : (
          <EditorContent editor={editor} className="editor-container" />
        )}
      </div>
    </div>
  );
};